import { z } from 'zod';
import {
  EntityIdSchema,
  IsoTimestampSchema,
  LocalDateKeySchema,
  PaiseAmountSchema,
} from './common';

export const CalculationModeSchema = z.enum(['manual', 'auto']);
export type CalculationMode = z.infer<typeof CalculationModeSchema>;

function hasAtLeastOneMeaningfulField(input: {
  productId?: string | null;
  sellerPartyId?: string | null;
  buyerPartyId?: string | null;
  quantityValue?: string | null;
  quantityUnit?: string | null;
  rate?: number | null;
  totalBill?: number | null;
  billNumber?: string | null;
  note?: string | null;
}): boolean {
  return Boolean(
    input.productId ||
      input.sellerPartyId ||
      input.buyerPartyId ||
      (input.quantityValue && input.quantityValue.trim().length > 0) ||
      (input.quantityUnit && input.quantityUnit.trim().length > 0) ||
      (input.rate !== null && input.rate !== undefined) ||
      (input.totalBill !== null && input.totalBill !== undefined) ||
      (input.billNumber && input.billNumber.trim().length > 0) ||
      (input.note && input.note.trim().length > 0),
  );
}

export const TradeSchema = z
  .object({
    id: EntityIdSchema,
    productId: EntityIdSchema.nullable(),
    sellerPartyId: EntityIdSchema.nullable(),
    buyerPartyId: EntityIdSchema.nullable(),
    quantityValue: z.string().trim().max(60).nullable(),
    quantityUnit: z.string().trim().max(40).nullable(),
    quantityDisplay: z.string().trim().max(100).nullable(),
    rate: PaiseAmountSchema.nullable(),
    totalBill: PaiseAmountSchema.nullable(),
    calculationMode: CalculationModeSchema,
    billNumber: z.string().trim().max(80).nullable().optional().default(null),
    note: z.string().trim().max(1000).nullable(),
    localDateKey: LocalDateKeySchema,
    createdAt: IsoTimestampSchema,
    updatedAt: IsoTimestampSchema,
    brokerageRateSnapshot: z.number().min(0).max(100).nullable(),
    brokerageAmountSnapshot: PaiseAmountSchema.nullable(),
  })
  .refine(hasAtLeastOneMeaningfulField, {
    message: 'Enter at least one trade detail before saving.',
  });

export type Trade = z.infer<typeof TradeSchema>;

export const CreateTradeInputSchema = z
  .object({
    productId: EntityIdSchema.nullable().optional(),
    sellerPartyId: EntityIdSchema.nullable().optional(),
    buyerPartyId: EntityIdSchema.nullable().optional(),
    quantityValue: z.string().trim().max(60).nullable().optional(),
    quantityUnit: z.string().trim().max(40).nullable().optional(),
    rate: PaiseAmountSchema.nullable().optional(),
    totalBill: PaiseAmountSchema.nullable().optional(),
    calculationMode: CalculationModeSchema.default('manual'),
    billNumber: z.string().trim().max(80).nullable().optional(),
    note: z.string().trim().max(1000).nullable().optional(),
  })
  .refine(hasAtLeastOneMeaningfulField, {
    message: 'Enter at least one trade detail before saving.',
  });

export type CreateTradeInput = z.infer<typeof CreateTradeInputSchema>;
