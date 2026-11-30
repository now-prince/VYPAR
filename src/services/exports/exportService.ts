import type {
  BrokerageSettingsRepository,
  PartyRepository,
  ProductRepository,
  TradeRepository,
} from '../../data';
import { calculateBrokeragePaise } from '../../domain/calculations/tradeCalculation';
import type { Party, Trade } from '../../domain/models';
import { formatShortDate, nowIsoString } from '../../utils/dates/dateUtils';
import { paiseToRupees } from '../../utils/money/money';
import { AppError } from '../../utils/validation/errors';

export type ExportPeriodMode = 'monthly' | 'annual';
export type ExportFileFormat = 'pdf' | 'excel';

export interface ExportRow {
  serial: number;
  date: string;
  seller: string;
  buyer: string;
  product: string;
  quantity: string;
  unit: string;
  rateRupees: number;
  totalBillRupees: number;
  brokerageRupees?: number;
}

export interface ExportReportData {
  title: string;
  partyName: string;
  periodLabel: string;
  generatedDate: string;
  includeBrokerage: boolean;
  rows: ExportRow[];
  totalBillRupees: number;
  totalBrokerageRupees?: number;
}

function getDateRangeForPeriod(
  mode: ExportPeriodMode,
  period: string,
): { fromDateKey: string; toDateKey: string; periodLabel: string } {
  if (mode === 'monthly') {
    if (!/^\d{4}-\d{2}$/.test(period)) {
      throw new AppError('VALIDATION_ERROR', 'Monthly period must be YYYY-MM.');
    }
    return {
      fromDateKey: `${period}-01`,
      toDateKey: `${period}-31`,
      periodLabel: period,
    };
  }
  if (!/^\d{4}$/.test(period)) {
    throw new AppError('VALIDATION_ERROR', 'Annual period must be YYYY.');
  }
  return {
    fromDateKey: `${period}-01-01`,
    toDateKey: `${period}-12-31`,
    periodLabel: period,
  };
}

export class ExportService {
  constructor(
    private readonly tradeRepo: TradeRepository,
    private readonly productRepo: ProductRepository,
    private readonly partyRepo: PartyRepository,
    private readonly brokerageRepo: BrokerageSettingsRepository,
  ) {}

  async listPartiesInPeriod(mode: ExportPeriodMode, period: string): Promise<Party[]> {
    const { fromDateKey, toDateKey } = getDateRangeForPeriod(mode, period);
    const trades = await this.tradeRepo.list({ fromDateKey, toDateKey });
    const activePartyIds = new Set<string>();
    for (const trade of trades) {
      if (trade.sellerPartyId) activePartyIds.add(trade.sellerPartyId);
      if (trade.buyerPartyId) activePartyIds.add(trade.buyerPartyId);
    }
    const allParties = await this.partyRepo.listAll({ includeArchived: true });
    return allParties.filter((party) => activePartyIds.has(party.id));
  }

  async buildReport(
    mode: ExportPeriodMode,
    period: string,
    partyId: string,
    includeBrokerage: boolean,
  ): Promise<ExportReportData> {
    const { fromDateKey, toDateKey, periodLabel } = getDateRangeForPeriod(mode, period);
    const [trades, products, parties, brokerageSettings] = await Promise.all([
      this.tradeRepo.list({ partyId, fromDateKey, toDateKey }),
      this.productRepo.listAll({ includeArchived: true }),
      this.partyRepo.listAll({ includeArchived: true }),
      this.brokerageRepo.get(),
    ]);

    const party = parties.find((p) => p.id === partyId);
    if (!party) {
      throw new AppError('NOT_FOUND', 'Selected party not found.');
    }

    if (trades.length === 0) {
      throw new AppError(
        'VALIDATION_ERROR',
        `No trades found for ${party.name} in ${periodLabel}.`,
      );
    }

    const productMap = new Map(products.map((p) => [p.id, p.name]));
    const partyMap = new Map(parties.map((p) => [p.id, p.name]));

    // Chronological order for report rows
    const chronological = [...trades].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    let totalBillPaise = 0;
    let totalBrokeragePaise = 0;

    const rows: ExportRow[] = chronological.map((trade: Trade, index: number) => {
      const billPaise = trade.totalBill ?? 0;
      totalBillPaise += billPaise;
      const baseRow: ExportRow = {
        serial: index + 1,
        date: trade.localDateKey,
        seller: trade.sellerPartyId ? (partyMap.get(trade.sellerPartyId) ?? '') : '',
        buyer: trade.buyerPartyId ? (partyMap.get(trade.buyerPartyId) ?? '') : '',
        product: trade.productId ? (productMap.get(trade.productId) ?? '') : '',
        quantity: trade.quantityValue ?? '',
        unit: trade.quantityUnit ?? '',
        rateRupees: trade.rate !== null ? paiseToRupees(trade.rate) : 0,
        totalBillRupees: paiseToRupees(billPaise),
      };

      if (includeBrokerage) {
        const brokeragePaise =
          trade.brokerageAmountSnapshot ??
          calculateBrokeragePaise(billPaise, brokerageSettings.defaultRatePercent);
        totalBrokeragePaise += brokeragePaise;
        baseRow.brokerageRupees = paiseToRupees(brokeragePaise);
      }

      return baseRow;
    });

    return {
      title: 'WYPAR Trade Report',
      partyName: party.name,
      periodLabel,
      generatedDate: formatShortDate(nowIsoString()),
      includeBrokerage,
      rows,
      totalBillRupees: paiseToRupees(totalBillPaise),
      ...(includeBrokerage ? { totalBrokerageRupees: paiseToRupees(totalBrokeragePaise) } : {}),
    };
  }

