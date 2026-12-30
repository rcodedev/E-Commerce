import { useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, User } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PasswordInput } from '../components/PasswordInput';

export function ProfilePage() {
  const { user, email, role } = useAuth();
  const { notify } = useToast();

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!oldPassword || !newPassword) {
      setError('Both current and new passwords are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.updatePassword({ oldPassword, newPassword });
      setSuccess(res.message || 'Password updated successfully.');
      notify('Password updated successfully.', 'success');
      setOldPassword('');
      setNewPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Account Profile</h1>
          <p>View your account details and update your password.</p>
        </div>
      </div>

      <div className="profile-grid">
        <section className="card" aria-labelledby="profile-info-heading">
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
              <User size={20} color="var(--accent)" aria-hidden="true" />
              <h2 id="profile-info-heading" style={{ fontSize: '1.15rem' }}>Profile Information</h2>
            </div>

            <dl className="profile-dl">
              <div>
                <dt>Name</dt>
                <dd>{user?.name || '—'}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user?.email || email || '—'}</dd>
              </div>
              <div>
                <dt>Mobile</dt>
                <dd>{user?.mobile ?? '—'}</dd>
              </div>
              <div style={{ borderBottom: 0, paddingBottom: 0 }}>
                <dt>Role</dt>
                <dd>
                  <span className={`role-chip ${(user?.role || role || '').toLowerCase()}`}>
                    {user?.role || role || 'USER'}
                  </span>
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="card" aria-labelledby="password-heading">
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem' }}>
              <KeyRound size={20} color="var(--accent)" aria-hidden="true" />
              <h2 id="password-heading" style={{ fontSize: '1.15rem' }}>Update Password</h2>
            </div>

            {error && (
              <div className="alert alert-error" role="alert" style={{ marginBottom: '1rem' }}>
                <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="alert alert-success" role="status" style={{ marginBottom: '1rem' }}>
                <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handlePasswordUpdate} className="form-stack">
              <PasswordInput
                id="old-password"
                name="oldPassword"
                label="Current password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                autoComplete="current-password"
                enterKeyHint="next"
              />
              <PasswordInput
                id="new-password"
                name="newPassword"
                label="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                enterKeyHint="done"
              />
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Updating...' : 'Save new password'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
