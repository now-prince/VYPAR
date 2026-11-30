import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useServices } from '../../app/ServicesContext';
import { TradeRow } from '../../components/trade/TradeRow';
import type { Trade } from '../../domain/models';
import { useLookupMaps } from '../../hooks/useLookupMaps';
import { toLocalDateKey } from '../../utils/dates/dateUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function CalendarPage() {
  const services = useServices();
  const { productsById, partiesById } = useLookupMaps();

  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDateKey, setSelectedDateKey] = useState(() => toLocalDateKey(new Date()));
  const [monthTrades, setMonthTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  const fromDateKey = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
  const toDateKey = format(endOfMonth(currentMonth), 'yyyy-MM-dd');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const trades = await services.trades.listTrades({ fromDateKey, toDateKey });
        if (active) setMonthTrades(trades);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [services, fromDateKey, toDateKey]);

  const tradeDateKeys = useMemo(
    () => new Set(monthTrades.map((t) => t.localDateKey)),
    [monthTrades],
  );

  const selectedDayTrades = useMemo(
    () => monthTrades.filter((t) => t.localDateKey === selectedDateKey),
    [monthTrades, selectedDateKey],
  );

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <h1 className="page-title">Calendar</h1>
      </div>

      <section className="calendar-card">
        <div className="page-header" style={{ marginBottom: '12px' }}>
          <h2 className="section-heading">{format(currentMonth, 'MMMM yyyy')}</h2>
          <div className="row-inline">
            <button
              type="button"
              className="btn btn-secondary btn-pill btn-sm"
              aria-label="Previous month"
              onClick={() => {
                setCurrentMonth((m) => subMonths(m, 1));
              }}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-pill btn-sm"
              onClick={() => {
                const now = new Date();
                setCurrentMonth(startOfMonth(now));
                setSelectedDateKey(toLocalDateKey(now));
              }}
            >
              Today
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-pill btn-sm"
              aria-label="Next month"
              onClick={() => {
                setCurrentMonth((m) => addMonths(m, 1));
              }}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="calendar-grid">
          {WEEKDAYS.map((day) => (
            <div key={day} className="calendar-weekday">
              {day}
            </div>
          ))}
          {calendarDays.map((day) => {
            const key = toLocalDateKey(day);
            const inMonth = isSameMonth(day, currentMonth);
            const hasTrades = inMonth && tradeDateKeys.has(key);
            const isSelected = key === selectedDateKey;
            return (
              <button
                key={key}
                type="button"
                aria-label={format(day, 'd MMM yyyy')}
                aria-pressed={isSelected}
                className={`calendar-day${inMonth ? '' : ' calendar-day--outside'}${isSelected ? ' calendar-day--selected' : ''}`}
                onClick={() => {
                  setSelectedDateKey(key);
                  if (!inMonth) {
                    setCurrentMonth(startOfMonth(day));
                  }
                }}
              >
                <span>{format(day, 'd')}</span>
                {hasTrades && <span className="calendar-dot" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </section>

      <div className="page-stack" style={{ gap: '10px' }}>
        <h2 className="section-heading">{selectedDateKey}</h2>
        {loading ? (
          <div className="surface-card">Loading...</div>
        ) : selectedDayTrades.length === 0 ? (
          <div className="surface-card empty-state">
            <div className="empty-badge" aria-hidden="true">
              <CalendarDays size={22} strokeWidth={1.75} />
            </div>
            <p>No trades on this date.</p>
          </div>
        ) : (
          <div className="trade-list">
            {selectedDayTrades.map((trade) => (
              <TradeRow
                key={trade.id}
                trade={trade}
                productName={trade.productId ? (productsById.get(trade.productId)?.name ?? null) : null}
                sellerName={trade.sellerPartyId ? (partiesById.get(trade.sellerPartyId)?.name ?? null) : null}
                buyerName={trade.buyerPartyId ? (partiesById.get(trade.buyerPartyId)?.name ?? null) : null}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
