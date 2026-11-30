import { CreatePartyInputSchema, type CreatePartyInput, type Party } from '../../domain/models';
import { validateWithSchema } from '../../utils/validation/validate';
import { db, type WyparDatabase } from '../db/wyparDb';
import type { PartyRepository } from './interfaces';
import {
  archiveMasterEntity,
  createMasterEntity,
  listMasterEntities,
  updateMasterEntityName,
} from './masterEntityHelpers';

export class DexiePartyRepository implements PartyRepository {
  constructor(private readonly database: WyparDatabase = db) {}

  async getById(id: string): Promise<Party | null> {
    return (await this.database.parties.get(id)) ?? null;
  }

  async getByNormalizedName(normalizedName: string): Promise<Party | null> {
    return (
      (await this.database.parties.where('normalizedName').equals(normalizedName).first()) ?? null
    );
  }

  async listAll(options?: { includeArchived?: boolean }): Promise<Party[]> {
    return listMasterEntities(this.database.parties, Boolean(options?.includeArchived));
  }

  async create(input: CreatePartyInput): Promise<Party> {
    const validated = validateWithSchema(CreatePartyInputSchema, input, 'Invalid party');
    return createMasterEntity(this.database.parties, validated.name, 'Party');
  }

  async updateName(id: string, name: string): Promise<Party> {
    const validated = validateWithSchema(CreatePartyInputSchema, { name }, 'Invalid party name');
    return updateMasterEntityName(this.database.parties, id, validated.name, 'Party');
  }

  async archive(id: string): Promise<Party> {
    return archiveMasterEntity(this.database.parties, id, 'Party');
  }
}
