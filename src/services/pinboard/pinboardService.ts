import type { PricePinboardRepository } from '../../data';
import type { PricePinboardEntry } from '../../domain/models';

export class PinboardService {
  constructor(private readonly pinboardRepo: PricePinboardRepository) {}

  async listPinboard(): Promise<PricePinboardEntry[]> {
    return this.pinboardRepo.listAll();
  }

  async setProductPrice(productId: string, pricePaise: number): Promise<PricePinboardEntry> {
    return this.pinboardRepo.upsertByProductId(productId, pricePaise);
  }

  async removeProductPrice(productId: string): Promise<void> {
    await this.pinboardRepo.removeByProductId(productId);
  }
}
