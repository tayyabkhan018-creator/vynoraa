import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api, resolveUploadUrl } from '../../services/api';
import {
  Sparkles,
  MapPin,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  ExternalLink,
  Coins
} from 'lucide-react';
import Button from '../../components/common/Button';

export default function InfluencerProfilePage() {
  const { user, checkAuth } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Influencer profile fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Peshawar');
  const [niche, setNiche] = useState('Fashion & Lifestyle');
  const [bio, setBio] = useState('');
  const [minRate, setMinRate] = useState('10000');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [socials, setSocials] = useState([]);

  // Add social sub-form
  const [newPlatform, setNewPlatform] = useState('instagram');
  const [newUrl, setNewUrl] = useState('');
  const [newFollowers, setNewFollowers] = useState('');
  const [addingSocial, setAddingSocial] = useState(false);

  // Load existing profile from backend
  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await api.get('/profiles/influencer/me');
      if (res.status === 'success' && res.data?.profile) {
        const p = res.data.profile;
        setFullName(p.full_name || '');
        setUsername(p.username || '');
        setPhone(p.phone || '');
        setCity(p.city || 'Peshawar');
        setNiche(p.niche || 'Fashion & Lifestyle');
        setBio(p.bio || '');
        setMinRate(p.min_rate || '10000');
        setAvatarUrl(p.avatar_url || '');
        setSocials(p.socials || []);
      }
    } catch (err) {
      setErrorMsg('Failed to load influencer profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  // Handle Avatar Upload
  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Avatar file exceeds 2MB limit.');
      return;
    }

    const formData = new FormData();
    formData.append('image', file);

    setUploadingAvatar(true);
    setErrorMsg('');
    try {
      const res = await api.post('/uploads/image', formData);
      if (res.status === 'success' && res.data?.url) {
        setAvatarUrl(res.data.url);
        setSuccessMsg('Avatar uploaded. Click "Save Profile" to apply changes.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Avatar upload failed.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Submit Profile Changes
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await api.put('/profiles/influencer/me', {
        full_name: fullName,
        phone,
        city,
        niche,
        bio,
        min_rate: minRate,
        avatar_url: avatarUrl,
      });

      if (res.status === 'success') {
        setSuccessMsg('Creator profile updated successfully.');
        await checkAuth(); // Refresh global auth state
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  // Add or update a social account
  const handleAddSocial = async (e) => {
    e.preventDefault();
    if (!newUrl) {
      setErrorMsg('Please enter your profile URL.');
      return;
    }

    setAddingSocial(true);
    setErrorMsg('');
    try {
      const res = await api.post('/profiles/influencer/socials', {
        platform: newPlatform,
        profile_url: newUrl,
        follower_count: newFollowers || 0,
      });

      if (res.status === 'success') {
        setSocials(res.data.socials || []);
        setNewUrl('');
        setNewFollowers('');
        setSuccessMsg('Social account linked successfully.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to add social account.');
    } finally {
      setAddingSocial(false);
    }
  };

  // Delete a social account
  const handleDeleteSocial = async (id) => {
    if (!window.confirm('Are you sure you want to unlink this social account?')) return;

    setErrorMsg('');
    try {
      await api.delete(`/profiles/influencer/socials/${id}`);
      setSocials(socials.filter((s) => s.id !== id));
      setSuccessMsg('Social account removed.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to remove social account.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-ground flex items-center justify-center p-6">
        <span className="text-sm text-ink-muted">Loading creator profile...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-ground py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Top Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            to="/influencer/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
            Creator Profile & Socials
          </span>
        </div>

        {/* Alerts */}
        {successMsg && (
          <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. Main Profile Form */}
        <div className="bg-surface-panel border border-surface-border rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="border-b border-surface-border pb-6 mb-6">
            <h1 className="text-2xl font-bold text-ink-primary">Edit Creator Profile</h1>
            <p className="text-sm text-ink-muted mt-1">
              Your public profile showcases your audience tier, city, and content niche to hiring brands.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Avatar Upload */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-2">
                Creator Profile Picture / Avatar
              </label>
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-full border border-surface-border bg-surface-subtle overflow-hidden flex items-center justify-center flex-shrink-0">
                  {avatarUrl ? (
                    <img src={resolveUploadUrl(avatarUrl)} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <Sparkles className="w-8 h-8 text-rose-400" />
                  )}
                </div>

                <div>
                  <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-ink-primary bg-surface-subtle hover:bg-surface-subtle/80 border border-surface-border rounded-lg transition-colors">
                    <Upload className="w-3.5 h-3.5 text-brand-600" />
                    {uploadingAvatar ? 'Uploading...' : 'Upload Avatar'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarUpload}
                      disabled={uploadingAvatar}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[12px] text-ink-faint mt-1.5">
                    Recommended: Square photo under 2MB.
                  </p>
                </div>
              </div>
            </div>

            {/* Fields Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Full Legal / Stage Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Username (@handle)
                </label>
                <input
                  type="text"
                  disabled
                  value={`@${username}`}
                  className="w-full px-3 py-2 text-sm bg-surface-subtle border border-surface-border rounded-lg text-ink-muted cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Primary Niche *
                </label>
                <select
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                >
                  <option>Fashion & Lifestyle</option>
                  <option>Food & Cafe Reviews</option>
                  <option>Beauty & Makeup</option>
                  <option>Tech & Gaming</option>
                  <option>Travel & Vlogging</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Home City *
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                >
                  <option>Peshawar</option>
                  <option>Islamabad</option>
                  <option>Rawalpindi</option>
                  <option>Lahore</option>
                  <option>Karachi</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  WhatsApp Contact
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 312 9876543"
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Min Rate (PKR)
                </label>
                <input
                  type="number"
                  value={minRate}
                  onChange={(e) => setMinRate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                Creator Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell brands about your audience demographics, past brand work, and content style..."
                className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
              />
            </div>

            <div className="pt-4 border-t border-surface-border flex justify-end">
              <Button type="submit" variant="primary" loading={saving}>
                <Save className="w-4 h-4 mr-1.5" />
                Save Creator Details
              </Button>
            </div>
          </form>
        </div>

        {/* 2. Connected Social Media Accounts Manager */}
        <div className="bg-surface-panel border border-surface-border rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="border-b border-surface-border pb-6 mb-6">
            <h2 className="text-xl font-bold text-ink-primary">Connected Social Channels</h2>
            <p className="text-sm text-ink-muted mt-1">
              Link your public social profiles so businesses can verify your reach and engagement.
            </p>
          </div>

          {/* Existing Connected Channels List */}
          <div className="space-y-3 mb-8">
            {socials.length === 0 ? (
              <p className="text-xs text-ink-muted italic">No social accounts linked yet.</p>
            ) : (
              socials.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-lg border border-surface-border bg-surface-subtle"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200">
                      {s.platform}
                    </span>
                    <a
                      href={s.profile_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-ink-primary hover:text-brand-600 min-w-0 break-all inline-flex items-center gap-1"
                    >
                      {s.profile_url}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-xs text-ink-muted font-medium">
                      {(Number(s.follower_count) || 0).toLocaleString()} Followers
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteSocial(s.id)}
                      className="text-rose-600 hover:text-rose-700 p-1"
                      title="Remove Account"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Add New Channel Form */}
          <form onSubmit={handleAddSocial} className="p-4 rounded-xl bg-surface-subtle border border-surface-border">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary mb-3">
              Link New Social Channel
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[12px] font-semibold text-ink-muted mb-1">
                  Platform
                </label>
                <select
                  value={newPlatform}
                  onChange={(e) => setNewPlatform(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-surface-border rounded-lg text-ink-primary"
                >
                  <option value="instagram">Instagram</option>
                  <option value="tiktok">TikTok</option>
                  <option value="youtube">YouTube</option>
                  <option value="facebook">Facebook</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-ink-muted mb-1">
                  Profile URL *
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://instagram.com/yourhandle"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-surface-border rounded-lg text-ink-primary"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-ink-muted mb-1">
                  Follower Count
                </label>
                <input
                  type="number"
                  placeholder="e.g. 15000"
                  value={newFollowers}
                  onChange={(e) => setNewFollowers(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-surface-border rounded-lg text-ink-primary"
                />
              </div>
            </div>

            <div className="mt-3 flex justify-end">
              <Button type="submit" variant="secondary" size="sm" loading={addingSocial}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add Channel
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
