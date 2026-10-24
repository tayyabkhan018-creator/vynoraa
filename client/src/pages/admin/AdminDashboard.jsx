import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  ShieldCheck,
  ShieldAlert,
  LogOut,
  RefreshCw,
  Users,
  Briefcase,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  Check,
  Clock,
  UserCheck,
  UserX,
  ArrowUpRight,
  MessageSquare,
  Building,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [error, setError] = useState(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const res = await api.get('/admin/stats');
      if (res.status === 'success') {
        setStats(res.data);
      }
    } catch (err) {
      setError(err.message || 'Failed to load platform statistics');
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter) params.append('role', roleFilter);
      if (statusFilter) params.append('status', statusFilter);
      if (searchQuery.trim()) params.append('search', searchQuery.trim());

      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const res = await api.get(`/admin/users${queryStr}`);
      if (res.status === 'success') {
        setUsersList(res.data?.users || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load user directory');
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchUsers();
    }, 250);
    return () => clearTimeout(delayDebounceFn);
  }, [roleFilter, statusFilter, searchQuery]);

  const handleToggleUserStatus = async (targetUser) => {
    const nextStatus = targetUser.status === 'active' ? 'suspended' : 'active';
    const confirmText =
      nextStatus === 'suspended'
        ? `Are you sure you want to suspend access for ${targetUser.email}?`
        : `Reactivate access for ${targetUser.email}?`;

    if (!window.confirm(confirmText)) return;

    setActionLoadingId(targetUser.id);
    try {
      const res = await api.patch(`/admin/users/${targetUser.id}/toggle-status`, {
        reason: `Admin manual status toggle to ${nextStatus}`,
      });

      if (res.status === 'success') {
        // Optimistically update list
        setUsersList((prev) =>
          prev.map((u) => (u.id === targetUser.id ? { ...u, status: nextStatus } : u))
        );
        // Refresh stats
        fetchStats();
        setToastMessage(`User ${targetUser.email} is now ${nextStatus}`);
        setTimeout(() => setToastMessage(null), 4000);
      }
    } catch (err) {
      alert(`Action failed: ${err.message || 'Could not update user status'}`);
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-surface-ground">
      {/* Top Admin Bar */}
      <nav className="bg-surface-panel border-b border-surface-border sticky top-0 z-30 px-6 py-3.5 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo.svg" alt="VYNORA" className="h-8 w-auto" />
            </Link>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
              Superadmin Control Center
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/messages"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary bg-surface-subtle hover:bg-surface-border/50 border border-surface-border rounded-lg transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-brand-600" />
              Direct Messages
            </Link>

            <span className="text-xs text-ink-muted hidden sm:inline">
              Superadmin: <strong className="text-ink-primary">{user?.email}</strong>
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

      {/* Main Command Center Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Title & Refresh */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-7 h-7 text-brand-600" />
              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink-primary tracking-tight">
                Superadmin Command Center
              </h1>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              Live telemetry, escrow volumes, deliverable metrics, and user governance.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {toastMessage && (
              <span className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg animate-fade-in">
                {toastMessage}
              </span>
            )}
            <button
              onClick={() => {
                fetchStats();
                fetchUsers();
              }}
              disabled={loadingStats || loadingUsers}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-ink-secondary hover:text-ink-primary bg-surface-panel hover:bg-surface-subtle border border-surface-border rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-brand-600 ${
                  loadingStats || loadingUsers ? 'animate-spin' : ''
                }`}
              />
              Refresh Metrics
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-xs font-bold text-rose-600">
              Dismiss
            </button>
          </div>
        )}

        {/* 4 Hero KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Platform Users */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Platform Accounts</span>
              <div className="w-8 h-8 rounded-lg bg-brand-50 border border-brand-200 flex items-center justify-center">
                <Users className="w-4 h-4 text-brand-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-ink-primary font-mono">
                {loadingStats ? '...' : stats?.users?.total || 0}
              </span>
              <span className="text-xs text-ink-muted">registered</span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border flex items-center justify-between text-xs">
              <span className="text-ink-secondary">
                <strong className="text-brand-600">{stats?.users?.businesses || 0}</strong> Brands
              </span>
              <span className="text-ink-faint">&bull;</span>
              <span className="text-ink-secondary">
                <strong className="text-rose-600">{stats?.users?.influencers || 0}</strong> Creators
              </span>
              <span className="text-ink-faint">&bull;</span>
              <span className="text-emerald-700 font-medium">
                {stats?.users?.active || 0} active
              </span>
            </div>
          </div>

          {/* Card 2: Contract Volume GMV */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Contract Volume (GMV)</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono">
                {loadingStats
                  ? '...'
                  : `₨ ${Number(stats?.collaborations?.total_volume || 0).toLocaleString()}`}
              </span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>Across {stats?.collaborations?.total || 0} total deals</span>
              <span className="text-emerald-700 font-semibold">
                {stats?.collaborations?.completed || 0} settled
              </span>
            </div>
          </div>

          {/* Card 3: Campaigns Pipeline */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Campaign Pipeline</span>
              <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                <Briefcase className="w-4 h-4 text-indigo-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-ink-primary font-mono">
                {loadingStats ? '...' : stats?.campaigns?.total || 0}
              </span>
              <span className="text-xs text-ink-muted">campaigns</span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>
                <strong className="text-brand-700">{stats?.campaigns?.published || 0}</strong> Open
              </span>
              <span className="text-ink-faint">&bull;</span>
              <span>
                <strong className="text-amber-600">{stats?.campaigns?.in_progress || 0}</strong> Live
              </span>
              <span className="text-ink-faint">&bull;</span>
              <span className="text-emerald-700">
                {stats?.campaigns?.completed || 0} Done
              </span>
            </div>
          </div>

          {/* Card 4: Deliverable Throughput */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-ink-muted mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Proof Deliverables</span>
              <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-ink-primary font-mono">
                {loadingStats ? '...' : stats?.deliverables?.total_submitted || 0}
              </span>
              <span className="text-xs text-ink-muted">proofs filed</span>
            </div>
            <div className="mt-3 pt-3 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>
                {stats?.collaborations?.submitted || 0} in review
              </span>
              <span className="text-ink-faint">&bull;</span>
              <span className="text-rose-600 font-medium">
                {stats?.collaborations?.revision_requested || 0} revisions
              </span>
            </div>
          </div>
        </div>

        {/* Platform Status Distribution Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Campaigns Breakdown Card */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-ink-primary">Campaign Ecosystem Health</h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200">
                Budget: ₨ {Number(stats?.campaigns?.total_budget || 0).toLocaleString()}
              </span>
            </div>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-medium text-ink-secondary mb-1">
                  <span>Published & Open for Pitches</span>
                  <span className="font-mono">{stats?.campaigns?.published || 0}</span>
                </div>
                <div className="h-2 w-full bg-surface-subtle rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-600 rounded-full"
                    style={{
                      width: `${
                        stats?.campaigns?.total
                          ? Math.round(
                              ((stats?.campaigns?.published || 0) / stats?.campaigns?.total) * 100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-ink-secondary mb-1">
                  <span>In-Flight Contract Execution</span>
                  <span className="font-mono">{stats?.campaigns?.in_progress || 0}</span>
                </div>
                <div className="h-2 w-full bg-surface-subtle rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{
                      width: `${
                        stats?.campaigns?.total
                          ? Math.round(
                              ((stats?.campaigns?.in_progress || 0) / stats?.campaigns?.total) * 100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-ink-secondary mb-1">
                  <span>Successfully Concluded</span>
                  <span className="font-mono">{stats?.campaigns?.completed || 0}</span>
                </div>
                <div className="h-2 w-full bg-surface-subtle rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{
                      width: `${
                        stats?.campaigns?.total
                          ? Math.round(
                              ((stats?.campaigns?.completed || 0) / stats?.campaigns?.total) * 100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Collaborations Breakdown Card */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-ink-primary">Contract Deliverable Velocity</h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                Total Deals: {stats?.collaborations?.total || 0}
              </span>
            </div>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-medium text-ink-secondary mb-1">
                  <span>In-Progress (Creator Producing Content)</span>
                  <span className="font-mono">{stats?.collaborations?.in_progress || 0}</span>
                </div>
                <div className="h-2 w-full bg-surface-subtle rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{
                      width: `${
                        stats?.collaborations?.total
                          ? Math.round(
                              ((stats?.collaborations?.in_progress || 0) /
                                stats?.collaborations?.total) *
                                100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-ink-secondary mb-1">
                  <span>Submitted (Awaiting Brand Approval)</span>
                  <span className="font-mono">{stats?.collaborations?.submitted || 0}</span>
                </div>
                <div className="h-2 w-full bg-surface-subtle rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{
                      width: `${
                        stats?.collaborations?.total
                          ? Math.round(
                              ((stats?.collaborations?.submitted || 0) /
                                stats?.collaborations?.total) *
                                100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-ink-secondary mb-1">
                  <span>Completed & Settled</span>
                  <span className="font-mono">{stats?.collaborations?.completed || 0}</span>
                </div>
                <div className="h-2 w-full bg-surface-subtle rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{
                      width: `${
                        stats?.collaborations?.total
                          ? Math.round(
                              ((stats?.collaborations?.completed || 0) /
                                stats?.collaborations?.total) *
                                100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* User Governance & Moderation Table */}
        <div className="bg-surface-panel border border-surface-border rounded-xl shadow-sm overflow-hidden">
          {/* Controls Bar */}
          <div className="p-6 border-b border-surface-border space-y-4 sm:space-y-0 sm:flex sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary">User Governance & Moderation</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Audit accounts, examine verification status, and toggle suspension flags.
              </p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search email, name, city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs bg-surface-subtle border border-surface-border rounded-lg text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand-500 w-44 sm:w-56"
                />
              </div>

              {/* Role Filter */}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-surface-subtle border border-surface-border rounded-lg text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">All Roles</option>
                <option value="business">Brands</option>
                <option value="influencer">Creators</option>
                <option value="admin">Admins</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-surface-subtle border border-surface-border rounded-lg text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="suspended">Suspended Only</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle border-b border-surface-border text-ink-muted uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-6">Account</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {loadingUsers ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-ink-muted">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-brand-600 mb-2" />
                      Loading user directory...
                    </td>
                  </tr>
                ) : usersList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-ink-muted">
                      No accounts found matching the filter criteria.
                    </td>
                  </tr>
                ) : (
                  usersList.map((u) => {
                    const displayName =
                      u.role === 'business'
                        ? u.company_name || 'Brand Account'
                        : u.role === 'influencer'
                        ? u.full_name || `@${u.username}` || 'Creator'
                        : 'System Administrator';

                    const isCurrentAdmin = u.id === user.id;

                    return (
                      <tr key={u.id} className="hover:bg-surface-subtle/50 transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-brand-50 border border-brand-200 flex items-center justify-center font-bold text-brand-700 text-xs flex-shrink-0">
                              {displayName.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-ink-primary block truncate">
                                {displayName}
                              </span>
                              <span className="text-ink-muted block truncate">{u.email}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {u.role === 'business' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              <Building className="w-3 h-3" />
                              Brand
                            </span>
                          )}
                          {u.role === 'influencer' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                              <Sparkles className="w-3 h-3" />
                              Creator
                            </span>
                          )}
                          {u.role === 'admin' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <ShieldCheck className="w-3 h-3" />
                              Admin
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-ink-secondary">
                          {u.city || 'Pakistan'}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap text-ink-muted font-mono">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {u.status === 'active' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Check className="w-3 h-3" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
                              <AlertTriangle className="w-3 h-3" />
                              Suspended
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-6 text-right whitespace-nowrap">
                          {isCurrentAdmin ? (
                            <span className="text-xs text-ink-faint italic">Current Session</span>
                          ) : (
                            <button
                              onClick={() => handleToggleUserStatus(u)}
                              disabled={actionLoadingId === u.id}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition-colors border ${
                                u.status === 'active'
                                  ? 'text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border-rose-200'
                                  : 'text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                              } disabled:opacity-50`}
                            >
                              {actionLoadingId === u.id ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : u.status === 'active' ? (
                                <>
                                  <ShieldAlert className="w-3 h-3" />
                                  Suspend
                                </>
                              ) : (
                                <>
                                  <ShieldCheck className="w-3 h-3" />
                                  Reactivate
                                </>
                              )}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
