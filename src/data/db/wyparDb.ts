import Dexie, { type Table } from 'dexie';
import type {
  BrokerageSettings,
  Party,
  PricePinboardEntry,
  Product,
  QuantitySuggestion,
  Trade,
} from '../../domain/models';
import { applySchemaVersions, WYPAR_DB_NAME } from '../migrations/schemaVersions';

/**
 * WYPAR IndexedDB database powered by Dexie.
 * Starts genuinely empty with zero seeded records.
 */
export class WyparDatabase extends Dexie {
  products!: Table<Product, string>;
  parties!: Table<Party, string>;
  trades!: Table<Trade, string>;
  brokerageSettings!: Table<BrokerageSettings, string>;
  pricePinboard!: Table<PricePinboardEntry, string>;
  quantitySuggestions!: Table<QuantitySuggestion, string>;

  constructor(dbName: string = WYPAR_DB_NAME) {
    super(dbName);
    applySchemaVersions(this);
  }
}

export const db = new WyparDatabase();
