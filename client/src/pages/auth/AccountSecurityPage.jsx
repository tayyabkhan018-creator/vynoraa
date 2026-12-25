import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import PasswordRules from '../../components/auth/PasswordRules';
import { dashboardPath } from '../../utils/dashboardPath';
import { isStrongPassword, WEAK_PASSWORD_MESSAGE } from '../../utils/password';

export default function AccountSecurityPage() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!isStrongPassword(newPassword)) {
      setError(WEAK_PASSWORD_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.put('/auth/password', { currentPassword, newPassword });
      if (res.status === 'success') {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setSuccess('Your password has been updated.');
      }
    } catch (err) {
      setError(err.message || 'Could not update your password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-ground">
      <header className="bg-street-sky px-4 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center">
            <img src="/logo.svg" alt="VYNORA" className="h-8 w-auto" />
          </Link>
          <Link
            to={dashboardPath(user?.role)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink-primary"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to portal
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10">
        <section className="bg-surface-panel border border-surface-border rounded-xl shadow-sm p-6 sm:p-8">
          <div className="flex items-start gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-brand-50 border border-brand-200 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-brand-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-ink-primary">Account Security</h1>
              <p className="mt-1 text-sm text-ink-muted">
                Change the password for <strong className="text-ink-secondary">{user?.email}</strong>.
                Your current password is required.
              </p>
              {user?.role !== 'admin' && (
                <p className="mt-1 text-sm text-ink-muted">
                  Don't know your current password?{' '}
                  <Link to="/forgot-password" state={{ email: user?.email }} className="font-semibold text-brand-600 hover:text-brand-700">
                    Get a reset link
                  </Link>
                </p>
              )}
            </div>
          </div>

          {error && (
            <div role="alert" className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
            <label className="block">
              <span className="block text-xs font-semibold text-ink-secondary mb-1.5">Current password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-ink-secondary mb-1.5">New password</span>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                aria-describedby="password-rules"
                className="w-full px-3 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
              />
            </label>
            <PasswordRules id="password-rules" password={newPassword} />

            <label className="block">
              <span className="block text-xs font-semibold text-ink-secondary mb-1.5">Confirm new password</span>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
