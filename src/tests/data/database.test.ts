import { afterEach, describe, expect, it } from 'vitest';
import { CURRENT_DB_VERSION, WyparDatabase } from '../../data';

describe('WyparDatabase (IndexedDB)', () => {
  const createdDbs: WyparDatabase[] = [];

  afterEach(async () => {
    for (const database of createdDbs) {
      database.close();
      await database.delete();
    }
    createdDbs.length = 0;
  });

  it('creates, opens, closes, and reopens with version 1 and zero seeded records', async () => {
    const dbName = `wypar_test_${String(Date.now())}_${Math.random().toString(36).slice(2)}`;
    const database = new WyparDatabase(dbName);
    createdDbs.push(database);

    await database.open();
    expect(database.isOpen()).toBe(true);
    expect(database.verno).toBe(CURRENT_DB_VERSION);

    const tableNames = database.tables.map((t) => t.name).sort();
    expect(tableNames).toEqual([
      'brokerageSettings',
      'parties',
      'pricePinboard',
      'products',
      'quantitySuggestions',
      'trades',
    ]);

    // Verify genuinely empty database (no seeded records)
    for (const table of database.tables) {
      expect(await table.count()).toBe(0);
    }

    database.close();
    expect(database.isOpen()).toBe(false);

    await database.open();
    expect(database.isOpen()).toBe(true);
    expect(database.verno).toBe(CURRENT_DB_VERSION);
  });
});
