import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import {
  Plus,
  ArrowLeft,
  Calendar,
  Users,
  Eye,
  PauseCircle,
  PlayCircle,
  XCircle,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import Card from '../../components/common/Card';

export default function ManageCampaignsPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      const res = await api.get('/campaigns/business/my-campaigns');
      if (res.status === 'success' && res.data?.campaigns) {
        setCampaigns(res.data.campaigns);
      }
    } catch (err) {
      setErrorMsg('Failed to load campaigns.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const handleStatusChange = async (campaignId, newStatus) => {
    setErrorMsg('');
    setActionMsg('');
    try {
      const res = await api.patch(`/campaigns/${campaignId}/status`, { status: newStatus });
      if (res.status === 'success') {
        setActionMsg(`Campaign status updated to ${newStatus}.`);
        fetchCampaigns();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update campaign status.');
    }
  };

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'published': return 'success';
      case 'in_progress': return 'brand';
      case 'draft': return 'neutral';
      case 'completed': return 'success';
      case 'cancelled': return 'danger';
      default: return 'neutral';
    }
  };

  return (
    <div className="min-h-screen bg-surface-ground py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to="/business/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink-primary transition-colors mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink-primary tracking-tight">
              Manage Brand Campaigns
            </h1>
            <p className="text-sm text-ink-muted mt-1">
              Track your active collaborations, evaluate applicant pitches, and launch new opportunities.
            </p>
          </div>

          <Link to="/business/campaigns/new">
            <Button variant="primary">
              <Plus className="w-4 h-4 mr-1.5" />
              New Campaign
            </Button>
          </Link>
        </div>

        {/* Alerts */}
        {actionMsg && (
          <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{actionMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Campaign List */}
        {loading ? (
          <div className="text-center py-16 text-xs text-ink-muted">
            Loading your campaigns...
          </div>
        ) : campaigns.length === 0 ? (
          <div className="bg-surface-panel p-12 text-center rounded-xl border border-surface-border">
            <h3 className="text-base font-bold text-ink-primary">No campaigns created yet</h3>
            <p className="text-xs text-ink-muted mt-1 mb-6">
              Launch your first micro-influencer collaboration campaign to receive proposals from verified Peshawar creators.
            </p>
            <Link to="/business/campaigns/new">
              <Button variant="primary" size="sm">
                Create First Campaign
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {campaigns.map((c) => (
              <Card key={c.id} padding="p-5 sm:p-6" className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:border-brand-500 transition-colors">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={getStatusBadgeVariant(c.status)}>
                      {c.status.toUpperCase()}
                    </Badge>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-surface-subtle border border-surface-border text-ink-secondary">
                      {c.category}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-surface-subtle border border-surface-border text-ink-secondary uppercase">
                      {c.target_platform}
                    </span>
                  </div>

                  <h2 className="text-base sm:text-lg font-bold text-ink-primary">
                    {c.title}
                  </h2>

                  <p className="text-xs text-ink-secondary line-clamp-2">
                    {c.deliverable_summary}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted pt-1">
                    <span>
                      Budget: <strong className="text-emerald-600 font-semibold">PKR {Number(c.budget_per_influencer).toLocaleString()}</strong> / creator
                    </span>
                    <span>&bull;</span>
                    <span>
                      Spots: <strong>{c.accepted_influencers} / {c.required_influencers}</strong> filled
                    </span>
                    <span>&bull;</span>
                    <span>
                      Deadline: <strong>{new Date(c.deadline).toLocaleDateString()}</strong>
                    </span>
                    <span>&bull;</span>
                    <span className="text-brand-600 font-semibold">
                      {c.total_applicants} Applicants ({c.pending_applicants} pending)
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-shrink-0">
                  <Link to={`/business/campaigns/${c.id}/applications`}>
                    <Button variant="primary" size="sm" className="w-full sm:w-auto">
                      <Users className="w-3.5 h-3.5 mr-1" />
                      Applicants ({c.total_applicants || 0})
                    </Button>
                  </Link>

                  <Link to={`/campaigns/${c.id}`}>
                    <Button variant="outline" size="sm" className="w-full sm:w-auto">
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      Public View
                    </Button>
                  </Link>

                  {/* Status controls */}
                  {c.status === 'published' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleStatusChange(c.id, 'draft')}
                    >
                      <PauseCircle className="w-3.5 h-3.5 mr-1 text-amber-600" />
                      Unpublish
                    </Button>
                  )}

                  {c.status === 'draft' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleStatusChange(c.id, 'published')}
                    >
                      <PlayCircle className="w-3.5 h-3.5 mr-1" />
                      Publish
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
