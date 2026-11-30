import { Pin, Plus, ReceiptText, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import { TradeRow } from '../../components/trade/TradeRow';
import { TradingPerformanceChart } from '../../components/trade/TradingPerformanceChart';
import type { Trade } from '../../domain/models';
import { useLookupMaps } from '../../hooks/useLookupMaps';

const RECENT_TRADES_LIMIT = 20;

export function HomePage() {
  const services = useServices();
  const { productsById, partiesById, loading: lookupLoading } = useLookupMaps();
  const [allTrades, setAllTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const all = await services.trades.listTrades();
        if (active) {
          setAllTrades(all);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [services]);

  const isLoading = loading || lookupLoading;
  const recentTrades = allTrades.slice(0, RECENT_TRADES_LIMIT);

  return (
    <div className="page-stack">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="row-inline" style={{ gap: '4px' }}>
          <Link to="/more/pinboard" className="icon-btn" aria-label="Pinboard" title="Price Pinboard">
            <Pin size={20} strokeWidth={1.85} aria-hidden="true" />
          </Link>
          <Link to="/more/settings" className="icon-btn" aria-label="Settings" title="Settings">
            <Settings size={20} strokeWidth={1.85} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <Link to="/add-trade" className="btn btn-primary btn-full">
        <Plus size={20} aria-hidden="true" />
        <span>Add Trade</span>
      </Link>

      {isLoading ? (
        <div className="surface-card">Loading...</div>
      ) : recentTrades.length === 0 ? (
        <div className="empty-state">
          <div className="empty-badge" aria-hidden="true">
            <ReceiptText size={24} strokeWidth={1.75} />
          </div>
          <p>No trades recorded yet.</p>
        </div>
      ) : (
        <div className="page-stack" style={{ gap: '10px' }}>
          <h2 className="section-heading">Recent trades</h2>
          <div className="trade-list" aria-label="Recent trades">
            {recentTrades.map((trade) => (
              <TradeRow
                key={trade.id}
                trade={trade}
                productName={trade.productId ? (productsById.get(trade.productId)?.name ?? null) : null}
                sellerName={trade.sellerPartyId ? (partiesById.get(trade.sellerPartyId)?.name ?? null) : null}
                buyerName={trade.buyerPartyId ? (partiesById.get(trade.buyerPartyId)?.name ?? null) : null}
              />
            ))}
          </div>
        </div>
      )}

      {!isLoading && <TradingPerformanceChart trades={allTrades} />}
    </div>
  );
}
