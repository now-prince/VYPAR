import {
  ArrowLeft,
  ArrowUpDown,
  Calculator,
  Check,
  Handshake,
  Package,
  ReceiptText,
  StickyNote,
} from 'lucide-react';
import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import { EntityPicker } from '../../components/ui/EntityPicker';
import {
  calculateAutoTotalPaise,
  parseNumericQuantity,
} from '../../domain/calculations/tradeCalculation';
import type { CalculationMode, Party, Product, QuantitySuggestion } from '../../domain/models';
import { paiseToRupees, rupeesToPaise } from '../../utils/money/money';

export function AddTradePage() {
  const { tradeId } = useParams<{ tradeId: string }>();
  const isEditing = Boolean(tradeId);
  const navigate = useNavigate();
  const services = useServices();

  const [products, setProducts] = useState<Product[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [suggestions, setSuggestions] = useState<QuantitySuggestion[]>([]);

  const [productId, setProductId] = useState('');
  const [sellerPartyId, setSellerPartyId] = useState('');
  const [buyerPartyId, setBuyerPartyId] = useState('');
  const [quantityValue, setQuantityValue] = useState('');
  const [quantityUnit, setQuantityUnit] = useState('');
  const [rateText, setRateText] = useState('');
  const [totalBillText, setTotalBillText] = useState('');
  const [billNumber, setBillNumber] = useState('');
  const [calculationMode, setCalculationMode] = useState<CalculationMode>('manual');
  const [manualTotalEdited, setManualTotalEdited] = useState(false);
  const [note, setNote] = useState('');
  const [noteSheetOpen, setNoteSheetOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [loadedProducts, loadedParties, loadedSuggestions] = await Promise.all([
          services.products.listProducts(false),
          services.parties.listParties(false),
          services.trades.listQuantitySuggestions(8),
        ]);
        if (!active) return;
        setProducts(loadedProducts);
        setParties(loadedParties);
        setSuggestions(loadedSuggestions);

        if (tradeId) {
          const existing = await services.trades.getTradeById(tradeId);
          if (!existing) {
            setError('Trade not found.');
          } else {
            setProductId(existing.productId ?? '');
            setSellerPartyId(existing.sellerPartyId ?? '');
            setBuyerPartyId(existing.buyerPartyId ?? '');
            setQuantityValue(existing.quantityValue ?? '');
            setQuantityUnit(existing.quantityUnit ?? '');
            setRateText(existing.rate !== null ? String(paiseToRupees(existing.rate)) : '');
            setTotalBillText(
              existing.totalBill !== null ? String(paiseToRupees(existing.totalBill)) : '',
            );
            setBillNumber(existing.billNumber ?? '');
            setCalculationMode(existing.calculationMode);
            setManualTotalEdited(
              existing.calculationMode === 'manual' && existing.totalBill !== null,
            );
            setNote(existing.note ?? '');
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [services, tradeId]);

  const numericQty = useMemo(() => parseNumericQuantity(quantityValue), [quantityValue]);
  const parsedRatePaise = useMemo(() => {
    const trimmed = rateText.trim();
    if (!trimmed) return null;
    try {
      return rupeesToPaise(trimmed);
    } catch {
      return null;
    }
  }, [rateText]);

  const autoTotalPaise = useMemo(() => {
    if (parsedRatePaise === null) return null;
    return calculateAutoTotalPaise(quantityValue, parsedRatePaise);
  }, [quantityValue, parsedRatePaise]);

  const canAutoCalculate = numericQty !== null && parsedRatePaise !== null && autoTotalPaise !== null;

  // Automatically calculate total when sufficient quantity & rate exist and user hasn't manually overridden it
  useEffect(() => {
    if ((calculationMode === 'auto' || !manualTotalEdited) && autoTotalPaise !== null) {
      setTotalBillText(String(paiseToRupees(autoTotalPaise)));
      if (calculationMode !== 'auto') {
        setCalculationMode('auto');
      }
    }
  }, [calculationMode, manualTotalEdited, autoTotalPaise]);

  const handleToggleAuto = () => {
    if (calculationMode === 'auto') {
      setCalculationMode('manual');
      setManualTotalEdited(true);
      return;
    }
    if (!canAutoCalculate) return;
    setError(null);
    setManualTotalEdited(false);
    setCalculationMode('auto');
  };

  const handleSwapParties = () => {
    setSellerPartyId(buyerPartyId);
    setBuyerPartyId(sellerPartyId);
  };

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    if (rateText.trim() && parsedRatePaise === null) {
      setError('Enter a valid rate.');
      return;
    }

    let totalBillPaise: number | null = null;
    if (calculationMode === 'auto' && autoTotalPaise !== null) {
      totalBillPaise = autoTotalPaise;
    } else if (totalBillText.trim()) {
      try {
        totalBillPaise = rupeesToPaise(totalBillText);
      } catch {
        setError('Enter a valid total bill.');
        return;
      }
    }

    const cleanQty = quantityValue.trim() || null;
    const cleanUnit = quantityUnit.trim() || null;
    const cleanBillNumber = billNumber.trim() || null;
    const cleanNote = note.trim() || null;

    const hasAnyField = Boolean(
      productId ||
        sellerPartyId ||
        buyerPartyId ||
        cleanQty ||
        cleanUnit ||
        parsedRatePaise !== null ||
        totalBillPaise !== null ||
        cleanBillNumber ||
        cleanNote,
    );

    if (!hasAnyField) {
      setError('Enter at least one trade detail before saving.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        productId: productId || null,
        sellerPartyId: sellerPartyId || null,
        buyerPartyId: buyerPartyId || null,
        quantityValue: cleanQty,
        quantityUnit: cleanUnit,
        rate: parsedRatePaise,
        totalBill: totalBillPaise,
        calculationMode: calculationMode === 'auto' && autoTotalPaise !== null ? 'auto' : 'manual',
        billNumber: cleanBillNumber,
        note: cleanNote,
      } as const;

      const saved =
        isEditing && tradeId
          ? await services.trades.updateTrade(tradeId, payload)
          : await services.trades.createTrade(payload);

      void navigate(`/trades/${saved.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save trade.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="surface-card">Loading...</div>;
  }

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
          <h1 className="page-title">{isEditing ? 'Edit Trade' : 'Add Trade'}</h1>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-pill btn-sm"
          aria-label="Note"
          onClick={() => {
            setNoteSheetOpen((prev) => !prev);
          }}
        >
          <StickyNote size={15} aria-hidden="true" />
          <span>{note.trim() ? 'Note (1)' : 'Note'}</span>
        </button>
      </div>

      <form
        className="page-stack"
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
      >
        <section className="group-card">
          <div className="group-card-header">
            <span className="group-card-title">
              <Package size={16} aria-hidden="true" />
              <span>Product</span>
            </span>
          </div>
          <EntityPicker
            id="trade-product"
            label="Product"
            options={products}
            selectedId={productId}
            onSelect={setProductId}
            onCreateInline={async (name) => {
              const created = await services.products.createProduct(name);
              setProducts((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
              return created;
            }}
          />
        </section>

        <section className="group-card">
          <div className="group-card-header">
            <span className="group-card-title">
              <Handshake size={16} aria-hidden="true" />
              <span>Parties</span>
            </span>
          </div>
          <EntityPicker
            id="trade-seller"
            label="Seller"
            options={parties}
            selectedId={sellerPartyId}
            onSelect={setSellerPartyId}
            onCreateInline={async (name) => {
              const created = await services.parties.createParty(name);
              setParties((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
              return created;
            }}
          />

          <div className="swap-divider">
            <button
              type="button"
              className="swap-btn"
              aria-label="Swap Seller and Buyer"
              onClick={handleSwapParties}
            >
              <ArrowUpDown size={15} aria-hidden="true" />
            </button>
          </div>

          <EntityPicker
            id="trade-buyer"
            label="Buyer"
            options={parties}
            selectedId={buyerPartyId}
            onSelect={setBuyerPartyId}
            onCreateInline={async (name) => {
              const created = await services.parties.createParty(name);
              setParties((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
              return created;
            }}
          />
        </section>

        <section className="group-card">
          <div className="group-card-header">
            <span className="group-card-title">
              <ReceiptText size={16} aria-hidden="true" />
              <span>Quantity &amp; Rate</span>
            </span>
          </div>

          <div className="field-group">
            <label htmlFor="trade-quantity" className="field-label">
              Quantity
            </label>
            <div className="row-inline">
              <input
                id="trade-quantity"
                type="text"
                className="text-input"
                value={quantityValue}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuantityValue(val);
                  if (calculationMode === 'auto' && parseNumericQuantity(val) === null) {
                    setCalculationMode('manual');
                    if (!manualTotalEdited) {
                      setTotalBillText('');
                    }
                  }
                }}
                placeholder="Amount"
              />
              <input
                id="trade-unit"
                type="text"
                className="text-input"
                aria-label="Unit"
                value={quantityUnit}
                onChange={(e) => {
                  setQuantityUnit(e.target.value);
                }}
                placeholder="Unit"
              />
            </div>
            {suggestions.length > 0 && (
              <div className="chips-wrap" aria-label="Quantity suggestions">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      setQuantityValue(s.quantityValue);
                      setQuantityUnit(s.quantityUnit ?? '');
                    }}
                  >
                    {s.quantityUnit ? `${s.quantityValue} ${s.quantityUnit}` : s.quantityValue}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="trade-rate" className="field-label">
              Rate
            </label>
            <input
              id="trade-rate"
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              className="text-input"
              value={rateText}
              onChange={(e) => {
                const val = e.target.value;
                setRateText(val);
                if (!val.trim() && calculationMode === 'auto' && !manualTotalEdited) {
                  setCalculationMode('manual');
                  setTotalBillText('');
                }
              }}
              placeholder="0.00"
            />
          </div>

          <div
            className="field-group"
            style={{ paddingTop: '6px', borderTop: '1px solid var(--border-stroke)' }}
          >
            <div className="page-header">
              <label htmlFor="trade-total" className="field-label">
                Total bill
              </label>
              <button
                type="button"
                className={`btn btn-pill btn-sm ${calculationMode === 'auto' ? 'btn-accent' : 'btn-secondary'}`}
                disabled={calculationMode === 'manual' && !canAutoCalculate}
                onClick={handleToggleAuto}
              >
                <Calculator size={14} aria-hidden="true" />
                <span>Auto {calculationMode === 'auto' ? 'On' : 'Off'}</span>
              </button>
            </div>
            <input
              id="trade-total"
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              className="text-input text-input--hero"
              value={totalBillText}
              onChange={(e) => {
                const val = e.target.value;
                setCalculationMode('manual');
                setManualTotalEdited(val.trim().length > 0);
                setTotalBillText(val);
              }}
              placeholder="0.00"
            />
          </div>

          <div className="field-group">
            <label htmlFor="trade-bill-number" className="field-label">
              Bill number
            </label>
            <input
              id="trade-bill-number"
              type="text"
              className="text-input"
              value={billNumber}
              onChange={(e) => {
                setBillNumber(e.target.value);
              }}
              placeholder="Optional"
            />
          </div>
        </section>

        {noteSheetOpen && (
          <section className="group-card">
            <div className="field-group">
              <label htmlFor="trade-note" className="field-label">
                Note
              </label>
              <textarea
                id="trade-note"
                rows={3}
                className="textarea-input"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                }}
                placeholder="Optional note"
              />
            </div>
          </section>
        )}

        {error && (
          <div className="feedback-banner feedback-banner--error" role="alert">
            {error}
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-full" disabled={saving}>
          <Check size={18} aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Save'}</span>
        </button>
      </form>
    </div>
  );
}
