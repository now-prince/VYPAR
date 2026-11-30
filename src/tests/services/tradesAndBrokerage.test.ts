import { afterEach, describe, expect, it } from 'vitest';
import { WyparDatabase } from '../../data';
import { createAppServices } from '../../services';
import { AppError } from '../../utils/validation/errors';

function createTestDb(): WyparDatabase {
  return new WyparDatabase(`wypar_trade_test_${String(Date.now())}_${Math.random().toString(36).slice(2)}`);
}

describe('TradeService, BrokerageService, and PinboardService', () => {
  const dbs: WyparDatabase[] = [];

  afterEach(async () => {
    for (const database of dbs) {
      database.close();
      await database.delete();
    }
    dbs.length = 0;
  });

  it('persists trades across db reopen, keeps identical trades separate, and preserves createdAt on edit', async () => {
    const dbName = `wypar_persist_${String(Date.now())}_${Math.random().toString(36).slice(2)}`;
    const db1 = new WyparDatabase(dbName);
    dbs.push(db1);
    const services1 = createAppServices(db1);

    const product = await services1.products.createProduct('Turmeric');
    const seller = await services1.parties.createParty('Seller Co');
    const buyer = await services1.parties.createParty('Buyer Co');

    const input = {
      productId: product.id,
      sellerPartyId: seller.id,
      buyerPartyId: buyer.id,
      quantityValue: '25',
      quantityUnit: 'kg',
      rate: 10000,
      totalBill: 250000,
      calculationMode: 'auto' as const,
      note: 'First batch',
    };

    // Save two identical trades: must remain separate
    const t1 = await services1.trades.createTrade(input);
    const t2 = await services1.trades.createTrade(input);
    expect(t1.id).not.toBe(t2.id);

    // Quantity suggestion recorded and deduplicated
    const suggestions = await services1.trades.listQuantitySuggestions();
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0]?.useCount).toBe(2);

    // Edit trade: preserves createdAt & localDateKey, updates updatedAt
    const updated = await services1.trades.updateTrade(t1.id, {
      ...input,
      totalBill: 260000,
      calculationMode: 'manual',
    });
    expect(updated.createdAt).toBe(t1.createdAt);
    expect(updated.localDateKey).toBe(t1.localDateKey);

    // Simulate browser restart (close and reopen same db name)
    db1.close();
    const db2 = new WyparDatabase(dbName);
    dbs.push(db2);
    const services2 = createAppServices(db2);

    const tradesAfterReopen = await services2.trades.listTrades();
    expect(tradesAfterReopen).toHaveLength(2);

    await services2.trades.deleteTrade(t2.id);
    expect(await services2.trades.listTrades()).toHaveLength(1);
  });

  it('allows same-party trades and rejects completely empty trades or missing references', async () => {
    const database = createTestDb();
    dbs.push(database);
    const services = createAppServices(database);

    const product = await services.products.createProduct('Pepper');
    const party = await services.parties.createParty('Solo Party');

    // Same-party trade is allowed
    const samePartyTrade = await services.trades.createTrade({
      productId: product.id,
      sellerPartyId: party.id,
      buyerPartyId: party.id,
      quantityValue: '5',
      rate: 10000,
      totalBill: 50000,
      calculationMode: 'auto',
    });
    expect(samePartyTrade.sellerPartyId).toBe(party.id);
    expect(samePartyTrade.buyerPartyId).toBe(party.id);

    // Completely empty trade rejected
    await expect(
      services.trades.createTrade({
        calculationMode: 'manual',
      }),
    ).rejects.toThrow(AppError);

    const otherParty = await services.parties.createParty('Other Party');
    await expect(
      services.trades.createTrade({
        productId: 'non-existent',
        sellerPartyId: party.id,
        buyerPartyId: otherParty.id,
        quantityValue: '5',
        rate: 10000,
        totalBill: 50000,
        calculationMode: 'auto',
      }),
    ).rejects.toThrow(AppError);
  });

  it('auto-applies default brokerage, updates when rate or amount changes, skips incomplete trades, and preserves history', async () => {
    const database = createTestDb();
    dbs.push(database);
    const services = createAppServices(database);

    const settings = await services.brokerage.getSettings();
    expect(settings.defaultRatePercent).toBe(0.75);

    const product = await services.products.createProduct('Cardamom');
    const seller = await services.parties.createParty('Spice Farm');
    const buyer = await services.parties.createParty('Spice Hub');

    // Pinboard: one current price per product, independent of trades
    await services.pinboard.setProductPrice(product.id, 90000);
    await services.pinboard.setProductPrice(product.id, 95000);
    const pins = await services.pinboard.listPinboard();
    expect(pins).toHaveLength(1);
    expect(pins[0]?.price).toBe(95000);

    // Eligible trade automatically receives default 0.75% brokerage snapshot on creation
    // ₹1,00,000 (10,000,000 paise) * 0.75% = ₹750 (75,000 paise)
    const trade = await services.trades.createTrade({
      productId: product.id,
      sellerPartyId: seller.id,
      buyerPartyId: buyer.id,
      quantityValue: '10',
      rate: 1000000,
      totalBill: 10000000,
      calculationMode: 'manual',
    });
    expect(trade.rate).toBe(1000000); // Pinboard price never alters trade rate
    expect(trade.brokerageRateSnapshot).toBe(0.75);
    expect(trade.brokerageAmountSnapshot).toBe(75000);

    // Incomplete trade (null totalBill) must NOT have brokerage calculated
    const incompleteTrade = await services.trades.createTrade({
      productId: product.id,
      sellerPartyId: seller.id,
      quantityValue: '5',
      calculationMode: 'manual',
    });
    expect(incompleteTrade.brokerageRateSnapshot).toBeNull();
    expect(incompleteTrade.brokerageAmountSnapshot).toBeNull();
    await expect(services.brokerage.applySnapshotToTrade(incompleteTrade.id)).rejects.toThrow(
      AppError,
    );

    // Updating trade amount recalculates brokerage using the trade's rate (no duplicate accumulation)
    const editedTrade = await services.trades.updateTrade(trade.id, {
      productId: product.id,
      sellerPartyId: seller.id,
      buyerPartyId: buyer.id,
      quantityValue: '20',
      rate: 1000000,
      totalBill: 20000000,
      calculationMode: 'manual',
    });
    expect(editedTrade.brokerageRateSnapshot).toBe(0.75);
    expect(editedTrade.brokerageAmountSnapshot).toBe(150000);

    // Per-trade percentage override recalculates cleanly
    const overridden = await services.brokerage.applySnapshotToTrade(trade.id, 1.0);
    expect(overridden.brokerageRateSnapshot).toBe(1.0);
    expect(overridden.brokerageAmountSnapshot).toBe(200000);

    // Change default rate to 1.5%: historical snapshot must remain 1.0% / 200000 paise
    await services.brokerage.updateDefaultRate(1.5);
    const historical = await services.trades.getTradeById(trade.id);
    expect(historical?.brokerageRateSnapshot).toBe(1.0);
    expect(historical?.brokerageAmountSnapshot).toBe(200000);

    // Future eligible trades automatically use the updated 1.5% default rate
    const futureTrade = await services.trades.createTrade({
      productId: product.id,
      sellerPartyId: seller.id,
      buyerPartyId: buyer.id,
      quantityValue: '10',
      rate: 1000000,
      totalBill: 10000000,
      calculationMode: 'manual',
    });
    expect(futureTrade.brokerageRateSnapshot).toBe(1.5);
    expect(futureTrade.brokerageAmountSnapshot).toBe(150000);
  });
});
