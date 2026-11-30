import { afterEach, describe, expect, it } from 'vitest';
import { WyparDatabase } from '../../data';
import { createAppServices } from '../../services';
import { AppError } from '../../utils/validation/errors';

function createTestDb(): WyparDatabase {
  return new WyparDatabase(`wypar_master_test_${String(Date.now())}_${Math.random().toString(36).slice(2)}`);
}

describe('ProductService & PartyService', () => {
  const dbs: WyparDatabase[] = [];

  afterEach(async () => {
    for (const database of dbs) {
      database.close();
      await database.delete();
    }
    dbs.length = 0;
  });

  it('creates, searches, renames, and archives products without duplicate names', async () => {
    const database = createTestDb();
    dbs.push(database);
    const services = createAppServices(database);

    const p1 = await services.products.createProduct('  Basmati   Rice ');
    expect(p1.name).toBe('Basmati Rice');
    expect(p1.normalizedName).toBe('basmati rice');

    // Duplicate detection (case + whitespace insensitive)
    await expect(services.products.createProduct('basmati rice')).rejects.toThrow(AppError);

    const p2 = await services.products.createProduct('Wheat');
    const searchResults = await services.products.searchProducts('rice');
    expect(searchResults.map((p) => p.id)).toEqual([p1.id]);

    // Rename collision rejected
    await expect(services.products.renameProduct(p2.id, 'BASMATI RICE')).rejects.toThrow(AppError);

    const renamed = await services.products.renameProduct(p2.id, 'Durum Wheat');
    expect(renamed.name).toBe('Durum Wheat');

    await services.products.archiveProduct(p1.id);
    const active = await services.products.listProducts(false);
    expect(active.map((p) => p.id)).toEqual([p2.id]);

    const all = await services.products.listProducts(true);
    expect(all).toHaveLength(2);
  });

  it('creates, prevents duplicates, and archives parties without orphaning trades', async () => {
    const database = createTestDb();
    dbs.push(database);
    const services = createAppServices(database);

    const product = await services.products.createProduct('Sugar');
    const seller = await services.parties.createParty('Alpha Traders');
    const buyer = await services.parties.createParty('Beta Mart');

    await expect(services.parties.createParty('  alpha   traders ')).rejects.toThrow(AppError);

    const trade = await services.trades.createTrade({
      productId: product.id,
      sellerPartyId: seller.id,
      buyerPartyId: buyer.id,
      quantityValue: '10',
      quantityUnit: 'bags',
      rate: 200000,
      totalBill: 2000000,
      calculationMode: 'auto',
    });

    await services.parties.archiveParty(seller.id);
    const storedTrade = await services.trades.getTradeById(trade.id);
    expect(storedTrade?.sellerPartyId).toBe(seller.id);
  });
});
