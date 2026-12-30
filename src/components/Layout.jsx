import { useRef } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  ShoppingCart,
  Package,
  Store,
  ShieldCheck,
  User,
  LogOut,
  Menu,
  ClipboardList,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export function Layout() {
  const { isAuthenticated, role, user, email, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const popoverRef = useRef(null);

  const closeMenu = () => {
    const el = popoverRef.current;
    if (el && typeof el.hidePopover === 'function' && el.matches?.(':popover-open')) {
      el.hidePopover();
    }
  };

  const handleLogout = () => {
    closeMenu();
    logout();
    navigate('/login');
  };

  const displayName = user?.name || email?.split('@')[0] || 'Account';

  const navItems = [
    { to: '/', label: 'Store', icon: ShoppingBag, show: true },
    { to: '/cart', label: 'Cart', icon: ShoppingCart, show: role === 'CUSTOMER', badge: itemCount },
    { to: '/orders', label: 'Orders', icon: ClipboardList, show: role === 'CUSTOMER' },
    { to: '/merchant', label: 'Merchant Hub', icon: Store, show: role === 'MERCHANT' },
    { to: '/admin', label: 'Admin Console', icon: ShieldCheck, show: role === 'ADMIN' },
    { to: '/profile', label: 'Profile', icon: User, show: isAuthenticated },
  ].filter((item) => item.show);

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-link" onClick={closeMenu}>
            <span className="brand-mark" aria-hidden="true">
              <Package size={20} strokeWidth={2.2} />
            </span>
            <span>ShopStack</span>
          </Link>

          <nav className="site-nav" aria-label="Primary">
            <ul className="desktop-nav-links" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {navItems.map(({ to, label, icon: Icon, badge }) => (
                <li key={to}>
                  <NavLink to={to} end={to === '/'} className="nav-link">
                    <Icon size={17} aria-hidden="true" />
                    <span>{label}</span>
                    {badge > 0 && (
                      <span className="nav-badge" aria-label={`${badge} items in cart`}>
                        {badge}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>

            <div className="nav-actions">
              {isAuthenticated ? (
                <>
                  <span className={`role-chip ${role?.toLowerCase() || ''}`}>
                    {role || 'USER'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleLogout}
                    title={`Signed in as ${displayName}`}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-ghost btn-sm">
                    Sign in
                  </Link>
                  <Link to="/register" className="btn btn-dark btn-sm">
                    Create account
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-controls="mobile-site-menu"
              {...({ popovertarget: 'mobile-site-menu', popovertargetaction: 'toggle' })}
            >
              <Menu size={18} aria-hidden="true" />
              <span>Menu</span>
            </button>

            <div
              id="mobile-site-menu"
              ref={popoverRef}
              className="mobile-menu-popover"
              {...({ popover: 'auto' })}
            >
              <ul className="mobile-menu-list">
                {navItems.map(({ to, label, icon: Icon, badge }) => (
                  <li key={to}>
                    <NavLink to={to} end={to === '/'} className="nav-link" onClick={closeMenu}>
                      <Icon size={17} aria-hidden="true" />
                      <span>{label}</span>
                      {badge > 0 && <span className="nav-badge">{badge}</span>}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <hr className="mobile-menu-divider" />
              {isAuthenticated ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{displayName}</span>
                    <span className={`role-chip ${role?.toLowerCase() || ''}`}>{role}</span>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm btn-block" onClick={handleLogout}>
                    <LogOut size={16} aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '0.45rem' }}>
                  <Link to="/login" className="btn btn-secondary btn-sm btn-block" onClick={closeMenu}>
                    Sign in
                  </Link>
                  <Link to="/register" className="btn btn-dark btn-sm btn-block" onClick={closeMenu}>
                    Create account
                  </Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main id="main-content" className="page-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>© {new Date().getFullYear()} ShopStack — React frontend for Spring Boot E-Commerce API</span>
          <span>Secure JWT · Customer · Merchant · Admin</span>
        </div>
      </footer>
    </>
  );
}
