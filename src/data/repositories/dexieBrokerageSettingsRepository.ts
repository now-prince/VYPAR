import {
  BrokerageSettingsSchema,
  DEFAULT_BROKERAGE_RATE_PERCENT,
  type BrokerageSettings,
} from '../../domain/models';
import { nowIsoString } from '../../utils/dates/dateUtils';
import { validateWithSchema } from '../../utils/validation/validate';
import { db, type WyparDatabase } from '../db/wyparDb';
import type { BrokerageSettingsRepository } from './interfaces';

export class DexieBrokerageSettingsRepository implements BrokerageSettingsRepository {
  constructor(private readonly database: WyparDatabase = db) {}

  async get(): Promise<BrokerageSettings> {
    const existing = await this.database.brokerageSettings.get('default');
    if (existing) {
      return existing;
    }
    return {
      id: 'default',
      defaultRatePercent: DEFAULT_BROKERAGE_RATE_PERCENT,
      updatedAt: nowIsoString(),
    };
  }

  async updateDefaultRate(defaultRatePercent: number): Promise<BrokerageSettings> {
    const record = validateWithSchema(
      BrokerageSettingsSchema,
      {
        id: 'default',
        defaultRatePercent,
        updatedAt: nowIsoString(),
      },
      'Invalid brokerage rate',
    );

    await this.database.brokerageSettings.put(record);
    return record;
  }
}
