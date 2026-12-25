import { useState, useEffect } from 'react';
import ContractPayment from '../../components/common/ContractPayment';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  Building2,
  User,
  UploadCloud,
  Check,
  AlertCircle,
  ArrowLeft,
  Sparkles,
  FileText,
  DollarSign,
  MessageSquare,
  Share2,
  Video,
  Globe,
  X,
  Send,
  CheckCheck,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import { API_BASE_URL, resolveUploadUrl } from '../../services/api';

export default function CollaborationDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [collaboration, setCollaboration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Deliverable Submission Form state (for Influencer)
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [proofImageUrl, setProofImageUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(null);

  // Review Modals state (for Business)
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [approvalFeedback, setApprovalFeedback] = useState('');
  const [revisionFeedback, setRevisionFeedback] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState(null);

  // Lightbox modal for proof image
  const [previewImage, setPreviewImage] = useState(null);

  // Active Tab state ('deliverables' | 'messages')
  const [activeTab, setActiveTab] = useState('deliverables');

  // Inline messaging state
  const [threadMessages, setThreadMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState('');

  useEffect(() => {
    fetchCollaboration();
  }, [id]);

  useEffect(() => {
    if (activeTab === 'messages') {
      fetchThreadMessages(true);
      const timer = setInterval(() => {
        fetchThreadMessages(false);
      }, 4000);
      return () => clearInterval(timer);
    }
  }, [activeTab, id]);

  const fetchThreadMessages = async (showLoading = false) => {
    if (showLoading) setLoadingMessages(true);
    try {
      const res = await fetch(`${API_BASE_URL}/messages/collaboration/${id}`, {
        credentials: 'include',
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setThreadMessages(json.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch thread messages:', err);
    } finally {
      if (showLoading) setLoadingMessages(false);
    }
  };

  const handleSendChat = async (e) => {
    e?.preventDefault();
    if (!chatInput.trim() || sendingChat) return;

    const text = chatInput.trim();
    setChatError('');
    setSendingChat(true);

    try {
      const res = await fetch(`${API_BASE_URL}/messages/collaboration/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ message_text: text }),
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setThreadMessages((prev) => [...prev, json.data]);
        setChatInput('');
      } else {
        setChatError(`Not sent. ${json.message || 'Please try again.'}`);
      }
    } catch {
      setChatError('Not sent. Check your connection and try again.');
    } finally {
      setSendingChat(false);
    }
  };

  const fetchCollaboration = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/collaborations/${id}`, {
        credentials: 'include',
      });
      const json = await res.json();
      if (res.ok && json.status === 'success') {
        setCollaboration(json.data);
      } else {
        setError(json.message || 'Failed to load collaboration');
      }
    } catch (err) {
      setError('Network connection error while fetching collaboration details');
    } finally {
      setLoading(false);
    }
  };

  // Handle proof image upload
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setSubmitError('Image size exceeds 2MB limit. Please upload a smaller file.');
      return;
    }

    setUploadingImage(true);
    setSubmitError(null);

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch(`${API_BASE_URL}/uploads/image`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.status === 'success') {
        setProofImageUrl(data.data.url);
      } else {
        setSubmitError(data.message || 'Image upload failed');
      }
    } catch (err) {
      setSubmitError('Failed to upload proof image');
    } finally {
      setUploadingImage(false);
    }
  };

  // Influencer submits deliverable
  const handleDeliverableSubmit = async (e) => {
    e.preventDefault();
    if (!submissionUrl.trim()) {
      setSubmitError('Please provide a valid live post or content URL');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const res = await fetch(`${API_BASE_URL}/collaborations/${id}/deliverables`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          submission_url: submissionUrl.trim(),
          proof_image_url: proofImageUrl.trim() || null,
          notes: notes.trim() || null,
        }),
      });

      const json = await res.json();

      if (res.ok && json.status === 'success') {
        setSubmitSuccess(json.message);
        setSubmissionUrl('');
        setProofImageUrl('');
        setNotes('');
        await fetchCollaboration();
      } else {
        setSubmitError(json.message || 'Failed to submit deliverable');
      }
    } catch (err) {
      setSubmitError('Network error while submitting deliverable');
    } finally {
      setSubmitting(false);
    }
  };

  // Business reviews deliverable (Approve)
  const handleApprove = async () => {
    setReviewing(true);
    setReviewError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/collaborations/${id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'approve',
          feedback: approvalFeedback.trim() || 'Deliverable approved! Excellent work.',
        }),
      });

      const json = await res.json();

      if (res.ok && json.status === 'success') {
        setShowApproveModal(false);
        setApprovalFeedback('');
        await fetchCollaboration();
      } else {
        setReviewError(json.message || 'Failed to approve deliverable');
      }
    } catch (err) {
      setReviewError('Network error while approving deliverable');
    } finally {
      setReviewing(false);
    }
  };

  // Business reviews deliverable (Request Revision)
  const handleRequestRevision = async () => {
    if (!revisionFeedback.trim()) {
      setReviewError('Please describe the required revisions clearly');
      return;
    }

    setReviewing(true);
    setReviewError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/collaborations/${id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'request_revision',
          feedback: revisionFeedback.trim(),
        }),
      });

      const json = await res.json();

      if (res.ok && json.status === 'success') {
        setShowRevisionModal(false);
        setRevisionFeedback('');
        await fetchCollaboration();
      } else {
        setReviewError(json.message || 'Failed to request revision');
      }
    } catch (err) {
      setReviewError('Network error while requesting revision');
    } finally {
      setReviewing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-ground flex flex-col text-ink-primary">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs text-ink-secondary mt-3">Loading contract details...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !collaboration) {
    return (
      <div className="min-h-screen bg-surface-ground flex flex-col text-ink-primary">
        <Navbar />
        <div className="flex-1 max-w-2xl mx-auto px-4 py-16 text-center">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-5 h-5 text-rose-500" />
          </div>
          <h2 className="text-lg font-bold text-ink-primary">Collaboration Not Found</h2>
          <p className="text-xs text-ink-secondary mt-1">{error || 'Unable to find this contract.'}</p>
          <div className="mt-6">
            <button
              onClick={() => navigate(-1)}
              className="px-4 py-2 bg-surface-panel border border-surface-border rounded-lg text-xs font-semibold text-ink-primary hover:bg-surface-border transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const isBusiness = user?.role === 'business' || collaboration.business_user_id === user?.id;
  const isInfluencer = user?.role === 'influencer' || collaboration.influencer_user_id === user?.id;
  const latestDeliverable =
    collaboration.deliverables?.length > 0
      ? collaboration.deliverables[collaboration.deliverables.length - 1]
      : null;

  // Milestone Step calculations
  const isStep1Done = true; // Contract established
  const isStep2Done =
    collaboration.status === 'submitted' ||
    collaboration.status === 'completed' ||
    collaboration.deliverables?.length > 0;
  const isStep3Done = collaboration.status === 'completed';
  const isPayoutPending = collaboration.payout_status === 'pending';
  const isStep4Done = collaboration.status === 'completed' && !isPayoutPending;
  const isDepositMissing =
    collaboration.status === 'in_progress' && ['unpaid', 'pending', 'failed'].includes(collaboration.deposit_status);

  return (
    <div className="min-h-screen bg-surface-ground flex flex-col text-ink-primary">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink-muted">
            <Link
              to={user?.role === 'admin' ? '/admin/dashboard' : isBusiness ? '/business/collaborations' : '/influencer/collaborations'}
              className="inline-flex items-center gap-1.5 hover:text-ink-primary transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to {user?.role === 'admin' ? 'Admin Dashboard' : isBusiness ? 'Business Collaborations' : 'My Gigs'}
            </Link>
            <span>/</span>
            <span className="text-ink-primary">Contract #{collaboration.id}</span>
          </div>

          <span className="text-xs font-bold text-ink-muted">
            Initiated on {new Date(collaboration.created_at).toLocaleDateString()}
          </span>
        </div>

        {/* Milestone Tracker Stepper */}
        <div className="bg-surface-panel border border-surface-border rounded-2xl p-6 mb-8 shadow-sm">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 relative">
            {/* Step 1 */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center font-bold text-xs flex-shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-ink-primary">1. Contract Active</div>
                <div className="text-[12px] text-ink-secondary mt-0.5">Agreement locked</div>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex items-start gap-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                  isStep2Done
                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                    : 'bg-brand-500/10 text-brand-600 border border-brand-500/20'
                }`}
              >
                {isStep2Done ? <Check className="w-4 h-4" /> : '2'}
              </div>
              <div>
                <div className="text-xs font-bold text-ink-primary">2. Deliverable Proof</div>
                <div className="text-[12px] text-ink-secondary mt-0.5">
                  {collaboration.deliverables?.length > 0
                    ? `${collaboration.deliverables.length} submitted`
                    : 'Awaiting submission'}
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex items-start gap-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                  isStep3Done
                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                    : collaboration.status === 'submitted'
                    ? 'bg-amber-100 text-amber-700 border border-amber-500/30 animate-pulse'
                    : collaboration.status === 'revision_requested'
                    ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
                    : 'bg-surface-ground text-ink-muted border border-surface-border'
                }`}
              >
                {isStep3Done ? (
                  <Check className="w-4 h-4" />
                ) : collaboration.status === 'revision_requested' ? (
                  <RotateCcw className="w-3.5 h-3.5" />
                ) : (
                  '3'
                )}
              </div>
              <div>
                <div className="text-xs font-bold text-ink-primary">3. Brand Review</div>
                <div className="text-[12px] text-ink-secondary mt-0.5">
                  {collaboration.status === 'submitted'
                    ? 'Review in progress'
                    : collaboration.status === 'revision_requested'
                    ? 'Revisions requested'
                    : collaboration.status === 'completed'
                    ? 'Approved'
                    : 'Pending submission'}
                </div>
              </div>
            </div>

            {/* Step 4 */}
            <div className="flex items-start gap-3">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                  isStep4Done
                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                    : 'bg-surface-ground text-ink-muted border border-surface-border'
                }`}
              >
                {isStep4Done ? <Check className="w-4 h-4" /> : '4'}
              </div>
              <div>
                <div className="text-xs font-bold text-ink-primary">4. Completed</div>
                <div className="text-[12px] text-ink-secondary mt-0.5">
                  {isPayoutPending
                    ? 'Payout on its way'
                    : isStep4Done
                    ? 'Payout sent'
                    : isDepositMissing
                    ? 'Waiting for the deposit'
                    : 'Deposit held'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <ContractPayment contract={collaboration} role={user?.role} onChange={fetchCollaboration} />

        {/* 2-Column Main Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Contract Terms & Counterparty Profile */}
          <div className="space-y-6">
            {/* Contract Highlights */}
            <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-semibold text-ink-muted uppercase">Contract Terms</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    collaboration.status === 'completed'
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : collaboration.status === 'submitted'
                      ? 'bg-amber-50 text-amber-700'
                      : collaboration.status === 'revision_requested'
                      ? 'bg-rose-500/10 text-rose-500'
                      : 'bg-blue-500/10 text-blue-500'
                  }`}
                >
                  {collaboration.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-ink-muted text-[12px] block">Agreed Compensation</span>
                  <span className="text-xl font-bold text-brand-600">
                    ₨ {Number(collaboration.agreed_rate).toLocaleString()} PKR
                  </span>
                </div>

                <div className="pt-2 border-t border-surface-border flex items-center justify-between">
                  <span className="text-ink-muted flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> Due Date
                  </span>
                  <span className="font-semibold text-ink-primary">
                    {collaboration.due_date
                      ? new Date(collaboration.due_date).toLocaleDateString()
                      : 'Not specified'}
                  </span>
                </div>

                <div className="pt-2 border-t border-surface-border flex items-center justify-between">
                  <span className="text-ink-muted">Campaign Platform</span>
                  <span className="font-semibold text-ink-primary capitalize">
                    {collaboration.campaign_platform || 'Instagram'}
                  </span>
                </div>
              </div>
            </div>

            {/* Campaign Summary */}
            <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
              <span className="text-xs font-semibold text-ink-muted uppercase block mb-2">
                Campaign Brief
              </span>
              <h3 className="text-sm font-bold text-ink-primary">
                {collaboration.campaign_title}
              </h3>
              <p className="text-xs text-ink-secondary mt-1.5 line-clamp-3">
                {collaboration.campaign_description}
              </p>

              {collaboration.deliverable_summary && (
                <div className="mt-3 p-3 bg-surface-ground rounded-lg border border-surface-border">
                  <span className="text-[12px] font-bold text-ink-muted uppercase block mb-1">
                    Required Deliverables
                  </span>
                  <p className="text-xs font-medium text-ink-primary">
                    {collaboration.deliverable_summary}
                  </p>
                </div>
              )}

              <div className="mt-4">
                <Link
                  to={`/campaigns/${collaboration.campaign_id}`}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
                >
                  View Public Campaign Page
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {/* Only admins receive contact details */}
            {user?.role === 'admin' && (
              <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm text-sm">
                <h3 className="font-bold text-ink-primary">Contact details</h3>
                <p className="text-xs text-ink-muted mb-3">Only admins can see these.</p>
                {[
                  [collaboration.company_name, collaboration.business_email, collaboration.business_phone],
                  [collaboration.influencer_name, collaboration.influencer_email, collaboration.influencer_phone],
                ].map(([name, email, phone]) => (
                  <div key={email} className="pt-3 mt-3 border-t border-surface-border text-ink-secondary break-words">
                    <p className="font-semibold text-ink-primary">{name}</p>
                    <p>{email}</p>
                    <p>{phone || 'No phone number'}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Counterparty Profile Card */}
            <div className="bg-surface-panel border border-surface-border rounded-xl p-5 shadow-sm">
              <span className="text-xs font-semibold text-ink-muted uppercase block mb-3">
                {isBusiness ? 'Creator Partner' : 'Brand Sponsor'}
              </span>

              {isBusiness ? (
                // Influencer details for Business
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <img
                      src={
                        collaboration.influencer_avatar_url ||
                        `https://api.dicebear.com/7.x/initials/svg?seed=${collaboration.influencer_name}`
                      }
                      alt={collaboration.influencer_name}
                      className="w-12 h-12 rounded-full object-cover border border-surface-border"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-ink-primary">
                          {collaboration.influencer_name}
                        </span>
                        {collaboration.influencer_verified === 1 && (
                          <ShieldCheck className="w-4 h-4 text-brand-500" />
                        )}
                      </div>
                      <span className="text-xs text-ink-muted">
                        @{collaboration.influencer_handle}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-ink-secondary mb-3">
                    {collaboration.influencer_niche} • {collaboration.influencer_city}
                  </p>

                  {/* Connected Socials */}
                  {collaboration.socials?.length > 0 && (
                    <div className="pt-3 border-t border-surface-border space-y-1.5">
                      <span className="text-[12px] font-bold text-ink-muted uppercase block mb-1">
                        Audience Reach
                      </span>
                      {collaboration.socials.map((soc, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs">
                          <span className="capitalize text-ink-muted flex items-center gap-1">
                            {soc.platform === 'instagram' ? (
                              <Share2 className="w-3.5 h-3.5 text-rose-600" />
                            ) : soc.platform === 'youtube' ? (
                              <Video className="w-3.5 h-3.5 text-rose-600" />
                            ) : (
                              <Globe className="w-3.5 h-3.5 text-ink-muted" />
                            )}
                            {soc.platform}
                          </span>
                          <span className="font-semibold text-ink-primary">
                            {Number(soc.follower_count).toLocaleString()} followers
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                // Business details for Influencer
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 rounded-lg bg-surface-ground border border-surface-border flex items-center justify-center font-bold text-sm text-brand-700 overflow-hidden">
                      {collaboration.business_logo_url ? (
                        <img
                          src={resolveUploadUrl(collaboration.business_logo_url)}
                          alt={collaboration.company_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        collaboration.company_name?.slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-ink-primary">
                        {collaboration.company_name}
                      </div>
                      <span className="text-xs text-ink-muted">
                        {collaboration.business_category} • {collaboration.business_city}
                      </span>
                    </div>
                  </div>

                  {collaboration.business_bio && (
                    <p className="text-xs text-ink-secondary mb-3">
                      {collaboration.business_bio}
                    </p>
                  )}

                  <div className="pt-3 border-t border-surface-border space-y-1">
                    <span className="text-[12px] text-ink-muted block">Contact Person</span>
                    <span className="text-xs font-semibold text-ink-primary block">
                      {collaboration.contact_person || 'Brand Representative'}
                    </span>
                    {collaboration.business_website && (
                      <a
                        href={collaboration.business_website}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-brand-600 hover:underline flex items-center gap-1 pt-1"
                      >
                        Visit Website <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-surface-border">
                <button
                  type="button"
                  onClick={() => setActiveTab('messages')}
                  className="w-full py-2 px-3 bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-700 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Chat with {isBusiness ? collaboration.influencer_name : collaboration.company_name}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Deliverables Console & Review Actions */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tab Navigation */}
            <div className="flex items-center justify-between border-b border-surface-border pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('deliverables')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
                    activeTab === 'deliverables'
                      ? 'bg-ink-primary text-surface-ground shadow-sm'
                      : 'bg-surface-panel text-ink-secondary hover:text-ink-primary border border-surface-border'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Deliverables & Review
                  {collaboration.deliverables?.length > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[12px] ${
                        activeTab === 'deliverables'
                          ? 'bg-surface-ground text-ink-primary'
                          : 'bg-surface-border text-ink-muted'
                      }`}
                    >
                      {collaboration.deliverables.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('messages')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
                    activeTab === 'messages'
                      ? 'bg-ink-primary text-surface-ground shadow-sm'
                      : 'bg-surface-panel text-ink-secondary hover:text-ink-primary border border-surface-border'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Direct Messages
                </button>
              </div>

              {activeTab === 'messages' && (
                <Link
                  to={`/messages/${collaboration.id}`}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  Full Screen Messenger <ExternalLink className="w-3 h-3" />
                </Link>
              )}
            </div>

            {activeTab === 'deliverables' ? (
              <div className="space-y-6">
            {/* Status Alert Banners */}
            {collaboration.status === 'revision_requested' && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-rose-500/20 text-rose-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <RotateCcw className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-bold text-rose-600">
                      Brand Feedback & Revision Instructions
                    </h4>
                    <p className="text-xs text-ink-primary mt-1 bg-surface-panel p-3 rounded-lg border border-rose-500/20 whitespace-pre-line font-medium">
                      "{latestDeliverable?.business_feedback || 'Please update your deliverable according to the campaign specifications.'}"
                    </p>
                    {isInfluencer && (
                      <p className="text-[12px] text-ink-secondary mt-2">
                        Please make the requested adjustments and submit the revised deliverable link below.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {collaboration.status === 'completed' && (
              <div className="p-5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-emerald-600">
                    Collaboration Successfully Completed! 🎉
                  </h3>
                  <p className="text-xs text-ink-secondary mt-1">
                    The brand approved the deliverables. The agreed payment of{' '}
                    <strong className="text-ink-primary">
                      ₨ {Number(collaboration.agreed_rate).toLocaleString()} PKR
                    </strong>{' '}
                    {isPayoutPending ? 'is being sent to the creator by VYNORA.' : 'has been settled.'}
                  </p>
                </div>
              </div>
            )}

            {/* INFLUENCER VIEW: Submit Proof Console */}
            {isInfluencer &&
              !isDepositMissing &&
              (collaboration.status === 'in_progress' || collaboration.status === 'revision_requested') && (
                <div className="bg-surface-panel border border-surface-border rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-2.5 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-brand-500/10 text-brand-600 flex items-center justify-center">
                      <UploadCloud className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-ink-primary">
                        {collaboration.status === 'revision_requested'
                          ? 'Submit Revised Deliverable'
                          : 'Submit Deliverable Proof'}
                      </h3>
                      <p className="text-xs text-ink-secondary">
                        Provide the live URL of your published post or video and optional performance screenshot.
                      </p>
                    </div>
                  </div>

                  {submitError && (
                    <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-500 text-xs">
                      {submitError}
                    </div>
                  )}

                  {submitSuccess && (
                    <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-500 text-xs">
                      {submitSuccess}
                    </div>
                  )}

                  <form onSubmit={handleDeliverableSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-ink-primary mb-1">
                        Live Post / Content URL <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="url"
                        placeholder="https://instagram.com/reel/..."
                        required
                        value={submissionUrl}
                        onChange={(e) => setSubmissionUrl(e.target.value)}
                        className="w-full bg-surface-ground border border-surface-border rounded-lg px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-brand-500"
                      />
                      <span className="text-[12px] text-ink-muted mt-1 block">
                        Must be a public link to the sponsored Reel, TikTok, YouTube video, or post.
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-ink-primary mb-1">
                        Insights / Analytics Screenshot (Optional, Max 2MB)
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleImageUpload}
                          disabled={uploadingImage}
                          className="text-xs text-ink-secondary file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-surface-ground file:text-ink-primary hover:file:bg-surface-border"
                        />
                        {uploadingImage && (
                          <span className="text-xs text-ink-muted animate-pulse">Uploading...</span>
                        )}
                      </div>

                      {proofImageUrl && (
                        <div className="mt-2 flex items-center gap-2 p-2 bg-surface-ground rounded-lg border border-surface-border w-fit">
                          <img
                            src={resolveUploadUrl(proofImageUrl)}
                            alt="Proof Preview"
                            className="w-12 h-12 rounded object-cover"
                          />
                          <span className="text-xs text-emerald-600 font-semibold">
                            ✓ Image uploaded
                          </span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-ink-primary mb-1">
                        Notes & Context for Brand (Optional)
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Mention peak posting hours, early engagement counts, or any special context..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full bg-surface-ground border border-surface-border rounded-lg px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-brand-500 resize-none"
                      />
                    </div>

                    <div className="pt-2 flex justify-end">
                      <Button
                        type="submit"
                        disabled={submitting || uploadingImage}
                        className="text-xs"
                      >
                        {submitting ? 'Submitting Proof...' : 'Submit Deliverable for Review'}
                      </Button>
                    </div>
                  </form>
                </div>
              )}

            {/* BUSINESS VIEW: Pending Review Action Bar */}
            {isBusiness && collaboration.status === 'submitted' && latestDeliverable && (
              <div className="bg-surface-panel border-2 border-amber-500/40 rounded-2xl p-6 shadow-sm bg-gradient-to-br from-amber-500/[0.03] to-transparent">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full bg-amber-500 animate-ping"></span>
                    <h3 className="text-base font-bold text-ink-primary">
                      Deliverable Ready for Your Review
                    </h3>
                  </div>
                  <span className="text-xs text-ink-muted">
                    Submitted {new Date(latestDeliverable.submitted_at).toLocaleString()}
                  </span>
                </div>

                <p className="text-xs text-ink-secondary mb-4">
                  Inspect the live post link and attached analytics. Once satisfied, approve the deliverable to finalize the collaboration contract.
                </p>

                {/* Live Link Button */}
                <div className="p-3 bg-surface-ground rounded-xl border border-surface-border flex items-center justify-between gap-3 mb-4">
                  <div className="min-w-0">
                    <span className="text-[12px] font-bold text-ink-muted uppercase block">
                      Published Content Link
                    </span>
                    <a
                      href={latestDeliverable.submission_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-brand-600 hover:underline truncate block"
                    >
                      {latestDeliverable.submission_url}
                    </a>
                  </div>

                  <a
                    href={latestDeliverable.submission_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-brand-500 text-white rounded-lg text-xs font-semibold hover:bg-brand-600 transition-colors flex items-center gap-1.5 flex-shrink-0"
                  >
                    Open Live Post
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Creator Notes */}
                {latestDeliverable.notes && (
                  <div className="p-3 bg-surface-ground rounded-xl border border-surface-border mb-4">
                    <span className="text-[12px] font-bold text-ink-muted uppercase block mb-1">
                      Creator's Submission Remarks
                    </span>
                    <p className="text-xs text-ink-primary font-medium italic">
                      "{latestDeliverable.notes}"
                    </p>
                  </div>
                )}

                {/* Proof Image */}
                {latestDeliverable.proof_image_url && (
                  <div className="mb-6">
                    <span className="text-[12px] font-bold text-ink-muted uppercase block mb-2">
                      Proof Screenshot / Insights
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewImage(resolveUploadUrl(latestDeliverable.proof_image_url))}
                      className="group relative rounded-xl overflow-hidden border border-surface-border max-w-sm block text-left"
                    >
                      <img
                        src={resolveUploadUrl(latestDeliverable.proof_image_url)}
                        alt="Proof"
                        className="w-full h-44 object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold">
                        Click to Zoom Screenshot
                      </div>
                    </button>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-surface-border">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setReviewError(null);
                      setShowRevisionModal(true);
                    }}
                    className="text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Request Revisions
                  </Button>

                  <Button
                    variant="primary"
                    onClick={() => {
                      setReviewError(null);
                      setShowApproveModal(true);
                    }}
                    className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve Deliverable
                  </Button>
                </div>
              </div>
            )}

            {/* INFLUENCER VIEW: When already submitted and awaiting review */}
            {isInfluencer && collaboration.status === 'submitted' && latestDeliverable && (
              <div className="bg-surface-panel border border-amber-500/30 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center gap-2.5 mb-3">
                  <Clock className="w-5 h-5 text-amber-500 animate-pulse" />
                  <h3 className="text-base font-bold text-ink-primary">
                    Deliverable Submitted — Awaiting Brand Review
                  </h3>
                </div>
                <p className="text-xs text-ink-secondary mb-4">
                  You submitted your deliverable on{' '}
                  {new Date(latestDeliverable.submitted_at).toLocaleString()}. The brand will inspect your post and verify requirements.
                </p>

                <div className="p-3 bg-surface-ground rounded-xl border border-surface-border">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-ink-muted">Submitted URL:</span>
                    <a
                      href={latestDeliverable.submission_url}
                      target="_blank"
                      rel="noreferrer"
                      className="min-w-0 break-all font-semibold text-brand-600 hover:underline flex items-center gap-1"
                    >
                      {latestDeliverable.submission_url}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* Chronological Deliverables History Log */}
            <div className="bg-surface-panel border border-surface-border rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
                  <FileText className="w-4 h-4 text-ink-muted" />
                  Submission History & Audit Trail
                </h3>
                <span className="text-xs text-ink-muted">
                  {collaboration.deliverables?.length || 0} round(s)
                </span>
              </div>

              {collaboration.deliverables?.length === 0 ? (
                <div className="p-6 bg-surface-ground rounded-xl text-center border border-dashed border-surface-border">
                  <p className="text-xs text-ink-muted">
                    No deliverables have been submitted yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {collaboration.deliverables.map((deliv, index) => (
                    <div
                      key={deliv.id}
                      className="p-4 bg-surface-ground rounded-xl border border-surface-border space-y-3"
                    >
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="font-bold text-ink-primary">
                          Submission Round #{index + 1}
                        </span>
                        <span className="text-ink-muted text-[12px]">
                          {new Date(deliv.submitted_at).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 text-xs bg-surface-panel p-2.5 rounded-lg border border-surface-border">
                        <span className="text-ink-muted text-[12px]">Content Link:</span>
                        <a
                          href={deliv.submission_url}
                          target="_blank"
                          rel="noreferrer"
                          className="min-w-0 break-all font-semibold text-brand-600 hover:underline flex items-center gap-1"
                        >
                          {deliv.submission_url}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>

                      {deliv.notes && (
                        <p className="text-xs text-ink-secondary bg-surface-panel p-2.5 rounded-lg border border-surface-border">
                          <strong className="text-ink-primary block text-[12px] uppercase">
                            Creator Remarks:
                          </strong>
                          {deliv.notes}
                        </p>
                      )}

                      {deliv.proof_image_url && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setPreviewImage(resolveUploadUrl(deliv.proof_image_url))}
                            className="text-xs text-brand-600 hover:underline flex items-center gap-1 font-semibold"
                          >
                            View Attached Screenshot ↗
                          </button>
                        </div>
                      )}

                      {deliv.business_feedback && (
                        <div className="p-3 bg-surface-panel rounded-lg border-l-2 border-brand-500 text-xs">
                          <span className="text-[12px] font-bold text-ink-muted uppercase block mb-1">
                            Brand Review Feedback
                          </span>
                          <p className="text-ink-primary font-medium">
                            "{deliv.business_feedback}"
                          </p>
                          {deliv.reviewed_at && (
                            <span className="text-[12px] text-ink-muted block mt-1">
                              Reviewed on {new Date(deliv.reviewed_at).toLocaleString()}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Inline Direct Messages Tab */
          <div className="bg-surface-panel border border-surface-border rounded-2xl shadow-sm flex flex-col h-[560px] overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-surface-border flex items-center justify-between bg-surface-ground/30">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-brand-600" />
                <span className="text-xs font-bold text-ink-primary">
                  Conversation with {isBusiness ? collaboration.influencer_name : collaboration.company_name}
                </span>
              </div>
              <span className="text-[12px] text-ink-muted">
                {threadMessages.length} message(s)
              </span>
            </div>

            {/* Messages stream */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-surface-ground/20">
              {loadingMessages ? (
                <div className="flex flex-col items-center justify-center h-full text-xs text-ink-muted">
                  <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                  Loading messages...
                </div>
              ) : threadMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-6 text-ink-muted">
                  <MessageSquare className="w-8 h-8 mb-2 opacity-30 text-brand-600" />
                  <p className="text-xs font-bold text-ink-primary">No messages yet</p>
                  <p className="text-[12px] text-ink-secondary mt-0.5 max-w-xs">
                    Start the conversation directly with your partner regarding this contract.
                  </p>
                </div>
              ) : (
                threadMessages.map((msg) => {
                  const isMe = msg.sender_id === user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] sm:max-w-md rounded-2xl px-3.5 py-2 text-xs shadow-sm ${
                          isMe
                            ? 'bg-brand-600 text-white rounded-br-none'
                            : 'bg-surface-panel text-ink-primary border border-surface-border rounded-bl-none'
                        }`}
                      >
                        {!isMe && (
                          <span className="block text-[12px] font-bold text-brand-600 mb-0.5">
                            {msg.sender_name}
                          </span>
                        )}
                        <p className="whitespace-pre-line leading-relaxed break-words">
                          {msg.message_text}
                        </p>
                      </div>
                      <div
                        className={`flex items-center gap-1 mt-1 text-[12px] text-ink-muted px-1 ${
                          isMe ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {isMe && (
                          <span>
                            {msg.is_read ? (
                              <CheckCheck className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Check className="w-3 h-3 text-ink-muted" />
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {chatError ? (
              <p role="alert" className="px-4 pt-3 text-sm text-rose-700">
                {chatError}
              </p>
            ) : (
              user?.role !== 'admin' && (
                <p className="px-4 pt-3 text-xs text-ink-muted">
                  Keep contact on VYNORA. Messages with phone numbers or emails are blocked and reported to the admins.
                </p>
              )
            )}

            {/* Message input */}
            <form
              onSubmit={handleSendChat}
              className="p-3 border-t border-surface-border bg-surface-panel flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="Type a message... (Press Enter to send)"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                disabled={sendingChat}
                className="flex-1 bg-surface-ground border border-surface-border rounded-xl px-3 py-2 text-xs text-ink-primary focus:outline-none focus:border-brand-500"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || sendingChat}
                className="p-2 bg-brand-600 text-white rounded-xl hover:bg-brand-700 disabled:opacity-50 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  </main>

      {/* APPROVE DELIVERABLE MODAL */}
      {showApproveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-surface-panel border border-surface-border rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-4">
              <Check className="w-5 h-5" />
            </div>

            <h3 className="text-base font-bold text-ink-primary">
              Approve Deliverable & Finalize Contract?
            </h3>
            <p className="text-xs text-ink-secondary mt-1">
              Approving confirms that the creator fulfilled all campaign requirements. This marks the collaboration as completed and lets VYNORA pay the creator{' '}
              <strong className="text-ink-primary">
                ₨ {Number(collaboration.agreed_rate).toLocaleString()} PKR
              </strong>.
            </p>

            {reviewError && (
              <div className="mt-3 p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-500 text-xs">
                {reviewError}
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs font-bold text-ink-primary mb-1">
                Feedback for Creator (Optional)
              </label>
              <textarea
                rows={2}
                value={approvalFeedback}
                onChange={(e) => setApprovalFeedback(e.target.value)}
                placeholder="Great job! The styling was on point..."
                className="w-full bg-surface-ground border border-surface-border rounded-lg p-2.5 text-xs text-ink-primary focus:outline-none focus:border-brand-500 resize-none"
              />
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button
                variant="ghost"
                onClick={() => setShowApproveModal(false)}
                disabled={reviewing}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleApprove}
                disabled={reviewing}
                className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {reviewing ? 'Approving...' : 'Confirm Approval'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* REQUEST REVISION MODAL */}
      {showRevisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-surface-panel border border-surface-border rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="w-10 h-10 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mb-4">
              <RotateCcw className="w-5 h-5" />
            </div>

            <h3 className="text-base font-bold text-ink-primary">
              Request Deliverable Revisions
            </h3>
            <p className="text-xs text-ink-secondary mt-1">
              Specify what needs to be changed (e.g. caption tag missing, product feature omitted, audio volume, or video edit required).
            </p>

            {reviewError && (
              <div className="mt-3 p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-500 text-xs">
                {reviewError}
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs font-bold text-ink-primary mb-1">
                Revision Details <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                value={revisionFeedback}
                onChange={(e) => setRevisionFeedback(e.target.value)}
                placeholder="Please update the caption to tag @PeshawarHeritageSilk and mention the promotional code..."
                className="w-full bg-surface-ground border border-surface-border rounded-lg p-2.5 text-xs text-ink-primary focus:outline-none focus:border-brand-500 resize-none"
              />
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button
                variant="ghost"
                onClick={() => setShowRevisionModal(false)}
                disabled={reviewing}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                onClick={handleRequestRevision}
                disabled={reviewing}
                className="text-xs bg-rose-600 hover:bg-rose-700 text-white"
              >
                {reviewing ? 'Sending...' : 'Send Revision Request'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* LIGHTBOX MODAL FOR PROOF IMAGE */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-pointer"
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl bg-surface-panel p-2 shadow-2xl">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-4 right-4 z-10 p-2 bg-black/60 rounded-full text-white hover:bg-black/90 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewImage}
              alt="Deliverable Screenshot"
              className="max-h-[85vh] w-auto mx-auto object-contain rounded-xl"
            />
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
