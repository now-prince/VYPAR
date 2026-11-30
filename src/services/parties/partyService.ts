import type { PartyRepository } from '../../data';
import type { Party } from '../../domain/models';
import { normalizeName } from '../../utils/normalization/normalize';

export class PartyService {
  constructor(private readonly partyRepo: PartyRepository) {}

  async listParties(includeArchived = false): Promise<Party[]> {
    return this.partyRepo.listAll({ includeArchived });
  }

  async searchParties(query: string, includeArchived = false): Promise<Party[]> {
    const all = await this.listParties(includeArchived);
    const normalizedQuery = normalizeName(query);
    if (!normalizedQuery) return all;
    return all.filter((p) => p.normalizedName.includes(normalizedQuery));
  }

  async getById(id: string): Promise<Party | null> {
    return this.partyRepo.getById(id);
  }

  async createParty(name: string): Promise<Party> {
    return this.partyRepo.create({ name });
  }

  async renameParty(id: string, name: string): Promise<Party> {
    return this.partyRepo.updateName(id, name);
  }

  async archiveParty(id: string): Promise<Party> {
    return this.partyRepo.archive(id);
  }
}
