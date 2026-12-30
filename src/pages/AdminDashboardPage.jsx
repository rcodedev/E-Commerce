import { useCallback, useEffect, useState } from 'react';
import {
  Store,
  Users,
  Package,
  CheckCircle2,
  Clock,
  ShieldBan,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatCurrency } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function AdminDashboardPage() {
  const { notify } = useToast();

  const [tab, setTab] = useState('products'); // products | merchants | customers
  const [products, setProducts] = useState([]);
  const [approvedIds, setApprovedIds] = useState(new Set());
  const [merchants, setMerchants] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [busyId, setBusyId] = useState(null);
  const [userActionTarget, setUserActionTarget] = useState(null); // { user, action: 'block' | 'unblock' }
  const [actionLoading, setActionLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, approvedRes, merchRes, custRes] = await Promise.allSettled([
        api.getAdminProducts(),
        api.getProducts({ page: 1, size: 1000 }),
        api.getAdminMerchants(),
        api.getAdminCustomers(),
      ]);

      if (prodRes.status === 'fulfilled') {
        setProducts(Array.isArray(prodRes.value?.products) ? prodRes.value.products : []);
      } else if (prodRes.reason?.status === 404) {
        setProducts([]);
      } else {
        setError(prodRes.reason?.message || 'Failed to load products.');
      }

      if (approvedRes.status === 'fulfilled') {
        const list = Array.isArray(approvedRes.value?.products) ? approvedRes.value.products : [];
        setApprovedIds(new Set(list.map((p) => p.id)));
      } else {
        setApprovedIds(new Set());
      }

      if (merchRes.status === 'fulfilled') {
        setMerchants(Array.isArray(merchRes.value?.merchants) ? merchRes.value.merchants : []);
      } else if (merchRes.reason?.status === 404) {
        setMerchants([]);
      }

      if (custRes.status === 'fulfilled') {
        setCustomers(Array.isArray(custRes.value?.customers) ? custRes.value.customers : []);
      } else if (custRes.reason?.status === 404) {
        setCustomers([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleApproveProduct = async (product) => {
    setBusyId(`prod-${product.id}`);
    try {
      const res = await api.approveProduct(product.id);
      notify(res.message || `"${product.name}" approved.`, 'success');
      setApprovedIds((prev) => new Set([...prev, product.id]));
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmUserAction = async () => {
    if (!userActionTarget) return;
    const { user, action } = userActionTarget;
    setActionLoading(true);
    try {
      const res = action === 'block' ? await api.blockUser(user.id) : await api.unblockUser(user.id);
      notify(res.message || `User ${action}ed successfully.`, 'success');
      const nextStatus = action === 'block' ? 'BLOCKED' : 'Active';
      setMerchants((prev) => prev.map((m) => (m.id === user.id ? { ...m, status: nextStatus } : m)));
      setCustomers((prev) => prev.map((c) => (c.id === user.id ? { ...c, status: nextStatus } : c)));
      setUserActionTarget(null);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const pendingCount = products.filter((p) => !approvedIds.has(p.id)).length;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Admin Console</h1>
          <p>Approve merchant listings and manage customer and merchant account status.</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={fetchAll} disabled={loading}>
          <RefreshCw size={15} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <section className="kpi-grid" aria-label="Platform summary">
        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Total Products</div>
            <div className="kpi-value">{products.length}</div>
          </div>
          <span className="kpi-icon"><Package size={20} aria-hidden="true" /></span>
        </div>
        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Pending Approval</div>
            <div className="kpi-value">{pendingCount}</div>
          </div>
          <span className="kpi-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
            <Clock size={20} aria-hidden="true" />
          </span>
        </div>
        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Merchants</div>
            <div className="kpi-value">{merchants.length}</div>
          </div>
          <span className="kpi-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
            <Store size={20} aria-hidden="true" />
          </span>
        </div>
        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Customers</div>
            <div className="kpi-value">{customers.length}</div>
          </div>
          <span className="kpi-icon"><Users size={20} aria-hidden="true" /></span>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      <div className="tabs" role="tablist" aria-label="Admin sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'products'}
          className="tab-btn"
          onClick={() => setTab('products')}
        >
          <Package size={16} aria-hidden="true" />
          <span>Products ({products.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'merchants'}
          className="tab-btn"
          onClick={() => setTab('merchants')}
        >
          <Store size={16} aria-hidden="true" />
          <span>Merchants ({merchants.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'customers'}
          className="tab-btn"
          onClick={() => setTab('customers')}
        >
          <Users size={16} aria-hidden="true" />
          <span>Customers ({customers.length})</span>
        </button>
      </div>

      {loading ? (
        <div className="loading-box" role="status">
          <div className="spinner" aria-hidden="true" />
          <span>Loading platform records...</span>
        </div>
      ) : tab === 'products' ? (
        products.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon"><Package size={26} aria-hidden="true" /></span>
            <h2>No products found</h2>
            <p>Products added by merchants will appear here for moderation and approval.</p>
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-labelledby="admin-products-caption" className="table-wrapper">
            <table className="data-table">
              <caption id="admin-products-caption" className="visually-hidden">
                All platform products
              </caption>
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Brand</th>
                  <th scope="col">Category</th>
                  <th scope="col">Price</th>
                  <th scope="col">Stock</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const isApproved = approvedIds.has(p.id);
                  return (
                    <tr key={p.id}>
                      <th scope="row">
                        <div>{p.name}</div>
                        <div style={{ fontWeight: 400, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                          ID #{p.id}
                        </div>
                      </th>
                      <td data-label="Brand">{p.brand}</td>
                      <td data-label="Category" style={{ textTransform: 'capitalize' }}>{p.category}</td>
                      <td data-label="Price" style={{ fontWeight: 600 }}>{formatCurrency(p.price)}</td>
                      <td data-label="Stock">{p.stock}</td>
                      <td data-label="Status">
                        {isApproved ? (
                          <span className="badge badge-success">
                            <CheckCircle2 size={13} aria-hidden="true" />
                            Approved
                          </span>
                        ) : (
                          <span className="badge badge-warning">
                            <Clock size={13} aria-hidden="true" />
                            Pending
                          </span>
                        )}
                      </td>
                      <td data-label="Action">
                        <button
                          type="button"
                          className={`btn btn-sm ${isApproved ? 'btn-secondary' : 'btn-primary'}`}
                          disabled={isApproved || busyId === `prod-${p.id}`}
                          onClick={() => handleApproveProduct(p)}
                        >
                          <CheckCircle2 size={14} aria-hidden="true" />
                          <span>
                            {isApproved ? 'Live' : busyId === `prod-${p.id}` ? 'Approving...' : 'Approve'}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : tab === 'merchants' ? (
        merchants.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon"><Store size={26} aria-hidden="true" /></span>
            <h2>No merchants registered</h2>
            <p>Registered merchant accounts will appear here.</p>
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-labelledby="admin-merchants-caption" className="table-wrapper">
            <table className="data-table">
              <caption id="admin-merchants-caption" className="visually-hidden">
                Registered merchants
              </caption>
              <thead>
                <tr>
                  <th scope="col">Merchant</th>
                  <th scope="col">Email</th>
                  <th scope="col">Mobile</th>
                  <th scope="col">GST No</th>
                  <th scope="col">Address</th>
                  <th scope="col">Status</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody>
                {merchants.map((m) => {
                  const blocked = String(m.status).toUpperCase() === 'BLOCKED';
                  return (
                    <tr key={m.id}>
                      <th scope="row">
                        <div>{m.name}</div>
                        <div style={{ fontWeight: 400, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                          User ID #{m.id}
                        </div>
                      </th>
                      <td data-label="Email">{m.email}</td>
                      <td data-label="Mobile">{m.mobile}</td>
                      <td data-label="GST No" style={{ fontFamily: 'monospace' }}>{m.gstNo}</td>
                      <td data-label="Address" className="cell-truncate" title={m.address}>
                        {m.address}
                      </td>
                      <td data-label="Status">
                        <span className={`badge ${blocked ? 'badge-danger' : 'badge-success'}`}>
                          {blocked ? 'BLOCKED' : 'Active'}
                        </span>
                      </td>
                      <td data-label="Action">
                        {blocked ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setUserActionTarget({ user: m, action: 'unblock' })}
                          >
                            <ShieldCheck size={14} aria-hidden="true" />
                            <span>Unblock</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => setUserActionTarget({ user: m, action: 'block' })}
                          >
                            <ShieldBan size={14} aria-hidden="true" />
                            <span>Block</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : customers.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon"><Users size={26} aria-hidden="true" /></span>
          <h2>No customers registered</h2>
          <p>Registered customer accounts will appear here.</p>
        </div>
      ) : (
        <div tabIndex={0} role="region" aria-labelledby="admin-customers-caption" className="table-wrapper">
          <table className="data-table">
            <caption id="admin-customers-caption" className="visually-hidden">
              Registered customers
            </caption>
            <thead>
              <tr>
                <th scope="col">Customer</th>
                <th scope="col">Email</th>
                <th scope="col">Mobile</th>
                <th scope="col">Address</th>
                <th scope="col">Status</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => {
                const blocked = String(c.status).toUpperCase() === 'BLOCKED';
                return (
                  <tr key={c.id}>
                    <th scope="row">
                      <div>{c.name}</div>
                      <div style={{ fontWeight: 400, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                        User ID #{c.id}
                      </div>
                    </th>
                    <td data-label="Email">{c.email}</td>
                    <td data-label="Mobile">{c.mobile}</td>
                    <td data-label="Address" className="cell-truncate" title={c.address}>
                      {c.address}
                    </td>
                    <td data-label="Status">
                      <span className={`badge ${blocked ? 'badge-danger' : 'badge-success'}`}>
                        {blocked ? 'BLOCKED' : 'Active'}
                      </span>
                    </td>
                    <td data-label="Action">
                      {blocked ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setUserActionTarget({ user: c, action: 'unblock' })}
                        >
                          <ShieldCheck size={14} aria-hidden="true" />
                          <span>Unblock</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setUserActionTarget({ user: c, action: 'block' })}
                        >
                          <ShieldBan size={14} aria-hidden="true" />
                          <span>Block</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(userActionTarget)}
        title={
          userActionTarget?.action === 'block'
            ? `Block ${userActionTarget?.user?.name}?`
            : `Unblock ${userActionTarget?.user?.name}?`
        }
        message={
          userActionTarget?.action === 'block'
            ? `Blocking ${userActionTarget?.user?.email} will prevent them from signing in until unblocked.`
            : `Unblocking ${userActionTarget?.user?.email} will restore their account access immediately.`
        }
        confirmLabel={userActionTarget?.action === 'block' ? 'Block user' : 'Unblock user'}
        variant={userActionTarget?.action === 'block' ? 'danger' : 'primary'}
        loading={actionLoading}
        onConfirm={handleConfirmUserAction}
        onCancel={() => setUserActionTarget(null)}
      />
    </div>
  );
}
