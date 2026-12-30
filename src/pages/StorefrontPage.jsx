import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  RotateCcw,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  PackageX,
  AlertCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatCurrency, parseSizes } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { CategoryIcon, getVisualStyle } from '../components/CategoryVisual';
import { Modal } from '../components/Modal';

const QUICK_CATEGORIES = [
  { label: 'All', value: '' },
  { label: 'Electronics', value: 'electronics' },
  { label: "Men's Clothing", value: "men's clothing" },
  { label: "Women's Clothing", value: "women's clothing" },
  { label: 'Jewelery', value: 'jewelery' },
];

const INITIAL_FILTERS = {
  name: '',
  category: '',
  lower: '',
  higher: '',
  sort: 'id',
  desc: 'false',
};

export function StorefrontPage() {
  const { isAuthenticated, role } = useAuth();
  const { refreshCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Product detail modal
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState('');
  const [addingId, setAddingId] = useState(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const hasPricePair = appliedFilters.lower !== '' && appliedFilters.higher !== '';
      const data = await api.getProducts({
        page,
        size: pageSize,
        sort: appliedFilters.sort,
        desc: appliedFilters.desc === 'true',
        name: appliedFilters.name.trim() || undefined,
        category: appliedFilters.category.trim() || undefined,
        lower: hasPricePair ? appliedFilters.lower : undefined,
        higher: hasPricePair ? appliedFilters.higher : undefined,
      });
      setProducts(Array.isArray(data?.products) ? data.products : []);
    } catch (err) {
      // Backend returns 404 when no approved products match
      if (err.status === 404) {
        setProducts([]);
      } else {
        setError(err.message);
        setProducts([]);
      }
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    if ((draftFilters.lower !== '' && draftFilters.higher === '') || (draftFilters.lower === '' && draftFilters.higher !== '')) {
      notify('Enter both Min and Max price to filter by price range.', 'warning');
      return;
    }
    setPage(1);
    setAppliedFilters({ ...draftFilters });
  };

  const handleReset = () => {
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const handleQuickCategory = (value) => {
    const next = { ...draftFilters, category: value };
    setDraftFilters(next);
    setAppliedFilters(next);
    setPage(1);
  };

  const openProductModal = (product) => {
    const sizes = parseSizes(product.size);
    setSelectedProduct(product);
    setSelectedSize(sizes[0]);
  };

  const handleAddToCart = async (product, size) => {
    if (!isAuthenticated) {
      notify('Please sign in as a customer to add items to your cart.', 'info');
      navigate('/login', { state: { from: '/' } });
      return;
    }
    if (role !== 'CUSTOMER') {
      notify('Only customer accounts can add items to a cart.', 'warning');
      return;
    }
    if (product.stock <= 0) {
      notify('This product is currently out of stock.', 'warning');
      return;
    }

    const chosenSize = size || parseSizes(product.size)[0];
    setAddingId(product.id);
    try {
      const res = await api.addToCart(product.id, chosenSize);
      notify(res.message || `${product.name} added to cart.`, 'success');
      if (res.product) {
        setProducts((prev) => prev.map((p) => (p.id === product.id ? res.product : p)));
        if (selectedProduct?.id === product.id) {
          setSelectedProduct(res.product);
        }
      } else {
        loadProducts();
      }
      refreshCart();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setAddingId(null);
    }
  };

  const modalSizes = selectedProduct ? parseSizes(selectedProduct.size) : [];
  const modalVisual = selectedProduct ? getVisualStyle(selectedProduct.category) : null;

  return (
    <div className="container">
      <section className="hero" aria-labelledby="hero-title">
        <span className="hero-eyebrow">
          <Sparkles size={14} aria-hidden="true" />
          Admin-curated catalog
        </span>
        <h1 id="hero-title">Everything you need, verified & ready to ship.</h1>
        <p>
          Browse approved products from trusted merchants, pick your size, and check out seamlessly
          with Razorpay.
        </p>
        <div className="hero-categories" role="group" aria-label="Quick category filter">
          {QUICK_CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              type="button"
              className={`hero-pill ${appliedFilters.category === cat.value ? 'active' : ''}`}
              onClick={() => handleQuickCategory(cat.value)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      <search>
        <form onSubmit={handleFilterSubmit} className="card filter-bar" aria-label="Filter products">
          <div className="filter-grid">
            <div className="field search-field-wide">
              <label htmlFor="filter-name">Search products</label>
              <input
                id="filter-name"
                type="search"
                placeholder="Search by product name..."
                value={draftFilters.name}
                onChange={(e) => setDraftFilters((p) => ({ ...p, name: e.target.value }))}
                enterKeyHint="search"
              />
            </div>

            <div className="field">
              <label htmlFor="filter-category">Category</label>
              <input
                id="filter-category"
                type="text"
                list="category-suggestions"
                placeholder="Any category"
                value={draftFilters.category}
                onChange={(e) => setDraftFilters((p) => ({ ...p, category: e.target.value }))}
              />
              <datalist id="category-suggestions">
                <option value="electronics" />
                <option value="men's clothing" />
                <option value="women's clothing" />
                <option value="jewelery" />
              </datalist>
            </div>

            <div className="field">
              <label htmlFor="filter-lower">Min price (₹)</label>
              <input
                id="filter-lower"
                type="number"
                min="0"
                step="any"
                placeholder="0"
                value={draftFilters.lower}
                onChange={(e) => setDraftFilters((p) => ({ ...p, lower: e.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="filter-higher">Max price (₹)</label>
              <input
                id="filter-higher"
                type="number"
                min="0"
                step="any"
                placeholder="10000"
                value={draftFilters.higher}
                onChange={(e) => setDraftFilters((p) => ({ ...p, higher: e.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="filter-sort">Sort by</label>
              <select
                id="filter-sort"
                value={`${draftFilters.sort}:${draftFilters.desc}`}
                onChange={(e) => {
                  const [sort, desc] = e.target.value.split(':');
                  setDraftFilters((p) => ({ ...p, sort, desc }));
                }}
              >
                <option value="id:false">Featured</option>
                <option value="price:false">Price: Low to High</option>
                <option value="price:true">Price: High to Low</option>
                <option value="name:false">Name: A to Z</option>
                <option value="name:true">Name: Z to A</option>
              </select>
            </div>

            <div className="filter-actions">
              <button type="submit" className="btn btn-primary">
                <Search size={16} aria-hidden="true" />
                <span>Apply</span>
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleReset} aria-label="Reset filters">
                <RotateCcw size={16} aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </form>
      </search>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="skeleton-grid" aria-label="Loading products">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton-card" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">
            <PackageX size={26} aria-hidden="true" />
          </span>
          <h2>No products found</h2>
          <p>
            No approved products matched your filters. Try adjusting your search, or sign in as a
            Merchant and Admin to add and approve items.
          </p>
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <div className="results-meta">
            <span>
              Showing <strong>{products.length}</strong> approved product{products.length === 1 ? '' : 's'} · Page {page}
            </span>
          </div>

          <section className="product-grid" aria-label="Product catalog">
            {products.map((product) => {
              const visual = getVisualStyle(product.category);
              const outOfStock = product.stock <= 0;
              return (
                <article key={product.id} className="product-card">
                  <button
                    type="button"
                    className="product-media"
                    style={{ background: visual.background, color: visual.color }}
                    onClick={() => openProductModal(product)}
                    aria-label={`View details for ${product.name}`}
                  >
                    <span className="product-media-category">{product.category}</span>
                    <span className="product-media-stock">
                      {outOfStock ? (
                        <span className="badge badge-danger">Out of stock</span>
                      ) : product.stock <= 5 ? (
                        <span className="badge badge-warning">Only {product.stock} left</span>
                      ) : (
                        <span className="badge badge-success">{product.stock} in stock</span>
                      )}
                    </span>
                    <CategoryIcon category={product.category} size={52} color={visual.color} />
                    <span className="product-media-monogram">{visual.label}</span>
                  </button>

                  <div className="product-body">
                    <span className="product-brand">{product.brand}</span>
                    <h2 className="product-title">
                      <button
                        type="button"
                        onClick={() => openProductModal(product)}
                        style={{
                          background: 'none',
                          border: 0,
                          padding: 0,
                          textAlign: 'start',
                          cursor: 'pointer',
                          font: 'inherit',
                          color: 'inherit',
                        }}
                      >
                        {product.name}
                      </button>
                    </h2>
                    <p className="product-desc">{product.description}</p>
                    <span className="product-meta-sizes">Sizes: {product.size}</span>

                    <div className="product-footer">
                      <span className="product-price">{formatCurrency(product.price)}</span>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={outOfStock || addingId === product.id}
                        onClick={() => {
                          if (parseSizes(product.size).length > 1) {
                            openProductModal(product);
                          } else {
                            handleAddToCart(product, parseSizes(product.size)[0]);
                          }
                        }}
                      >
                        <ShoppingCart size={15} aria-hidden="true" />
                        <span>{outOfStock ? 'Sold out' : addingId === product.id ? 'Adding...' : parseSizes(product.size).length > 1 ? 'Select size' : 'Add'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          <nav className="pagination" aria-label="Pagination">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
              <span>Previous</span>
            </button>
            <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>Page {page}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={products.length < pageSize}
              onClick={() => setPage((p) => p + 1)}
            >
              <span>Next</span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        </>
      )}

      <Modal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title={selectedProduct?.name || 'Product details'}
        size="lg"
        footer={
          selectedProduct && (
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedProduct(null)}>
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={selectedProduct.stock <= 0 || addingId === selectedProduct.id}
                onClick={() => handleAddToCart(selectedProduct, selectedSize)}
              >
                <ShoppingCart size={16} aria-hidden="true" />
                <span>
                  {selectedProduct.stock <= 0
                    ? 'Out of stock'
                    : addingId === selectedProduct.id
                    ? 'Adding...'
                    : `Add to cart · ${formatCurrency(selectedProduct.price)}`}
                </span>
              </button>
            </>
          )
        }
      >
        {selectedProduct && modalVisual && (
          <div className="detail-grid">
            <div className="detail-visual" style={{ background: modalVisual.background, color: modalVisual.color }}>
              <div>
                <CategoryIcon category={selectedProduct.category} size={64} color={modalVisual.color} />
                <div className="product-media-monogram" style={{ marginTop: '0.6rem' }}>
                  {selectedProduct.category}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <span className="product-brand">{selectedProduct.brand}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginTop: '0.25rem' }}>
                  <span className="product-price" style={{ fontSize: '1.5rem' }}>
                    {formatCurrency(selectedProduct.price)}
                  </span>
                  {selectedProduct.stock > 0 ? (
                    <span className="badge badge-success">{selectedProduct.stock} in stock</span>
                  ) : (
                    <span className="badge badge-danger">Out of stock</span>
                  )}
                </div>
              </div>

              <p style={{ color: 'var(--ink-secondary)', lineHeight: 1.6 }}>
                {selectedProduct.description}
              </p>

              {modalSizes.length <= 5 ? (
                <fieldset className="size-fieldset">
                  <legend>Select size</legend>
                  <div className="size-pills">
                    {modalSizes.map((s) => (
                      <label key={s} className="size-pill-label">
                        <input
                          type="radio"
                          name="product-size"
                          value={s}
                          checked={selectedSize === s}
                          onChange={() => setSelectedSize(s)}
                          className="visually-hidden"
                        />
                        {s}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <div className="field">
                  <label htmlFor="modal-size-select">Select size</label>
                  <select
                    id="modal-size-select"
                    value={selectedSize}
                    onChange={(e) => setSelectedSize(e.target.value)}
                  >
                    {modalSizes.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
