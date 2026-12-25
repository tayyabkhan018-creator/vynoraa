import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../../components/auth/AuthLayout';
import FormMessage from '../../components/auth/FormMessage';
import PasswordRules from '../../components/auth/PasswordRules';
import { inputStyles, labelStyles, linkStyles, submitStyles } from '../../components/auth/formStyles';
import { api } from '../../services/api';
import { isStrongPassword, WEAK_PASSWORD_MESSAGE } from '../../utils/password';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!isStrongPassword(newPassword)) {
      setError(WEAK_PASSWORD_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/auth/reset-password', { token, newPassword });
      navigate('/login', { replace: true, state: { notice: res.message } });
    } catch (err) {
      setError(err.status ? err.message : 'Could not reach the server. Check your connection and try again.');
      setSaving(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout title="This link is incomplete">
        <p className="text-lg">
          Open the full link from your email, or{' '}
          <Link to="/forgot-password" className={linkStyles}>
            request a new one
          </Link>
          .
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Choose a new password" description="You'll use it the next time you sign in.">
      {error && (
        <FormMessage>
          {error}{' '}
          {error.includes('reset link') && (
            <Link to="/forgot-password" className="font-bold underline">
              Request a new link
            </Link>
          )}
        </FormMessage>
      )}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="new-password" className={labelStyles}>
            New password
          </label>
          <input
            id="new-password"
            type={showPasswords ? 'text' : 'password'}
            required
            autoComplete="new-password"
            aria-describedby="password-rules"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className={inputStyles}
          />
          <PasswordRules id="password-rules" password={newPassword} />
        </div>
        <div>
          <label htmlFor="confirm-password" className={labelStyles}>
            Type it again
          </label>
          <input
            id="confirm-password"
            type={showPasswords ? 'text' : 'password'}
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className={inputStyles}
          />
        </div>
        <label className="flex items-center gap-2.5 min-h-11 text-base">
          <input
            type="checkbox"
            checked={showPasswords}
            onChange={(event) => setShowPasswords(event.target.checked)}
            className="w-5 h-5 accent-street-ink"
          />
          Show passwords
        </label>
        <button type="submit" disabled={saving} className={submitStyles}>
          {saving ? 'Saving...' : 'Save new password'}
        </button>
      </form>
    </AuthLayout>
  );
}
