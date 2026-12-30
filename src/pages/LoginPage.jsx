import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getHomePathForRole } from '../lib/format';
import { PasswordInput } from '../components/PasswordInput';

export function LoginPage() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateField = (field, value) => {
    if (field === 'email') {
      if (!value.trim()) return 'Email is required.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return 'Enter a valid email address.';
    }
    if (field === 'password' && !value) {
      return 'Password is required.';
    }
    return '';
  };

  const handleBlur = (field, value) => {
    const msg = validateField(field, value);
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const nextErrors = {
      email: validateField('email', email),
      password: validateField('password', password),
    };
    setErrors(nextErrors);

    if (nextErrors.email || nextErrors.password) {
      const firstId = nextErrors.email ? 'login-email' : 'login-password';
      document.getElementById(firstId)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const { role } = await login(email.trim(), password);
      notify('Signed in successfully.', 'success');
      const from = location.state?.from;
      const target = from && from !== '/login' ? from : getHomePathForRole(role);
      navigate(target, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container auth-shell">
      <section className="auth-card" aria-labelledby="login-heading">
        <h1 id="login-heading">Sign in to ShopStack</h1>
        <p className="auth-subtitle">Access your customer cart, merchant hub, or admin console.</p>

        {serverError && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: '1.1rem' }}>
            <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="form-stack">
          <div className="field">
            <label htmlFor="login-email">
              Email <span className="required-star" aria-hidden="true">*</span>
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: '' }));
              }}
              onBlur={(e) => handleBlur('email', e.target.value)}
              autoComplete="username"
              spellCheck="false"
              enterKeyHint="next"
              required
              placeholder="you@example.com"
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
            />
            {errors.email && (
              <span id="login-email-error" className="field-error" role="alert">
                {errors.email}
              </span>
            )}
          </div>

          <PasswordInput
            id="login-password"
            name="password"
            label="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((p) => ({ ...p, password: '' }));
            }}
            onBlur={(e) => handleBlur('password', e.target.value)}
            autoComplete="current-password"
            enterKeyHint="done"
            error={errors.password}
          />

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="auth-footer-text">
          New to ShopStack? <Link to="/register">Create an account</Link>
        </p>
      </section>
    </div>
  );
}
