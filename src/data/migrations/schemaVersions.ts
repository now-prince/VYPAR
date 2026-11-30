import type Dexie from 'dexie';

export const CURRENT_DB_VERSION = 1;
export const WYPAR_DB_NAME = 'wypar_db';

export interface SchemaMigration {
  version: number;
  description: string;
  stores: Record<string, string>;
}

/**
 * Declarative schema version registry for IndexedDB.
 * Add new versions sequentially; never mutate past released versions.
 */
export const SCHEMA_MIGRATIONS: readonly SchemaMigration[] = [
  {
    version: 1,
    description: 'Initial WYPAR schema: products, parties, trades, brokerageSettings, pricePinboard, quantitySuggestions',
    stores: {
      products: 'id, &normalizedName, name, createdAt, archivedAt',
      parties: 'id, &normalizedName, name, createdAt, archivedAt',
      trades: 'id, productId, sellerPartyId, buyerPartyId, localDateKey, createdAt',
      brokerageSettings: 'id',
      pricePinboard: 'id, &productId, updatedAt',
      quantitySuggestions: 'id, &normalizedKey, lastUsedAt, useCount',
    },
  },
];

/**
 * Applies all declared schema versions to a Dexie database instance.
 */
export function applySchemaVersions(db: Dexie): void {
  for (const migration of SCHEMA_MIGRATIONS) {
    db.version(migration.version).stores(migration.stores);
  }
}
