import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../services/api';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import {
  ArrowLeft,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  MapPin,
  ExternalLink,
  DollarSign,
  AlertCircle,
  ShieldCheck,
  Share2
} from 'lucide-react';

export default function ReviewApplicantsPage() {
  const { id: campaignId } = useParams();

  const [loading, setLoading] = useState(true);
  const [campaign, setCampaign] = useState(null);
  const [applications, setApplications] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState({ type: '', text: '' });

  async function loadData() {
    try {
      setLoading(true);
      const res = await api.get(`/applications/campaign/${campaignId}`);
      if (res.status === 'success' && res.data) {
        setCampaign(res.data.campaign);
        setApplications(res.data.applications || []);
      }
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || 'Failed to load campaign applicants',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [campaignId]);

  const [confirmPrompt, setConfirmPrompt] = useState(null); // { id, action: 'accept' | 'reject' }

  async function executeAccept(applicationId) {
    try {
      setActionLoadingId(applicationId);
      setConfirmPrompt(null);
      setFeedbackMsg({ type: '', text: '' });
      const res = await api.patch(`/applications/${applicationId}/accept`);
      if (res.status === 'success') {
        setFeedbackMsg({
          type: 'success',
          text: 'Proposal accepted! A new collaboration has been launched.',
        });
        await loadData();
      }
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || 'Failed to accept proposal',
      });
    } finally {
      setActionLoadingId(null);
    }
  }

  async function executeReject(applicationId) {
    try {
      setActionLoadingId(applicationId);
      setConfirmPrompt(null);
      setFeedbackMsg({ type: '', text: '' });
      const res = await api.patch(`/applications/${applicationId}/reject`);
      if (res.status === 'success') {
        setFeedbackMsg({
          type: 'success',
          text: 'Application declined.',
        });
        await loadData();
      }
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || 'Failed to decline proposal',
      });
    } finally {
      setActionLoadingId(null);
    }
  }

  const filteredApplications = applications.filter((app) => {
    if (filterStatus === 'all') return true;
    return app.status === filterStatus;
  });

  const pendingCount = applications.filter((a) => a.status === 'pending').length;
  const acceptedCount = applications.filter((a) => a.status === 'accepted').length;
  const rejectedCount = applications.filter((a) => a.status === 'rejected').length;

  const isCapacityReached =
    campaign && campaign.accepted_influencers >= campaign.required_influencers;

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-ground flex flex-col justify-between">
        <Navbar />
        <div className="text-center py-24 text-xs text-ink-muted">
          Loading applicants and campaign evaluation pipeline...
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-ground flex flex-col justify-between">
      <Navbar />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Navigation Breadcrumb */}
        <div>
          <Link
            to="/business/campaigns"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Campaign Management
          </Link>
        </div>

        {/* Campaign Header & Capacity Counter */}
        {campaign && (
          <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="brand">{campaign.category}</Badge>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded capitalize ${
                      campaign.status === 'published'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : campaign.status === 'in_progress'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-zinc-100 text-zinc-700'
                    }`}
                  >
                    {campaign.status.replace('_', ' ')}
                  </span>
                </div>
                <h1 className="text-2xl font-black text-ink-primary tracking-tight">
                  {campaign.title}
                </h1>
                <p className="text-xs text-ink-muted">
                  Budget per Creator: <strong className="text-emerald-600 font-bold">PKR {Number(campaign.budget_per_influencer).toLocaleString()}</strong> &bull; Deadline: {new Date(campaign.deadline).toLocaleDateString()}
                </p>
              </div>

              {/* Capacity Lock Meter */}
              <div className="bg-surface-subtle p-4 rounded-xl border border-surface-border w-full md:w-72 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink-muted uppercase tracking-wider text-[10px]">
                    Creator Slots Filled
                  </span>
                  <span className="font-bold text-ink-primary font-mono">
                    {campaign.accepted_influencers} / {campaign.required_influencers}
                  </span>
                </div>
                <div className="w-full bg-zinc-200 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${
                      isCapacityReached ? 'bg-brand-600' : 'bg-emerald-500'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        (campaign.accepted_influencers / campaign.required_influencers) * 100
                      )}%`,
                    }}
                  />
                </div>
                {isCapacityReached ? (
                  <span className="text-[11px] font-semibold text-brand-700 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Full Capacity &bull; In Progress
                  </span>
                ) : (
                  <span className="text-[11px] text-ink-muted">
                    {campaign.required_influencers - campaign.accepted_influencers} open spot(s) remaining
                  </span>
                )}
              </div>
            </div>

            {/* Notification Banner */}
            {feedbackMsg.text && (
              <div
                className={`p-3.5 rounded-lg text-xs font-semibold flex items-center gap-2 ${
                  feedbackMsg.type === 'error'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {feedbackMsg.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{feedbackMsg.text}</span>
              </div>
            )}
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 border-b border-surface-border pb-3 overflow-x-auto">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              filterStatus === 'all'
                ? 'bg-ink-primary text-white'
                : 'text-ink-muted hover:text-ink-primary hover:bg-surface-subtle'
            }`}
          >
            All Proposals
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">
              {applications.length}
            </span>
          </button>

          <button
            onClick={() => setFilterStatus('pending')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              filterStatus === 'pending'
                ? 'bg-amber-600 text-white'
                : 'text-ink-muted hover:text-ink-primary hover:bg-surface-subtle'
            }`}
          >
            Pending Review
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">
              {pendingCount}
            </span>
          </button>

          <button
            onClick={() => setFilterStatus('accepted')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              filterStatus === 'accepted'
                ? 'bg-emerald-600 text-white'
                : 'text-ink-muted hover:text-ink-primary hover:bg-surface-subtle'
            }`}
          >
            Accepted
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">
              {acceptedCount}
            </span>
          </button>

          <button
            onClick={() => setFilterStatus('rejected')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              filterStatus === 'rejected'
                ? 'bg-rose-600 text-white'
                : 'text-ink-muted hover:text-ink-primary hover:bg-surface-subtle'
            }`}
          >
            Declined
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">
              {rejectedCount}
            </span>
          </button>
        </div>

        {/* Applicants Grid */}
        {filteredApplications.length === 0 ? (
          <div className="bg-surface-panel border border-surface-border rounded-xl p-12 text-center space-y-3">
            <Users className="w-10 h-10 text-ink-faint mx-auto" />
            <h3 className="text-base font-bold text-ink-primary">No applicants found</h3>
            <p className="text-xs text-ink-muted max-w-sm mx-auto">
              {filterStatus === 'all'
                ? 'No creators have applied to this campaign yet. Applications will appear here as soon as they submit.'
                : `There are currently no proposals in '${filterStatus}' status.`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5">
            {filteredApplications.map((app) => {
              const isPending = app.status === 'pending';
              const isAccepted = app.status === 'accepted';
              const isRejected = app.status === 'rejected';

              return (
                <div
                  key={app.id}
                  className={`bg-surface-panel border rounded-xl p-6 transition-all ${
                    isAccepted
                      ? 'border-emerald-300 ring-1 ring-emerald-200'
                      : 'border-surface-border hover:border-ink-faint'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                    {/* Creator Identity & Pitch */}
                    <div className="space-y-4 max-w-3xl">
                      {/* Influencer Header */}
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-surface-subtle border border-surface-border flex items-center justify-center font-bold text-ink-primary text-base flex-shrink-0 overflow-hidden">
                          {app.avatar_url ? (
                            <img
                              src={
                                app.avatar_url.startsWith('http')
                                  ? app.avatar_url
                                  : `http://localhost:5000${app.avatar_url}`
                              }
                              alt={app.display_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            app.display_name?.charAt(0) || 'C'
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-black text-ink-primary">
                              {app.display_name}
                            </h3>
                            {app.is_verified ? (
                              <Badge variant="brand" className="text-[10px] py-0 px-1.5">
                                Verified
                              </Badge>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-ink-muted mt-0.5">
                            <span className="font-mono text-ink-secondary">@{app.handle}</span>
                            <span>&bull;</span>
                            <MapPin className="w-3 h-3 text-ink-muted" />
                            <span>{app.city}</span>
                            <span>&bull;</span>
                            <span>{app.primary_category}</span>
                          </div>
                        </div>
                      </div>

                      {/* Social Channels Snapshot */}
                      {app.socials && app.socials.length > 0 && (
                        <div className="flex items-center gap-2 flex-wrap pt-1">
                          {app.socials.map((s, idx) => (
                            <div
                              key={idx}
                              className="px-2.5 py-1 rounded-md bg-surface-subtle border border-surface-border text-[11px] font-semibold text-ink-secondary flex items-center gap-1.5 capitalize"
                            >
                              <Share2 className="w-3 h-3 text-brand-600" />
                              <span>{s.platform}:</span>
                              <strong className="text-ink-primary">
                                {Number(s.followers_count).toLocaleString()} followers
                              </strong>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Pitch Message */}
                      <div className="bg-surface-subtle border border-surface-border rounded-lg p-4 space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted block">
                          Creator's Pitch
                        </span>
                        <p className="text-xs text-ink-primary leading-relaxed whitespace-pre-line italic">
                          "{app.pitch_message}"
                        </p>
                      </div>

                      <div className="text-[11px] text-ink-faint flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Submitted on {new Date(app.created_at).toLocaleDateString()}</span>
                        {app.influencer_email && (
                          <>
                            <span>&bull;</span>
                            <span>{app.influencer_email}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Proposal Financials & Actions */}
                    <div className="lg:w-64 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-surface-border pt-4 lg:pt-0 lg:pl-6 space-y-4 flex-shrink-0">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted block">
                          Proposed Rate
                        </span>
                        <span className="text-xl font-black text-emerald-600 block mt-0.5">
                          PKR {Number(app.proposed_rate).toLocaleString()}
                        </span>
                        <span className="text-[11px] text-ink-muted block mt-0.5">
                          {Number(app.proposed_rate) === Number(campaign.budget_per_influencer)
                            ? 'Matches campaign budget'
                            : Number(app.proposed_rate) < Number(campaign.budget_per_influencer)
                            ? 'Under campaign budget'
                            : 'Custom creator rate'}
                        </span>
                      </div>

                      {/* Status & Action Buttons */}
                      <div className="space-y-2">
                        {isPending ? (
                          confirmPrompt?.id === app.id && confirmPrompt?.action === 'accept' ? (
                            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 space-y-2">
                              <span className="text-[11px] font-bold text-emerald-900 block text-center">
                                Lock slot & start collaboration?
                              </span>
                              <div className="flex gap-1.5">
                                <Button
                                  variant="primary"
                                  size="sm"
                                  className="w-full justify-center bg-emerald-600 hover:bg-emerald-700 text-xs py-1"
                                  disabled={actionLoadingId === app.id}
                                  onClick={() => executeAccept(app.id)}
                                >
                                  {actionLoadingId === app.id ? 'Accepting...' : 'Yes, Confirm'}
                                </Button>
                                <Button
                                  variant="neutral"
                                  size="sm"
                                  className="text-xs py-1 px-2.5 bg-white"
                                  onClick={() => setConfirmPrompt(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : confirmPrompt?.id === app.id && confirmPrompt?.action === 'reject' ? (
                            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 space-y-2">
                              <span className="text-[11px] font-bold text-rose-900 block text-center">
                                Decline this applicant?
                              </span>
                              <div className="flex gap-1.5">
                                <Button
                                  variant="primary"
                                  size="sm"
                                  className="w-full justify-center bg-rose-600 hover:bg-rose-700 text-xs py-1"
                                  disabled={actionLoadingId === app.id}
                                  onClick={() => executeReject(app.id)}
                                >
                                  {actionLoadingId === app.id ? 'Declining...' : 'Yes, Decline'}
                                </Button>
                                <Button
                                  variant="neutral"
                                  size="sm"
                                  className="text-xs py-1 px-2.5 bg-white"
                                  onClick={() => setConfirmPrompt(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <Button
                                variant="primary"
                                size="sm"
                                className="w-full justify-center bg-emerald-600 hover:bg-emerald-700"
                                disabled={actionLoadingId === app.id || isCapacityReached}
                                onClick={() => setConfirmPrompt({ id: app.id, action: 'accept' })}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                                {isCapacityReached ? 'Capacity Full' : 'Accept Proposal'}
                              </Button>

                              <Button
                                variant="neutral"
                                size="sm"
                                className="w-full justify-center text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                                disabled={actionLoadingId === app.id}
                                onClick={() => setConfirmPrompt({ id: app.id, action: 'reject' })}
                              >
                                <XCircle className="w-3.5 h-3.5 mr-1.5" />
                                Decline
                              </Button>
                            </>
                          )
                        ) : isAccepted ? (
                          <div className="space-y-2">
                            <span className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Proposal Accepted
                            </span>
                            {app.collaboration_id ? (
                              <Link to={`/collaborations/${app.collaboration_id}`} className="block">
                                <Button size="sm" variant="secondary" className="w-full justify-center text-xs py-1">
                                  View Deliverable Proof ↗
                                </Button>
                              </Link>
                            ) : (
                              <span className="text-[11px] text-ink-muted block text-center">
                                Collaboration initialized.
                              </span>
                            )}
                          </div>
                        ) : isRejected ? (
                          <span className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold bg-zinc-100 text-zinc-600 border border-zinc-200">
                            <XCircle className="w-3.5 h-3.5" />
                            Proposal Declined
                          </span>
                        ) : (
                          <span className="w-full inline-flex items-center justify-center py-1.5 px-3 rounded-lg text-xs font-semibold bg-zinc-100 text-zinc-600">
                            Withdrawn
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
