import { useState } from 'react';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AuthLayout from '../../components/auth/AuthLayout';
import FormMessage from '../../components/auth/FormMessage';
import GoogleSignIn from '../../components/auth/GoogleSignIn';
import PasswordRules from '../../components/auth/PasswordRules';
import { inputStyles, labelStyles, linkStyles, submitStyles } from '../../components/auth/formStyles';
import { dashboardPath } from '../../utils/dashboardPath';
import { isStrongPassword, WEAK_PASSWORD_MESSAGE } from '../../utils/password';

const ROLES = [
  { value: 'business', label: "I'm a business" },
  { value: 'influencer', label: "I'm a creator" },
];
const CITIES = ['Peshawar', 'Islamabad', 'Rawalpindi', 'Lahore', 'Karachi'];
const CATEGORIES = [
  'Fashion & Apparel',
  'Food & Dining',
  'Beauty & Skincare',
  'Tech & Electronics',
  'Fitness & Health',
  'Travel & Hospitality',
];
const NICHES = ['Fashion & Lifestyle', 'Food & Cafe Reviews', 'Beauty & Makeup', 'Tech & Gaming', 'Travel & Vlogging'];

function Field({ id, label, options, onChange, ...props }) {
  const shared = { id, className: inputStyles, onChange: (e) => onChange(e.target.value), ...props };
  return (
    <div>
      <label htmlFor={id} className={labelStyles}>
        {label}
      </label>
      {options ? (
        <select {...shared}>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : (
        <input type="text" required {...shared} />
      )}
    </div>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { register } = useAuth();

  // Set after choosing a Google account that has no VYNORA account yet: { email, name, credential }
  const [google, setGoogle] = useState(location.state?.google || null);
  const [role, setRole] = useState(searchParams.get('role') === 'influencer' ? 'influencer' : 'business');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Peshawar');

  // Business specific fields
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState(google?.name || '');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);

  // Influencer specific fields
  const [fullName, setFullName] = useState(google?.name || '');
  const [username, setUsername] = useState('');
  const [niche, setNiche] = useState(NICHES[0]);
  const [minRate, setMinRate] = useState('10000');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogle = (result) => {
    setErrorMsg('');
    if (result.user) {
      navigate(dashboardPath(result.user.role), { replace: true });
    } else if (result.next === 'password') {
      navigate('/login', { state: { googleLink: result } });
    } else {
      setGoogle(result);
      setFullName((current) => current || result.name);
      setContactPerson((current) => current || result.name);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!google && !isStrongPassword(password)) {
      setErrorMsg(WEAK_PASSWORD_MESSAGE);
      return;
    }
    setSubmitting(true);

    const payload = {
      role,
      city,
      ...(google ? { google_credential: google.credential } : { email, password }),
      ...(role === 'business'
        ? { company_name: companyName, contact_person: contactPerson, phone, category }
        : { full_name: fullName, username, niche, min_rate: minRate }),
    };

    try {
      const user = await register(payload);
      // Businesses pay the PKR 3,000 monthly registration fee before accessing the portal
      navigate(user.role === 'business' ? '/business/billing' : dashboardPath(user.role), { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Please try again.');
      // Google's confirmation lasts an hour. If it ran out, bring the button back.
      if (google && err.status === 401) setGoogle(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title={google ? 'Almost there' : 'Create your account'}
      description={google ? 'Tell us a little about you to finish.' : undefined}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className={linkStyles}>
            Sign in
          </Link>
        </>
      }
    >
      <fieldset className="mb-6">
        <legend className="sr-only">Account type</legend>
        <div className="grid grid-cols-2 gap-3">
          {ROLES.map(({ value, label }) => (
            <label
              key={value}
              className={`min-h-[52px] flex items-center justify-center rounded-xl border-2 px-3 text-center text-[17px] font-bold cursor-pointer transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                role === value ? 'border-street-ink bg-street-sun' : 'border-[#d5d2e0] hover:border-street-ink'
              }`}
            >
              <input
                type="radio"
                name="role"
                value={value}
                checked={role === value}
                onChange={() => setRole(value)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {errorMsg && <FormMessage>{errorMsg}</FormMessage>}

      {google ? (
        <p className="mb-6 text-base">
          Signing up with Google as <strong className="break-all">{google.email}</strong>.{' '}
          <button type="button" onClick={() => setGoogle(null)} className={linkStyles}>
            Use another way
          </button>
        </p>
      ) : (
        <GoogleSignIn onResult={handleGoogle} onError={setErrorMsg} divider="or fill in your details" />
      )}

      <form onSubmit={handleRegister} className="space-y-5">
        {!google && (
          <>
            <Field
              id="email"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={setEmail}
            />
            <div>
              <Field
                id="password"
                label="Password"
                type="password"
                autoComplete="new-password"
                aria-describedby="password-rules"
                value={password}
                onChange={setPassword}
              />
              <PasswordRules id="password-rules" password={password} />
            </div>
          </>
        )}

        {role === 'business' ? (
          <>
            <div className="grid sm:grid-cols-2 gap-5">
              <Field id="company" label="Business name" autoComplete="organization" value={companyName} onChange={setCompanyName} />
              <Field id="contact" label="Contact person" autoComplete="name" value={contactPerson} onChange={setContactPerson} />
              <Field
                id="phone"
                label="Phone number"
                type="tel"
                autoComplete="tel"
                placeholder="+92 300 1234567"
                value={phone}
                onChange={setPhone}
              />
              <Field id="city" label="City" options={CITIES} value={city} onChange={setCity} />
            </div>
            <Field id="category" label="What you sell" options={CATEGORIES} value={category} onChange={setCategory} />
            <p className="p-4 rounded-xl bg-street-cream text-base leading-snug">
              Businesses pay <strong>PKR 3,000 a month</strong>. The next step shows how to activate your account.
            </p>
          </>
        ) : (
          <div className="grid sm:grid-cols-2 gap-5">
            <Field id="name" label="Full name" autoComplete="name" value={fullName} onChange={setFullName} />
            <Field
              id="username"
              label="Username"
              autoComplete="username"
              placeholder="fatimacreates"
              value={username}
              onChange={setUsername}
            />
            <Field id="niche" label="What you post about" options={NICHES} value={niche} onChange={setNiche} />
            <Field id="city" label="City" options={CITIES} value={city} onChange={setCity} />
            <Field
              id="rate"
              label="Lowest rate in PKR (optional)"
              type="number"
              min="0"
              required={false}
              value={minRate}
              onChange={setMinRate}
            />
          </div>
        )}

        <button type="submit" disabled={submitting} className={submitStyles}>
          {submitting ? 'Creating account...' : role === 'business' ? 'Create account and continue' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
