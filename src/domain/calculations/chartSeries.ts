import { eachDayOfInterval, format, startOfMonth, subDays } from 'date-fns';
import type { Trade } from '../models';
import { toLocalDateKey } from '../../utils/dates/dateUtils';

export type ChartRangeMode = 'week' | 'month';

export interface ChartPoint {
  dateKey: string;
  label: string;
  totalPaise: number;
}

export interface ChartSeries {
  points: ChartPoint[];
  totalPaise: number;
  hasTrades: boolean;
}

/**
 * Aggregates actual saved trades into daily totals for the last 7 days (week)
 * or the current month up to today (month). Never generates dummy values.
 */
export function buildTradingChartSeries(
  trades: readonly Trade[],
  mode: ChartRangeMode,
  now: Date = new Date(),
): ChartSeries {
  const start = mode === 'week' ? subDays(now, 6) : startOfMonth(now);
  const days = eachDayOfInterval({ start, end: now });

  const totalsByDay = new Map<string, number>();
  for (const trade of trades) {
    if (trade.totalBill === null) continue;
    totalsByDay.set(
      trade.localDateKey,
      (totalsByDay.get(trade.localDateKey) ?? 0) + trade.totalBill,
    );
  }

  let totalPaise = 0;
  let hasTrades = false;
  const todayKey = toLocalDateKey(now);

  const points: ChartPoint[] = days.map((day) => {
    const dateKey = toLocalDateKey(day);
    const dayPaise = totalsByDay.get(dateKey) ?? 0;
    if (totalsByDay.has(dateKey)) {
      hasTrades = true;
    }
    totalPaise += dayPaise;
    const label = dateKey === todayKey ? 'Today' : format(day, 'd MMM');
    return { dateKey, label, totalPaise: dayPaise };
  });

  return { points, totalPaise, hasTrades };
}
