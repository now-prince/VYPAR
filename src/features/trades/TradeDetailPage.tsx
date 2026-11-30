import { format } from 'date-fns';
import { AlertTriangle, ArrowLeft, Pencil, StickyNote, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import type { Trade } from '../../domain/models';
import { useLookupMaps } from '../../hooks/useLookupMaps';
import { formatRupees } from '../../utils/money/money';

export function TradeDetailPage() {
  const { tradeId } = useParams<{ tradeId: string }>();
  const navigate = useNavigate();
  const services = useServices();
  const { productsById, partiesById, loading: lookupLoading } = useLookupMaps();

  const [trade, setTrade] = useState<Trade | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!tradeId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const found = await services.trades.getTradeById(tradeId);
        if (active) setTrade(found);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [services, tradeId]);

  const handleDelete = async () => {
    if (!trade || deleting) return;
    setDeleting(true);
    try {
      await services.trades.deleteTrade(trade.id);
      void navigate('/', { replace: true });
    } finally {
      setDeleting(false);
    }
  };

  if (loading || lookupLoading) {
    return <div className="surface-card">Loading...</div>;
  }

  if (!trade) {
    return (
      <div className="surface-card empty-state">
        <p>Trade not found.</p>
        <Link to="/" className="btn btn-secondary">
          Back to Home
        </Link>
      </div>
    );
  }

  const productName = trade.productId ? (productsById.get(trade.productId)?.name ?? null) : null;
  const sellerName = trade.sellerPartyId ? (partiesById.get(trade.sellerPartyId)?.name ?? null) : null;
  const buyerName = trade.buyerPartyId ? (partiesById.get(trade.buyerPartyId)?.name ?? null) : null;

  const headingTitle =
    productName ??
    (trade.billNumber ? `Bill #${trade.billNumber}` : null) ??
    sellerName ??
    buyerName ??
    'Trade Detail';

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
          <h1 className="page-title">{headingTitle}</h1>
        </div>
      </div>

      {(trade.totalBill !== null || trade.quantityDisplay !== null || trade.rate !== null) && (
        <section className="hero-card">
          {trade.totalBill !== null && (
            <div className="hero-card-top">
              <span className="hero-card-eyebrow">Total bill</span>
              <div className="hero-card-amount">{formatRupees(trade.totalBill)}</div>
            </div>
          )}
          {(trade.quantityDisplay !== null || trade.rate !== null) && (
            <div className="hero-card-grid">
              {trade.quantityDisplay !== null && (
                <div>
                  <span className="hero-card-meta-label">Quantity</span>
                  <span className="hero-card-meta-value">{trade.quantityDisplay}</span>
                </div>
              )}
              {trade.rate !== null && (
                <div style={{ textAlign: trade.quantityDisplay !== null ? 'right' : 'left' }}>
                  <span className="hero-card-meta-label">Rate</span>
                  <span className="hero-card-meta-value">{formatRupees(trade.rate)}</span>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <section className="detail-card">
        {productName && (
          <div className="detail-row">
            <span className="detail-row-label">Product</span>
            <span className="detail-row-value">{productName}</span>
          </div>
        )}
        {sellerName && (
          <div className="detail-row">
            <span className="detail-row-label">Seller</span>
            <span className="detail-row-value">{sellerName}</span>
          </div>
        )}
        {buyerName && (
          <div className="detail-row">
            <span className="detail-row-label">Buyer</span>
            <span className="detail-row-value">{buyerName}</span>
          </div>
        )}
        {trade.billNumber && (
          <div className="detail-row">
            <span className="detail-row-label">Bill number</span>
            <span className="detail-row-value">{trade.billNumber}</span>
          </div>
        )}
        <div className="detail-row">
          <span className="detail-row-label">Date &amp; time</span>
          <span className="detail-row-value">
            {format(new Date(trade.createdAt), 'd MMM yyyy, h:mm a')}
          </span>
        </div>
      </section>

      {trade.note && (
        <section className="detail-card" style={{ gap: '8px' }}>
          <div className="row-inline" style={{ color: 'var(--color-brown)' }}>
            <StickyNote size={16} aria-hidden="true" />
            <span
              className="field-label"
              style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}
            >
              Note
            </span>
          </div>
          <p>{trade.note}</p>
        </section>
      )}

      <div className="page-stack" style={{ gap: '10px' }}>
        <Link to={`/trades/${trade.id}/edit`} className="btn btn-primary btn-full">
          <Pencil size={17} aria-hidden="true" />
          <span>Edit</span>
        </Link>
        <button
          type="button"
          className="btn btn-danger-outline btn-full"
          onClick={() => {
            setConfirmDelete(true);
          }}
        >
          <Trash2 size={17} aria-hidden="true" />
          <span>Delete</span>
        </button>
      </div>

      {confirmDelete && (
        <div
          className="modal-backdrop"
          role="alertdialog"
          aria-label="Confirm delete trade"
          onClick={() => {
            setConfirmDelete(false);
          }}
        >
          <div
            className="modal-sheet"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <div className="modal-drag-pill" aria-hidden="true" />
            <div className="row-inline" style={{ gap: '12px' }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-error-bg)',
                  color: 'var(--color-error)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={20} aria-hidden="true" />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Delete Trade</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--color-brown)' }}>
                  Delete this {headingTitle} record permanently?
                </p>
              </div>
            </div>
            <div className="row-inline" style={{ gap: '12px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={() => {
                  setConfirmDelete(false);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                style={{ flex: 1 }}
                disabled={deleting}
                onClick={() => {
                  void handleDelete();
                }}
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
