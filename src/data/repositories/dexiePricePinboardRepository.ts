import { PricePinboardEntrySchema, type PricePinboardEntry } from '../../domain/models';
import { nowIsoString } from '../../utils/dates/dateUtils';
import { generateId } from '../../utils/id';
import { AppError } from '../../utils/validation/errors';
import { validateWithSchema } from '../../utils/validation/validate';
import { db, type WyparDatabase } from '../db/wyparDb';
import type { PricePinboardRepository } from './interfaces';

export class DexiePricePinboardRepository implements PricePinboardRepository {
  constructor(private readonly database: WyparDatabase = db) {}

  async listAll(): Promise<PricePinboardEntry[]> {
    const entries = await this.database.pricePinboard.toArray();
    return entries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async upsertByProductId(productId: string, pricePaise: number): Promise<PricePinboardEntry> {
    const product = await this.database.products.get(productId);
    if (!product) {
      throw new AppError('REFERENTIAL_INTEGRITY', 'Selected product does not exist.');
    }

    const existing = await this.database.pricePinboard.where('productId').equals(productId).first();
    const record = validateWithSchema(
      PricePinboardEntrySchema,
      {
        id: existing?.id ?? generateId(),
        productId,
        price: pricePaise,
        updatedAt: nowIsoString(),
      },
      'Invalid pinboard price',
    );

    await this.database.pricePinboard.put(record);
    return record;
  }

  async removeByProductId(productId: string): Promise<void> {
    await this.database.pricePinboard.where('productId').equals(productId).delete();
  }
}
