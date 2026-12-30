import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated, role } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const isCustomer = isAuthenticated && role === 'CUSTOMER';

  const refreshCart = useCallback(async () => {
    if (!isCustomer) {
      setItems([]);
      return [];
    }
    setLoading(true);
    try {
      const data = await api.getCart();
      const next = Array.isArray(data?.items) ? data.items : [];
      setItems(next);
      return next;
    } catch (err) {
      // Backend returns 404 "No Items in Cart" when cart is empty
      if (err.status === 404) {
        setItems([]);
        return [];
      }
      return [];
    } finally {
      setLoading(false);
    }
  }, [isCustomer]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.quantity || 0) * Number(item.price || 0),
    0
  );

  return (
    <CartContext.Provider value={{ items, loading, itemCount, subtotal, refreshCart, setItems }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
