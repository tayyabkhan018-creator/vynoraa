import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  Briefcase,
  LogOut,
  Building,
  MapPin,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  MessageSquare,
  Users,
  Plus,
  RefreshCw,
  Sparkles,
  DollarSign,
  FileText,
  CreditCard,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

export default function BusinessDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const fetchDashboardStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/campaigns/business/stats');
      if (res.status === 'success') {
        setStats(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch business statistics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'submitted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3" />
            Proof Submitted
          </span>
        );
      case 'revision_requested':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertTriangle className="w-3 h-3" />
            Revision Requested
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Completed
          </span>
        );
      case 'in_progress':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Sparkles className="w-3 h-3" />
            In Production
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-surface-ground">
      {/* Top Navbar */}
      <nav className="bg-surface-panel border-b border-surface-border sticky top-0 z-30 px-6 py-3.5 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo.svg" alt="VYNORA" className="h-8 w-auto" />
            </Link>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Business Portal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/business/campaigns"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden md:inline"
            >
              My Campaigns
            </Link>
            <Link
              to="/business/collaborations"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden md:inline"
            >
              Deliverables
            </Link>
            <Link
              to="/business/discover"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden md:inline"
            >
              Find Creators
            </Link>
            <Link
              to="/business/billing"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden md:inline"
            >
              Plans & Escrow
            </Link>
            <Link
              to="/messages"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary bg-surface-subtle hover:bg-surface-border/50 border border-surface-border rounded-lg transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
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
        {/* Header Hero Section */}
        <div className="bg-surface-panel border border-surface-border rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center font-bold text-emerald-700 text-xl flex-shrink-0 shadow-sm">
                {(user?.profile?.company_name || 'B').charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-ink-primary tracking-tight">
                    {user?.profile?.company_name || 'Business Dashboard'}
                  </h1>
                  <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    Active Partner
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                  <span>Welcome back, {user?.profile?.contact_person || user?.email}!</span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-ink-secondary" />
                    {user?.profile?.category || 'General'}
                  </span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-ink-secondary" />
                    {user?.profile?.city || 'Pakistan'}
                  </span>
                </div>
              </div>
            </div>

            {/* Header Call-to-actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={fetchDashboardStats}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-ink-secondary bg-surface-subtle hover:bg-surface-border/50 border border-surface-border rounded-lg transition-colors"
                title="Refresh stats"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <Link
                to="/business/discover"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-ink-primary bg-surface-panel hover:bg-surface-subtle border border-surface-border rounded-lg shadow-sm transition-colors"
              >
                <Users className="w-3.5 h-3.5 text-brand-600" />
                Find Creators
              </Link>
              <Link
                to="/business/billing"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-ink-primary bg-surface-panel hover:bg-surface-subtle border border-surface-border rounded-lg shadow-sm transition-colors"
              >
                <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                Plans & Billing
              </Link>
              <Link
                to="/business/campaigns/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 rounded-lg shadow-sm transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                New Campaign
              </Link>
            </div>
          </div>
        </div>

        {/* Actionable Alerts (Deliverables awaiting review & Pending applications) */}
        {stats?.needsReviewCount > 0 && (
          <div className="p-4 rounded-xl bg-amber-500/[0.08] border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-700 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-amber-900">
                  Deliverables Awaiting Your Approval ({stats.needsReviewCount})
                </h2>
                <p className="text-xs text-amber-800 mt-0.5">
                  Micro-creators have submitted proof-of-work. Please review submissions to approve or request revisions.
                </p>
              </div>
            </div>
            <Link
              to="/business/collaborations"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-amber-900 bg-amber-200/60 hover:bg-amber-200 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              Review Deliverables
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {stats?.pendingApplications > 0 && (
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center flex-shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-indigo-950">
                  New Creator Pitches Awaiting Review ({stats.pendingApplications})
                </h2>
                <p className="text-xs text-indigo-800 mt-0.5">
                  Micro-creators have applied to your active campaigns with proposed rates and content angles.
                </p>
              </div>
            </div>
            <Link
              to="/business/campaigns"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-indigo-900 bg-indigo-200/60 hover:bg-indigo-200 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              Inspect Applications
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* 4 Dynamic Metric KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Committed Budget */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Committed Budget</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono">
                {loading
                  ? '...'
                  : `₨ ${Number(stats?.committedBudget || 0).toLocaleString()}`}
              </span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border text-xs text-ink-secondary">
              Allocated across active campaigns
            </div>
          </div>

          {/* Active Campaigns */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Active Campaigns</span>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                <Briefcase className="w-4 h-4 text-indigo-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-ink-primary font-mono">
                {loading ? '...' : stats?.activeCampaigns || 0}
              </span>
              <span className="text-xs text-ink-muted">running</span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>{stats?.totalCampaigns || 0} total created</span>
              <span className="text-emerald-700 font-medium">
                {stats?.completedCampaigns || 0} finished
              </span>
            </div>
          </div>

          {/* Pending Pitches */}
          <div
            className={`bg-surface-panel border rounded-xl p-5 shadow-sm ${
              stats?.pendingApplications > 0
                ? 'border-indigo-300 ring-1 ring-indigo-200'
                : 'border-surface-border'
            }`}
          >
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Pending Pitches</span>
              <div className="w-8 h-8 rounded-lg bg-brand-50 border border-brand-200 flex items-center justify-center">
                <FileText className="w-4 h-4 text-brand-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-ink-primary font-mono">
                {loading ? '...' : stats?.pendingApplications || 0}
              </span>
              <span className="text-xs text-ink-muted">pitches</span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>{stats?.totalApplications || 0} total received</span>
              {stats?.pendingApplications > 0 ? (
                <span className="text-indigo-600 font-bold">Action Needed</span>
              ) : (
                <span className="text-emerald-600">All cleared</span>
              )}
            </div>
          </div>

          {/* Deliverables to Review */}
          <div
            className={`bg-surface-panel border rounded-xl p-5 shadow-sm ${
              stats?.needsReviewCount > 0
                ? 'border-amber-300 ring-1 ring-amber-200'
                : 'border-surface-border'
            }`}
          >
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Proof-of-Work</span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-ink-primary font-mono">
                {loading ? '...' : stats?.needsReviewCount || 0}
              </span>
              <span className="text-xs text-ink-muted">need review</span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>{stats?.activeCollaborationsCount || 0} in progress</span>
              <span className="text-emerald-700 font-medium">
                {stats?.completedCollaborationsCount || 0} finalized
              </span>
            </div>
          </div>
        </div>

        {/* Operational Widgets: Recent Applications & Active Work */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Widget 1: Recent Creator Applications */}
          <div className="bg-surface-panel border border-surface-border rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
            <div>
              <div className="p-6 border-b border-surface-border flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-ink-primary">Recent Creator Pitches</h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Latest influencer proposals submitted to your campaigns
                  </p>
                </div>
                <Link
                  to="/business/campaigns"
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  View All Campaigns
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="divide-y divide-surface-border">
                {loading ? (
                  <div className="p-8 text-center text-ink-muted text-xs">
                    <RefreshCw className="w-4 h-4 animate-spin mx-auto text-brand-600 mb-2" />
                    Loading proposals...
                  </div>
                ) : !stats?.recentApplicants || stats.recentApplicants.length === 0 ? (
                  <div className="p-8 text-center text-ink-muted text-xs">
                    No recent creator applications yet. Ensure your campaigns are published to attract creators.
                  </div>
                ) : (
                  stats.recentApplicants.map((app) => (
                    <div
                      key={app.id}
                      className="p-5 hover:bg-surface-subtle/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center font-bold text-rose-700 text-xs flex-shrink-0">
                          {(app.influencer_name || 'C').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-ink-primary text-sm">
                              {app.influencer_name}
                            </span>
                            <span className="text-xs text-ink-muted">
                              @{app.influencer_username || 'creator'}
                            </span>
                            <span className="text-xs text-ink-faint">&bull;</span>
                            <span className="text-xs text-ink-secondary">{app.influencer_city}</span>
                          </div>
                          <p className="text-xs text-brand-700 font-medium mt-0.5">
                            {app.campaign_title}
                          </p>
                          {app.pitch_message && (
                            <p className="text-xs text-ink-muted italic line-clamp-1 mt-1">
                              &ldquo;{app.pitch_message}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 sm:flex-col sm:items-end flex-shrink-0">
                        <span className="text-xs font-bold font-mono text-emerald-700">
                          ₨ {Number(app.proposed_rate).toLocaleString()}
                        </span>
                        <Link
                          to={`/business/campaigns/${app.campaign_id}/applications`}
                          className="px-3 py-1 bg-surface-subtle hover:bg-surface-border/60 text-ink-primary border border-surface-border rounded text-xs font-semibold transition-colors"
                        >
                          Review Pitch
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="p-4 bg-surface-subtle/50 border-t border-surface-border text-center">
              <Link
                to="/business/campaigns"
                className="text-xs font-semibold text-ink-secondary hover:text-ink-primary"
              >
                Manage all campaign applications &rarr;
              </Link>
            </div>
          </div>

          {/* Widget 2: Active Collaborations & Deliverables */}
          <div className="bg-surface-panel border border-surface-border rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
            <div>
              <div className="p-6 border-b border-surface-border flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-ink-primary">Active Collaborations</h2>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Live production status and deliverable submissions
                  </p>
                </div>
                <Link
                  to="/business/collaborations"
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                >
                  All Deliverables
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              <div className="divide-y divide-surface-border">
                {loading ? (
                  <div className="p-8 text-center text-ink-muted text-xs">
                    <RefreshCw className="w-4 h-4 animate-spin mx-auto text-emerald-600 mb-2" />
                    Loading active contracts...
                  </div>
                ) : !stats?.activeCollaborations || stats.activeCollaborations.length === 0 ? (
                  <div className="p-8 text-center text-ink-muted text-xs">
                    No active collaborations yet. Accept applicant pitches to start collaborating.
                  </div>
                ) : (
                  stats.activeCollaborations.map((collab) => (
                    <div
                      key={collab.id}
                      className="p-5 hover:bg-surface-subtle/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink-primary text-sm">
                            {collab.influencer_name}
                          </span>
                          <span className="text-xs text-ink-muted">
                            @{collab.influencer_username || 'creator'}
                          </span>
                        </div>
                        <p className="text-xs text-ink-secondary mt-0.5 truncate">
                          {collab.campaign_title}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          {getStatusBadge(collab.status)}
                          {collab.deliverable_url && (
                            <a
                              href={collab.deliverable_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-brand-600 hover:underline flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" />
                              View Link
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Link
                          to={`/messages/${collab.id}`}
                          className="p-1.5 rounded-lg border border-surface-border bg-surface-subtle hover:bg-surface-border/60 text-ink-secondary transition-colors"
                          title="Open direct chat"
                        >
                          <MessageSquare className="w-4 h-4 text-emerald-600" />
                        </Link>
                        <Link
                          to={`/collaborations/${collab.id}`}
                          className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded text-xs font-semibold transition-colors"
                        >
                          Workspace
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="p-4 bg-surface-subtle/50 border-t border-surface-border text-center">
              <Link
                to="/business/collaborations"
                className="text-xs font-semibold text-ink-secondary hover:text-ink-primary"
              >
                View all ongoing & finalized contracts &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Fast Action Navigation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => navigate('/business/collaborations')}
            className="p-5 rounded-xl border border-amber-500/30 bg-amber-500/[0.04] hover:bg-amber-500/[0.08] flex items-center justify-between transition-colors text-left"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 block mb-1">
                Deliverables
              </span>
              <h3 className="text-base font-bold text-ink-primary">Collaborations</h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Review submitted proof-of-work, request revisions, and finalize contracts.
              </p>
            </div>
            <span className="text-sm font-semibold text-amber-600 ml-4 flex-shrink-0">&rarr;</span>
          </button>

          <button
            onClick={() => navigate('/business/campaigns')}
            className="p-5 rounded-xl border border-surface-border bg-surface-subtle hover:bg-surface-subtle/80 flex items-center justify-between transition-colors text-left"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 block mb-1">
                Campaigns
              </span>
              <h3 className="text-base font-bold text-ink-primary">Manage Campaigns</h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Create new campaigns and review pending applicant pitches.
              </p>
            </div>
            <span className="text-sm font-semibold text-indigo-600 ml-4 flex-shrink-0">&rarr;</span>
          </button>

          <button
            onClick={() => navigate('/business/discover')}
            className="p-5 rounded-xl border border-surface-border bg-surface-subtle hover:bg-surface-subtle/80 flex items-center justify-between transition-colors text-left"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-600 block mb-1">
                Directory
              </span>
              <h3 className="text-base font-bold text-ink-primary">Discover Creators</h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Search verified creators in Peshawar and Islamabad by niche and city.
              </p>
            </div>
            <span className="text-sm font-semibold text-brand-600 ml-4 flex-shrink-0">&rarr;</span>
          </button>

          <button
            onClick={() => navigate('/business/profile')}
            className="p-5 rounded-xl border border-surface-border bg-surface-subtle hover:bg-surface-subtle/80 flex items-center justify-between transition-colors text-left"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
                Settings
              </span>
              <h3 className="text-base font-bold text-ink-primary">Business Profile</h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Update brand logo, contact details, description, and website.
              </p>
            </div>
            <span className="text-sm font-semibold text-emerald-600 ml-4 flex-shrink-0">&rarr;</span>
          </button>

          <button
            onClick={() => navigate('/business/billing')}
            className="p-5 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] hover:bg-emerald-500/[0.08] flex items-center justify-between transition-colors text-left"
          >
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
                Subscriptions
              </span>
              <h3 className="text-base font-bold text-ink-primary">Plans & Escrow</h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Manage your tier, campaign quota, and JazzCash/EasyPaisa escrow ledger.
              </p>
            </div>
            <span className="text-sm font-semibold text-emerald-600 ml-4 flex-shrink-0">&rarr;</span>
          </button>
        </div>
      </main>
    </div>
  );
}
