import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Building,
  MapPin,
  Calendar,
  DollarSign,
  ArrowRight,
  ExternalLink,
  Trash2
} from 'lucide-react';

export default function MyApplicationsPage() {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState({ type: '', text: '' });

  async function loadApplications() {
    try {
      setLoading(true);
      const res = await api.get('/applications/my-applications');
      if (res.status === 'success') {
        setApplications(res.data || []);
      }
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || 'Failed to load your submitted applications',
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  const [confirmWithdrawId, setConfirmWithdrawId] = useState(null);

  async function handleWithdraw(applicationId) {
    try {
      setActionLoadingId(applicationId);
      setConfirmWithdrawId(null);
      setFeedbackMsg({ type: '', text: '' });
      const res = await api.delete(`/applications/${applicationId}`);
      if (res.status === 'success') {
        setFeedbackMsg({
          type: 'success',
          text: 'Application successfully withdrawn.',
        });
        await loadApplications();
      }
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.message || 'Failed to withdraw application',
      });
    } finally {
      setActionLoadingId(null);
    }
  }

  const filtered = applications.filter((app) => {
    if (filterStatus === 'all') return true;
    return app.application_status === filterStatus;
  });

  const pendingCount = applications.filter((a) => a.application_status === 'pending').length;
  const acceptedCount = applications.filter((a) => a.application_status === 'accepted').length;
  const rejectedCount = applications.filter((a) => a.application_status === 'rejected').length;

  return (
    <div className="min-h-screen bg-surface-ground flex flex-col justify-between">
      <Navbar />

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-ink-primary tracking-tight">
              My Campaign Applications
            </h1>
            <p className="text-xs text-ink-muted mt-1">
              Track the status of your campaign pitches and active brand collaborations.
            </p>
          </div>

          <Link to="/campaigns">
            <Button variant="primary" size="sm">
              Browse Open Campaigns
              <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </Link>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-surface-panel border border-surface-border p-4 rounded-xl">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-muted block">
              Total Pitches
            </span>
            <span className="text-2xl font-black text-ink-primary block mt-1 font-mono">
              {applications.length}
            </span>
          </div>

          <div className="bg-surface-panel border border-surface-border p-4 rounded-xl">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-amber-600 block">
              Pending Review
            </span>
            <span className="text-2xl font-black text-amber-600 block mt-1 font-mono">
              {pendingCount}
            </span>
          </div>

          <div className="bg-surface-panel border border-surface-border p-4 rounded-xl">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-emerald-600 block">
              Accepted Gigs
            </span>
            <span className="text-2xl font-black text-emerald-600 block mt-1 font-mono">
              {acceptedCount}
            </span>
          </div>
        </div>

        {/* Feedback Alert */}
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
            All Applications
            <span className="text-[12px] px-1.5 py-0.2 rounded-full bg-white/20">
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
            Pending ({pendingCount})
          </button>

          <button
            onClick={() => setFilterStatus('accepted')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              filterStatus === 'accepted'
                ? 'bg-emerald-600 text-white'
                : 'text-ink-muted hover:text-ink-primary hover:bg-surface-subtle'
            }`}
          >
            Accepted ({acceptedCount})
          </button>

          <button
            onClick={() => setFilterStatus('rejected')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              filterStatus === 'rejected'
                ? 'bg-rose-600 text-white'
                : 'text-ink-muted hover:text-ink-primary hover:bg-surface-subtle'
            }`}
          >
            Declined ({rejectedCount})
          </button>
        </div>

        {/* List of Applications */}
        {loading ? (
          <div className="text-center py-20 text-xs text-ink-muted">
            Loading your applications...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-surface-panel border border-surface-border rounded-xl p-12 text-center space-y-4">
            <FileText className="w-10 h-10 text-ink-faint mx-auto" />
            <h3 className="text-base font-bold text-ink-primary">No applications found</h3>
            <p className="text-xs text-ink-muted max-w-sm mx-auto">
              {filterStatus === 'all'
                ? "You haven't submitted any campaign applications yet. Find campaigns that match your niche and apply!"
                : `No applications found with status '${filterStatus}'.`}
            </p>
            <Link to="/campaigns" className="inline-block pt-2">
              <Button variant="primary" size="sm">
                Explore Available Gigs
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((app) => {
              const isPending = app.application_status === 'pending';
              const isAccepted = app.application_status === 'accepted';
              const isRejected = app.application_status === 'rejected';
              const isWithdrawn = app.application_status === 'withdrawn';

              return (
                <div
                  key={app.id}
                  className={`bg-surface-panel border rounded-xl p-5 transition-all ${
                    isAccepted
                      ? 'border-emerald-300 ring-1 ring-emerald-200'
                      : 'border-surface-border'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="brand">{app.campaign_category}</Badge>
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded capitalize ${
                            isPending
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : isAccepted
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isRejected
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-surface-subtle text-ink-secondary'
                          }`}
                        >
                          {app.application_status}
                        </span>
                      </div>

                      <Link
                        to={`/campaigns/${app.campaign_id}`}
                        className="text-base font-bold text-ink-primary hover:text-brand-600 transition-colors inline-block"
                      >
                        {app.campaign_title}
                      </Link>

                      <div className="flex items-center gap-2 text-xs text-ink-muted">
                        <Building className="w-3.5 h-3.5 text-ink-secondary" />
                        <span className="font-semibold text-ink-primary">{app.company_name}</span>
                        <span>&bull;</span>
                        <MapPin className="w-3 h-3 text-ink-muted" />
                        <span>{app.business_city}</span>
                        <span>&bull;</span>
                        <Calendar className="w-3 h-3 text-ink-muted" />
                        <span>Applied on {new Date(app.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Financial details & Action */}
                    <div className="text-left sm:text-right flex-shrink-0 space-y-2">
                      <div>
                        <span className="text-[12px] font-bold uppercase tracking-wider text-ink-muted block">
                          Your Proposed Rate
                        </span>
                        <span className="text-lg font-black text-emerald-600 block">
                          PKR {Number(app.proposed_rate).toLocaleString()}
                        </span>
                        <span className="text-[12px] text-ink-faint block">
                          Campaign Budget: PKR {Number(app.budget_per_influencer).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center sm:justify-end gap-2 pt-1">
                        {app.application_status === 'accepted' && app.collaboration_id && (
                          <Link to={`/collaborations/${app.collaboration_id}`}>
                            <Button variant="primary" size="sm" className="text-xs bg-brand-600 hover:bg-brand-700">
                              Open Collaboration ↗
                            </Button>
                          </Link>
                        )}

                        <Link to={`/campaigns/${app.campaign_id}`}>
                          <Button variant="neutral" size="sm" className="text-xs">
                            View Campaign
                          </Button>
                        </Link>

                        {isPending && (
                          confirmWithdrawId === app.id ? (
                            <div className="flex items-center gap-1 bg-surface-subtle p-1 rounded-lg border border-rose-200">
                              <span className="text-[12px] font-bold text-rose-700 px-1">Withdraw?</span>
                              <Button
                                variant="primary"
                                size="sm"
                                className="text-[12px] py-0.5 px-2 bg-rose-600 hover:bg-rose-700"
                                disabled={actionLoadingId === app.id}
                                onClick={() => handleWithdraw(app.id)}
                              >
                                {actionLoadingId === app.id ? '...' : 'Yes'}
                              </Button>
                              <Button
                                variant="neutral"
                                size="sm"
                                className="text-[12px] py-0.5 px-2 bg-white"
                                onClick={() => setConfirmWithdrawId(null)}
                              >
                                No
                              </Button>
                            </div>
                          ) : (
                            <Button
                              variant="neutral"
                              size="sm"
                              className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                              disabled={actionLoadingId === app.id}
                              onClick={() => setConfirmWithdrawId(app.id)}
                            >
                              <Trash2 className="w-3 h-3 mr-1" />
                              Withdraw
                            </Button>
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Pitch message snippet */}
                  <div className="mt-4 pt-3 border-t border-surface-border bg-surface-subtle/50 rounded-lg p-3">
                    <span className="text-[12px] font-bold uppercase tracking-wider text-ink-muted block">
                      Your Submitted Pitch:
                    </span>
                    <p className="text-xs text-ink-secondary italic mt-1 leading-relaxed">
                      "{app.pitch_message}"
                    </p>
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
