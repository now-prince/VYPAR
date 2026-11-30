import { QuantitySuggestionSchema, type QuantitySuggestion } from '../../domain/models';
import { nowIsoString } from '../../utils/dates/dateUtils';
import { generateId } from '../../utils/id';
import { cleanDisplayName, normalizeQuantityKey } from '../../utils/normalization/normalize';
import { validateWithSchema } from '../../utils/validation/validate';
import { db, type WyparDatabase } from '../db/wyparDb';
import type { QuantitySuggestionRepository } from './interfaces';

export class DexieQuantitySuggestionRepository implements QuantitySuggestionRepository {
  constructor(private readonly database: WyparDatabase = db) {}

  async listRecent(limit = 12): Promise<QuantitySuggestion[]> {
    const items = await this.database.quantitySuggestions.orderBy('lastUsedAt').reverse().toArray();
    return items.slice(0, limit);
  }

  async recordUsage(
    quantityValue: string,
    quantityUnit: string | null,
  ): Promise<QuantitySuggestion> {
    const cleanValue = cleanDisplayName(quantityValue);
    const cleanUnit = quantityUnit ? cleanDisplayName(quantityUnit) || null : null;
    const normalizedKey = normalizeQuantityKey(cleanValue, cleanUnit);

    const existing = await this.database.quantitySuggestions
      .where('normalizedKey')
      .equals(normalizedKey)
      .first();

    const record = validateWithSchema(
      QuantitySuggestionSchema,
      {
        id: existing?.id ?? generateId(),
        quantityValue: cleanValue,
        quantityUnit: cleanUnit,
        normalizedKey,
        lastUsedAt: nowIsoString(),
        useCount: (existing?.useCount ?? 0) + 1,
      },
      'Invalid quantity suggestion',
    );

    await this.database.quantitySuggestions.put(record);
    return record;
  }
}
