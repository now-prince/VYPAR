import { z } from 'zod';
import { EntityIdSchema, IsoTimestampSchema } from './common';

export const ProductSchema = z.object({
  id: EntityIdSchema,
  name: z.string().trim().min(1, 'Product name is required').max(120, 'Product name is too long'),
  normalizedName: z.string().min(1),
  createdAt: IsoTimestampSchema,
  updatedAt: IsoTimestampSchema,
  archivedAt: IsoTimestampSchema.nullable(),
});

export type Product = z.infer<typeof ProductSchema>;

export const CreateProductInputSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(120, 'Product name is too long'),
});

export type CreateProductInput = z.infer<typeof CreateProductInputSchema>;
