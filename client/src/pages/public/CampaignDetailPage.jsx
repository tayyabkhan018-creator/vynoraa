import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import {
  ArrowLeft,
  Building,
  MapPin,
  Calendar,
  DollarSign,
  Users,
  CheckCircle2,
  Clock,
  Sparkles,
  Share2,
  ExternalLink,
  ShieldAlert,
  AlertCircle,
  X,
  FileCheck2,
  Lock,
  ArrowRight
} from 'lucide-react';

export default function CampaignDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Application state for influencers
  const [appStatus, setAppStatus] = useState({ applied: false, application: null });
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [pitchMessage, setPitchMessage] = useState('');
  const [proposedRate, setProposedRate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState({ type: '', text: '' });

  async function loadCampaign() {
    try {
      setLoading(true);
      const res = await api.get(`/campaigns/${id}`);
      if (res.status === 'success' && res.data?.campaign) {
        setCampaign(res.data.campaign);
        setProposedRate(res.data.campaign.budget_per_influencer);
      }
    } catch (err) {
      setErrorMsg('Campaign not found or has been closed.');
    } finally {
      setLoading(false);
    }
  }

  async function checkMyApplication() {
    if (user?.role !== 'influencer') return;
    try {
      const res = await api.get(`/applications/campaign/${id}/check`);
      if (res.status === 'success' && res.data) {
        setAppStatus(res.data);
      }
    } catch (err) {
      console.error('Failed to check application status:', err);
    }
  }

  useEffect(() => {
    loadCampaign();
  }, [id]);

  useEffect(() => {
    if (user?.role === 'influencer') {
      checkMyApplication();
    }
  }, [id, user]);

  async function handleApplySubmit(e) {
    e.preventDefault();
    setApplyFeedback({ type: '', text: '' });

    if (!pitchMessage.trim() || pitchMessage.trim().length < 10) {
      setApplyFeedback({
        type: 'error',
        text: 'Please write a pitch of at least 10 characters explaining why you are a great fit.',
      });
      return;
    }

    const rateNum = parseFloat(proposedRate);
    if (isNaN(rateNum) || rateNum <= 0) {
      setApplyFeedback({
        type: 'error',
        text: 'Please specify a valid proposed rate in PKR.',
      });
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post('/applications', {
        campaign_id: Number(id),
        pitch_message: pitchMessage.trim(),
        proposed_rate: rateNum,
      });

      if (res.status === 'success') {
        setShowApplyModal(false);
        setPitchMessage('');
        await checkMyApplication();
        await loadCampaign();
      }
    } catch (err) {
      setApplyFeedback({
        type: 'error',
        text: err.message || 'Failed to submit application proposal',
      });
    } finally {
      setSubmitting(false);
    }
  }

  const [confirmingWithdraw, setConfirmingWithdraw] = useState(false);

  async function handleWithdraw() {
    if (!appStatus.application?.id) return;

    try {
      const res = await api.delete(`/applications/${appStatus.application.id}`);
      if (res.status === 'success') {
        setConfirmingWithdraw(false);
        await checkMyApplication();
        await loadCampaign();
      }
    } catch (err) {
      alert(err.message || 'Failed to withdraw application');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-ground flex flex-col justify-between">
        <Navbar />
        <div className="text-center py-24 text-xs text-ink-muted">
          Loading campaign specifications...
        </div>
        <Footer />
      </div>
    );
  }

  if (errorMsg || !campaign) {
    return (
      <div className="min-h-screen bg-surface-ground flex flex-col justify-between">
        <Navbar />
        <div className="max-w-2xl mx-auto py-24 px-4 text-center">
          <h2 className="text-2xl font-bold text-ink-primary">Campaign Unavailable</h2>
          <p className="text-sm text-ink-muted mt-2">{errorMsg || 'This campaign does not exist.'}</p>
          <Link to="/campaigns" className="mt-6 inline-block">
            <Button variant="primary" size="sm">
              Browse All Campaigns
            </Button>
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const isOwner = user?.role === 'business' && campaign.company_name; // Business owner
  const isCapacityReached =
    campaign.status !== 'published' ||
    campaign.accepted_influencers >= campaign.required_influencers;

  return (
    <div className="min-h-screen bg-surface-ground flex flex-col justify-between">
      <Navbar />

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Back Link */}
        <div>
          <Link
            to="/campaigns"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Browse Campaigns
          </Link>
        </div>

        {/* Influencer Application Status Banner (if already applied) */}
        {user?.role === 'influencer' && appStatus.applied && appStatus.application && (
          <div
            className={`p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              appStatus.application.status === 'accepted'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : appStatus.application.status === 'pending'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : appStatus.application.status === 'rejected'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-surface-subtle border-surface-border text-ink-primary'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {appStatus.application.status === 'accepted' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                ) : appStatus.application.status === 'pending' ? (
                  <Clock className="w-5 h-5 text-amber-600 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
                )}
                <h3 className="text-sm font-bold">
                  {appStatus.application.status === 'accepted'
                    ? 'Proposal Accepted! Collaboration Active'
                    : appStatus.application.status === 'pending'
                    ? 'Proposal Submitted — Pending Brand Review'
                    : appStatus.application.status === 'rejected'
                    ? 'Proposal Declined'
                    : 'Proposal Withdrawn'}
                </h3>
              </div>

              <p className="text-xs opacity-90 pl-7">
                {appStatus.application.status === 'accepted'
                  ? 'Congratulations! The brand has accepted your proposal and locked your creator slot.'
                  : appStatus.application.status === 'pending'
                  ? `Your pitch of PKR ${Number(appStatus.application.proposed_rate).toLocaleString()} is in the business evaluation pipeline.`
                  : 'This application is currently closed.'}
              </p>
            </div>

            <div className="flex items-center gap-2 pl-7 sm:pl-0 flex-shrink-0">
              <Link to="/influencer/applications">
                <Button variant="neutral" size="sm" className="text-xs bg-white">
                  View My Applications
                </Button>
              </Link>

              {appStatus.application.status === 'pending' && (
                confirmingWithdraw ? (
                  <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-rose-200">
                    <span className="text-[12px] font-bold text-rose-700 px-1">Confirm?</span>
                    <Button
                      variant="primary"
                      size="sm"
                      className="text-[12px] py-0.5 px-2 bg-rose-600 hover:bg-rose-700"
                      onClick={handleWithdraw}
                    >
                      Yes
                    </Button>
                    <Button
                      variant="neutral"
                      size="sm"
                      className="text-[12px] py-0.5 px-2"
                      onClick={() => setConfirmingWithdraw(false)}
                    >
                      No
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="neutral"
                    size="sm"
                    className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 bg-white"
                    onClick={() => setConfirmingWithdraw(true)}
                  >
                    Withdraw
                  </Button>
                )
              )}

              {appStatus.application.status === 'withdrawn' && !isCapacityReached && (
                <Button
                  variant="primary"
                  size="sm"
                  className="text-xs"
                  onClick={() => setShowApplyModal(true)}
                >
                  Re-submit Proposal
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Campaign Hero Card */}
        <div className="bg-surface-panel border border-surface-border rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="brand">{campaign.category}</Badge>
                <Badge variant="neutral" className="uppercase font-mono">
                  {campaign.target_platform}
                </Badge>
                {isCapacityReached ? (
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-surface-subtle text-ink-secondary border border-surface-border flex items-center gap-1">
                    <Lock className="w-3 h-3" />
                    Capacity Filled ({campaign.accepted_influencers}/{campaign.required_influencers})
                  </span>
                ) : (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {campaign.spots_left} of {campaign.required_influencers} spots open
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink-primary tracking-tight">
                {campaign.title}
              </h1>

              <div className="flex items-center gap-2 text-xs text-ink-muted pt-1">
                <Building className="w-4 h-4 text-ink-secondary" />
                <strong className="text-ink-primary font-semibold">{campaign.company_name}</strong>
                <span>&bull;</span>
                <MapPin className="w-3.5 h-3.5 text-ink-muted" />
                <span>{campaign.business_city}</span>
              </div>
            </div>

            {/* Compensation Pill */}
            <div className="bg-surface-subtle p-4 rounded-xl border border-surface-border text-left sm:text-right flex-shrink-0">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted block">
                Compensation per Creator
              </span>
              <span className="text-2xl font-black text-emerald-600 block mt-0.5 font-mono">
                PKR {Number(campaign.budget_per_influencer).toLocaleString()}
              </span>
              <span className="text-[12px] text-ink-faint block mt-0.5">
                Paid through VYNORA
              </span>
            </div>
          </div>

          {/* Key Parameters Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-6 border-b border-surface-border">
            <div>
              <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted block">
                Deliverables
              </span>
              <span className="text-xs font-bold text-ink-primary block mt-1">
                {campaign.deliverable_summary}
              </span>
            </div>

            <div>
              <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted block">
                Deadline
              </span>
              <span className="text-xs font-bold text-ink-primary block mt-1">
                {new Date(campaign.deadline).toLocaleDateString()}
              </span>
            </div>

            <div>
              <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted block">
                Target Platform
              </span>
              <span className="text-xs font-bold text-ink-primary block mt-1 capitalize">
                {campaign.target_platform}
              </span>
            </div>

            <div>
              <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted block">
                Applicants
              </span>
              <span className="text-xs font-bold text-ink-primary block mt-1">
                {campaign.total_applicants} Proposals
              </span>
            </div>
          </div>

          {/* Guidelines & Description */}
          <div className="py-6 space-y-3">
            <h2 className="text-base font-bold text-ink-primary">
              Campaign Brief & Guidelines
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
              {campaign.description}
            </p>
          </div>

          {/* Brand Info & Action Bar */}
          <div className="pt-6 border-t border-surface-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="text-xs text-ink-muted max-w-md">
              <span>Posted by <strong>{campaign.company_name}</strong></span>
              {campaign.business_website && (
                <a
                  href={campaign.business_website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 text-brand-600 hover:text-brand-700 inline-flex items-center gap-0.5 font-semibold"
                >
                  Visit Website <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div>
              {user?.role === 'influencer' ? (
                appStatus.applied && appStatus.application?.status !== 'withdrawn' ? (
                  <Link to="/influencer/applications">
                    <Button variant="neutral" size="md">
                      <FileCheck2 className="w-4 h-4 mr-1.5 text-emerald-600" />
                      Manage My Application
                    </Button>
                  </Link>
                ) : isCapacityReached ? (
                  <Button variant="neutral" size="md" disabled className="opacity-60 cursor-not-allowed">
                    <Lock className="w-4 h-4 mr-1.5" />
                    Capacity Reached
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setShowApplyModal(true)}
                  >
                    <Sparkles className="w-4 h-4 mr-1.5" />
                    Apply for this Campaign
                  </Button>
                )
              ) : user?.role === 'business' ? (
                <Link to={`/business/campaigns/${campaign.id}/applications`}>
                  <Button variant="primary" size="md">
                    <Users className="w-4 h-4 mr-1.5" />
                    Review Applicants ({campaign.total_applicants || 0})
                  </Button>
                </Link>
              ) : (
                <Link to="/login">
                  <Button variant="primary" size="md">
                    Sign in as Creator to Apply
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Application Proposal Modal */}
        {showApplyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="bg-surface-panel border border-surface-border rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative space-y-6">
              <button
                onClick={() => setShowApplyModal(false)}
                className="absolute top-5 right-5 text-ink-muted hover:text-ink-primary"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <span className="text-[12px] font-bold uppercase tracking-wider text-brand-600">
                  Gig Application
                </span>
                <h3 className="text-xl font-black text-ink-primary">
                  Apply to: {campaign.title}
                </h3>
                <p className="text-xs text-ink-muted">
                  Present your pitch, past audience relevance, and proposed fee.
                </p>
              </div>

              {applyFeedback.text && (
                <div
                  className={`p-3 rounded-lg text-xs font-semibold flex items-center gap-2 ${
                    applyFeedback.type === 'error'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{applyFeedback.text}</span>
                </div>
              )}

              <form onSubmit={handleApplySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-ink-primary mb-1">
                    Proposed Rate (PKR) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-xs font-bold text-ink-muted">
                      PKR
                    </span>
                    <input
                      type="number"
                      required
                      min="1000"
                      step="500"
                      value={proposedRate}
                      onChange={(e) => setProposedRate(e.target.value)}
                      className="w-full pl-12 pr-4 py-2 border border-surface-border rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
                      placeholder="e.g. 15000"
                    />
                  </div>
                  <span className="text-[12px] text-ink-muted mt-1 block">
                    Brand budget is PKR {Number(campaign.budget_per_influencer).toLocaleString()} per creator.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink-primary mb-1">
                    Your Pitch to Brand <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={pitchMessage}
                    onChange={(e) => setPitchMessage(e.target.value)}
                    placeholder="Briefly introduce why your audience is a match, your creative angle, and expected delivery turnaround..."
                    className="w-full px-3 py-2 border border-surface-border rounded-lg text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
                  />
                  <div className="flex justify-between text-[12px] text-ink-muted mt-1">
                    <span>Minimum 10 characters</span>
                    <span>{pitchMessage.length} characters</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <Button
                    type="button"
                    variant="neutral"
                    size="sm"
                    onClick={() => setShowApplyModal(false)}
                    disabled={submitting}
                  >
                    Cancel
                  </Button>

                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={submitting}
                  >
                    {submitting ? 'Submitting...' : 'Send Application'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
