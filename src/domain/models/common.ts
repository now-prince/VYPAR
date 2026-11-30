import { z } from 'zod';

export const IsoTimestampSchema = z.string().datetime({ offset: true });
export const EntityIdSchema = z.string().min(1, 'ID is required');
export const PaiseAmountSchema = z
  .number()
  .int('Amount must be an integer in paise')
  .nonnegative('Amount cannot be negative')
  .refine(Number.isSafeInteger, 'Amount exceeds safe integer range');

export const LocalDateKeySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date key must be YYYY-MM-DD');
