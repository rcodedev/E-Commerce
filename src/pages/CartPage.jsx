import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Plus, Minus, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import { formatCurrency } from '../lib/format';
import { loadRazorpayScript } from '../lib/razorpay';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { CategoryIcon, getVisualStyle } from '../components/CategoryVisual';

export function CartPage() {
  const { items, loading, subtotal, refreshCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [address, setAddress] = useState('');
  const [busyProductId, setBusyProductId] = useState(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  const handleIncrease = async (item) => {
    setBusyProductId(item.productId);
    try {
      await api.addToCart(item.productId, item.size || 'FREE');
      await refreshCart();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusyProductId(null);
    }
  };

  const handleDecrease = async (item) => {
    setBusyProductId(item.productId);
    try {
      await api.removeFromCart(item.productId);
      await refreshCart();
      if (item.quantity <= 1) {
        notify(`${item.name} removed from cart.`, 'info');
      }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusyProductId(null);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setCheckoutError('');

    if (!address.trim()) {
      setCheckoutError('Please enter a delivery address before proceeding to payment.');
      document.getElementById('checkout-address')?.focus();
      return;
    }

    setCheckingOut(true);
    try {
      const res = await api.buyFromCart(address.trim());
      const payment = res.order;

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        setCheckoutError(
          `Order created (${payment.orderId}), but Razorpay Checkout failed to load. Check your internet connection.`
        );
        return;
      }

      const rzp = new window.Razorpay({
        key: payment.key,
        amount: Math.round(payment.amount),
        currency: payment.currency || 'INR',
        name: 'ShopStack',
        description: `Order payment for ${payment.name || 'Customer'}`,
        order_id: payment.orderId,
        prefill: {
          name: payment.name,
          email: payment.email,
          contact: payment.contact ? String(payment.contact) : '',
        },
        notes: {
          address: address.trim(),
        },
        theme: {
          color: '#0f6e56',
        },
        handler: async (response) => {
          try {
            const confirmRes = await api.confirmPayment(
              payment.callBackUrl,
              response.razorpay_payment_id
            );
            notify(confirmRes.message || 'Payment successful! Order placed.', 'success', 6000);
            await refreshCart();
            navigate('/orders');
          } catch (confirmErr) {
            setCheckoutError(confirmErr.message || 'Payment succeeded, but order confirmation failed.');
            notify(confirmErr.message, 'error');
          }
        },
        modal: {
          ondismiss: () => {
            notify('Payment cancelled before completion.', 'warning');
          },
        },
      });

      rzp.on('payment.failed', (response) => {
        const desc = response?.error?.description || 'Payment failed. Please try again.';
        setCheckoutError(desc);
        notify(desc, 'error');
      });

      rzp.open();
    } catch (err) {
      setCheckoutError(err.message);
    } finally {
      setCheckingOut(false);
    }
  };

  if (loading && items.length === 0) {
    return (
      <div className="container">
        <div className="loading-box" role="status">
          <div className="spinner" aria-hidden="true" />
          <span>Loading your cart...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Your Cart</h1>
          <p>Review quantities, enter your delivery address, and pay securely via Razorpay.</p>
        </div>
        <Link to="/" className="btn btn-secondary btn-sm">
          Continue shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-icon">
            <ShoppingCart size={26} aria-hidden="true" />
          </span>
          <h2>Your cart is empty</h2>
          <p>Browse our approved catalog to add items to your cart.</p>
          <Link to="/" className="btn btn-primary">
            Explore products
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="card" aria-label="Cart items">
            {items.map((item) => {
              const visual = getVisualStyle(item.category);
              const busy = busyProductId === item.productId;
              return (
                <article key={`${item.productId}-${item.size}`} className="cart-item">
                  <div className="cart-item-thumb" style={{ background: visual.background }}>
                    <CategoryIcon category={item.category} size={30} color={visual.color} />
                  </div>

                  <div className="cart-item-info">
                    <h3>{item.name}</h3>
                    <div className="cart-item-meta">
                      {item.brand} · {item.category} · Size <strong>{item.size}</strong>
                    </div>
                    <div style={{ marginTop: '0.35rem', fontWeight: 700 }}>
                      {formatCurrency(item.price)}
                      <span style={{ color: 'var(--ink-muted)', fontWeight: 400, fontSize: '0.84rem' }}>
                        {' '}each
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.45rem' }}>
                    <div className="qty-control" role="group" aria-label={`Quantity for ${item.name}`}>
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        disabled={busy}
                        onClick={() => handleDecrease(item)}
                      >
                        <Minus size={15} aria-hidden="true" />
                      </button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        disabled={busy}
                        onClick={() => handleIncrease(item)}
                      >
                        <Plus size={15} aria-hidden="true" />
                      </button>
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                </article>
              );
            })}
          </section>

          <aside className="card" aria-labelledby="order-summary-heading">
            <div className="card-body">
              <h2 id="order-summary-heading" style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>
                Order Summary
              </h2>

              <div className="summary-row">
                <span>Items ({items.reduce((s, i) => s + i.quantity, 0)})</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="summary-row">
                <span>Shipping</span>
                <span style={{ color: 'var(--accent)', fontWeight: 600 }}>Free</span>
              </div>
              <div className="summary-row summary-total">
                <span>Total</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>

              {checkoutError && (
                <div className="alert alert-error" role="alert" style={{ marginTop: '1rem' }}>
                  <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{checkoutError}</span>
                </div>
              )}

              <form onSubmit={handleCheckout} className="form-stack" style={{ marginTop: '1.25rem' }}>
                <div className="field">
                  <label htmlFor="checkout-address">
                    Delivery address <span className="required-star" aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="checkout-address"
                    name="address"
                    autoComplete="street-address"
                    required
                    placeholder="Street, city, state, PIN code..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-block" disabled={checkingOut}>
                  <ShieldCheck size={17} aria-hidden="true" />
                  <span>{checkingOut ? 'Preparing checkout...' : `Pay ${formatCurrency(subtotal)}`}</span>
                </button>
              </form>

              <p style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: '0.85rem', textAlign: 'center' }}>
                Secured by Razorpay test checkout (INR)
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
