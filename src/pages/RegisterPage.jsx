import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, MailCheck, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { PasswordInput } from '../components/PasswordInput';

export function RegisterPage() {
  const { notify } = useToast();
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState('CUSTOMER'); // CUSTOMER | MERCHANT
  const [step, setStep] = useState('details'); // details | otp

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    mobile: '',
    address: '',
    gstNo: '',
  });
  const [otp, setOtp] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const otpHeadingRef = useRef(null);

  useEffect(() => {
    if (step === 'otp') {
      otpHeadingRef.current?.focus();
    }
  }, [step]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const validateDetails = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Full name is required.';
    if (!form.email.trim()) next.email = 'Email is required.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!form.password || form.password.length < 4) {
      next.password = 'Password must be at least 4 characters.';
    }
    const digits = form.mobile.replace(/\D/g, '');
    if (!digits || digits.length < 10) {
      next.mobile = 'Enter a valid 10-digit mobile number.';
    }
    if (!form.address.trim()) next.address = 'Address is required.';
    if (accountType === 'MERCHANT' && !form.gstNo.trim()) {
      next.gstNo = 'GST number is required for merchant accounts.';
    }
    return next;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setServerError('');
    setInfoMessage('');

    const nextErrors = validateDetails();
    setErrors(nextErrors);
    const firstKey = Object.keys(nextErrors)[0];
    if (firstKey) {
      document.getElementById(`reg-${firstKey}`)?.focus();
      return;
    }

    const mobileNum = Number(form.mobile.replace(/\D/g, ''));
    const basePayload = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      mobile: mobileNum,
      address: form.address.trim(),
    };

    setSubmitting(true);
    try {
      const res =
        accountType === 'MERCHANT'
          ? await api.registerMerchant({ ...basePayload, gstNo: form.gstNo.trim() })
          : await api.registerCustomer(basePayload);
      setInfoMessage(res.message || 'OTP sent to your email. Verify within 5 minutes.');
      setStep('otp');
      setCooldown(30);
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setServerError('');
    setInfoMessage('');

    const cleanedOtp = otp.replace(/\D/g, '');
    if (!form.email.trim()) {
      setServerError('Email is required to verify OTP.');
      return;
    }
    if (cleanedOtp.length !== 6) {
      setErrors({ otp: 'Enter the 6-digit OTP sent to your email.' });
      document.getElementById('reg-otp')?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const payload = { email: form.email.trim(), otp: Number(cleanedOtp) };
      const res =
        accountType === 'MERCHANT'
          ? await api.verifyMerchantOtp(payload)
          : await api.verifyCustomerOtp(payload);
      notify(res.message || 'Account created successfully! Please sign in.', 'success', 5500);
      navigate('/login');
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!form.email.trim()) {
      setServerError('Enter your registered email address first.');
      return;
    }
    setServerError('');
    setInfoMessage('');
    setResending(true);
    try {
      const res =
        accountType === 'MERCHANT'
          ? await api.resendMerchantOtp(form.email.trim())
          : await api.resendCustomerOtp(form.email.trim());
      setInfoMessage(res.message || 'OTP resent successfully.');
      setCooldown(30);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="container auth-shell">
      <section className="auth-card" aria-labelledby="register-heading">
        <ol className="step-tracker" aria-label="Registration progress">
          <li className={step === 'otp' ? 'done' : ''} aria-current={step === 'details' ? 'step' : undefined}>
            1. Account details
          </li>
          <li aria-current={step === 'otp' ? 'step' : undefined}>
            2. Verify OTP
          </li>
        </ol>

        <div className="segmented" role="tablist" aria-label="Account type">
          <button
            type="button"
            role="tab"
            aria-selected={accountType === 'CUSTOMER'}
            onClick={() => {
              setAccountType('CUSTOMER');
              setErrors({});
              setServerError('');
            }}
          >
            Customer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={accountType === 'MERCHANT'}
            onClick={() => {
              setAccountType('MERCHANT');
              setErrors({});
              setServerError('');
            }}
          >
            Merchant
          </button>
        </div>

        {step === 'details' ? (
          <>
            <h1 id="register-heading">
              Create {accountType === 'MERCHANT' ? 'merchant' : 'customer'} account
            </h1>
            <p className="auth-subtitle">
              We’ll email a 6-digit OTP to verify your account before activation.
            </p>

            {serverError && (
              <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
                <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleRegister} noValidate className="form-stack">
              <div className="field">
                <label htmlFor="reg-name">
                  Full name <span className="required-star" aria-hidden="true">*</span>
                </label>
                <input
                  id="reg-name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  aria-invalid={errors.name ? 'true' : undefined}
                />
                {errors.name && <span className="field-error" role="alert">{errors.name}</span>}
              </div>

              <div className="field">
                <label htmlFor="reg-email">
                  Email <span className="required-star" aria-hidden="true">*</span>
                </label>
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  autoComplete="username"
                  spellCheck="false"
                  enterKeyHint="next"
                  required
                  aria-invalid={errors.email ? 'true' : undefined}
                />
                {errors.email && <span className="field-error" role="alert">{errors.email}</span>}
              </div>

              <PasswordInput
                id="reg-password"
                name="password"
                label="Password"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                autoComplete="new-password"
                enterKeyHint="next"
                error={errors.password}
              />

              <div className="field">
                <label htmlFor="reg-mobile">
                  Mobile number <span className="required-star" aria-hidden="true">*</span>
                </label>
                <input
                  id="reg-mobile"
                  name="mobile"
                  type="tel"
                  inputMode="numeric"
                  value={form.mobile}
                  onChange={(e) => updateField('mobile', e.target.value)}
                  autoComplete="tel"
                  enterKeyHint="next"
                  placeholder="9876543210"
                  required
                  aria-invalid={errors.mobile ? 'true' : undefined}
                />
                {errors.mobile && <span className="field-error" role="alert">{errors.mobile}</span>}
              </div>

              {accountType === 'MERCHANT' && (
                <div className="field">
                  <label htmlFor="reg-gstNo">
                    GST Number <span className="required-star" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="reg-gstNo"
                    name="gstNo"
                    type="text"
                    value={form.gstNo}
                    onChange={(e) => updateField('gstNo', e.target.value.toUpperCase())}
                    autoComplete="off"
                    spellCheck="false"
                    enterKeyHint="next"
                    placeholder="22AAAAA0000A1Z5"
                    required
                    aria-invalid={errors.gstNo ? 'true' : undefined}
                  />
                  {errors.gstNo && <span className="field-error" role="alert">{errors.gstNo}</span>}
                </div>
              )}

              <div className="field">
                <label htmlFor="reg-address">
                  Address <span className="required-star" aria-hidden="true">*</span>
                </label>
                <textarea
                  id="reg-address"
                  name="address"
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  autoComplete="street-address"
                  enterKeyHint="done"
                  required
                  aria-invalid={errors.address ? 'true' : undefined}
                />
                {errors.address && <span className="field-error" role="alert">{errors.address}</span>}
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? 'Sending OTP...' : 'Send verification OTP'}
              </button>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setServerError('');
                  setStep('otp');
                }}
              >
                Already received an OTP? Verify now
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 id="register-heading" ref={otpHeadingRef} tabIndex={-1}>
              Verify your email
            </h1>
            <p className="auth-subtitle">
              Enter the 6-digit code sent to your {accountType.toLowerCase()} email address.
            </p>

            {infoMessage && (
              <div className="alert alert-success" role="status" style={{ marginBottom: '1rem' }}>
                <MailCheck size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{infoMessage}</span>
              </div>
            )}

            {serverError && (
              <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
                <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} noValidate className="form-stack">
              <div className="field">
                <label htmlFor="otp-email">
                  Email <span className="required-star" aria-hidden="true">*</span>
                </label>
                <input
                  id="otp-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  autoComplete="username"
                  spellCheck="false"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="reg-otp">
                  6-digit OTP <span className="required-star" aria-hidden="true">*</span>
                </label>
                <input
                  id="reg-otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (errors.otp) setErrors((p) => ({ ...p, otp: '' }));
                  }}
                  placeholder="123456"
                  enterKeyHint="done"
                  style={{ letterSpacing: '0.28em', fontWeight: 700, fontSize: '1.15rem' }}
                  aria-invalid={errors.otp ? 'true' : undefined}
                />
                <span className="field-hint">Codes expire after 5 minutes (stored in Redis).</span>
                {errors.otp && <span className="field-error" role="alert">{errors.otp}</span>}
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                {submitting ? 'Verifying...' : 'Verify & create account'}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setStep('details')}
                >
                  Back to details
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleResendOtp}
                  disabled={resending || cooldown > 0}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  <span>{cooldown > 0 ? `Resend in ${cooldown}s` : resending ? 'Sending...' : 'Resend OTP'}</span>
                </button>
              </div>
            </form>
          </>
        )}

        <p className="auth-footer-text">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </div>
  );
}
