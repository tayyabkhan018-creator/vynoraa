import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Calendar,
  Filter,
  Search,
  ArrowRight,
  Eye,
  Check,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { API_BASE_URL } from '../../services/api';

export default function BusinessCollaborationsPage() {
  const [collaborations, setCollaborations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchCollaborations();
  }, [selectedFilter]);

  const fetchCollaborations = async () => {
    setLoading(true);
    setError(null);
    try {
      const url =
        selectedFilter === 'all'
          ? `${API_BASE_URL}/collaborations`
          : `${API_BASE_URL}/collaborations?status=${selectedFilter}`;
      const res = await fetch(url, { credentials: 'include' });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setCollaborations(json.data || []);
      } else {
        setError(json.message || 'Failed to load collaborations');
      }
    } catch (err) {
      setError('Network connection error while fetching collaborations');
    } finally {
      setLoading(false);
    }
  };

  const filteredCollaborations = collaborations.filter((collab) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      collab.campaign_title?.toLowerCase().includes(q) ||
      collab.influencer_name?.toLowerCase().includes(q) ||
      collab.influencer_handle?.toLowerCase().includes(q)
    );
  });

  // Calculate metrics
  const totalCount = collaborations.length;
  const pendingReviewCount = collaborations.filter((c) => c.status === 'submitted').length;
  const inProgressCount = collaborations.filter((c) => c.status === 'in_progress').length;
  const revisionCount = collaborations.filter((c) => c.status === 'revision_requested').length;
  const completedCount = collaborations.filter((c) => c.status === 'completed').length;
  const totalContractValue = collaborations.reduce(
    (sum, c) => sum + Number(c.agreed_rate || 0),
    0
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'submitted':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-500/20 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Needs Review
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20">
            <Clock className="w-3 h-3" />
            In Progress
          </span>
        );
      case 'revision_requested':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <RotateCcw className="w-3 h-3" />
            Revision Requested
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" />
            Completed
          </span>
        );
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-surface-ground flex flex-col text-ink-primary">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Breadcrumbs & Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
              <Link to="/business/dashboard" className="hover:text-ink-primary transition-colors">
                Business Portal
              </Link>
              <span>/</span>
              <span>Collaborations & Deliverables</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
              Active Collaborations
            </h1>
            <p className="text-sm text-ink-secondary mt-1">
              Oversee live creator partnerships, inspect submitted proof-of-work, and approve deliverables.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/business/campaigns">
              <Button variant="secondary" size="sm">
                View My Campaigns
              </Button>
            </Link>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <div className="bg-surface-panel border border-surface-border rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-ink-muted uppercase">Total Contracts</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">{totalCount}</div>
            <div className="text-xs text-ink-secondary mt-1">Across all campaigns</div>
          </div>

          <div className="bg-surface-panel border border-amber-500/30 rounded-xl p-4 shadow-sm bg-gradient-to-br from-amber-500/[0.03] to-transparent">
            <div className="text-xs font-semibold text-amber-500 uppercase flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Needs Review
            </div>
            <div className="text-2xl font-bold text-amber-500 mt-1">{pendingReviewCount}</div>
            <div className="text-xs text-ink-secondary mt-1">Requires your approval</div>
          </div>

          <div className="bg-surface-panel border border-surface-border rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-blue-500 uppercase">In Progress</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">{inProgressCount}</div>
            <div className="text-xs text-ink-secondary mt-1">Creators creating content</div>
          </div>

          <div className="bg-surface-panel border border-surface-border rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-emerald-500 uppercase">Completed</div>
            <div className="text-2xl font-bold text-emerald-500 mt-1">{completedCount}</div>
            <div className="text-xs text-ink-secondary mt-1">Approved & delivered</div>
          </div>

          <div className="col-span-2 lg:col-span-1 bg-surface-panel border border-surface-border rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-ink-muted uppercase">Contracted Value</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">
              ₨ {totalContractValue.toLocaleString()}
            </div>
            <div className="text-xs text-ink-secondary mt-1">Total committed budget</div>
          </div>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 sm:pb-0 scrollbar-none">
            {[
              { id: 'all', label: 'All Collaborations', count: totalCount },
              { id: 'submitted', label: 'Needs Review', count: pendingReviewCount, highlight: true },
              { id: 'in_progress', label: 'In Progress', count: inProgressCount },
              { id: 'revision_requested', label: 'Revisions', count: revisionCount },
              { id: 'completed', label: 'Completed', count: completedCount },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  selectedFilter === tab.id
                    ? 'bg-ink-primary text-surface-ground shadow-sm'
                    : 'bg-surface-panel text-ink-secondary hover:text-ink-primary border border-surface-border'
                }`}
              >
                {tab.label}
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[12px] ${
                    selectedFilter === tab.id
                      ? 'bg-surface-ground text-ink-primary'
                      : tab.highlight && tab.count > 0
                      ? 'bg-amber-500 text-white font-bold'
                      : 'bg-surface-border text-ink-muted'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search creator or campaign..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-surface-panel border border-surface-border rounded-lg pl-9 pr-3 py-1.5 text-xs text-ink-primary focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>

        {/* Collaborations Grid / List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs text-ink-secondary mt-3">Loading collaborations...</p>
          </div>
        ) : error ? (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-500 text-xs">
            {error}
          </div>
        ) : filteredCollaborations.length === 0 ? (
          <div className="bg-surface-panel border border-surface-border rounded-2xl p-12 text-center max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-full bg-surface-ground border border-surface-border flex items-center justify-center mx-auto mb-3">
              <Briefcase className="w-5 h-5 text-ink-muted" />
            </div>
            <h3 className="text-base font-bold text-ink-primary">No collaborations found</h3>
            <p className="text-xs text-ink-secondary mt-1">
              {selectedFilter !== 'all'
                ? `You don't have any collaborations currently in '${selectedFilter}' status.`
                : 'Accept applications from creators to initiate active collaboration contracts.'}
            </p>
            <div className="mt-5">
              <Link to="/business/campaigns">
                <Button size="sm">Manage Campaigns & Applicants</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCollaborations.map((collab) => (
              <div
                key={collab.id}
                className={`bg-surface-panel border rounded-xl p-5 flex flex-col justify-between transition-all hover:shadow-md ${
                  collab.status === 'submitted'
                    ? 'border-amber-500/40 ring-1 ring-amber-500/20'
                    : 'border-surface-border'
                }`}
              >
                <div>
                  {/* Status header & rate */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    {getStatusBadge(collab.status)}
                    <span className="text-xs font-bold text-ink-primary">
                      ₨ {Number(collab.agreed_rate).toLocaleString()}
                    </span>
                  </div>

                  {['unpaid', 'pending', 'failed'].includes(collab.deposit_status) && collab.status === 'in_progress' && (
                    <p className="mb-3 text-sm font-semibold text-amber-800">
                      {collab.deposit_status === 'pending' ? 'We are checking your deposit' : 'Open the contract to pay the deposit'}
                    </p>
                  )}

                  {/* Campaign title */}
                  <div className="mb-4">
                    <span className="text-[12px] font-semibold text-brand-600 uppercase tracking-wider">
                      {collab.campaign_platform || 'Instagram'} • {collab.campaign_category || 'Campaign'}
                    </span>
                    <h3 className="text-sm font-bold text-ink-primary line-clamp-1 mt-0.5" title={collab.campaign_title}>
                      {collab.campaign_title}
                    </h3>
                  </div>

                  {/* Creator Info Card */}
                  <div className="flex items-center gap-3 p-3 bg-surface-ground rounded-lg border border-surface-border mb-4">
                    <img
                      src={
                        collab.influencer_avatar_url ||
                        `https://api.dicebear.com/7.x/initials/svg?seed=${collab.influencer_name}`
                      }
                      alt={collab.influencer_name}
                      className="w-10 h-10 rounded-full object-cover border border-surface-border flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-ink-primary truncate">
                          {collab.influencer_name}
                        </span>
                        {collab.influencer_verified === 1 && (
                          <ShieldCheck className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-[12px] text-ink-muted truncate">
                        @{collab.influencer_handle}
                      </p>
                    </div>
                  </div>

                  {/* Deliverables note / Due Date */}
                  <div className="space-y-1.5 text-xs text-ink-secondary mb-4">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-ink-muted flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Due Date:
                      </span>
                      <span className="font-medium text-ink-primary">
                        {collab.due_date ? new Date(collab.due_date).toLocaleDateString() : 'Flexible'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-ink-muted">Deliverables:</span>
                      <span className="font-medium text-ink-primary">
                        {collab.deliverables_count > 0
                          ? `${collab.deliverables_count} proof(s) submitted`
                          : 'Awaiting submission'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action footer */}
                <div className="pt-3 border-t border-surface-border flex items-center justify-between gap-2">
                  <span className="text-[12px] text-ink-muted">
                    Contract #{collab.id}
                  </span>

                  <Link to={`/collaborations/${collab.id}`}>
                    <Button
                      size="sm"
                      variant={collab.status === 'submitted' ? 'primary' : 'secondary'}
                      className="text-xs py-1 px-3"
                    >
                      {collab.status === 'submitted' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Review Proof
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          View Contract
                        </>
                      )}
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
