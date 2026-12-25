import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Mail, RefreshCw, ShieldCheck, UserPlus } from 'lucide-react';
import { api } from '../../services/api';
import { isStrongPassword } from '../../utils/password';

export default function AdminAccessPanel() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    const fetchAdmins = async () => {
      setLoading(true);
      try {
        const res = await api.get('/admin/admins');
        if (active && res.status === 'success') {
          setAdmins(res.data?.admins || []);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load admin accounts.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAdmins();
    return () => {
      active = false;
    };
  }, []);

  const handleCreateAdmin = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 12 || !isStrongPassword(password)) {
      setError('Use at least 12 characters with a capital letter, a number and a special character.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setCreating(true);
    try {
      const res = await api.post('/admin/admins', { email, password });
      if (res.status === 'success' && res.data?.admin) {
        setAdmins((current) => [...current, res.data.admin]);
        setEmail('');
        setPassword('');
        setConfirmPassword('');
        setSuccess('Admin account created. Share the temporary password securely.');
      }
    } catch (err) {
      setError(err.message || 'Failed to create admin account.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="space-y-6 animate-fade-in">
      <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm">
        <div className="flex items-start gap-3 mb-5">
          <div className="w-10 h-10 rounded-lg bg-brand-50 border border-brand-200 flex items-center justify-center">
            <UserPlus className="w-5 h-5 text-brand-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink-primary">Create Admin Account</h2>
            <p className="mt-1 text-xs text-ink-muted">
              New admins can access the full control center. Use a unique email and a strong initial password.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            {success}
          </div>
        )}

        <form onSubmit={handleCreateAdmin} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <label className="block">
            <span className="block text-xs font-semibold text-ink-secondary mb-1.5">Email address</span>
            <span className="relative block">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
              <input
                type="email"
                required
                maxLength={191}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                placeholder="admin@example.com"
              />
            </span>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-ink-secondary mb-1.5">Initial password</span>
            <span className="relative block">
              <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
              <input
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                placeholder="At least 12 characters"
              />
            </span>
          </label>

          <label className="block">
            <span className="block text-xs font-semibold text-ink-secondary mb-1.5">Confirm password</span>
            <input
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
              placeholder="Re-enter password"
            />
          </label>

          <button
            type="submit"
            disabled={creating}
            className="md:col-start-3 inline-flex justify-center items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg disabled:opacity-50"
          >
            {creating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            Create Admin
          </button>
        </form>
        <p className="mt-3 text-xs text-ink-muted">
          Admin passwords need at least 12 characters with a capital letter, a number and a special character. Ask each new admin to change their password after signing in.
        </p>
      </div>

      <div className="bg-surface-panel border border-surface-border rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-surface-border flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-brand-600" />
          <h2 className="text-base font-bold text-ink-primary">Admin Accounts</h2>
        </div>
        {loading ? (
          <div className="py-10 text-center text-sm text-ink-muted">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-brand-600" />
            Loading admin accounts...
          </div>
        ) : admins.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-muted">No admin accounts found.</p>
        ) : (
          <ul className="divide-y divide-surface-border">
            {admins.map((admin) => (
              <li key={admin.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-ink-primary">{admin.email}</p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Added {new Date(admin.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    admin.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {admin.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
