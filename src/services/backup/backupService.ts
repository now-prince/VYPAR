import { z } from 'zod';
import { CURRENT_DB_VERSION, db, type WyparDatabase } from '../../data';
import {
  BrokerageSettingsSchema,
  IsoTimestampSchema,
  PartySchema,
  PricePinboardEntrySchema,
  ProductSchema,
  QuantitySuggestionSchema,
  TradeSchema,
} from '../../domain/models';
import { nowIsoString } from '../../utils/dates/dateUtils';
import { AppError } from '../../utils/validation/errors';

export const APP_VERSION = '1.2';
const SAFETY_BACKUP_KEY = 'wypar_safety_backup';

export const WyparBackupSchema = z.object({
  app: z.literal('WYPAR'),
  appVersion: z.string().optional(),
  schemaVersion: z.number().int().positive(),
  exportedAt: IsoTimestampSchema,
  data: z.object({
    products: z.array(ProductSchema),
    parties: z.array(PartySchema),
    trades: z.array(TradeSchema),
    brokerageSettings: z.array(BrokerageSettingsSchema),
    pricePinboard: z.array(PricePinboardEntrySchema),
    quantitySuggestions: z.array(QuantitySuggestionSchema),
  }),
});

export type WyparBackup = z.infer<typeof WyparBackupSchema>;
export type RestoreMode = 'replace' | 'merge';

export interface RestoreResult {
  backup: WyparBackup;
  mode: RestoreMode;
  addedTrades: number;
  skippedTrades: number;
}

export class BackupService {
  constructor(private readonly database: WyparDatabase = db) {}

  async exportBackup(): Promise<WyparBackup> {
    const [products, parties, trades, brokerageSettings, pricePinboard, quantitySuggestions] =
      await Promise.all([
        this.database.products.toArray(),
        this.database.parties.toArray(),
        this.database.trades.toArray(),
        this.database.brokerageSettings.toArray(),
        this.database.pricePinboard.toArray(),
        this.database.quantitySuggestions.toArray(),
      ]);

    return {
      app: 'WYPAR',
      appVersion: APP_VERSION,
      schemaVersion: CURRENT_DB_VERSION,
      exportedAt: nowIsoString(),
      data: {
        products,
        parties,
        trades,
        brokerageSettings,
        pricePinboard,
        quantitySuggestions,
      },
    };
  }

  async exportBackupJson(): Promise<string> {
    const backup = await this.exportBackup();
    return JSON.stringify(backup, null, 2);
  }

  /**
   * Parses and validates a backup payload (compatible with both VYPAR 1.0 and 1.1)
   * without mutating the database.
   */
  validateBackup(rawInput: unknown): WyparBackup {
    let parsedJson: unknown = rawInput;
    if (typeof rawInput === 'string') {
      try {
        parsedJson = JSON.parse(rawInput);
      } catch (error) {
        throw new AppError('BACKUP_INVALID', 'Backup file is not valid JSON.', [], error);
      }
    }

    const result = WyparBackupSchema.safeParse(parsedJson);
    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      throw new AppError(
        'BACKUP_INVALID',
        'Backup file structure or data is invalid.',
        issues,
        result.error,
      );
    }

    const backup = result.data;
    if (backup.schemaVersion > CURRENT_DB_VERSION) {
      throw new AppError(
        'BACKUP_INVALID',
        `Backup schema version ${String(backup.schemaVersion)} is newer than supported version ${String(CURRENT_DB_VERSION)}.`,
      );
    }

    const productIds = new Set(backup.data.products.map((p) => p.id));
    const partyIds = new Set(backup.data.parties.map((p) => p.id));

    for (const trade of backup.data.trades) {
      if (
        (trade.productId !== null && !productIds.has(trade.productId)) ||
        (trade.sellerPartyId !== null && !partyIds.has(trade.sellerPartyId)) ||
        (trade.buyerPartyId !== null && !partyIds.has(trade.buyerPartyId))
      ) {
        throw new AppError(
          'BACKUP_INVALID',
          `Trade ${trade.id} references missing product or party records.`,
        );
      }
    }

    for (const pin of backup.data.pricePinboard) {
      if (!productIds.has(pin.productId)) {
        throw new AppError(
          'BACKUP_INVALID',
          `Pinboard entry ${pin.id} references a missing product.`,
        );
      }
    }

