import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { KeyRound, RefreshCw } from 'lucide-react';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-ground">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-6 h-6 text-brand-600 animate-spin" />
          <span className="text-xs font-medium text-ink-muted">Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to their own dashboard
    if (user.role === 'business') return <Navigate to="/business/dashboard" replace />;
    if (user.role === 'influencer') return <Navigate to="/influencer/dashboard" replace />;
    if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    return <Navigate to="/login" replace />;
  }

  const isMessages = location.pathname === '/messages' || location.pathname.startsWith('/messages/');
  // Businesses that have not paid can still read and answer messages from the admins
  const isAdminChat = location.pathname === '/messages' || location.pathname.startsWith('/messages/support/');

  // Businesses must pay the PKR 3,000 monthly registration fee before using the portal
  if (
    user.role === 'business' &&
    !user.subscription_active &&
    !isAdminChat &&
    !['/business/billing', '/account/security'].includes(location.pathname)
  ) {
    return <Navigate to="/business/billing" replace />;
  }

  return (
    <>
      {children}
      {/* On the messages page this button would cover the send button */}
      {location.pathname !== '/account/security' && !isMessages && (
        <Link
          to="/account/security"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-ink-primary hover:bg-ink-secondary rounded-full shadow-lg transition-colors"
        >
          <KeyRound className="w-4 h-4" />
          Change Password
        </Link>
      )}
    </>
  );
}
