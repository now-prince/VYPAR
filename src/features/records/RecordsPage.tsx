import { ArrowLeft, ReceiptText, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import { TradeRow } from '../../components/trade/TradeRow';
import type { Trade } from '../../domain/models';
import { useLookupMaps } from '../../hooks/useLookupMaps';
import { normalizeName } from '../../utils/normalization/normalize';

export function RecordsPage() {
  const navigate = useNavigate();
  const services = useServices();
  const { productsById, partiesById } = useLookupMaps();

  const [query, setQuery] = useState('');
  const [fromDateKey, setFromDateKey] = useState('');
  const [toDateKey, setToDateKey] = useState('');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const list = await services.trades.listTrades({
          ...(fromDateKey ? { fromDateKey } : {}),
          ...(toDateKey ? { toDateKey } : {}),
        });
        if (active) setTrades(list);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [services, fromDateKey, toDateKey]);

  const filtered = useMemo(() => {
    const norm = normalizeName(query);
    if (!norm) return trades;
    return trades.filter((trade) => {
      const product = trade.productId ? (productsById.get(trade.productId)?.normalizedName ?? '') : '';
      const seller = trade.sellerPartyId
        ? (partiesById.get(trade.sellerPartyId)?.normalizedName ?? '')
        : '';
      const buyer = trade.buyerPartyId
        ? (partiesById.get(trade.buyerPartyId)?.normalizedName ?? '')
        : '';
      const bill = trade.billNumber?.toLowerCase() ?? '';
      return (
        product.includes(norm) ||
        seller.includes(norm) ||
        buyer.includes(norm) ||
        bill.includes(norm)
      );
    });
  }, [trades, query, productsById, partiesById]);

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
          <h1 className="page-title">Records</h1>
        </div>
      </div>

      <div className="search-input-wrap">
        <Search size={18} className="search-input-icon" aria-hidden="true" />
        <input
          id="records-search"
          type="text"
          aria-label="Search product or party"
          className="text-input search-input"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
          placeholder="Search product or party..."
        />
      </div>

      <section className="group-card">
        <div className="row-inline">
          <div className="field-group" style={{ flex: 1 }}>
            <label htmlFor="records-from" className="field-label">
              From
            </label>
            <input
              id="records-from"
              type="date"
              className="text-input"
              value={fromDateKey}
              onChange={(e) => {
                setFromDateKey(e.target.value);
              }}
            />
          </div>
          <div className="field-group" style={{ flex: 1 }}>
            <label htmlFor="records-to" className="field-label">
              To
            </label>
            <input
              id="records-to"
              type="date"
              className="text-input"
              value={toDateKey}
              onChange={(e) => {
                setToDateKey(e.target.value);
              }}
            />
          </div>
        </div>
      </section>

      {loading ? (
        <div className="surface-card">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="surface-card empty-state">
          <div className="empty-badge" aria-hidden="true">
            <ReceiptText size={22} strokeWidth={1.75} />
          </div>
          <p>No matching trades.</p>
        </div>
      ) : (
        <div className="trade-list">
          {filtered.map((trade) => (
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
  );
}
