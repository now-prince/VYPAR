import { endOfWeek, startOfWeek } from 'date-fns';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import type { Trade } from '../../domain/models';
import { useLookupMaps } from '../../hooks/useLookupMaps';
import { formatShortDate, toLocalDateKey } from '../../utils/dates/dateUtils';
import { formatRupees } from '../../utils/money/money';

export function BrokeragePage() {
  const navigate = useNavigate();
  const services = useServices();
  const { productsById, partiesById } = useLookupMaps();

  const [rateText, setRateText] = useState('0.75');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [settings, allTrades] = await Promise.all([
        services.brokerage.getSettings(),
        services.trades.listTrades(),
      ]);
      setRateText(String(settings.defaultRatePercent));
      setTrades(allTrades);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [services]);

  const handleSaveRate = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    const parsed = Number(rateText);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
      setError('Enter a percentage between 0 and 100.');
      return;
    }
    try {
      await services.brokerage.updateDefaultRate(parsed);
      setMessage(`Default brokerage rate updated to ${String(parsed)}%.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update rate.');
    }
  };

  const handleCalculateTrade = async (tradeId: string) => {
    await services.brokerage.applySnapshotToTrade(tradeId);
    await load();
  };

  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const weekStartKey = toLocalDateKey(startOfWeek(now, { weekStartsOn: 0 }));
  const weekEndKey = toLocalDateKey(endOfWeek(now, { weekStartsOn: 0 }));
  const monthPrefix = todayKey.slice(0, 7);

  const totals = useMemo(() => {
    let todayPaise = 0;
    let weekPaise = 0;
    let monthPaise = 0;
    for (const t of trades) {
      if (t.brokerageAmountSnapshot === null) continue;
      if (t.localDateKey === todayKey) todayPaise += t.brokerageAmountSnapshot;
      if (t.localDateKey >= weekStartKey && t.localDateKey <= weekEndKey) {
        weekPaise += t.brokerageAmountSnapshot;
      }
      if (t.localDateKey.startsWith(monthPrefix)) monthPaise += t.brokerageAmountSnapshot;
    }
    return { todayPaise, weekPaise, monthPaise };
  }, [trades, todayKey, weekStartKey, weekEndKey, monthPrefix]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div className="page-header-left">
          <button
            type="button"
            className="icon-btn"
            aria-label="Back"
            onClick={() => {
              void navigate(-1);
            }}
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <h1 className="page-title">Brokerage</h1>
        </div>
      </div>

      <form
        className="group-card"
        onSubmit={(e) => {
          void handleSaveRate(e);
        }}
      >
        <div className="field-group">
          <label htmlFor="brokerage-rate" className="field-label">
            Default rate (%)
          </label>
          <div className="row-inline">
            <input
              id="brokerage-rate"
              type="number"
              step="0.01"
              min="0"
              max="100"
              className="text-input"
              value={rateText}
              onChange={(e) => {
                setRateText(e.target.value);
              }}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Save
            </button>
          </div>
        </div>
        {error && (
          <div className="feedback-banner feedback-banner--error" role="alert">
            {error}
          </div>
        )}
        {message && <div className="feedback-banner">{message}</div>}
      </form>

      <section className="detail-card">
        <div className="detail-row">
          <span className="detail-row-label">Today total</span>
          <span className="detail-row-value">{formatRupees(totals.todayPaise)}</span>
        </div>
        <div className="detail-row">
          <span className="detail-row-label">This week total</span>
          <span className="detail-row-value">{formatRupees(totals.weekPaise)}</span>
        </div>
        <div className="detail-row">
          <span className="detail-row-label">This month total</span>
          <span className="detail-row-value">{formatRupees(totals.monthPaise)}</span>
        </div>
      </section>

      {loading ? (
        <div className="surface-card">Loading...</div>
      ) : trades.length === 0 ? (
        <div className="surface-card empty-state">No trades recorded yet.</div>
      ) : (
        <div className="trade-list">
          {trades.map((trade) => {
            const product =
              (trade.productId ? productsById.get(trade.productId)?.name : null) ?? 'Trade';
            const seller = trade.sellerPartyId
              ? (partiesById.get(trade.sellerPartyId)?.name ?? null)
              : null;
            const buyer = trade.buyerPartyId
              ? (partiesById.get(trade.buyerPartyId)?.name ?? null)
              : null;
            const partiesLabel =
              seller && buyer ? `${seller} → ${buyer}` : seller ?? buyer ?? null;
            return (
              <div key={trade.id} className="trade-row">
                <div className="trade-row-main">
                  <div className="trade-row-product">
                    <span className="trade-row-dot" aria-hidden="true" />
                    <span>
                      {product} · {formatShortDate(trade.createdAt)}
                    </span>
                  </div>
                  {(partiesLabel || trade.totalBill !== null) && (
                    <div className="trade-row-parties">
                      {[
                        partiesLabel,
                        trade.totalBill !== null ? `Bill ${formatRupees(trade.totalBill)}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                </div>
                <div className="trade-row-meta">
                  {trade.brokerageAmountSnapshot !== null ? (
                    <div>
                      <div className="trade-row-amount">
                        {formatRupees(trade.brokerageAmountSnapshot)}
                      </div>
                      <div className="trade-row-date">
                        {String(trade.brokerageRateSnapshot)}%
                      </div>
                    </div>
                  ) : trade.totalBill !== null ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-pill btn-sm"
                      onClick={() => {
                        void handleCalculateTrade(trade.id);
                      }}
                    >
                      Calculate
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
