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
export const ALL_PARTIES_ID = 'ALL';

export interface ExportRow {
  serial: number;
  date: string;
  fromParty: string;
  toParty: string;
  product: string;
  quantity: string;
  rateRupees: number | null;
  totalBillRupees: number | null;
  brokerageRupees?: number | null;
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

const inrNumberFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatInrAmount(rupees: number | null): string {
  if (rupees === null) return '—';
  return `₹${inrNumberFormatter.format(rupees)}`;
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

  async hasTradesInPeriod(mode: ExportPeriodMode, period: string): Promise<boolean> {
    try {
      const { fromDateKey, toDateKey } = getDateRangeForPeriod(mode, period);
      const trades = await this.tradeRepo.list({ fromDateKey, toDateKey });
      return trades.length > 0;
    } catch {
      return false;
    }
  }

  async buildReport(
    mode: ExportPeriodMode,
    period: string,
    partyId: string,
    includeBrokerage: boolean,
  ): Promise<ExportReportData> {
    const { fromDateKey, toDateKey, periodLabel } = getDateRangeForPeriod(mode, period);
    const isAllParties = partyId === ALL_PARTIES_ID;

    const [trades, products, parties, brokerageSettings] = await Promise.all([
      this.tradeRepo.list({
        ...(isAllParties ? {} : { partyId }),
        fromDateKey,
        toDateKey,
      }),
      this.productRepo.listAll({ includeArchived: true }),
      this.partyRepo.listAll({ includeArchived: true }),
      this.brokerageRepo.get(),
    ]);

    let partyName = 'All Parties';
    if (!isAllParties) {
      const party = parties.find((p) => p.id === partyId);
      if (!party) {
        throw new AppError('NOT_FOUND', 'Selected party not found.');
      }
      partyName = party.name;
    }

    if (trades.length === 0) {
      throw new AppError(
        'VALIDATION_ERROR',
        `No trades found for ${partyName} in ${periodLabel}.`,
      );
    }

    const productMap = new Map(products.map((p) => [p.id, p.name]));
    const partyMap = new Map(parties.map((p) => [p.id, p.name]));

    // Newest first
    const ordered = [...trades].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    let totalBillPaise = 0;
    let totalBrokeragePaise = 0;

    const rows: ExportRow[] = ordered.map((trade: Trade, index: number) => {
      if (trade.totalBill !== null) {
        totalBillPaise += trade.totalBill;
      }

      const baseRow: ExportRow = {
        serial: index + 1,
        date: trade.localDateKey,
        fromParty: trade.sellerPartyId ? (partyMap.get(trade.sellerPartyId) ?? '') : '',
        toParty: trade.buyerPartyId ? (partyMap.get(trade.buyerPartyId) ?? '') : '',
        product: trade.productId ? (productMap.get(trade.productId) ?? '') : '',
        quantity: trade.quantityDisplay ?? '',
        rateRupees: trade.rate !== null ? paiseToRupees(trade.rate) : null,
        totalBillRupees: trade.totalBill !== null ? paiseToRupees(trade.totalBill) : null,
      };

      if (includeBrokerage) {
        let brokeragePaise: number | null = null;
        if (trade.totalBill !== null && trade.totalBill > 0) {
          brokeragePaise =
            trade.brokerageAmountSnapshot ??
            calculateBrokeragePaise(trade.totalBill, brokerageSettings.defaultRatePercent);
          totalBrokeragePaise += brokeragePaise;
        }
        baseRow.brokerageRupees = brokeragePaise !== null ? paiseToRupees(brokeragePaise) : null;
      }

      return baseRow;
    });

    return {
      title: 'VYPAR Trade Report',
      partyName,
      periodLabel,
      generatedDate: formatShortDate(nowIsoString()),
      includeBrokerage,
      rows,
      totalBillRupees: paiseToRupees(totalBillPaise),
      ...(includeBrokerage ? { totalBrokerageRupees: paiseToRupees(totalBrokeragePaise) } : {}),
    };
  }

  async generatePdfBlob(report: ExportReportData): Promise<Blob> {
    const [
      { jsPDF },
      { default: autoTable },
      { DEJAVU_SANS_REGULAR_BASE64, DEJAVU_SANS_BOLD_BASE64 },
    ] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
      import('./dejavuFonts'),
    ]);

    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    doc.addFileToVFS('DejaVuSans.ttf', DEJAVU_SANS_REGULAR_BASE64);
    doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
    doc.addFileToVFS('DejaVuSans-Bold.ttf', DEJAVU_SANS_BOLD_BASE64);
    doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');

    const activeFont = 'DejaVuSans';
    doc.setFont(activeFont, 'bold');
    doc.setFontSize(16);
    doc.setTextColor(28, 17, 12);
    doc.text(report.title, 40, 38);

    doc.setFont(activeFont, 'normal');
    doc.setFontSize(10);
    doc.setTextColor(99, 74, 56);
    doc.text(`Party: ${report.partyName}`, 40, 56);
    doc.text(`Period: ${report.periodLabel}`, 280, 56);
    doc.text(`Generated: ${report.generatedDate}`, 460, 56);

