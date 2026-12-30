import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  DownloadCloud,
  Package,
  AlertTriangle,
  IndianRupee,
  Layers,
  AlertCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatCurrency } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

const EMPTY_PRODUCT = {
  name: '',
  brand: '',
  category: '',
  description: '',
  price: '',
  stock: '',
  size: 'FREE',
};

export function MerchantDashboardPage() {
  const { notify } = useToast();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Product form modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Confirm dialogs
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [importConfirmOpen, setImportConfirmOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getMerchantProducts();
      setProducts(Array.isArray(data?.products) ? data.products : []);
    } catch (err) {
      if (err.status === 404) {
        setProducts([]);
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const stats = useMemo(() => {
    const total = products.length;
    const lowStock = products.filter((p) => Number(p.stock) <= 5).length;
    const inventoryValue = products.reduce(
      (sum, p) => sum + Number(p.price || 0) * Number(p.stock || 0),
      0
    );
    const categories = new Set(products.map((p) => p.category)).size;
    return { total, lowStock, inventoryValue, categories };
  }, [products]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_PRODUCT);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || '',
      brand: product.brand || '',
      category: product.category || '',
      description: product.description || '',
      price: String(product.price ?? ''),
      stock: String(product.stock ?? ''),
      size: product.size || 'FREE',
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      size: form.size.trim(),
    };

    if (
      !payload.name ||
      !payload.brand ||
      !payload.category ||
      !payload.description ||
      !payload.size ||
      Number.isNaN(payload.price) ||
      payload.price < 0 ||
      Number.isNaN(payload.stock) ||
      payload.stock < 0
    ) {
      setFormError('Please fill in all fields with valid non-negative numbers for price and stock.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const res = await api.updateMerchantProduct(editingId, payload);
        notify(
          `${res.message || 'Product updated.'} Note: Admin re-approval is required for edited items.`,
          'success',
          5500
        );
      } else {
        const res = await api.addMerchantProduct(payload);
        notify(
          `${res.message || 'Product added.'} It will appear in the store once approved by Admin.`,
          'success',
          5500
        );
      }
      setFormOpen(false);
      loadProducts();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.deleteMerchantProduct(deleteTarget.id);
      notify(res.message || 'Product deleted.', 'success');
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleImportSamples = async () => {
    setImporting(true);
    try {
      const res = await api.importSampleProducts();
      notify(res.Message || res.message || 'Sample products imported from FakeStore API.', 'success', 5500);
      setImportConfirmOpen(false);
      loadProducts();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Merchant Hub</h1>
          <p>Manage your product catalog. New and edited products require Admin approval before going live.</p>
        </div>
        <div className="page-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setImportConfirmOpen(true)}
          >
            <DownloadCloud size={17} aria-hidden="true" />
            <span>Import sample catalog</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={17} aria-hidden="true" />
            <span>Add product</span>
          </button>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Catalog metrics">
        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Total Products</div>
            <div className="kpi-value">{stats.total}</div>
          </div>
          <span className="kpi-icon"><Package size={20} aria-hidden="true" /></span>
        </div>
        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Categories</div>
            <div className="kpi-value">{stats.categories}</div>
          </div>
          <span className="kpi-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
            <Layers size={20} aria-hidden="true" />
          </span>
        </div>
        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Low Stock (≤ 5)</div>
            <div className="kpi-value">{stats.lowStock}</div>
          </div>
          <span className="kpi-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
            <AlertTriangle size={20} aria-hidden="true" />
          </span>
        </div>
        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Inventory Value</div>
            <div className="kpi-value" style={{ fontSize: '1.35rem' }}>
              {formatCurrency(stats.inventoryValue)}
            </div>
          </div>
          <span className="kpi-icon"><IndianRupee size={20} aria-hidden="true" /></span>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="loading-box" role="status">
          <div className="spinner" aria-hidden="true" />
          <span>Loading your products...</span>
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">
            <Package size={26} aria-hidden="true" />
          </span>
          <h2>No products listed yet</h2>
          <p>Add your first product manually or import the starter catalog from FakeStore API.</p>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={openAddModal}>
              <Plus size={16} aria-hidden="true" />
              <span>Add product</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setImportConfirmOpen(true)}>
              <DownloadCloud size={16} aria-hidden="true" />
              <span>Import sample catalog</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="merchant-products-caption"
          className="table-wrapper"
        >
          <table className="data-table">
            <caption id="merchant-products-caption" className="visually-hidden">
              Your merchant product inventory
            </caption>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Brand</th>
                <th scope="col">Category</th>
                <th scope="col">Price</th>
                <th scope="col">Stock</th>
                <th scope="col">Sizes</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <th scope="row">
                    <div>{p.name}</div>
                    <div style={{ fontWeight: 400, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      ID #{p.id}
                    </div>
                  </th>
                  <td data-label="Brand">{p.brand}</td>
                  <td data-label="Category">
                    <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>
                      {p.category}
                    </span>
                  </td>
                  <td data-label="Price" style={{ fontWeight: 600 }}>
                    {formatCurrency(p.price)}
                  </td>
                  <td data-label="Stock">
                    {p.stock <= 0 ? (
                      <span className="badge badge-danger">Out of stock</span>
                    ) : p.stock <= 5 ? (
                      <span className="badge badge-warning">{p.stock} left</span>
                    ) : (
                      <span className="badge badge-success">{p.stock}</span>
                    )}
                  </td>
                  <td data-label="Sizes">{p.size}</td>
                  <td data-label="Actions">
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditModal(p)}
                      >
                        <Pencil size={14} aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => setDeleteTarget(p)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editingId ? 'Edit product' : 'Add new product'}
        size="lg"
        dismissible={!saving}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="merchant-product-form"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create product'}
            </button>
          </>
        }
      >
        <form id="merchant-product-form" onSubmit={handleSave} className="form-stack">
          {editingId && (
            <div className="alert alert-warning">
              <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>Updating a product resets its approval status until an Admin re-approves it.</span>
            </div>
          )}

          {formError && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{formError}</span>
            </div>
          )}

          <div className="form-row">
            <div className="field">
              <label htmlFor="prod-name">
                Product name <span className="required-star" aria-hidden="true">*</span>
              </label>
              <input
                id="prod-name"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="prod-brand">
                Brand <span className="required-star" aria-hidden="true">*</span>
              </label>
              <input
                id="prod-brand"
                required
                value={form.brand}
                onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="prod-category">
                Category <span className="required-star" aria-hidden="true">*</span>
              </label>
              <input
                id="prod-category"
                list="merchant-categories"
                required
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              />
              <datalist id="merchant-categories">
                <option value="electronics" />
                <option value="men's clothing" />
                <option value="women's clothing" />
                <option value="jewelery" />
              </datalist>
            </div>

            <div className="field">
              <label htmlFor="prod-size">
                Sizes <span className="required-star" aria-hidden="true">*</span>
              </label>
              <input
                id="prod-size"
                required
                placeholder="e.g. S,M,L,XL or FREE"
                value={form.size}
                onChange={(e) => setForm((p) => ({ ...p, size: e.target.value }))}
              />
              <span className="field-hint">Separate multiple sizes with commas.</span>
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="prod-price">
                Price (₹) <span className="required-star" aria-hidden="true">*</span>
              </label>
              <input
                id="prod-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="prod-stock">
                Stock quantity <span className="required-star" aria-hidden="true">*</span>
              </label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                step="1"
                required
                value={form.stock}
                onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="prod-desc">
              Description <span className="required-star" aria-hidden="true">*</span>
            </label>
            <textarea
              id="prod-desc"
              maxLength={1000}
              required
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product?"
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete product"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={importConfirmOpen}
        title="Import sample products?"
        message="This fetches 20 starter products from FakeStore API via the backend and saves them under your merchant account (pending Admin approval)."
        confirmLabel="Import now"
        variant="primary"
        loading={importing}
        onConfirm={handleImportSamples}
        onCancel={() => setImportConfirmOpen(false)}
      />
    </div>
  );
}
