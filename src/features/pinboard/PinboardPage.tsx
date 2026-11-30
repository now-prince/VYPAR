import { ArrowLeft, Plus, Tag, Trash2, X } from 'lucide-react';
import { useEffect, useState, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import type { PricePinboardEntry, Product } from '../../domain/models';
import { formatRupees, paiseToRupees, rupeesToPaise } from '../../utils/money/money';

export function PinboardPage() {
  const navigate = useNavigate();
  const services = useServices();
  const [entries, setEntries] = useState<PricePinboardEntry[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [productId, setProductId] = useState('');
  const [priceText, setPriceText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [pins, prods] = await Promise.all([
        services.pinboard.listPinboard(),
        services.products.listProducts(false),
      ]);
      setEntries(pins);
      setProducts(prods);
      if (!productId && prods[0]) {
        setProductId(prods[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [services]);

  const productMap = new Map(products.map((p) => [p.id, p.name]));

  const openEditSheet = (targetProductId: string, currentPaise?: number) => {
    setProductId(targetProductId);
    setPriceText(currentPaise !== undefined ? String(paiseToRupees(currentPaise)) : '');
    setError(null);
    setSheetOpen(true);
  };

  const handleSave = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!productId) {
      setError('Select a product.');
      return;
    }
    try {
      const paise = rupeesToPaise(priceText);
      await services.pinboard.setProductPrice(productId, paise);
      setPriceText('');
      setSheetOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enter a valid price.');
    }
  };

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
          <h1 className="page-title">Price Pinboard</h1>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-pill btn-sm"
          aria-label="Add price"
          disabled={products.length === 0}
          onClick={() => {
            openEditSheet(products[0]?.id ?? '');
          }}
        >
          <Plus size={16} aria-hidden="true" />
          <span>Pin</span>
        </button>
      </div>

      {loading ? (
        <div className="surface-card">Loading...</div>
      ) : entries.length === 0 ? (
        <div className="surface-card empty-state">
          <div className="empty-badge" aria-hidden="true">
            <Tag size={22} strokeWidth={1.75} />
          </div>
          <p>{products.length === 0 ? 'Add a product first to pin prices.' : 'No pinned prices yet.'}</p>
        </div>
      ) : (
        <div className="pinboard-grid">
          {entries.map((entry) => {
            const name = productMap.get(entry.productId) ?? 'Product';
            return (
              <div
                key={entry.id}
                className="pinboard-tile"
                onClick={() => {
                  openEditSheet(entry.productId, entry.price);
                }}
              >
                <div className="page-header" style={{ minHeight: 'auto' }}>
                  <strong style={{ fontSize: '0.875rem' }}>{name}</strong>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 28, height: 28 }}
                    aria-label={`Remove ${name} price`}
                    onClick={(e) => {
                      e.stopPropagation();
                      void services.pinboard.removeProductPrice(entry.productId).then(load);
                    }}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
                <div className="pinboard-price">{formatRupees(entry.price)}</div>
              </div>
            );
          })}
        </div>
      )}

      {sheetOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-label="Set product price"
          onClick={() => {
            setSheetOpen(false);
          }}
        >
          <form
            className="modal-sheet"
            onClick={(e) => {
              e.stopPropagation();
            }}
            onSubmit={(e) => {
              void handleSave(e);
            }}
          >
            <div className="modal-drag-pill" aria-hidden="true" />
            <div className="page-header">
              <h2 className="section-heading">Pin Price</h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close"
                onClick={() => {
                  setSheetOpen(false);
                }}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="field-group">
              <label htmlFor="pin-product" className="field-label">
                Product
              </label>
              <select
                id="pin-product"
                className="select-input"
                value={productId}
                onChange={(e) => {
                  setProductId(e.target.value);
                }}
              >
                <option value="">Select product...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="pin-price" className="field-label">
                Price (₹)
              </label>
              <input
                id="pin-price"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                className="text-input text-input--hero"
                value={priceText}
                onChange={(e) => {
                  setPriceText(e.target.value);
                }}
                placeholder="0.00"
              />
            </div>

            {error && (
              <div className="feedback-banner feedback-banner--error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full">
              Save Price
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
