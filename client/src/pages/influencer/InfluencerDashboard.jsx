import { useAuth } from '../../context/AuthContext';
import { Sparkles, LogOut, CheckCircle2, MapPin, Tag, Coins } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function InfluencerDashboard() {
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
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
              Creator Portal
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
                <Sparkles className="w-6 h-6 text-rose-500" />
                <h1 className="text-2xl font-bold text-ink-primary">
                  {user?.profile?.full_name || 'Creator Dashboard'}
                </h1>
                {user?.profile?.is_verified && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200">
                    Verified Creator
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                @{user?.profile?.username || 'creator'} &bull; {user?.profile?.niche || 'Lifestyle'}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
              <CheckCircle2 className="w-4 h-4" />
              Creator Session Active
            </div>
          </div>

          {/* Influencer Meta details */}
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-surface-subtle border border-surface-border">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <Tag className="w-4 h-4 text-ink-secondary" />
                Primary Niche
              </div>
              <span className="mt-2 text-base font-bold text-ink-primary block">
                {user?.profile?.niche || 'Lifestyle'}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-surface-subtle border border-surface-border">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <MapPin className="w-4 h-4 text-ink-secondary" />
                Home City
              </div>
              <span className="mt-2 text-base font-bold text-ink-primary block">
                {user?.profile?.city || 'Pakistan'}
              </span>
            </div>

            <div className="p-4 rounded-lg bg-surface-subtle border border-surface-border">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                <Coins className="w-4 h-4 text-ink-secondary" />
                Min Collaboration Rate
              </div>
              <span className="mt-2 text-base font-bold text-emerald-600 block">
                PKR {Number(user?.profile?.min_rate || 0).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Quick Action Navigation */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => navigate('/influencer/collaborations')}
              className="p-5 rounded-xl border border-brand-500/30 bg-brand-500/[0.04] hover:bg-brand-500/[0.08] flex items-center justify-between transition-colors text-left"
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-600 block mb-1">
                  Deliverables
                </span>
                <h3 className="text-base font-bold text-ink-primary">My Collaborations</h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Submit proof-of-work, track revisions, and get paid.
                </p>
              </div>
              <span className="text-sm font-semibold text-brand-600 ml-4 flex-shrink-0">&rarr;</span>
            </button>

            <button
              onClick={() => navigate('/campaigns')}
              className="p-5 rounded-xl border border-surface-border bg-surface-subtle hover:bg-surface-subtle/80 flex items-center justify-between transition-colors text-left"
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 block mb-1">
                  Opportunities
                </span>
                <h3 className="text-base font-bold text-ink-primary">Browse Campaigns</h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Explore sponsored brand gigs and submit proposals.
                </p>
              </div>
              <span className="text-sm font-semibold text-indigo-600 ml-4 flex-shrink-0">&rarr;</span>
            </button>

            <button
              onClick={() => navigate('/influencer/applications')}
              className="p-5 rounded-xl border border-surface-border bg-surface-subtle hover:bg-surface-subtle/80 flex items-center justify-between transition-colors text-left"
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
                  Applications
                </span>
                <h3 className="text-base font-bold text-ink-primary">My Submitted Pitches</h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Track proposal status and active collaboration locks.
                </p>
              </div>
              <span className="text-sm font-semibold text-emerald-600 ml-4 flex-shrink-0">&rarr;</span>
            </button>

            <button
              onClick={() => navigate('/influencer/profile')}
              className="p-5 rounded-xl border border-surface-border bg-surface-subtle hover:bg-surface-subtle/80 flex items-center justify-between transition-colors text-left"
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-rose-600 block mb-1">
                  Settings
                </span>
                <h3 className="text-base font-bold text-ink-primary">Edit Profile</h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Update avatar, rates, and connected socials.
                </p>
              </div>
              <span className="text-sm font-semibold text-rose-600 ml-4 flex-shrink-0">&rarr;</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
