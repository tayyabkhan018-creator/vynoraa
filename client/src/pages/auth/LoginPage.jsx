import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../../components/auth/AuthLayout';
import FormMessage from '../../components/auth/FormMessage';
import GoogleSignIn from '../../components/auth/GoogleSignIn';
import { inputStyles, labelStyles, linkStyles, submitStyles } from '../../components/auth/formStyles';
import { dashboardPath } from '../../utils/dashboardPath';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle } = useAuth();

  // Set when Google's email already has a password account: { email, credential }
  const [googleLink, setGoogleLink] = useState(location.state?.googleLink || null);
  const [email, setEmail] = useState(googleLink?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const openPortal = (user) => {
    navigate(location.state?.from?.pathname || dashboardPath(user.role), { replace: true });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const user = googleLink
        ? (await loginWithGoogle(googleLink.credential, password)).user
        : await login(email, password);
      openPortal(user);
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = (result) => {
    setErrorMsg('');
    if (result.user) {
      openPortal(result.user);
    } else if (result.next === 'profile') {
      navigate('/register', { state: { google: result } });
    } else {
      setGoogleLink(result);
      setEmail(result.email);
    }
  };

  const cancelGoogleLink = () => {
    setGoogleLink(null);
    setPassword('');
    setErrorMsg('');
  };

  return (
    <AuthLayout
      title={googleLink ? 'Connect your Google account' : 'Sign in'}
      description={
        googleLink
          ? `${googleLink.email} already has a VYNORA account. Enter its password once, and Google will work from then on.`
          : 'Pick up where you left off.'
      }
      footer={
        googleLink ? (
          <button type="button" onClick={cancelGoogleLink} className={linkStyles}>
            Sign in another way
          </button>
        ) : (
          <>
            New to VYNORA?{' '}
            <Link to="/register" className={linkStyles}>
              Create an account
            </Link>
          </>
        )
      }
    >
      {errorMsg && <FormMessage>{errorMsg}</FormMessage>}
      {!errorMsg && location.state?.notice && <FormMessage tone="success">{location.state.notice}</FormMessage>}

      {!googleLink && <GoogleSignIn onResult={handleGoogle} onError={setErrorMsg} divider="or use your email" />}

      <form onSubmit={handleLogin} className="space-y-5">
        {!googleLink && (
          <div>
            <label htmlFor="email" className={labelStyles}>
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className={inputStyles}
            />
          </div>
        )}

        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="password" className={labelStyles}>
              Password
            </label>
            <Link to="/forgot-password" state={{ email }} className={`${linkStyles} py-1`}>
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputStyles} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-0.5 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-xl"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={submitting} className={submitStyles}>
          {submitting ? 'Signing in...' : googleLink ? 'Connect and sign in' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
}