  async generatePdfBlob(report: ExportReportData): Promise<Blob> {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

    doc.setFontSize(16);
    doc.text(report.title, 40, 40);
    doc.setFontSize(10);
    doc.text(`Party: ${report.partyName}`, 40, 60);
    doc.text(`Period: ${report.periodLabel}`, 240, 60);
    doc.text(`Generated: ${report.generatedDate}`, 420, 60);

    const headers = [
      'S.No',
      'Date',
      'Seller',
      'Buyer',
      'Product',
      'Quantity',
      'Unit',
      'Rate (Rs)',
      'Total Bill (Rs)',
      ...(report.includeBrokerage ? ['Brokerage (Rs)'] : []),
    ];

    const body = report.rows.map((row) => [
      String(row.serial),
      row.date,
      row.seller,
      row.buyer,
      row.product,
      row.quantity,
      row.unit,
      row.rateRupees.toFixed(2),
      row.totalBillRupees.toFixed(2),
      ...(report.includeBrokerage ? [(row.brokerageRupees ?? 0).toFixed(2)] : []),
    ]);

    const totalsRow = [
      '',
      '',
      '',
      '',
      'TOTAL',
      '',
      '',
      '',
      report.totalBillRupees.toFixed(2),
      ...(report.includeBrokerage ? [(report.totalBrokerageRupees ?? 0).toFixed(2)] : []),
    ];

    autoTable(doc, {
      startY: 76,
      head: [headers],
      body: [...body, totalsRow],
      showHead: 'everyPage',
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [28, 17, 12], textColor: [246, 241, 235] },
      didParseCell: (data) => {
        if (data.row.index === body.length) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [242, 213, 179];
        }
      },
    });

    return doc.output('blob');
  }

  async generateExcelBlob(report: ExportReportData): Promise<Blob> {
    const { default: ExcelJS } = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Trade Report', {
      views: [{ state: 'frozen', ySplit: 5 }],
    });

    sheet.addRow([report.title]);
    sheet.addRow([`Party: ${report.partyName}`, `Period: ${report.periodLabel}`, `Generated: ${report.generatedDate}`]);
    sheet.addRow([]);
    sheet.addRow([]);

    const headers = [
      'S.No',
      'Date',
      'Seller',
      'Buyer',
      'Product',
      'Quantity',
      'Unit',
      'Rate (₹)',
      'Total bill (₹)',
      ...(report.includeBrokerage ? ['Brokerage (₹)'] : []),
    ];

    const headerRow = sheet.addRow(headers);
    headerRow.font = { bold: true, color: { argb: 'FFF6F1EB' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1C110C' },
    };

    for (const row of report.rows) {
      const values: (string | number)[] = [
        row.serial,
        row.date,
        row.seller,
        row.buyer,
        row.product,
        row.quantity,
        row.unit,
        row.rateRupees,
        row.totalBillRupees,
      ];
      if (report.includeBrokerage) {
        values.push(row.brokerageRupees ?? 0);
      }
      sheet.addRow(values);
    }

    const totalValues: (string | number)[] = [
      '',
      '',
      '',
      '',
      'TOTAL',
      '',
      '',
      '',
      report.totalBillRupees,
    ];
    if (report.includeBrokerage) {
      totalValues.push(report.totalBrokerageRupees ?? 0);
    }
    const totalRow = sheet.addRow(totalValues);
    totalRow.font = { bold: true };

    const widths = [8, 13, 20, 20, 20, 12, 10, 14, 16, ...(report.includeBrokerage ? [16] : [])];
    widths.forEach((w, idx) => {
      sheet.getColumn(idx + 1).width = w;
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  }
}
