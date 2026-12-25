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
  Building2,
  UploadCloud,
  Eye,
  Check,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { API_BASE_URL, resolveUploadUrl } from '../../services/api';

export default function InfluencerCollaborationsPage() {
  const [collaborations, setCollaborations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState('all');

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

  // Metrics
  const totalCount = collaborations.length;
  const inProgressCount = collaborations.filter((c) => c.status === 'in_progress').length;
  const revisionCount = collaborations.filter((c) => c.status === 'revision_requested').length;
  const submittedCount = collaborations.filter((c) => c.status === 'submitted').length;
  const completedCount = collaborations.filter((c) => c.status === 'completed').length;
  const totalContractEarnings = collaborations.reduce(
    (sum, c) => sum + Number(c.agreed_rate || 0),
    0
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-500 border border-blue-500/20">
            <Clock className="w-3 h-3" />
            Working on Content
          </span>
        );
      case 'submitted':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-500/20">
            <CheckCircle2 className="w-3 h-3" />
            Under Brand Review
          </span>
        );
      case 'revision_requested':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-500 border border-rose-500/20 animate-pulse">
            <RotateCcw className="w-3 h-3" />
            Revision Needed
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3" />
            Approved & Completed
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
        {/* Header Breadcrumb & Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
              <Link to="/influencer/dashboard" className="hover:text-ink-primary transition-colors">
                Creator Portal
              </Link>
              <span>/</span>
              <span>Active Gigs & Collaborations</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink-primary">
              My Collaborations
            </h1>
            <p className="text-sm text-ink-secondary mt-1">
              Track sponsored gigs, submit live deliverable proofs, and monitor brand approvals.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link to="/campaigns">
              <Button size="sm">
                Browse Brand Opportunities
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Creator Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-surface-panel border border-surface-border rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-ink-muted uppercase">Active Gigs</div>
            <div className="text-2xl font-bold text-ink-primary mt-1">{inProgressCount + revisionCount}</div>
            <div className="text-xs text-ink-secondary mt-1">Requiring content creation</div>
          </div>

          <div className="bg-surface-panel border border-amber-500/20 rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-amber-500 uppercase">Under Review</div>
            <div className="text-2xl font-bold text-amber-500 mt-1">{submittedCount}</div>
            <div className="text-xs text-ink-secondary mt-1">Awaiting brand feedback</div>
          </div>

          <div className="bg-surface-panel border border-emerald-500/20 rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-emerald-500 uppercase">Completed Gigs</div>
            <div className="text-2xl font-bold text-emerald-500 mt-1">{completedCount}</div>
            <div className="text-xs text-ink-secondary mt-1">Approved deliverables</div>
          </div>

          <div className="bg-surface-panel border border-surface-border rounded-xl p-4 shadow-sm">
            <div className="text-xs font-semibold text-ink-muted uppercase">Contracted Earnings</div>
            <div className="text-2xl font-bold text-brand-600 mt-1">
              ₨ {totalContractEarnings.toLocaleString()}
            </div>
            <div className="text-xs text-ink-secondary mt-1">Total value across gigs</div>
          </div>
        </div>

        {/* Revision Alert Banner if needed */}
        {revisionCount > 0 && (
          <div className="mb-6 p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-rose-500/20 flex items-center justify-center text-rose-500 flex-shrink-0">
                <RotateCcw className="w-5 h-5 animate-spin" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-rose-600">
                  Action Required: {revisionCount} collaboration(s) requested revisions
                </h4>
                <p className="text-[12px] text-ink-secondary mt-0.5">
                  The brand reviewed your deliverable and requested adjustments. Please inspect their feedback and resubmit.
                </p>
              </div>
            </div>
            <button
              onClick={() => setSelectedFilter('revision_requested')}
              className="px-3 py-1 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700 transition-colors whitespace-nowrap"
            >
              View Revision
            </button>
          </div>
        )}

        {/* Filter Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 mb-6 scrollbar-none">
          {[
            { id: 'all', label: 'All Gigs', count: totalCount },
            { id: 'in_progress', label: 'Action Needed', count: inProgressCount },
            { id: 'submitted', label: 'Under Review', count: submittedCount },
            { id: 'revision_requested', label: 'Revisions', count: revisionCount, highlight: true },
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
                    ? 'bg-rose-500 text-white font-bold'
                    : 'bg-surface-border text-ink-muted'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Collaborations Content */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs text-ink-secondary mt-3">Loading your collaborations...</p>
          </div>
        ) : error ? (
          <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-500 text-xs">
            {error}
          </div>
        ) : collaborations.length === 0 ? (
          <div className="bg-surface-panel border border-surface-border rounded-2xl p-12 text-center max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-full bg-surface-ground border border-surface-border flex items-center justify-center mx-auto mb-3">
              <Briefcase className="w-5 h-5 text-ink-muted" />
            </div>
            <h3 className="text-base font-bold text-ink-primary">No active collaborations</h3>
            <p className="text-xs text-ink-secondary mt-1">
              Apply to published brand campaigns. Once the brand accepts your proposal, your active contracts will appear here.
            </p>
            <div className="mt-5">
              <Link to="/campaigns">
                <Button size="sm">Explore Available Campaigns</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {collaborations.map((collab) => (
              <div
                key={collab.id}
                className={`bg-surface-panel border rounded-xl p-5 flex flex-col justify-between transition-all hover:shadow-md ${
                  collab.status === 'revision_requested'
                    ? 'border-rose-500/40 ring-1 ring-rose-500/20'
                    : collab.status === 'submitted'
                    ? 'border-amber-500/30'
                    : 'border-surface-border'
                }`}
              >
                <div>
                  {/* Status header & rate */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    {getStatusBadge(collab.status)}
                    <div className="text-right">
                      <span className="text-[12px] text-ink-muted block uppercase">Payout</span>
                      <span className="text-xs font-bold text-brand-600">
                        ₨ {Number(collab.agreed_rate).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {['unpaid', 'pending', 'failed'].includes(collab.deposit_status) && collab.status === 'in_progress' && (
                    <p className="mb-3 text-sm font-semibold text-amber-800">
                      Wait for the deposit before you start
                    </p>
                  )}

                  {/* Campaign title & platform */}
                  <div className="mb-4">
                    <span className="text-[12px] font-semibold text-ink-muted uppercase tracking-wider">
                      {collab.campaign_platform || 'Instagram'} • {collab.campaign_category}
                    </span>
                    <h3 className="text-sm font-bold text-ink-primary line-clamp-2 mt-0.5" title={collab.campaign_title}>
                      {collab.campaign_title}
                    </h3>
                  </div>

                  {/* Business brand info */}
                  <div className="flex items-center gap-3 p-3 bg-surface-ground rounded-lg border border-surface-border mb-4">
                    <div className="w-10 h-10 rounded-lg bg-surface-panel border border-surface-border flex items-center justify-center font-bold text-xs text-brand-700 overflow-hidden flex-shrink-0">
                      {collab.business_logo_url ? (
                        <img src={resolveUploadUrl(collab.business_logo_url)} alt={collab.company_name} className="w-full h-full object-cover" />
                      ) : (
                        collab.company_name?.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-ink-primary truncate">
                        {collab.company_name}
                      </div>
                      <div className="text-[12px] text-ink-muted truncate">
                        {collab.business_city || 'Pakistan'}
                      </div>
                    </div>
                  </div>

                  {/* Deliverables summary / deadline */}
                  <div className="space-y-1.5 text-xs text-ink-secondary mb-4">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-ink-muted flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Due Date:
                      </span>
                      <span className="font-medium text-ink-primary">
                        {collab.due_date ? new Date(collab.due_date).toLocaleDateString() : 'Flexible'}
                      </span>
                    </div>

                    {collab.deliverable_summary && (
                      <p className="text-[12px] text-ink-muted line-clamp-1 italic">
                        "{collab.deliverable_summary}"
                      </p>
                    )}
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
                      variant={
                        collab.status === 'revision_requested'
                          ? 'primary'
                          : collab.status === 'in_progress'
                          ? 'primary'
                          : 'secondary'
                      }
                      className="text-xs py-1 px-3"
                    >
                      {collab.status === 'revision_requested' ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          Fix & Resubmit
                        </>
                      ) : collab.status === 'in_progress' ? (
                        <>
                          <UploadCloud className="w-3.5 h-3.5" />
                          Submit Proof
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          View Details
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
