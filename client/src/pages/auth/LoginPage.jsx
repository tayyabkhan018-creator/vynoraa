import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, Lock, Mail, AlertCircle, ArrowRight, ShieldCheck, Briefcase, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email || !password) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email, password);
      // Redirect based on role
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'business') {
        navigate('/business/dashboard', { replace: true });
      } else if (user.role === 'influencer') {
        navigate('/influencer/dashboard', { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-surface-ground">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-block">
          <img src="/logo.svg" alt="VYNORA" className="h-10 mx-auto" />
        </Link>
        <h2 className="mt-6 text-2xl font-bold tracking-tight text-ink-primary">
          Sign in to your account
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Access your campaigns, applications, or administration portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-surface-panel py-8 px-6 border border-surface-border rounded-xl shadow-sm sm:px-10">
          {errorMsg && (
            <div className="mb-6 p-4 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800 text-sm">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary placeholder:text-ink-faint focus:border-brand-600 transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ink-secondary mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary placeholder:text-ink-faint focus:border-brand-600 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-primary transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 inline-flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-lg font-semibold text-sm text-white bg-brand-600 hover:bg-brand-700 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Authenticating...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Switcher for Evaluation */}
          <div className="mt-8 pt-6 border-t border-surface-border">
            <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted text-center mb-3">
              Quick FYP Demo Logins
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => quickFill('admin@vynora.pk', 'Admin@1234')}
                className="flex flex-col items-center justify-center p-2 rounded-lg border border-surface-border bg-surface-subtle/60 hover:bg-surface-subtle transition-colors text-center"
              >
                <ShieldCheck className="w-4 h-4 text-brand-600 mb-1" />
                <span className="text-xs font-semibold text-ink-primary">Admin</span>
              </button>
              <button
                type="button"
                onClick={() => quickFill('business@vynora.pk', 'Business@1234')}
                className="flex flex-col items-center justify-center p-2 rounded-lg border border-surface-border bg-surface-subtle/60 hover:bg-surface-subtle transition-colors text-center"
              >
                <Briefcase className="w-4 h-4 text-emerald-600 mb-1" />
                <span className="text-xs font-semibold text-ink-primary">Business</span>
              </button>
              <button
                type="button"
                onClick={() => quickFill('influencer@vynora.pk', 'Influencer@1234')}
                className="flex flex-col items-center justify-center p-2 rounded-lg border border-surface-border bg-surface-subtle/60 hover:bg-surface-subtle transition-colors text-center"
              >
                <Sparkles className="w-4 h-4 text-rose-500 mb-1" />
                <span className="text-xs font-semibold text-ink-primary">Influencer</span>
              </button>
            </div>
          </div>

          <div className="mt-6 text-center text-xs text-ink-muted">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
