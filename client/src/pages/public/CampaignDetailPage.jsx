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
  ExternalLink
} from 'lucide-react';

export default function CampaignDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    async function loadCampaign() {
      try {
        setLoading(true);
        const res = await api.get(`/campaigns/${id}`);
        if (res.status === 'success' && res.data?.campaign) {
          setCampaign(res.data.campaign);
        }
      } catch (err) {
        setErrorMsg('Campaign not found or has been closed.');
      } finally {
        setLoading(false);
      }
    }
    loadCampaign();
  }, [id]);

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

        {/* Campaign Hero Card */}
        <div className="bg-surface-panel border border-surface-border rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-border pb-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="brand">{campaign.category}</Badge>
                <Badge variant="neutral" className="uppercase font-mono">
                  {campaign.target_platform}
                </Badge>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {campaign.spots_left} of {campaign.required_influencers} spots open
                </span>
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
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted block">
                Compensation per Creator
              </span>
              <span className="text-2xl font-black text-emerald-600 block mt-0.5">
                PKR {Number(campaign.budget_per_influencer).toLocaleString()}
              </span>
              <span className="text-[11px] text-ink-faint block mt-0.5">
                Secured via Milestone Escrow
              </span>
            </div>
          </div>

          {/* Key Parameters Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-6 border-b border-surface-border">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted block">
                Deliverables
              </span>
              <span className="text-xs font-bold text-ink-primary block mt-1">
                {campaign.deliverable_summary}
              </span>
            </div>

            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted block">
                Deadline
              </span>
              <span className="text-xs font-bold text-ink-primary block mt-1">
                {new Date(campaign.deadline).toLocaleDateString()}
              </span>
            </div>

            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted block">
                Target Platform
              </span>
              <span className="text-xs font-bold text-ink-primary block mt-1 capitalize">
                {campaign.target_platform}
              </span>
            </div>

            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted block">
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

          {/* Brand Info & Apply Action */}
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
                <Link to={`/influencer/campaigns`}>
                  <Button variant="primary" size="md">
                    <Sparkles className="w-4 h-4 mr-1.5" />
                    Submit Application Proposal
                  </Button>
                </Link>
              ) : user?.role === 'business' ? (
                <span className="text-xs text-ink-muted italic">
                  Viewing in business preview mode.
                </span>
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
      </main>

      <Footer />
    </div>
  );
}
