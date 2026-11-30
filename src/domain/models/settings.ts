import { z } from 'zod';
import { EntityIdSchema, IsoTimestampSchema, PaiseAmountSchema } from './common';

export const DEFAULT_BROKERAGE_RATE_PERCENT = 0.75;

export const BrokerageSettingsSchema = z.object({
  id: z.literal('default'),
  defaultRatePercent: z
    .number()
    .min(0, 'Brokerage rate cannot be negative')
    .max(100, 'Brokerage rate cannot exceed 100%'),
  updatedAt: IsoTimestampSchema,
});

export type BrokerageSettings = z.infer<typeof BrokerageSettingsSchema>;

export const PricePinboardEntrySchema = z.object({
  id: EntityIdSchema,
  productId: EntityIdSchema,
  price: PaiseAmountSchema,
  updatedAt: IsoTimestampSchema,
});

export type PricePinboardEntry = z.infer<typeof PricePinboardEntrySchema>;

export const QuantitySuggestionSchema = z.object({
  id: EntityIdSchema,
  quantityValue: z.string().trim().min(1).max(60),
  quantityUnit: z.string().trim().min(1).max(40).nullable(),
  normalizedKey: z.string().min(1),
  lastUsedAt: IsoTimestampSchema,
  useCount: z.number().int().positive(),
});

export type QuantitySuggestion = z.infer<typeof QuantitySuggestionSchema>;

export const ThemeModeSchema = z.enum(['light', 'dark']);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export const PreferencesSchema = z.object({
  includeBrokerageInExport: z.boolean().default(false),
  lastExportFormat: z.enum(['pdf', 'excel']).default('pdf'),
  theme: ThemeModeSchema.default('light'),
});

export type Preferences = z.infer<typeof PreferencesSchema>;
