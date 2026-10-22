import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api';
import {
  ArrowLeft,
  Upload,
  Calendar,
  DollarSign,
  Users,
  CheckCircle2,
  AlertCircle,
  FileText,
  Tag,
  Share2
} from 'lucide-react';
import Button from '../../components/common/Button';

export default function CreateCampaignPage() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form fields
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Fashion & Apparel');
  const [targetPlatform, setTargetPlatform] = useState('instagram');
  const [budget, setBudget] = useState('15000');
  const [requiredInfluencers, setRequiredInfluencers] = useState('2');
  const [deliverables, setDeliverables] = useState('1x Dedicated Video Reel (60s) + 2x Story Shares');
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  // Image Upload handler
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Image file size exceeds 2MB limit.');
      return;
    }

    const formData = new FormData();
    formData.append('image', file);

    setUploadingImage(true);
    setErrorMsg('');
    try {
      const res = await api.post('/uploads/image', formData);
      if (res.status === 'success' && res.data?.url) {
        setImageUrl(res.data.url);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCreate = async (statusToSet = 'published') => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!title || !description || !deliverables || !deadline || !budget) {
      setErrorMsg('Please fill in all required fields (title, budget, deliverables, deadline, description).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/campaigns', {
        title,
        description,
        category,
        target_platform: targetPlatform,
        budget_per_influencer: budget,
        required_influencers: requiredInfluencers,
        deliverable_summary: deliverables,
        deadline,
        image_url: imageUrl,
        status: statusToSet,
      });

      if (res.status === 'success') {
        setSuccessMsg(`Campaign successfully ${statusToSet === 'draft' ? 'saved as draft' : 'published'}!`);
        setTimeout(() => {
          navigate('/business/campaigns');
        }, 1200);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to create campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-ground py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <Link
            to="/business/campaigns"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Campaigns
          </Link>
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200">
            Campaign Builder
          </span>
        </div>

        {/* Alerts */}
        {errorMsg && (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form Card */}
        <div className="bg-surface-panel border border-surface-border rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="border-b border-surface-border pb-6 mb-6">
            <h1 className="text-2xl font-bold text-ink-primary">Create New Campaign</h1>
            <p className="text-sm text-ink-muted mt-1">
              Specify your marketing objectives, deliverable requirements, and budget for local creators.
            </p>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleCreate('published'); }} className="space-y-6">
            {/* Campaign Title */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                Campaign Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Peshawar Winter Handwoven Shawls Showcase"
                className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
              />
            </div>

            {/* Target Platform & Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Target Social Platform *
                </label>
                <select
                  value={targetPlatform}
                  onChange={(e) => setTargetPlatform(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                >
                  <option value="instagram">Instagram (Reels & Stories)</option>
                  <option value="tiktok">TikTok Video</option>
                  <option value="youtube">YouTube (Shorts / Review)</option>
                  <option value="multiple">Cross-Platform</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Product / Industry Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                >
                  <option>Fashion & Apparel</option>
                  <option>Food & Dining</option>
                  <option>Beauty & Skincare</option>
                  <option>Tech & Electronics</option>
                  <option>Fitness & Health</option>
                  <option>Travel & Hospitality</option>
                </select>
              </div>
            </div>

            {/* Budget, Influencers Count & Deadline */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Budget per Creator (PKR) *
                </label>
                <input
                  type="number"
                  required
                  min="1000"
                  step="500"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Creators Needed (Capacity) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="20"
                  value={requiredInfluencers}
                  onChange={(e) => setRequiredInfluencers(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Application Deadline *
                </label>
                <input
                  type="date"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>
            </div>

            {/* Deliverable Specifications */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                Required Deliverable Specification *
              </label>
              <input
                type="text"
                required
                value={deliverables}
                onChange={(e) => setDeliverables(e.target.value)}
                placeholder="e.g. 1x Reel (60s with voiceover) + 2x Stories with Product Tag"
                className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
              />
              <span className="text-[11px] text-ink-muted mt-1 block">
                Be specific about post format, tags, and minimum video duration.
              </span>
            </div>

            {/* Campaign Description & Brief */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                Campaign Description & Creative Guidelines *
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what products you will provide, brand talking points, target city/region, and do's and don'ts..."
                className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
              />
            </div>

            {/* Optional Cover Banner */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-2">
                Optional Campaign Cover Banner
              </label>
              <div className="flex items-center gap-4">
                <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-ink-primary bg-surface-subtle hover:bg-surface-subtle/80 border border-surface-border rounded-lg transition-colors">
                  <Upload className="w-3.5 h-3.5 text-brand-600" />
                  {uploadingImage ? 'Uploading...' : 'Upload Cover Image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                    className="hidden"
                  />
                </label>
                {imageUrl && (
                  <span className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Image Attached
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-6 border-t border-surface-border flex flex-col sm:flex-row items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => handleCreate('draft')}
              >
                Save as Draft
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={submitting}
              >
                Publish Campaign Now
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