    return backup;
  }

  private async saveSafetyBackup(): Promise<void> {
    try {
      if (typeof localStorage === 'undefined') return;
      const snapshot = await this.exportBackupJson();
      localStorage.setItem(SAFETY_BACKUP_KEY, snapshot);
    } catch {
      // Ignore storage quota errors for safety snapshot
    }
  }

  /**
   * Validates and restores a backup in either 'replace' (with pre-replace safety backup)
   * or 'merge' (preserving existing records and avoiding duplicates by ID / normalizedName).
   */
  async restoreBackup(rawInput: unknown, mode: RestoreMode = 'replace'): Promise<RestoreResult> {
    const backup = this.validateBackup(rawInput);

    const tables = [
      this.database.products,
      this.database.parties,
      this.database.trades,
      this.database.brokerageSettings,
      this.database.pricePinboard,
      this.database.quantitySuggestions,
    ];

    if (mode === 'replace') {
      await this.saveSafetyBackup();

      await this.database.transaction('rw', tables, async () => {
        await Promise.all(tables.map((table) => table.clear()));

        if (backup.data.products.length > 0) {
          await this.database.products.bulkAdd(backup.data.products);
        }
        if (backup.data.parties.length > 0) {
          await this.database.parties.bulkAdd(backup.data.parties);
        }
        if (backup.data.trades.length > 0) {
          await this.database.trades.bulkAdd(backup.data.trades);
        }
        if (backup.data.brokerageSettings.length > 0) {
          await this.database.brokerageSettings.bulkAdd(backup.data.brokerageSettings);
        }
        if (backup.data.pricePinboard.length > 0) {
          await this.database.pricePinboard.bulkAdd(backup.data.pricePinboard);
        }
        if (backup.data.quantitySuggestions.length > 0) {
          await this.database.quantitySuggestions.bulkAdd(backup.data.quantitySuggestions);
        }
      });

      return {
        backup,
        mode,
        addedTrades: backup.data.trades.length,
        skippedTrades: 0,
      };
    }

    // Merge mode: preserve existing records & deduplicate by ID / normalizedName
    let addedTrades = 0;
    let skippedTrades = 0;

    await this.database.transaction('rw', tables, async () => {
      const [
        existingProducts,
        existingParties,
        existingTrades,
        existingBrokerage,
        existingPins,
        existingSuggestions,
      ] = await Promise.all([
        this.database.products.toArray(),
        this.database.parties.toArray(),
        this.database.trades.toArray(),
        this.database.brokerageSettings.toArray(),
        this.database.pricePinboard.toArray(),
        this.database.quantitySuggestions.toArray(),
      ]);

      const productByNorm = new Map(existingProducts.map((p) => [p.normalizedName, p.id]));
      const productIds = new Set(existingProducts.map((p) => p.id));
      const productIdRemap = new Map<string, string>();

      for (const incoming of backup.data.products) {
        const existingNormId = productByNorm.get(incoming.normalizedName);
        if (productIds.has(incoming.id)) {
          productIdRemap.set(incoming.id, incoming.id);
        } else if (existingNormId) {
          productIdRemap.set(incoming.id, existingNormId);
        } else {
          await this.database.products.add(incoming);
          productIds.add(incoming.id);
          productByNorm.set(incoming.normalizedName, incoming.id);
          productIdRemap.set(incoming.id, incoming.id);
        }
      }

      const partyByNorm = new Map(existingParties.map((p) => [p.normalizedName, p.id]));
      const partyIds = new Set(existingParties.map((p) => p.id));
      const partyIdRemap = new Map<string, string>();

      for (const incoming of backup.data.parties) {
        const existingNormId = partyByNorm.get(incoming.normalizedName);
        if (partyIds.has(incoming.id)) {
          partyIdRemap.set(incoming.id, incoming.id);
        } else if (existingNormId) {
          partyIdRemap.set(incoming.id, existingNormId);
        } else {
          await this.database.parties.add(incoming);
          partyIds.add(incoming.id);
          partyByNorm.set(incoming.normalizedName, incoming.id);
          partyIdRemap.set(incoming.id, incoming.id);
        }
      }

      const existingTradeIds = new Set(existingTrades.map((t) => t.id));
      for (const incoming of backup.data.trades) {
        if (existingTradeIds.has(incoming.id)) {
          skippedTrades += 1;
          continue;
        }
        await this.database.trades.add({
          ...incoming,
          productId: incoming.productId ? (productIdRemap.get(incoming.productId) ?? incoming.productId) : null,
          sellerPartyId: incoming.sellerPartyId
            ? (partyIdRemap.get(incoming.sellerPartyId) ?? incoming.sellerPartyId)
            : null,
          buyerPartyId: incoming.buyerPartyId
            ? (partyIdRemap.get(incoming.buyerPartyId) ?? incoming.buyerPartyId)
            : null,
        });
        existingTradeIds.add(incoming.id);
        addedTrades += 1;
      }

      if (existingBrokerage.length === 0 && backup.data.brokerageSettings.length > 0) {
        await this.database.brokerageSettings.bulkAdd(backup.data.brokerageSettings);
      }

      const pinnedProductIds = new Set(existingPins.map((p) => p.productId));
      const existingPinIds = new Set(existingPins.map((p) => p.id));
      for (const incoming of backup.data.pricePinboard) {
        const mappedProductId = productIdRemap.get(incoming.productId) ?? incoming.productId;
        if (!pinnedProductIds.has(mappedProductId) && !existingPinIds.has(incoming.id)) {
          await this.database.pricePinboard.add({
            ...incoming,
            productId: mappedProductId,
          });
          pinnedProductIds.add(mappedProductId);
          existingPinIds.add(incoming.id);
        }
      }

      const suggestionKeys = new Set(existingSuggestions.map((s) => s.normalizedKey));
      const suggestionIds = new Set(existingSuggestions.map((s) => s.id));
      for (const incoming of backup.data.quantitySuggestions) {
        if (!suggestionKeys.has(incoming.normalizedKey) && !suggestionIds.has(incoming.id)) {
          await this.database.quantitySuggestions.add(incoming);
          suggestionKeys.add(incoming.normalizedKey);
          suggestionIds.add(incoming.id);
        }
      }
    });

    return {
      backup,
      mode,
      addedTrades,
      skippedTrades,
    };
  }

  async clearAllData(): Promise<void> {
    const tables = [
      this.database.products,
      this.database.parties,
      this.database.trades,
      this.database.brokerageSettings,
      this.database.pricePinboard,
      this.database.quantitySuggestions,
    ];

    await this.database.transaction('rw', tables, async () => {
      await Promise.all(tables.map((table) => table.clear()));
    });
  }
}
