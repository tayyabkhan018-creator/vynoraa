import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  Sparkles,
  LogOut,
  MapPin,
  Tag,
  Coins,
  TrendingUp,
  Briefcase,
  Send,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  MessageSquare,
  RefreshCw,
  Zap,
  Building,
  DollarSign,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

export default function InfluencerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const fetchInfluencerStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/applications/influencer/stats');
      if (res.status === 'success') {
        setStats(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch creator metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInfluencerStats();
  }, []);

  return (
    <div className="min-h-screen bg-surface-ground">
      {/* Top Navbar */}
      <nav className="bg-surface-panel border-b border-surface-border sticky top-0 z-30 px-6 py-3.5 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo.svg" alt="VYNORA" className="h-8 w-auto" />
            </Link>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
              Micro-Creator Portal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/campaigns"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden md:inline"
            >
              Browse Campaigns
            </Link>
            <Link
              to="/influencer/applications"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden md:inline"
            >
              My Pitches
            </Link>
            <Link
              to="/influencer/collaborations"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden md:inline"
            >
              My Gigs
            </Link>
            <Link
              to="/influencer/earnings"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden md:inline"
            >
              Wallet & Payouts
            </Link>
            <Link
              to="/messages"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary bg-surface-subtle hover:bg-surface-border/50 border border-surface-border rounded-lg transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-rose-600" />
              Messages
            </Link>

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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Creator Hero Header */}
        <div className="bg-surface-panel border border-surface-border rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center font-bold text-rose-700 text-xl flex-shrink-0 shadow-sm">
                {(user?.profile?.full_name || user?.email || 'C').charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-ink-primary tracking-tight">
                    {user?.profile?.full_name || 'Creator Dashboard'}
                  </h1>
                  {user?.profile?.is_verified && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200">
                      Verified Creator
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                  <span className="text-rose-600 font-semibold">
                    @{user?.profile?.username || 'creator'}
                  </span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-ink-secondary" />
                    {user?.profile?.niche || 'Lifestyle'}
                  </span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-ink-secondary" />
                    {user?.profile?.city || 'Pakistan'}
                  </span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1 font-mono text-ink-secondary">
                    Min Rate: PKR {Number(user?.profile?.min_rate || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={fetchInfluencerStats}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink-secondary bg-surface-subtle hover:bg-surface-border/50 border border-surface-border rounded-lg transition-colors"
                title="Refresh stats"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <Link
                to="/influencer/collaborations"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-ink-primary bg-surface-panel hover:bg-surface-subtle border border-surface-border rounded-lg shadow-sm transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-brand-600" />
                My Collaborations
              </Link>
              <Link
                to="/influencer/earnings"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-ink-primary bg-surface-panel hover:bg-surface-subtle border border-surface-border rounded-lg shadow-sm transition-colors"
              >
                <Coins className="w-3.5 h-3.5 text-emerald-600" />
                Wallet & Payouts
              </Link>
              <Link
                to="/campaigns"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Browse Campaigns
              </Link>
            </div>
          </div>
        </div>

        {/* Actionable Urgent Alerts */}
        {stats?.revisionsNeeded > 0 && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-rose-950">
                  Brand Revision Requested ({stats.revisionsNeeded})
                </h2>
                <p className="text-xs text-rose-800 mt-0.5">
                  A brand partner requested adjustments on your submitted deliverable. Please check notes and re-upload.
                </p>
              </div>
            </div>
            <Link
              to="/influencer/collaborations"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              Address Revisions
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {stats?.underReviewCount > 0 && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-amber-950">
                  Deliverable Under Review ({stats.underReviewCount})
                </h2>
                <p className="text-xs text-amber-800 mt-0.5">
                  Your submitted proof-of-work is currently in review by the brand sponsor.
                </p>
              </div>
            </div>
            <Link
              to="/influencer/collaborations"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-amber-900 bg-amber-200/60 hover:bg-amber-200 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              View Deliverable
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* 4 Hero Dynamic KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Total Realized Earnings */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Total Earned</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <Coins className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono">
                {loading
                  ? '...'
                  : `₨ ${Number(stats?.totalEarnedPkr || 0).toLocaleString()}`}
              </span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border text-xs text-ink-secondary">
              From {stats?.completedGigs || 0} completed & approved gigs
            </div>
          </div>

          {/* Card 2: Active Gigs in Flight */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Active Deals</span>
              <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center">
                <Zap className="w-4 h-4 text-rose-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-ink-primary font-mono">
                {loading ? '...' : stats?.activeGigs || 0}
              </span>
              <span className="text-xs text-ink-muted">in production</span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border text-xs text-ink-secondary flex items-center justify-between">
              <span>{stats?.acceptedApplications || 0} total accepted</span>
              <span className="text-emerald-700 font-medium">
                {stats?.completedGigs || 0} finished
              </span>
            </div>
          </div>

          {/* Card 3: In-flight Pipeline Value */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Pipeline Value</span>
              <div className="w-8 h-8 rounded-lg bg-brand-50 border border-brand-200 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-brand-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-ink-primary font-mono">
                {loading
                  ? '...'
                  : `₨ ${Number(stats?.pipelineValuePkr || 0).toLocaleString()}`}
              </span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border text-xs text-ink-secondary">
              Locked contract value in active production
            </div>
          </div>

          {/* Card 4: Proposals Sent */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Applications Sent</span>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                <Send className="w-4 h-4 text-indigo-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-ink-primary font-mono">
                {loading ? '...' : stats?.totalApplications || 0}
              </span>
              <span className="text-xs text-ink-muted">pitches</span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border text-xs text-ink-secondary flex items-center justify-between">
              <span>{stats?.pendingApplications || 0} pending review</span>
              <span className="text-emerald-700 font-semibold">
                {stats?.acceptedApplications || 0} accepted
              </span>
            </div>
          </div>
        </div>

        {/* Recommended Open Campaigns Matching Creator */}
        <div className="bg-surface-panel border border-surface-border rounded-xl shadow-sm overflow-hidden">
          <div className="p-6 border-b border-surface-border flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-ink-primary">
                Recommended Opportunities For You
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Open campaigns tailored to your niche, city, and creator profile
              </p>
            </div>
            <Link
              to="/campaigns"
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
            >
              Browse All Campaigns
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="divide-y divide-surface-border">
            {loading ? (
              <div className="p-8 text-center text-ink-muted text-xs">
                <RefreshCw className="w-4 h-4 animate-spin mx-auto text-rose-600 mb-2" />
                Loading recommended opportunities...
              </div>
            ) : !stats?.recommendedCampaigns || stats.recommendedCampaigns.length === 0 ? (
              <div className="p-8 text-center text-ink-muted text-xs">
                No recommended campaigns available right now. Check back soon or browse the public directory!
              </div>
            ) : (
              stats.recommendedCampaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="p-5 hover:bg-surface-subtle/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-brand-50 border border-brand-200 flex items-center justify-center font-bold text-brand-700 text-sm flex-shrink-0">
                      {(camp.brand_name || 'B').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                          {camp.brand_name}
                        </span>
                        <span className="text-xs text-ink-faint">&bull;</span>
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-surface-subtle text-ink-secondary border border-surface-border">
                          {camp.category}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-ink-primary mt-0.5">
                        {camp.title}
                      </h3>
                      <div className="mt-1 flex items-center gap-3 text-xs text-ink-muted">
                        <span className="text-emerald-700 font-bold font-mono">
                          ₨ {Number(camp.budget_per_influencer).toLocaleString()} / creator
                        </span>
                        <span>&bull;</span>
                        <span>
                          <strong className="text-ink-primary">{camp.spots_remaining}</strong>{' '}
                          spots open
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center flex-shrink-0">
                    <Link
                      to={`/campaigns/${camp.id}`}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5"
                    >
                      View & Pitch
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Action Navigation Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

          <button
            onClick={() => navigate('/influencer/earnings')}
            className="p-5 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] hover:bg-emerald-500/[0.08] flex items-center justify-between transition-colors text-left"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
                Finances
              </span>
              <h3 className="text-base font-bold text-ink-primary">Wallet & Payouts</h3>
              <p className="text-xs text-ink-muted mt-0.5">
                View lifetime earnings, pending escrow, and JazzCash/EasyPaisa receipts.
              </p>
            </div>
            <span className="text-sm font-semibold text-emerald-600 ml-4 flex-shrink-0">&rarr;</span>
          </button>
        </div>
      </main>
    </div>
  );
}
