import { afterEach, describe, expect, it } from 'vitest';
import { WyparDatabase } from '../../data';
import { createAppServices } from '../../services';
import { AppError } from '../../utils/validation/errors';

function createTestDb(prefix: string): WyparDatabase {
  return new WyparDatabase(`${prefix}_${String(Date.now())}_${Math.random().toString(36).slice(2)}`);
}

describe('BackupService', () => {
  const dbs: WyparDatabase[] = [];

  afterEach(async () => {
    for (const database of dbs) {
      database.close();
      await database.delete();
    }
    dbs.length = 0;
  });

  it('exports all data and restores cleanly into an empty database', async () => {
    const sourceDb = createTestDb('wypar_src');
    const targetDb = createTestDb('wypar_tgt');
    dbs.push(sourceDb, targetDb);

    const src = createAppServices(sourceDb);
    const tgt = createAppServices(targetDb);

    const product = await src.products.createProduct('Cumin');
    const seller = await src.parties.createParty('Seller A');
    const buyer = await src.parties.createParty('Buyer B');
    await src.brokerage.updateDefaultRate(1.0);
    await src.pinboard.setProductPrice(product.id, 30000);
    const trade = await src.trades.createTrade({
      productId: product.id,
      sellerPartyId: seller.id,
      buyerPartyId: buyer.id,
      quantityValue: '40',
      quantityUnit: 'kg',
      rate: 25000,
      totalBill: 1000000,
      calculationMode: 'auto',
    });
    await src.brokerage.applySnapshotToTrade(trade.id);

    const backupJson = await src.backup.exportBackupJson();
    await tgt.backup.restoreBackup(backupJson);

    expect(await tgt.products.listProducts(true)).toHaveLength(1);
    expect(await tgt.parties.listParties(true)).toHaveLength(2);
    expect(await tgt.trades.listTrades()).toHaveLength(1);
    expect((await tgt.brokerage.getSettings()).defaultRatePercent).toBe(1.0);
    expect(await tgt.pinboard.listPinboard()).toHaveLength(1);
    expect(await tgt.trades.listQuantitySuggestions()).toHaveLength(1);
  });

  it('rejects invalid or broken backups without damaging current data', async () => {
    const database = createTestDb('wypar_safe');
    dbs.push(database);
    const services = createAppServices(database);

    const existing = await services.products.createProduct('Existing Product');

    // Malformed JSON
    await expect(services.backup.restoreBackup('{bad json')).rejects.toThrow(AppError);

    // Invalid schema
    await expect(services.backup.restoreBackup(JSON.stringify({ app: 'OTHER' }))).rejects.toThrow(
      AppError,
    );

    // Existing data must remain untouched
    const products = await services.products.listProducts();
    expect(products.map((p) => p.id)).toEqual([existing.id]);

    // Clear all data
    await services.backup.clearAllData();
    expect(await services.products.listProducts(true)).toHaveLength(0);
  });
});
