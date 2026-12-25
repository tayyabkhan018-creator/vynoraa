import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AuthLayout from '../../components/auth/AuthLayout';
import FormMessage from '../../components/auth/FormMessage';
import { inputStyles, labelStyles, linkStyles, submitStyles } from '../../components/auth/formStyles';
import { api } from '../../services/api';
import { CONTACT_EMAIL } from '../../utils/contact';

const backToSignIn = (
  <Link to="/login" className={linkStyles}>
    Back to sign in
  </Link>
);

export default function ForgotPasswordPage() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [sentTo, setSentTo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSentTo(email.trim());
    } catch (err) {
      setError(err.status ? err.message : 'Could not reach the server. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (sentTo) {
    return (
      <AuthLayout title="Check your email" footer={backToSignIn}>
        <div role="status" className="space-y-4 text-lg leading-normal">
          <p>
            If <strong className="break-all">{sentTo}</strong> has a VYNORA account, a link to reset the password is
            on its way from {CONTACT_EMAIL}. It works once and expires in 30 minutes.
          </p>
          <p>Nothing after a minute or two? Look in your spam folder, then try again.</p>
        </div>
        <button type="button" onClick={() => setSentTo('')} className={`${submitStyles} mt-7`}>
          Try again
        </button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      description="Enter the email you signed up with and we'll send you a link to choose a new one."
      footer={backToSignIn}
    >
      {error && <FormMessage>{error}</FormMessage>}
      <form onSubmit={handleSubmit} className="space-y-5">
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
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com"
            className={inputStyles}
          />
        </div>
        <button type="submit" disabled={submitting} className={submitStyles}>
          {submitting ? 'Sending...' : 'Send reset link'}
        </button>
      </form>
    </AuthLayout>
  );
}
