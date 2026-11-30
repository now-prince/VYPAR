import type { BrokerageSettingsRepository, DexieTradeRepository } from '../../data';
import { calculateBrokeragePaise } from '../../domain/calculations/tradeCalculation';
import type { BrokerageSettings, Trade } from '../../domain/models';
import { AppError } from '../../utils/validation/errors';

export class BrokerageService {
  constructor(
    private readonly settingsRepo: BrokerageSettingsRepository,
    private readonly tradeRepo: DexieTradeRepository,
  ) {}

  async getSettings(): Promise<BrokerageSettings> {
    return this.settingsRepo.get();
  }

  async updateDefaultRate(ratePercent: number): Promise<BrokerageSettings> {
    return this.settingsRepo.updateDefaultRate(ratePercent);
  }

  /**
   * Calculates and persists a brokerage snapshot on a specific trade.
   * Future changes to the default brokerage rate never alter this historical snapshot.
   */
  async applySnapshotToTrade(tradeId: string, overrideRatePercent?: number): Promise<Trade> {
    const trade = await this.tradeRepo.getById(tradeId);
    if (!trade) {
      throw new AppError('NOT_FOUND', 'Trade not found.');
    }

    if (trade.totalBill === null) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Trade has no total bill amount for brokerage calculation.',
      );
    }

    const ratePercent =
      overrideRatePercent !== undefined
        ? overrideRatePercent
        : (await this.settingsRepo.get()).defaultRatePercent;

    const amountPaise = calculateBrokeragePaise(trade.totalBill, ratePercent);
    return this.tradeRepo.setBrokerageSnapshot(tradeId, ratePercent, amountPaise);
  }
}
