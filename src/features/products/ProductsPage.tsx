import { ArrowLeft, ChevronRight, Package, Plus, Search } from 'lucide-react';
import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useServices } from '../../app/ServicesContext';
import type { Product } from '../../domain/models';
import { normalizeName } from '../../utils/normalization/normalize';

export function ProductsPage() {
  const navigate = useNavigate();
  const services = useServices();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const list = await services.products.listProducts(false);
      setProducts(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [services]);

  const filtered = useMemo(() => {
    const norm = normalizeName(search);
    if (!norm) return products;
    return products.filter((p) => p.normalizedName.includes(norm));
  }, [products, search]);

  const handleCreate = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    try {
      await services.products.createProduct(newName);
      setNewName('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create product.');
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
          <h1 className="page-title">Products</h1>
        </div>
      </div>

      <form
        className="group-card"
        onSubmit={(e) => {
          void handleCreate(e);
        }}
      >
        <div className="field-group">
          <label htmlFor="new-product-name" className="field-label">
            New product
          </label>
          <div className="row-inline">
            <input
              id="new-product-name"
              type="text"
              className="text-input"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
              }}
              placeholder="Product name"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Plus size={16} aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>
        {error && (
          <div className="feedback-banner feedback-banner--error" role="alert">
            {error}
          </div>
        )}
      </form>

      <div className="search-input-wrap">
        <Search size={18} className="search-input-icon" aria-hidden="true" />
        <input
          id="search-products"
          type="text"
          aria-label="Search products"
          className="text-input search-input"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
          }}
          placeholder="Filter products..."
        />
      </div>

      {loading ? (
        <div className="surface-card">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="surface-card empty-state">
          <div className="empty-badge" aria-hidden="true">
            <Package size={22} strokeWidth={1.75} />
          </div>
          <p>No products found.</p>
        </div>
      ) : (
        <div className="trade-list">
          {filtered.map((product) => (
            <Link key={product.id} to={`/more/products/${product.id}`} className="more-row">
              <strong>{product.name}</strong>
              <ChevronRight size={18} color="var(--color-brown-sand)" aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
