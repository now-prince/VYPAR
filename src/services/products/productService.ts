import type { ProductRepository } from '../../data';
import type { Product } from '../../domain/models';
import { normalizeName } from '../../utils/normalization/normalize';

export class ProductService {
  constructor(private readonly productRepo: ProductRepository) {}

  async listProducts(includeArchived = false): Promise<Product[]> {
    return this.productRepo.listAll({ includeArchived });
  }

  async searchProducts(query: string, includeArchived = false): Promise<Product[]> {
    const all = await this.listProducts(includeArchived);
    const normalizedQuery = normalizeName(query);
    if (!normalizedQuery) return all;
    return all.filter((p) => p.normalizedName.includes(normalizedQuery));
  }

  async getById(id: string): Promise<Product | null> {
    return this.productRepo.getById(id);
  }

  async createProduct(name: string): Promise<Product> {
    return this.productRepo.create({ name });
  }

  async renameProduct(id: string, name: string): Promise<Product> {
    return this.productRepo.updateName(id, name);
  }

  async archiveProduct(id: string): Promise<Product> {
    return this.productRepo.archive(id);
  }
}
