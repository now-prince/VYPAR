import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import { TradeRow } from '../../components/trade/TradeRow';
import type { Product, Trade } from '../../domain/models';
import { useLookupMaps } from '../../hooks/useLookupMaps';

export function ProductDetailPage() {
  const navigate = useNavigate();
  const { productId } = useParams<{ productId: string }>();
  const services = useServices();
  const { partiesById } = useLookupMaps();

  const [product, setProduct] = useState<Product | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!productId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [found, list] = await Promise.all([
          services.products.getById(productId),
          services.trades.listTrades({ productId }),
        ]);
        if (active) {
          setProduct(found);
          setTrades(list);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [services, productId]);

  if (loading) {
    return <div className="surface-card">Loading...</div>;
  }

  if (!product) {
    return (
      <div className="surface-card empty-state">
        <p>Product not found.</p>
        <Link to="/more/products" className="btn btn-secondary">
          Back to Products
        </Link>
      </div>
    );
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
          <h1 className="page-title">{product.name}</h1>
        </div>
      </div>

      {trades.length === 0 ? (
        <div className="surface-card empty-state">No trades for this product.</div>
      ) : (
        <div className="trade-list">
          {trades.map((trade) => (
            <TradeRow
              key={trade.id}
              trade={trade}
              productName={product.name}
              sellerName={trade.sellerPartyId ? (partiesById.get(trade.sellerPartyId)?.name ?? null) : null}
              buyerName={trade.buyerPartyId ? (partiesById.get(trade.buyerPartyId)?.name ?? null) : null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
