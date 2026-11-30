import { afterEach, describe, expect, it } from 'vitest';
import { WyparDatabase } from '../../data';
import { createAppServices } from '../../services';
import { toLocalDateKey } from '../../utils/dates/dateUtils';
import { AppError } from '../../utils/validation/errors';

describe('ExportService (PDF & Excel)', () => {
  const dbs: WyparDatabase[] = [];

  afterEach(async () => {
    for (const database of dbs) {
      database.close();
      await database.delete();
    }
    dbs.length = 0;
  });

  it('filters parties by period, includes Seller & Buyer roles, toggles brokerage column, and builds PDF/Excel blobs', async () => {
    const database = new WyparDatabase(`wypar_export_${String(Date.now())}`);
    dbs.push(database);
    const services = createAppServices(database);

    const product = await services.products.createProduct('Cloves');
    const partyA = await services.parties.createParty('Party A');
    const partyB = await services.parties.createParty('Party B');
    const partyC = await services.parties.createParty('Party C');

    // Party A sells to Party B, and Party C sells to Party A
    await services.trades.createTrade({
      productId: product.id,
      sellerPartyId: partyA.id,
      buyerPartyId: partyB.id,
      quantityValue: '10',
      quantityUnit: 'kg',
      rate: 50000,
      totalBill: 500000,
      calculationMode: 'auto',
    });

    await services.trades.createTrade({
      productId: product.id,
      sellerPartyId: partyC.id,
      buyerPartyId: partyA.id,
      quantityValue: '5',
      quantityUnit: 'kg',
      rate: 40000,
      totalBill: 200000,
      calculationMode: 'auto',
    });

    const todayKey = toLocalDateKey(new Date());
    const monthPeriod = todayKey.slice(0, 7);
    const yearPeriod = todayKey.slice(0, 4);

    const monthlyParties = await services.exports.listPartiesInPeriod('monthly', monthPeriod);
    expect(monthlyParties).toHaveLength(3);

    const annualParties = await services.exports.listPartiesInPeriod('annual', yearPeriod);
    expect(annualParties).toHaveLength(3);

    // Report without brokerage
    const noBrokReport = await services.exports.buildReport('monthly', monthPeriod, partyA.id, false);
    expect(noBrokReport.rows).toHaveLength(2);
    expect(noBrokReport.totalBillRupees).toBe(7000);
    expect(noBrokReport.rows[0]?.brokerageRupees).toBeUndefined();
    expect(noBrokReport.totalBrokerageRupees).toBeUndefined();

    // Report with brokerage (0.75% of 7000 = 52.50)
    const withBrokReport = await services.exports.buildReport('monthly', monthPeriod, partyA.id, true);
    expect(withBrokReport.totalBrokerageRupees).toBe(52.5);
    expect(withBrokReport.rows[0]?.brokerageRupees).toBe(37.5);

    const pdfBlob = await services.exports.generatePdfBlob(withBrokReport);
    expect(pdfBlob.size).toBeGreaterThan(0);

    const excelBlob = await services.exports.generateExcelBlob(withBrokReport);
    expect(excelBlob.size).toBeGreaterThan(0);

    // Empty period must reject instead of generating misleading empty report
    await expect(
      services.exports.buildReport('monthly', '2020-01', partyA.id, false),
    ).rejects.toThrow(AppError);
  });
});
