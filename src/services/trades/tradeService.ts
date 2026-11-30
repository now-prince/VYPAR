import type {
  QuantitySuggestionRepository,
  TradeQueryFilter,
  TradeRepository,
} from '../../data';
import type { CreateTradeInput, QuantitySuggestion, Trade } from '../../domain/models';

export class TradeService {
  constructor(
    private readonly tradeRepo: TradeRepository,
    private readonly suggestionRepo: QuantitySuggestionRepository,
  ) {}

  async getTradeById(id: string): Promise<Trade | null> {
    return this.tradeRepo.getById(id);
  }

  async listTrades(filter?: TradeQueryFilter): Promise<Trade[]> {
    return this.tradeRepo.list(filter);
  }

  async createTrade(input: CreateTradeInput): Promise<Trade> {
    const trade = await this.tradeRepo.create(input);
    if (trade.quantityValue) {
      await this.suggestionRepo.recordUsage(trade.quantityValue, trade.quantityUnit);
    }
    return trade;
  }

  async updateTrade(id: string, input: CreateTradeInput): Promise<Trade> {
    const trade = await this.tradeRepo.update(id, input);
    if (trade.quantityValue) {
      await this.suggestionRepo.recordUsage(trade.quantityValue, trade.quantityUnit);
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
