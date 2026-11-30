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

export const WyparBackupSchema = z.object({
  app: z.literal('WYPAR'),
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
   * Validates a backup JSON string or object and atomically replaces database contents.
   * Rejects invalid or referentially broken backups without modifying current data.
   */
  async restoreBackup(rawInput: unknown): Promise<WyparBackup> {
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

    // Verify referential integrity before mutating database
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

    return backup;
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
