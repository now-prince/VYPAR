import type {
  BrokerageSettingsRepository,
  DexieTradeRepository,
  QuantitySuggestionRepository,
  TradeQueryFilter,
} from '../../data';
import { calculateBrokeragePaise } from '../../domain/calculations/tradeCalculation';
import type { CreateTradeInput, QuantitySuggestion, Trade } from '../../domain/models';

export class TradeService {
  constructor(
    private readonly tradeRepo: DexieTradeRepository,
    private readonly suggestionRepo: QuantitySuggestionRepository,
    private readonly brokerageSettingsRepo?: BrokerageSettingsRepository,
  ) {}

  async getTradeById(id: string): Promise<Trade | null> {
    return this.tradeRepo.getById(id);
  }

  async listTrades(filter?: TradeQueryFilter): Promise<Trade[]> {
    return this.tradeRepo.list(filter);
  }

  async createTrade(input: CreateTradeInput): Promise<Trade> {
    let trade = await this.tradeRepo.create(input);
    if (trade.quantityValue) {
      await this.suggestionRepo.recordUsage(trade.quantityValue, trade.quantityUnit);
    }

    // Automatically calculate and store brokerage snapshot for eligible trades using current default %
    if (this.brokerageSettingsRepo && trade.totalBill !== null && trade.totalBill > 0) {
      const { defaultRatePercent } = await this.brokerageSettingsRepo.get();
      const amountPaise = calculateBrokeragePaise(trade.totalBill, defaultRatePercent);
      trade = await this.tradeRepo.setBrokerageSnapshot(trade.id, defaultRatePercent, amountPaise);
    }

    return trade;
  }

  async updateTrade(id: string, input: CreateTradeInput): Promise<Trade> {
    let trade = await this.tradeRepo.update(id, input);
    if (trade.quantityValue) {
      await this.suggestionRepo.recordUsage(trade.quantityValue, trade.quantityUnit);
    }

    // If trade previously had no brokerage snapshot (e.g. partial trade) and now has a valid amount, apply default %
    if (
      this.brokerageSettingsRepo &&
      trade.totalBill !== null &&
      trade.totalBill > 0 &&
      trade.brokerageRateSnapshot === null
    ) {
      const { defaultRatePercent } = await this.brokerageSettingsRepo.get();
      const amountPaise = calculateBrokeragePaise(trade.totalBill, defaultRatePercent);
      trade = await this.tradeRepo.setBrokerageSnapshot(trade.id, defaultRatePercent, amountPaise);
    }

    return trade;
  }

  async deleteTrade(id: string): Promise<void> {
    await this.tradeRepo.delete(id);
  }

  async listQuantitySuggestions(limit = 12): Promise<QuantitySuggestion[]> {
    return this.suggestionRepo.listRecent(limit);
  }
}
