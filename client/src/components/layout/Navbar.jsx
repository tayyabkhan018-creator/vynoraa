import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Menu, X, ArrowRight, LogOut, User, MessageSquare } from 'lucide-react';
import Button from '../common/Button';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const checkUnread = async () => {
      try {
        const res = await fetch('/api/v1/messages/unread-count', { credentials: 'include' });
        const json = await res.json();
        if (res.ok && json.status === 'success') {
          setUnreadCount(json.data?.unread_count || 0);
        }
      } catch (err) {}
    };

    checkUnread();
    const timer = setInterval(checkUnread, 15000);
    return () => clearInterval(timer);
  }, [user]);

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'business') return '/business/dashboard';
    if (user.role === 'influencer') return '/influencer/dashboard';
    if (user.role === 'admin') return '/admin/dashboard';
    return '/login';
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="bg-surface-panel border-b border-surface-border sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo.svg" alt="VYNORA" className="h-8 w-auto" />
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-ink-secondary">
            <Link to="/#campaigns" className="hover:text-ink-primary transition-colors">
              Explore Campaigns
            </Link>
            <Link to="/#for-brands" className="hover:text-ink-primary transition-colors">
              For Businesses
            </Link>
            <Link to="/#for-creators" className="hover:text-ink-primary transition-colors">
              For Micro-Creators
            </Link>
            <Link to="/#calculator" className="hover:text-ink-primary transition-colors">
              Reach Estimator
            </Link>
          </div>

          {/* Right Action buttons */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                {user.role === 'influencer' && (
                  <>
                    <Link
                      to="/influencer/applications"
                      className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
                    >
                      My Applications
                    </Link>
                    <Link
                      to="/influencer/collaborations"
                      className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
                    >
                      Collaborations
                    </Link>
                    <Link
                      to="/influencer/earnings"
                      className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
                    >
                      Wallet & Payouts
                    </Link>
                  </>
                )}
                {user.role === 'business' && (
                  <>
                    <Link
                      to="/business/campaigns"
                      className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
                    >
                      My Campaigns
                    </Link>
                    <Link
                      to="/business/collaborations"
                      className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
                    >
                      Collaborations
                    </Link>
                    <Link
                      to="/business/billing"
                      className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
                    >
                      Plans & Escrow
                    </Link>
                  </>
                )}
                <Link
                  to="/messages"
                  className="relative text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors flex items-center gap-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Messages
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-brand-600 text-white animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to={getDashboardPath()}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 rounded-lg transition-colors"
                >
                  <User className="w-3.5 h-3.5" />
                  {user.role === 'business' ? 'Business Portal' : user.role === 'influencer' ? 'Creator Portal' : 'Admin Panel'}
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-xs font-semibold text-ink-muted hover:text-rose-600 transition-colors p-1.5"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Get Started
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 text-ink-secondary hover:text-ink-primary focus:outline-none"
              aria-label="Toggle Navigation"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-surface-border bg-surface-panel px-4 pt-3 pb-6 space-y-3">
          <Link
            to="/#campaigns"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-ink-secondary hover:text-ink-primary"
          >
            Explore Campaigns
          </Link>
          <Link
            to="/#for-brands"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-ink-secondary hover:text-ink-primary"
          >
            For Businesses
          </Link>
          <Link
            to="/#for-creators"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-ink-secondary hover:text-ink-primary"
          >
            For Micro-Creators
          </Link>
          <Link
            to="/#calculator"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm font-medium text-ink-secondary hover:text-ink-primary"
          >
            Reach Estimator
          </Link>

          <div className="pt-3 border-t border-surface-border">
            {user ? (
              <div className="flex flex-col gap-2">
                <Link
                  to={getDashboardPath()}
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2 text-sm font-semibold text-white bg-brand-600 rounded-lg"
                >
                  Go to {user.role.toUpperCase()} Dashboard
                </Link>
                <Link
                  to="/messages"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2 text-sm font-semibold text-ink-primary border border-surface-border rounded-lg flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4 text-brand-600" />
                  Direct Messages {unreadCount > 0 && `(${unreadCount})`}
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                  className="w-full text-center py-2 text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2 text-sm font-semibold text-ink-primary border border-surface-border rounded-lg"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center py-2 text-sm font-semibold text-white bg-brand-600 rounded-lg"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
