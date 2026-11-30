import ExcelJS from 'exceljs';
import { afterEach, describe, expect, it } from 'vitest';
import { WyparDatabase } from '../../data';
import { createAppServices } from '../../services';
import { ALL_PARTIES_ID } from '../../services/exports/exportService';
import { toLocalDateKey } from '../../utils/dates/dateUtils';
import { AppError } from '../../utils/validation/errors';

async function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer());
  }
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(reader.result);
      } else {
        reject(new Error('Expected ArrayBuffer from FileReader'));
      }
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error('FileReader error'));
    };
    reader.readAsArrayBuffer(blob);
  });
  return new Uint8Array(buffer);
}

describe('ExportService (PDF & Excel)', () => {
  const dbs: WyparDatabase[] = [];

  afterEach(async () => {
    for (const database of dbs) {
      database.close();
      await database.delete();
    }
    dbs.length = 0;
  });

  it('supports single & all-party exports, monthly & yearly periods, newest-first order, incomplete trades, and valid PDF/Excel output', async () => {
    const database = new WyparDatabase(`wypar_export_${String(Date.now())}`);
    dbs.push(database);
    const services = createAppServices(database);

    const product = await services.products.createProduct('Cloves');
    const partyA = await services.parties.createParty('Party A');
    const partyB = await services.parties.createParty('Party B');
    const partyC = await services.parties.createParty('Party C');

    // Trade 1 (older): Party A sells to Party B
    await services.trades.createTrade({
      productId: product.id,
      sellerPartyId: partyA.id,
      buyerPartyId: partyB.id,
      quantityValue: '10',
      quantityUnit: 'kg',
      rate: 50000,
      totalBill: 500000, // ₹5,000.00
      calculationMode: 'auto',
    });

    // Small delay to ensure distinct createdAt timestamps for newest-first check
    await new Promise((resolve) => setTimeout(resolve, 10));

    // Trade 2 (middle): Party C sells to Party A
    await services.trades.createTrade({
      productId: product.id,
      sellerPartyId: partyC.id,
      buyerPartyId: partyA.id,
      quantityValue: '5',
      quantityUnit: 'kg',
      rate: 40000,
      totalBill: 200000, // ₹2,000.00
      calculationMode: 'auto',
    });

    await new Promise((resolve) => setTimeout(resolve, 10));

    // Trade 3 (newest, incomplete): Party B with missing totalBill & buyer
    await services.trades.createTrade({
      productId: product.id,
      sellerPartyId: partyB.id,
      quantityValue: '3',
      quantityUnit: 'kg',
      calculationMode: 'manual',
    });

    const todayKey = toLocalDateKey(new Date());
    const monthPeriod = todayKey.slice(0, 7);
    const yearPeriod = todayKey.slice(0, 4);

    expect(await services.exports.hasTradesInPeriod('monthly', monthPeriod)).toBe(true);
    expect(await services.exports.hasTradesInPeriod('annual', yearPeriod)).toBe(true);
    expect(await services.exports.hasTradesInPeriod('monthly', '2020-01')).toBe(false);

    const monthlyParties = await services.exports.listPartiesInPeriod('monthly', monthPeriod);
    expect(monthlyParties).toHaveLength(3);

    const annualParties = await services.exports.listPartiesInPeriod('annual', yearPeriod);
    expect(annualParties).toHaveLength(3);

    // Single-party report without brokerage (newest first: Party C -> Party A first, then Party A -> Party B)
    const noBrokReport = await services.exports.buildReport('monthly', monthPeriod, partyA.id, false);
    expect(noBrokReport.rows).toHaveLength(2);
    expect(noBrokReport.rows[0]?.fromParty).toBe('Party C');
    expect(noBrokReport.rows[0]?.toParty).toBe('Party A');
    expect(noBrokReport.rows[0]?.totalBillRupees).toBe(2000);
    expect(noBrokReport.rows[1]?.fromParty).toBe('Party A');
    expect(noBrokReport.rows[1]?.toParty).toBe('Party B');
    expect(noBrokReport.rows[1]?.totalBillRupees).toBe(5000);
    expect(noBrokReport.totalBillRupees).toBe(7000);
    expect(noBrokReport.rows[0]?.brokerageRupees).toBeUndefined();
    expect(noBrokReport.totalBrokerageRupees).toBeUndefined();

    // Yearly all-party report with brokerage & incomplete trade handled cleanly
    const allAnnualWithBrok = await services.exports.buildReport(
      'annual',
      yearPeriod,
      ALL_PARTIES_ID,
      true,
    );
    expect(allAnnualWithBrok.partyName).toBe('All Parties');
    expect(allAnnualWithBrok.rows).toHaveLength(3);
    expect(allAnnualWithBrok.rows[0]?.serial).toBe(1);
    expect(allAnnualWithBrok.rows[0]?.fromParty).toBe('Party B');
    expect(allAnnualWithBrok.rows[0]?.toParty).toBe('');
    expect(allAnnualWithBrok.rows[0]?.totalBillRupees).toBeNull();
    expect(allAnnualWithBrok.rows[0]?.brokerageRupees).toBeNull();
    expect(allAnnualWithBrok.totalBillRupees).toBe(7000);
    expect(allAnnualWithBrok.totalBrokerageRupees).toBe(52.5);

    // Verify real Excel (.xlsx) workbook contents without and with brokerage
    const excelNoBrokBlob = await services.exports.generateExcelBlob(noBrokReport);
    const wb1 = new ExcelJS.Workbook();
    await wb1.xlsx.load((await blobToUint8Array(excelNoBrokBlob)) as unknown as ArrayBuffer);
    const ws1 = wb1.getWorksheet('Trade Report');
    expect(ws1).toBeDefined();
    expect(ws1?.getRow(5).values).toEqual([
      undefined,
      'Serial Number',
      'Date',
      'From Party',
      'To Party',
      'Product',
      'Quantity',
      'Rate',
      'Total Amount',
    ]);
    expect(ws1?.getRow(8).getCell(8).value).toBe(7000);
    expect(ws1?.getRow(8).getCell(8).numFmt).toContain('₹');

    const excelWithBrokBlob = await services.exports.generateExcelBlob(allAnnualWithBrok);
    const wb2 = new ExcelJS.Workbook();
    await wb2.xlsx.load((await blobToUint8Array(excelWithBrokBlob)) as unknown as ArrayBuffer);
    const ws2 = wb2.getWorksheet('Trade Report');
    expect(ws2?.getRow(5).getCell(9).value).toBe('Brokerage');
    expect(ws2?.getRow(6).getCell(9).value).toBeNull();
    expect(ws2?.getRow(9).getCell(8).value).toBe(7000);
    expect(ws2?.getRow(9).getCell(9).value).toBe(52.5);

    // Verify genuine PDF binary with embedded DejaVuSans font & ₹ Unicode mapping
    const pdfBlob = await services.exports.generatePdfBlob(allAnnualWithBrok);
    const pdfBytes = await blobToUint8Array(pdfBlob);
    const pdfText = new TextDecoder('latin1').decode(pdfBytes);
    expect(pdfText.startsWith('%PDF-')).toBe(true);
    expect(pdfText).toContain('DejaVuSans');
    expect(pdfText).toContain('20B9');

    // Empty period must reject instead of generating misleading empty report
    await expect(
      services.exports.buildReport('monthly', '2020-01', partyA.id, false),
    ).rejects.toThrow(AppError);
  });

  it('paginates multi-page PDF exports cleanly with Page X of Y numbering', async () => {
    const database = new WyparDatabase(`wypar_export_multipage_${String(Date.now())}`);
    dbs.push(database);
    const services = createAppServices(database);

    const product = await services.products.createProduct('Black Pepper');
    const seller = await services.parties.createParty('Seller Multi');
    const buyer = await services.parties.createParty('Buyer Multi');

    for (let i = 0; i < 35; i++) {
      await services.trades.createTrade({
        productId: product.id,
        sellerPartyId: seller.id,
        buyerPartyId: buyer.id,
        quantityValue: String(i + 1),
        quantityUnit: 'kg',
        rate: 50000,
        totalBill: 50000 * (i + 1),
        calculationMode: 'auto',
      });
    }

    const todayKey = toLocalDateKey(new Date());
    const report = await services.exports.buildReport(
      'monthly',
      todayKey.slice(0, 7),
      ALL_PARTIES_ID,
      true,
    );
    expect(report.rows).toHaveLength(35);

    const pdfBlob = await services.exports.generatePdfBlob(report);
    const pdfBytes = await blobToUint8Array(pdfBlob);
    const pdfText = new TextDecoder('latin1').decode(pdfBytes);
    const pageMatches = pdfText.match(/\/Type\s*\/Page(?!s)\b/g) ?? [];
    expect(pageMatches.length).toBeGreaterThanOrEqual(2);
    expect(pdfText).not.toContain('total_pages_count_string');
  });
});
