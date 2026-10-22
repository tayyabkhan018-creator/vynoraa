import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Briefcase, Sparkles, AlertCircle, ArrowRight } from 'lucide-react';

export default function RegisterPage() {
  const [role, setRole] = useState('business');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Business specific fields
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState('Fashion & Apparel');
  const [city, setCity] = useState('Peshawar');

  // Influencer specific fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [niche, setNiche] = useState('Fashion & Lifestyle');
  const [minRate, setMinRate] = useState('10000');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    const payload = {
      email,
      password,
      role,
      city,
    };

    if (role === 'business') {
      payload.company_name = companyName;
      payload.contact_person = contactPerson;
      payload.phone = phone;
      payload.category = category;
    } else {
      payload.full_name = fullName;
      payload.username = username;
      payload.niche = niche;
      payload.min_rate = minRate;
    }

    try {
      const user = await register(payload);
      if (user.role === 'business') {
        navigate('/business/dashboard', { replace: true });
      } else {
        navigate('/influencer/dashboard', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-surface-ground">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center">
        <Link to="/" className="inline-block">
          <img src="/logo.svg" alt="VYNORA" className="h-10 mx-auto" />
        </Link>
        <h2 className="mt-6 text-2xl font-bold tracking-tight text-ink-primary">
          Create your VYNORA account
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Connect directly with Pakistani brands and creators
        </p>

        {/* Role Selector Tabs */}
        <div className="mt-6 p-1 bg-surface-subtle border border-surface-border rounded-xl flex gap-1 max-w-sm mx-auto">
          <button
            type="button"
            onClick={() => setRole('business')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              role === 'business'
                ? 'bg-white text-ink-primary shadow-sm border border-surface-border'
                : 'text-ink-muted hover:text-ink-primary'
            }`}
          >
            <Briefcase className="w-4 h-4 text-emerald-600" />
            I am a Business
          </button>
          <button
            type="button"
            onClick={() => setRole('influencer')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              role === 'influencer'
                ? 'bg-white text-ink-primary shadow-sm border border-surface-border'
                : 'text-ink-muted hover:text-ink-primary'
            }`}
          >
            <Sparkles className="w-4 h-4 text-rose-500" />
            I am a Creator
          </button>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-surface-panel py-8 px-6 border border-surface-border rounded-xl shadow-sm sm:px-10">
          {errorMsg && (
            <div className="mb-6 p-4 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800 text-sm">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            {/* Common Auth Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@brand.pk"
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Password (min 6 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                />
              </div>
            </div>

            {/* Business Specific Fields */}
            {role === 'business' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                      Company / Brand Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Peshawar Silk Mills"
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
                      placeholder="e.g. Tariq Mehmood"
                      className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 300 1234567"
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
                      City *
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
                </div>
              </>
            )}

            {/* Influencer Specific Fields */}
            {role === 'influencer' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                      Full Legal / Stage Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Fatima Khan"
                      className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                      Social Handle / Username *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted text-sm">@</span>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="fatimacreates"
                        className="w-full pl-8 pr-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                      City *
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
                      Min Rate (PKR)
                    </label>
                    <input
                      type="number"
                      value={minRate}
                      onChange={(e) => setMinRate(e.target.value)}
                      placeholder="10000"
                      className="w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-4 inline-flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-lg font-semibold text-sm text-white bg-brand-600 hover:bg-brand-700 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Creating account...' : `Register as ${role === 'business' ? 'Business' : 'Creator'}`}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-ink-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Sign in instead
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
