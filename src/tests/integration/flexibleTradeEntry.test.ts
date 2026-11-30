import { afterEach, describe, expect, it } from 'vitest';
import { WyparDatabase } from '../../data';
import { createAppServices } from '../../services';

describe('Flexible Trade Entry — All 10 Scenarios', () => {
  const dbs: WyparDatabase[] = [];

  afterEach(async () => {
    for (const database of dbs) {
      database.close();
      await database.delete();
    }
    dbs.length = 0;
  });

  it('supports all 10 partial, same-party, and complete trade entry scenarios plus edit/delete', async () => {
    const database = new WyparDatabase(`wypar_flex_${String(Date.now())}`);
    dbs.push(database);
    const services = createAppServices(database);

    const prod = await services.products.createProduct('Soyabean');
    const partyA = await services.parties.createParty('Party Alpha');
    const partyB = await services.parties.createParty('Party Beta');

    // 1. Product name only
    const t1 = await services.trades.createTrade({ productId: prod.id, calculationMode: 'manual' });
    expect(t1.productId).toBe(prod.id);
    expect(t1.totalBill).toBeNull();

    // 2. Party name only
    const t2 = await services.trades.createTrade({
      sellerPartyId: partyA.id,
      calculationMode: 'manual',
    });
    expect(t2.sellerPartyId).toBe(partyA.id);

    // 3. Amount only
    const t3 = await services.trades.createTrade({ totalBill: 500000, calculationMode: 'manual' });
    expect(t3.totalBill).toBe(500000);

    // 4. Bill number only
    const t4 = await services.trades.createTrade({
      billNumber: 'INV-2026-09',
      calculationMode: 'manual',
    });
    expect(t4.billNumber).toBe('INV-2026-09');

    // 5. Notes only
    const t5 = await services.trades.createTrade({
      note: 'Advance cash memo',
      calculationMode: 'manual',
    });
    expect(t5.note).toBe('Advance cash memo');

    // 6. Seller and buyer only
    const t6 = await services.trades.createTrade({
      sellerPartyId: partyA.id,
      buyerPartyId: partyB.id,
      calculationMode: 'manual',
    });
    expect(t6.sellerPartyId).toBe(partyA.id);
    expect(t6.buyerPartyId).toBe(partyB.id);

    // 7. Quantity and rate only
    const t7 = await services.trades.createTrade({
      quantityValue: '12',
      quantityUnit: 'Qtl',
      rate: 450000,
      calculationMode: 'manual',
    });
    expect(t7.quantityDisplay).toBe('12 Qtl');
    expect(t7.rate).toBe(450000);

    // 8. Completely filled trade
    const t8 = await services.trades.createTrade({
      productId: prod.id,
      sellerPartyId: partyA.id,
      buyerPartyId: partyB.id,
      quantityValue: '10',
      quantityUnit: 'Qtl',
      rate: 480000,
      totalBill: 4800000,
      billNumber: 'B-88',
      note: 'Full truckload',
      calculationMode: 'auto',
    });
    expect(t8.totalBill).toBe(4800000);
    expect(t8.billNumber).toBe('B-88');

    // 9. Seller and buyer being the same party
    const t9 = await services.trades.createTrade({
      productId: prod.id,
      sellerPartyId: partyA.id,
      buyerPartyId: partyA.id,
      totalBill: 100000,
      calculationMode: 'manual',
    });
    expect(t9.sellerPartyId).toBe(partyA.id);
    expect(t9.buyerPartyId).toBe(partyA.id);

    // 10. Editing and deleting partially completed trades
    const updated = await services.trades.updateTrade(t1.id, {
      productId: prod.id,
      billNumber: 'B-UPDATED',
      totalBill: 250000,
      calculationMode: 'manual',
    });
    expect(updated.billNumber).toBe('B-UPDATED');
    expect(updated.totalBill).toBe(250000);

    await services.trades.deleteTrade(t5.id);
    expect(await services.trades.getTradeById(t5.id)).toBeNull();
    expect(await services.trades.listTrades()).toHaveLength(8);
  });
});
