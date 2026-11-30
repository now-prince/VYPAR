import { calculateBrokeragePaise } from '../../domain/calculations/tradeCalculation';
import {
  CreateTradeInputSchema,
  TradeSchema,
  type CreateTradeInput,
  type Trade,
} from '../../domain/models';
import { formatQuantityDisplay } from '../../domain/rules/tradeRules';
import { nowIsoString, toLocalDateKey } from '../../utils/dates/dateUtils';
import { generateId } from '../../utils/id';
import { cleanDisplayName } from '../../utils/normalization/normalize';
import { AppError } from '../../utils/validation/errors';
import { validateWithSchema } from '../../utils/validation/validate';
import { db, type WyparDatabase } from '../db/wyparDb';
import type { TradeQueryFilter, TradeRepository } from './interfaces';

export class DexieTradeRepository implements TradeRepository {
  constructor(private readonly database: WyparDatabase = db) {}

  private async assertReferencesExist(
    productId: string | null,
    sellerPartyId: string | null,
    buyerPartyId: string | null,
  ): Promise<void> {
    const [product, seller, buyer] = await Promise.all([
      productId ? this.database.products.get(productId) : Promise.resolve(true),
      sellerPartyId ? this.database.parties.get(sellerPartyId) : Promise.resolve(true),
      buyerPartyId ? this.database.parties.get(buyerPartyId) : Promise.resolve(true),
    ]);

    if (productId && !product) {
      throw new AppError('REFERENTIAL_INTEGRITY', 'Selected product does not exist.');
    }
    if (sellerPartyId && !seller) {
      throw new AppError('REFERENTIAL_INTEGRITY', 'Selected seller does not exist.');
    }
    if (buyerPartyId && !buyer) {
      throw new AppError('REFERENTIAL_INTEGRITY', 'Selected buyer does not exist.');
    }
  }

  async getById(id: string): Promise<Trade | null> {
    return (await this.database.trades.get(id)) ?? null;
  }

  async list(filter?: TradeQueryFilter): Promise<Trade[]> {
    let items: Trade[];

    if (filter?.localDateKey) {
      items = await this.database.trades.where('localDateKey').equals(filter.localDateKey).toArray();
    } else if (filter?.productId) {
      items = await this.database.trades.where('productId').equals(filter.productId).toArray();
    } else {
      items = await this.database.trades.toArray();
    }

    const filtered = items.filter((trade) => {
      if (filter?.localDateKey && trade.localDateKey !== filter.localDateKey) return false;
      if (filter?.productId && trade.productId !== filter.productId) return false;
      if (
        filter?.partyId &&
        trade.sellerPartyId !== filter.partyId &&
        trade.buyerPartyId !== filter.partyId
      ) {
        return false;
      }
      if (filter?.fromDateKey && trade.localDateKey < filter.fromDateKey) return false;
      if (filter?.toDateKey && trade.localDateKey > filter.toDateKey) return false;
      return true;
    });

    return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async create(input: CreateTradeInput): Promise<Trade> {
    const validated = validateWithSchema(CreateTradeInputSchema, input, 'Invalid trade');
    const productId = validated.productId ?? null;
    const sellerPartyId = validated.sellerPartyId ?? null;
    const buyerPartyId = validated.buyerPartyId ?? null;

    await this.assertReferencesExist(productId, sellerPartyId, buyerPartyId);

    const now = nowIsoString();
    const quantityValue = validated.quantityValue
      ? cleanDisplayName(validated.quantityValue) || null
      : null;
    const quantityUnit = validated.quantityUnit
      ? cleanDisplayName(validated.quantityUnit) || null
      : null;
    const billNumber = validated.billNumber ? cleanDisplayName(validated.billNumber) || null : null;
    const note = validated.note ? validated.note.trim() || null : null;

    const trade = validateWithSchema(
      TradeSchema,
      {
        id: generateId(),
        productId,
        sellerPartyId,
        buyerPartyId,
        quantityValue,
        quantityUnit,
        quantityDisplay: formatQuantityDisplay(quantityValue, quantityUnit),
        rate: validated.rate ?? null,
        totalBill: validated.totalBill ?? null,
        calculationMode: validated.calculationMode,
        billNumber,
        note,
        localDateKey: toLocalDateKey(now),
        createdAt: now,
        updatedAt: now,
        brokerageRateSnapshot: null,
        brokerageAmountSnapshot: null,
      },
      'Invalid trade record',
    );

    await this.database.trades.add(trade);
    return trade;
  }

  async update(id: string, input: CreateTradeInput): Promise<Trade> {
    const existing = await this.database.trades.get(id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Trade not found.');
    }

    const validated = validateWithSchema(CreateTradeInputSchema, input, 'Invalid trade');
    const productId = validated.productId ?? null;
    const sellerPartyId = validated.sellerPartyId ?? null;
    const buyerPartyId = validated.buyerPartyId ?? null;

    await this.assertReferencesExist(productId, sellerPartyId, buyerPartyId);

    const quantityValue = validated.quantityValue
      ? cleanDisplayName(validated.quantityValue) || null
      : null;
    const quantityUnit = validated.quantityUnit
      ? cleanDisplayName(validated.quantityUnit) || null
      : null;
    const billNumber = validated.billNumber ? cleanDisplayName(validated.billNumber) || null : null;
    const note = validated.note ? validated.note.trim() || null : null;
    const totalBill = validated.totalBill ?? null;

    const brokerageAmountSnapshot =
      existing.brokerageRateSnapshot !== null && totalBill !== null && totalBill > 0
        ? calculateBrokeragePaise(totalBill, existing.brokerageRateSnapshot)
        : null;
    const brokerageRateSnapshot =
      totalBill !== null && totalBill > 0 ? existing.brokerageRateSnapshot : null;

    const updated = validateWithSchema(
      TradeSchema,
      {
        ...existing,
        productId,
        sellerPartyId,
        buyerPartyId,
        quantityValue,
        quantityUnit,
        quantityDisplay: formatQuantityDisplay(quantityValue, quantityUnit),
        rate: validated.rate ?? null,
        totalBill,
        calculationMode: validated.calculationMode,
        billNumber,
        note,
        updatedAt: nowIsoString(),
        brokerageRateSnapshot,
        brokerageAmountSnapshot,
      },
      'Invalid trade record',
    );

    await this.database.trades.put(updated);
    return updated;
  }

  async setBrokerageSnapshot(
    id: string,
    ratePercent: number,
    amountPaise: number,
  ): Promise<Trade> {
    const existing = await this.database.trades.get(id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Trade not found.');
    }

    const updated = validateWithSchema(
      TradeSchema,
      {
        ...existing,
        brokerageRateSnapshot: ratePercent,
        brokerageAmountSnapshot: amountPaise,
        updatedAt: nowIsoString(),
      },
      'Invalid brokerage snapshot',
    );

    await this.database.trades.put(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    const existing = await this.database.trades.get(id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Trade not found.');
    }
    await this.database.trades.delete(id);
  }

  async countByProductId(productId: string): Promise<number> {
    return this.database.trades.where('productId').equals(productId).count();
  }

  async countByPartyId(partyId: string): Promise<number> {
    const [asSeller, asBuyer] = await Promise.all([
      this.database.trades.where('sellerPartyId').equals(partyId).count(),
      this.database.trades.where('buyerPartyId').equals(partyId).count(),
    ]);
    return asSeller + asBuyer;
  }
}
