import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api, resolveUploadUrl } from '../../services/api';
import {
  Briefcase,
  Building,
  MapPin,
  Phone,
  Globe,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Save
} from 'lucide-react';
import Button from '../../components/common/Button';

export default function BusinessProfilePage() {
  const { user, checkAuth } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Form fields
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Fashion & Apparel');
  const [city, setCity] = useState('Peshawar');
  const [bio, setBio] = useState('');
  const [website, setWebsite] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

  // Load existing profile from backend
  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        const res = await api.get('/profiles/business/me');
        if (res.status === 'success' && res.data?.profile) {
          const p = res.data.profile;
          setCompanyName(p.company_name || '');
          setContactPerson(p.contact_person || '');
          setPhone(p.phone || '');
          setCategory(p.category || 'Fashion & Apparel');
          setCity(p.city || 'Peshawar');
          setBio(p.bio || '');
          setWebsite(p.website || '');
          setLogoUrl(p.logo_url || '');
        }
      } catch (err) {
        setErrorMsg('Failed to load business profile.');
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  // Handle Logo Upload
  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Logo file exceeds 2MB limit.');
      return;
    }

    const formData = new FormData();
    formData.append('image', file);

    setUploadingLogo(true);
    setErrorMsg('');
    try {
      const res = await api.post('/uploads/image', formData);
      if (res.status === 'success' && res.data?.url) {
        setLogoUrl(res.data.url);
        setSuccessMsg('Logo uploaded. Click "Save Profile" to apply changes.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
    }
  };

  // Submit Profile Changes
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await api.put('/profiles/business/me', {
        company_name: companyName,
        contact_person: contactPerson,
        phone,
        category,
        city,
        bio,
        website,
        logo_url: logoUrl,
      });

      if (res.status === 'success') {
        setSuccessMsg('Company profile updated successfully.');
        await checkAuth(); // Refresh global auth state
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-ground flex items-center justify-center p-6">
        <span className="text-sm text-ink-muted">Loading business profile...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-ground py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Top Breadcrumb */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/business/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
            Business Profile Settings
          </span>
        </div>

        {/* Alerts */}
        {successMsg && (
          <div className="mb-6 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="bg-surface-panel border border-surface-border rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="border-b border-surface-border pb-6 mb-6">
            <h1 className="text-2xl font-bold text-ink-primary">Manage Company Profile</h1>
            <p className="text-sm text-ink-muted mt-1">
              Keep your brand identity, contact details, and Peshawar location up-to-date for creators.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Logo Upload Section */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-2">
                Company Brand Logo
              </label>
              <div className="flex items-center gap-6">
                <div className="w-20 h-20 rounded-xl border border-surface-border bg-surface-subtle overflow-hidden flex items-center justify-center flex-shrink-0">
                  {logoUrl ? (
                    <img src={resolveUploadUrl(logoUrl)} alt="Brand Logo" className="w-full h-full object-cover" />
                  ) : (
                    <Building className="w-8 h-8 text-ink-muted" />
                  )}
                </div>

                <div>
                  <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-ink-primary bg-surface-subtle hover:bg-surface-subtle/80 border border-surface-border rounded-lg transition-colors">
                    <Upload className="w-3.5 h-3.5 text-brand-600" />
                    {uploadingLogo ? 'Uploading...' : 'Upload Brand Logo'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleLogoUpload}
                      disabled={uploadingLogo}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[12px] text-ink-faint mt-1.5">
                    Recommended: Square PNG, WebP or JPEG under 2MB.
                  </p>
                </div>
              </div>
            </div>

            {/* Core Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Company / Brand Name *
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Contact Person *
                </label>
                <input
                  type="text"
                  required
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Official Phone / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Industry Category *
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

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Headquarters City *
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
                  Website or Social URL
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://example.pk"
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                Company Biography & Description
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Briefly describe your brand heritage, target audience, and collaboration preferences..."
                className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
              />
            </div>

            <div className="pt-4 border-t border-surface-border flex justify-end">
              <Button type="submit" variant="primary" loading={saving}>
                <Save className="w-4 h-4 mr-1.5" />
                Save Profile Changes
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
