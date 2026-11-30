import { CreateProductInputSchema, type CreateProductInput, type Product } from '../../domain/models';
import { validateWithSchema } from '../../utils/validation/validate';
import { db, type WyparDatabase } from '../db/wyparDb';
import type { ProductRepository } from './interfaces';
import {
  archiveMasterEntity,
  createMasterEntity,
  listMasterEntities,
  updateMasterEntityName,
} from './masterEntityHelpers';

export class DexieProductRepository implements ProductRepository {
  constructor(private readonly database: WyparDatabase = db) {}

  async getById(id: string): Promise<Product | null> {
    return (await this.database.products.get(id)) ?? null;
  }

  async getByNormalizedName(normalizedName: string): Promise<Product | null> {
    return (
      (await this.database.products.where('normalizedName').equals(normalizedName).first()) ?? null
    );
  }

  async listAll(options?: { includeArchived?: boolean }): Promise<Product[]> {
    return listMasterEntities(this.database.products, Boolean(options?.includeArchived));
  }

  async create(input: CreateProductInput): Promise<Product> {
    const validated = validateWithSchema(CreateProductInputSchema, input, 'Invalid product');
    return createMasterEntity(this.database.products, validated.name, 'Product');
  }

  async updateName(id: string, name: string): Promise<Product> {
    const validated = validateWithSchema(CreateProductInputSchema, { name }, 'Invalid product name');
    return updateMasterEntityName(this.database.products, id, validated.name, 'Product');
  }

  async archive(id: string): Promise<Product> {
    return archiveMasterEntity(this.database.products, id, 'Product');
  }
}
