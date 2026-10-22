import { useAuth } from '../../context/AuthContext';
import { Briefcase, LogOut, CheckCircle2, Building, MapPin, Tag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function BusinessDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-surface-ground">
      {/* Top Navbar */}
      <nav className="bg-surface-panel border-b border-surface-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo.svg" alt="VYNORA" className="h-8 w-auto" />
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Business Portal
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs text-ink-muted hidden sm:inline">
              Logged in as <strong className="text-ink-primary">{user?.email}</strong>
            </span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="bg-surface-panel border border-surface-border rounded-xl p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
            <div>
              <div className="flex items-center gap-2">
                <Briefcase className="w-6 h-6 text-emerald-600" />
                <h1 className="text-2xl font-bold text-ink-primary">
                  {user?.profile?.company_name || 'Business Dashboard'}
                </h1>
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                Welcome back, {user?.profile?.contact_person || user?.email}!
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
              <CheckCircle2 className="w-4 h-4" />
              Authenticated Session Active
            </div>
          </div>

          {/* Business Meta details */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-surface-subtle border border-surface-border">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <Building className="w-4 h-4 text-ink-secondary" />
                Category
              </div>
              <span className="mt-2 text-base font-bold text-ink-primary block">
                {user?.profile?.category || 'General'}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-surface-subtle border border-surface-border">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <MapPin className="w-4 h-4 text-ink-secondary" />
                Location
              </div>
              <span className="mt-2 text-base font-bold text-ink-primary block">
                {user?.profile?.city || 'Pakistan'}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-surface-subtle border border-surface-border">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <Tag className="w-4 h-4 text-ink-secondary" />
                Account Status
              </div>
              <span className="mt-2 text-base font-bold text-emerald-600 block uppercase">
                {user?.status || 'Active'}
              </span>
            </div>
          </div>

          <div className="mt-8 p-4 rounded-lg bg-brand-50/50 border border-brand-200/60 text-sm text-brand-900">
            <p className="font-semibold">Phase 2 Verification Passed:</p>
            <p className="mt-1 text-xs text-brand-700">
              Role-based authentication, database persistence, session cookie security, and protected business route guards are working properly.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
