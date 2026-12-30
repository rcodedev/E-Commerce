import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../lib/api';
import { formatCurrency } from '../lib/format';

export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.getOrders();
        if (active) setOrders(Array.isArray(data?.orders) ? data.orders : []);
      } catch (err) {
        if (active) {
          if (err.status === 404) setOrders([]);
          else setError(err.message);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="container">
        <div className="loading-box" role="status">
          <div className="spinner" aria-hidden="true" />
          <span>Loading your order history...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Your Orders</h1>
          <p>Track past purchases, payment IDs, and delivery addresses.</p>
        </div>
        <Link to="/" className="btn btn-secondary btn-sm">
          Shop more
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: '1.25rem' }}>
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">
            <ClipboardList size={26} aria-hidden="true" />
          </span>
          <h2>No orders yet</h2>
          <p>Once you complete checkout from your cart, your orders will appear here.</p>
          <Link to="/" className="btn btn-primary">
            Browse products
          </Link>
        </div>
      ) : (
        orders.map((order, idx) => {
          const isPaid = Boolean(order.paymentId);
          return (
            <article key={order.orderId || idx} className="card order-card">
              <div className="order-header">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem' }}>
                  <div>
                    <div style={{ color: 'var(--ink-muted)', fontSize: '0.78rem', textTransform: 'uppercase', fontWeight: 700 }}>
                      Order ID
                    </div>
                    <div style={{ fontWeight: 600, fontFamily: 'monospace' }}>{order.orderId || '—'}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--ink-muted)', fontSize: '0.78rem', textTransform: 'uppercase', fontWeight: 700 }}>
                      Payment ID
                    </div>
                    <div style={{ fontWeight: 600, fontFamily: 'monospace' }}>{order.paymentId || 'Pending'}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--ink-muted)', fontSize: '0.78rem', textTransform: 'uppercase', fontWeight: 700 }}>
                      Total Amount
                    </div>
                    <div style={{ fontWeight: 700 }}>{formatCurrency(order.amount)}</div>
                  </div>
                </div>

                {isPaid ? (
                  <span className="badge badge-success">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Paid
                  </span>
                ) : (
                  <span className="badge badge-warning">
                    <Clock size={14} aria-hidden="true" />
                    Awaiting payment
                  </span>
                )}
              </div>

              <div className="order-items">
                {(order.items || []).map((item, i) => (
                  <div key={`${item.productId}-${i}`} className="order-item-row">
                    <div>
                      <strong>{item.name}</strong>
                      <div style={{ color: 'var(--ink-muted)', fontSize: '0.84rem' }}>
                        {item.brand} · Size {item.size} · Qty {item.quantity}
                      </div>
                    </div>
                    <span style={{ fontWeight: 600 }}>
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}

                <div
                  style={{
                    borderTop: '1px solid var(--surface-subtle)',
                    paddingTop: '0.65rem',
                    marginTop: '0.25rem',
                    fontSize: '0.88rem',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  <strong>Delivery address:</strong> {order.address}
                </div>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