    const headers = [
      'S.No',
      'Date',
      'From Party',
      'To Party',
      'Product',
      'Quantity',
      'Rate',
      'Total Amount',
      ...(report.includeBrokerage ? ['Brokerage'] : []),
    ];

    const body = report.rows.map((row) => [
      String(row.serial),
      row.date,
      row.fromParty || '—',
      row.toParty || '—',
      row.product || '—',
      row.quantity || '—',
      formatInrAmount(row.rateRupees),
      formatInrAmount(row.totalBillRupees),
      ...(report.includeBrokerage ? [formatInrAmount(row.brokerageRupees ?? null)] : []),
    ]);

    const totalsRow = [
      '',
      '',
      '',
      '',
      'TOTAL',
      '',
      '',
      formatInrAmount(report.totalBillRupees),
      ...(report.includeBrokerage ? [formatInrAmount(report.totalBrokerageRupees ?? 0)] : []),
    ];

    const totalPagesPlaceholder = '{total_pages_count_string}';

    autoTable(doc, {
      startY: 72,
      margin: { left: 40, right: 40, bottom: 40 },
      head: [headers],
      body: [...body, totalsRow],
      showHead: 'everyPage',
      styles: {
        font: activeFont,
        fontSize: 8.5,
        cellPadding: 5,
        textColor: [28, 17, 12],
        lineColor: [223, 213, 199],
        lineWidth: 0.5,
      },
      headStyles: {
        font: activeFont,
        fontStyle: 'bold',
        fillColor: [28, 17, 12],
        textColor: [250, 245, 238],
      },
      alternateRowStyles: {
        fillColor: [250, 245, 238],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 34 },
        6: { halign: 'right' },
        7: { halign: 'right' },
        ...(report.includeBrokerage ? { 8: { halign: 'right' } } : {}),
      },
      didParseCell: (data) => {
        if (data.row.index === body.length) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [232, 221, 208];
        }
      },
      didDrawPage: (data) => {
        const pageSize = doc.internal.pageSize;
        const pageHeight = pageSize.getHeight();
        const pageWidth = pageSize.getWidth();
        doc.setFont(activeFont, 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(136, 113, 83);
        doc.text(
          `Page ${String(data.pageNumber)} of ${totalPagesPlaceholder}`,
          pageWidth - 40,
          pageHeight - 18,
          { align: 'right' },
        );
      },
    });

    if (typeof doc.putTotalPages === 'function') {
      doc.putTotalPages(totalPagesPlaceholder);
    }

    return doc.output('blob');
  }

  async generateExcelBlob(report: ExportReportData): Promise<Blob> {
    const { default: ExcelJS } = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'VYPAR';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Trade Report', {
      views: [{ state: 'frozen', ySplit: 5 }],
    });

    const titleRow = sheet.addRow([report.title]);
    titleRow.font = { bold: true, size: 14, color: { argb: 'FF1C110C' } };

    const metaRow = sheet.addRow([
      `Party: ${report.partyName}`,
      `Period: ${report.periodLabel}`,
      `Generated: ${report.generatedDate}`,
    ]);
    metaRow.font = { size: 10, color: { argb: 'FF634A38' } };

    sheet.addRow([]);
    sheet.addRow([]);

    const headers = [
      'Serial Number',
      'Date',
      'From Party',
      'To Party',
      'Product',
      'Quantity',
      'Rate',
      'Total Amount',
      ...(report.includeBrokerage ? ['Brokerage'] : []),
    ];

    const headerRow = sheet.addRow(headers);
    headerRow.font = { bold: true, color: { argb: 'FFFAF5EE' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1C110C' },
    };
    headerRow.alignment = { vertical: 'middle' };

    for (const row of report.rows) {
      const values: (string | number | null)[] = [
        row.serial,
        row.date,
        row.fromParty || '',
        row.toParty || '',
        row.product || '',
        row.quantity || '',
        row.rateRupees,
        row.totalBillRupees,
      ];
      if (report.includeBrokerage) {
        values.push(row.brokerageRupees ?? null);
      }
      const addedRow = sheet.addRow(values);
      addedRow.getCell(7).numFmt = '₹#,##0.00';
      addedRow.getCell(8).numFmt = '₹#,##0.00';
      if (report.includeBrokerage) {
        addedRow.getCell(9).numFmt = '₹#,##0.00';
      }
    }

    const totalValues: (string | number)[] = [
      '',
      '',
      '',
      '',
      'TOTAL',
      '',
      '',
      report.totalBillRupees,
    ];
    if (report.includeBrokerage) {
      totalValues.push(report.totalBrokerageRupees ?? 0);
    }
    const totalRow = sheet.addRow(totalValues);
    totalRow.font = { bold: true, color: { argb: 'FF1C110C' } };
    totalRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE8DDD0' },
    };
    totalRow.getCell(8).numFmt = '₹#,##0.00';
    if (report.includeBrokerage) {
      totalRow.getCell(9).numFmt = '₹#,##0.00';
    }

    const widths = [14, 13, 22, 22, 20, 14, 15, 17, ...(report.includeBrokerage ? [17] : [])];
    widths.forEach((w, idx) => {
      sheet.getColumn(idx + 1).width = w;
    });

    const buffer = await workbook.xlsx.writeBuffer();
    return new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  }
}
