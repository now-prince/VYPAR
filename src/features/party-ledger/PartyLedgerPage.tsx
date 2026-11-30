import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import type { Party, Trade } from '../../domain/models';
import { useLookupMaps } from '../../hooks/useLookupMaps';
import { formatShortDate } from '../../utils/dates/dateUtils';
import { formatRupees } from '../../utils/money/money';
import { normalizeName } from '../../utils/normalization/normalize';

type RoleFilter = 'all' | 'seller' | 'buyer';

export function PartyLedgerPage() {
  const services = useServices();
  const { productsById, partiesById } = useLookupMaps();

  const [parties, setParties] = useState<Party[]>([]);
  const [search, setSearch] = useState('');
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadParties = async () => {
      setLoading(true);
      try {
        const list = await services.parties.listParties(false);
        if (active) setParties(list);
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadParties();
    return () => {
      active = false;
    };
  }, [services]);

  useEffect(() => {
    if (!selectedPartyId) {
      setTrades([]);
      return;
    }
    let active = true;
    const loadTrades = async () => {
      const list = await services.trades.listTrades({ partyId: selectedPartyId });
      if (active) setTrades(list);
    };
    void loadTrades();
    return () => {
      active = false;
    };
  }, [services, selectedPartyId]);

  const filteredParties = useMemo(() => {
    const norm = normalizeName(search);
    if (!norm) return parties;
    return parties.filter((p) => p.normalizedName.includes(norm));
  }, [parties, search]);

  const selectedParty = parties.find((p) => p.id === selectedPartyId) ?? null;

  const visibleTrades = useMemo(() => {
    if (!selectedParty) return [];
    if (roleFilter === 'seller') {
      return trades.filter((t) => t.sellerPartyId === selectedParty.id);
    }
    if (roleFilter === 'buyer') {
      return trades.filter((t) => t.buyerPartyId === selectedParty.id);
    }
    return trades;
  }, [trades, selectedParty, roleFilter]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <h1 className="page-title">Party Ledger</h1>
      </div>

      <div className="search-input-wrap">
        <Search size={18} className="search-input-icon" aria-hidden="true" />
        <input
          id="ledger-party-search"
          type="text"
          aria-label="Search parties"
          className="text-input search-input"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
          }}
          placeholder="Search parties..."
        />
      </div>

      <div className="surface-card">
        {loading ? (
          <p>Loading...</p>
        ) : filteredParties.length === 0 ? (
          <p className="field-label">No parties found.</p>
        ) : (
          <div className="chips-wrap" role="listbox" aria-label="Parties">
            {filteredParties.map((party) => (
              <button
                key={party.id}
                type="button"
                role="option"
                aria-selected={party.id === selectedPartyId}
                className={`chip-btn${party.id === selectedPartyId ? ' chip-btn--active' : ''}`}
                onClick={() => {
                  setSelectedPartyId(party.id);
                }}
              >
                {party.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedParty && (
        <div className="page-stack" style={{ gap: '12px' }}>
          <div className="page-header">
            <h2 className="section-heading">{selectedParty.name}</h2>
            <div className="chips-wrap">
              {(['all', 'seller', 'buyer'] as const).map((role) => (
                <button
                  key={role}
                  type="button"
                  className={`chip-btn${roleFilter === role ? ' chip-btn--active' : ''}`}
                  onClick={() => {
                    setRoleFilter(role);
                  }}
                >
                  {role === 'all' ? 'All' : role === 'seller' ? 'Seller' : 'Buyer'}
                </button>
              ))}
            </div>
          </div>

          {visibleTrades.length === 0 ? (
            <div className="surface-card empty-state">No trades for this party.</div>
          ) : (
            <div className="trade-list">
              {visibleTrades.map((trade) => {
                const isSeller = trade.sellerPartyId === selectedParty.id;
                const isBuyer = trade.buyerPartyId === selectedParty.id;
                const roleLabel =
                  isSeller && isBuyer ? 'Seller & Buyer' : isSeller ? 'Seller' : 'Buyer';
                const counterpartId = isSeller ? trade.buyerPartyId : trade.sellerPartyId;
                const counterpartName = counterpartId
                  ? (partiesById.get(counterpartId)?.name ?? null)
                  : null;
                const productName = trade.productId
                  ? (productsById.get(trade.productId)?.name ?? null)
                  : null;

                const subParts: string[] = [];
                if (counterpartName && !(isSeller && isBuyer)) {
                  subParts.push(isSeller ? `To ${counterpartName}` : `From ${counterpartName}`);
                }
                if (trade.quantityDisplay) subParts.push(trade.quantityDisplay);
                if (trade.rate !== null) subParts.push(formatRupees(trade.rate));

                return (
                  <Link key={trade.id} to={`/trades/${trade.id}`} className="trade-row">
                    <div className="trade-row-main">
                      <div className="trade-row-product">
                        <span className="trade-row-dot" aria-hidden="true" />
                        <span>
                          {productName ? `${productName} · ${roleLabel}` : roleLabel}
                        </span>
                      </div>
                      {subParts.length > 0 && (
                        <div className="trade-row-parties">{subParts.join(' · ')}</div>
                      )}
                    </div>
                    <div className="trade-row-meta">
                      {trade.totalBill !== null && (
                        <div className="trade-row-amount">{formatRupees(trade.totalBill)}</div>
                      )}
                      <div className="trade-row-date">{formatShortDate(trade.createdAt)}</div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
