import { Routes, Route, Link } from 'react-router-dom';
import { Layout } from './components/Layout';
import { RequireAuth } from './components/RequireAuth';
import { StorefrontPage } from './pages/StorefrontPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { CartPage } from './pages/CartPage';
import { OrdersPage } from './pages/OrdersPage';
import { MerchantDashboardPage } from './pages/MerchantDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function NotFoundPage() {
  return (
    <div className="container">
      <div className="empty-state">
        <h1>404 — Page not found</h1>
        <p>The page you are looking for does not exist or has been moved.</p>
        <Link to="/" className="btn btn-primary">
          Back to store
        </Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<StorefrontPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/profile"
          element={
            <RequireAuth allowedRoles={['ADMIN', 'MERCHANT', 'CUSTOMER']}>
              <ProfilePage />
            </RequireAuth>
          }
        />

        <Route
          path="/cart"
          element={
            <RequireAuth allowedRoles={['CUSTOMER']}>
              <CartPage />
            </RequireAuth>
          }
        />

        <Route
          path="/orders"
          element={
            <RequireAuth allowedRoles={['CUSTOMER']}>
              <OrdersPage />
            </RequireAuth>
          }
        />

        <Route
          path="/merchant"
          element={
            <RequireAuth allowedRoles={['MERCHANT']}>
              <MerchantDashboardPage />
            </RequireAuth>
          }
        />

        <Route
          path="/admin"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <AdminDashboardPage />
            </RequireAuth>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
