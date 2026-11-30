import { z } from 'zod';
import { EntityIdSchema, IsoTimestampSchema } from './common';

export const PartySchema = z.object({
  id: EntityIdSchema,
  name: z.string().trim().min(1, 'Party name is required').max(120, 'Party name is too long'),
  normalizedName: z.string().min(1),
  createdAt: IsoTimestampSchema,
  updatedAt: IsoTimestampSchema,
  archivedAt: IsoTimestampSchema.nullable(),
});

export type Party = z.infer<typeof PartySchema>;

export const CreatePartyInputSchema = z.object({
  name: z.string().trim().min(1, 'Party name is required').max(120, 'Party name is too long'),
});

export type CreatePartyInput = z.infer<typeof CreatePartyInputSchema>;
