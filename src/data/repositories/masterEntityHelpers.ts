import type { Table } from 'dexie';
import { generateId } from '../../utils/id';
import { nowIsoString } from '../../utils/dates/dateUtils';
import { cleanDisplayName, normalizeName } from '../../utils/normalization/normalize';
import { AppError } from '../../utils/validation/errors';

export interface MasterEntity {
  id: string;
  name: string;
  normalizedName: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

/**
 * Shared CRUD + duplicate-detection operations for master records (Product, Party).
 */
export async function listMasterEntities<T extends MasterEntity>(
  table: Table<T, string>,
  includeArchived: boolean,
): Promise<T[]> {
  const all = await table.orderBy('name').toArray();
  return includeArchived ? all : all.filter((item) => item.archivedAt === null);
}

export async function createMasterEntity<T extends MasterEntity>(
  table: Table<T, string>,
  rawName: string,
  entityLabel: string,
): Promise<T> {
  const name = cleanDisplayName(rawName);
  if (!name) {
    throw new AppError('VALIDATION_ERROR', `${entityLabel} name is required.`);
  }
  const normalizedName = normalizeName(name);
  const existing = await table.where('normalizedName').equals(normalizedName).first();
  if (existing) {
    throw new AppError(
      'DUPLICATE_ENTITY',
      `${entityLabel} "${existing.name}" already exists.`,
    );
  }

  const now = nowIsoString();
  const record = {
    id: generateId(),
    name,
    normalizedName,
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
  } as T;

  await table.add(record);
  return record;
}

export async function updateMasterEntityName<T extends MasterEntity>(
  table: Table<T, string>,
  id: string,
  rawName: string,
  entityLabel: string,
): Promise<T> {
  const existing = await table.get(id);
  if (!existing) {
    throw new AppError('NOT_FOUND', `${entityLabel} not found.`);
  }

  const name = cleanDisplayName(rawName);
  if (!name) {
    throw new AppError('VALIDATION_ERROR', `${entityLabel} name is required.`);
  }

  const normalizedName = normalizeName(name);
  const collision = await table.where('normalizedName').equals(normalizedName).first();
  if (collision && collision.id !== id) {
    throw new AppError(
      'DUPLICATE_ENTITY',
      `${entityLabel} "${collision.name}" already exists.`,
    );
  }

  const updated: T = {
    ...existing,
    name,
    normalizedName,
    updatedAt: nowIsoString(),
  };

  await table.put(updated);
  return updated;
}

export async function archiveMasterEntity<T extends MasterEntity>(
  table: Table<T, string>,
  id: string,
  entityLabel: string,
): Promise<T> {
  const existing = await table.get(id);
  if (!existing) {
    throw new AppError('NOT_FOUND', `${entityLabel} not found.`);
  }
  if (existing.archivedAt !== null) {
    return existing;
  }

  const now = nowIsoString();
  const archived: T = {
    ...existing,
    archivedAt: now,
    updatedAt: now,
  };

  await table.put(archived);
  return archived;
}
