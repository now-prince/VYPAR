import { describe, expect, it } from 'vitest';
import { buildTradingChartSeries } from '../../domain/calculations/chartSeries';
import type { Trade } from '../../domain/models';

function makeTrade(localDateKey: string, totalBill: number): Trade {
  return {
    id: `${localDateKey}-${String(totalBill)}`,
    productId: 'p1',
    sellerPartyId: 's1',
    buyerPartyId: 'b1',
    quantityValue: '10',
    quantityUnit: 'kg',
    quantityDisplay: '10 kg',
    rate: totalBill / 10,
    totalBill,
    calculationMode: 'auto',
    billNumber: null,
    note: null,
    localDateKey,
    createdAt: `${localDateKey}T10:00:00.000Z`,
    updatedAt: `${localDateKey}T10:00:00.000Z`,
    brokerageRateSnapshot: null,
    brokerageAmountSnapshot: null,
  };
}

describe('buildTradingChartSeries', () => {
  const refNow = new Date(2026, 10, 30, 12, 0, 0); // 30 Nov 2026

  it('aggregates last 7 days in week mode from real trades', () => {
    const trades = [
      makeTrade('2026-11-30', 250000),
      makeTrade('2026-11-30', 150000),
      makeTrade('2026-11-26', 100000),
      makeTrade('2026-11-01', 999999), // outside 7-day window
    ];

    const series = buildTradingChartSeries(trades, 'week', refNow);
    expect(series.points).toHaveLength(7);
    expect(series.hasTrades).toBe(true);
    expect(series.totalPaise).toBe(500000);
    expect(series.points[6]?.label).toBe('Today');
    expect(series.points[6]?.totalPaise).toBe(400000);
  });

  it('aggregates current month up to today in month mode and handles empty trades', () => {
    const trades = [makeTrade('2026-11-01', 120000), makeTrade('2026-11-30', 80000)];
    const monthSeries = buildTradingChartSeries(trades, 'month', refNow);
    expect(monthSeries.points).toHaveLength(30);
    expect(monthSeries.totalPaise).toBe(200000);
    expect(monthSeries.hasTrades).toBe(true);

    const emptySeries = buildTradingChartSeries([], 'week', refNow);
    expect(emptySeries.hasTrades).toBe(false);
    expect(emptySeries.totalPaise).toBe(0);
  });
});
