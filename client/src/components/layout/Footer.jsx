import { Link } from 'react-router-dom';
import { CONTACT_EMAIL } from '../../utils/contact';

export default function Footer({ className = 'mt-20' }) {
  return (
    <footer className={`bg-surface-panel border-t border-surface-border ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Brand Info */}
          <div className="md:col-span-2">
            <img src="/logo.svg" alt="VYNORA" className="h-8 w-auto mb-4" />
            <p className="text-sm text-ink-muted max-w-sm leading-relaxed">
              Empowering local businesses and authentic micro-creators across Pakistan with transparent, milestone-based social collaborations.
            </p>
            <div className="mt-4 text-xs text-ink-faint">
              Piloted in Peshawar, Islamabad, and Lahore &bull; BSCS Final Year Project
            </div>
            <p className="mt-5 text-base text-ink-secondary">
              Questions? Email us at{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-block font-semibold text-ink-primary underline underline-offset-4 break-all"
              >
                {CONTACT_EMAIL}
              </a>
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-ink-primary mb-3">
              Platform
            </span>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li>
                <Link to="/#campaigns" className="hover:text-ink-primary transition-colors">
                  Explore Campaigns
                </Link>
              </li>
              <li>
                <Link to="/#for-brands" className="hover:text-ink-primary transition-colors">
                  Post a Campaign
                </Link>
              </li>
              <li>
                <Link to="/#for-creators" className="hover:text-ink-primary transition-colors">
                  Creator Verification
                </Link>
              </li>
              <li>
                <Link to="/#calculator" className="hover:text-ink-primary transition-colors">
                  Reach Estimator
                </Link>
              </li>
            </ul>
          </div>

          {/* Security & Access */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-ink-primary mb-3">
              Portals
            </span>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li>
                <Link to="/login" className="hover:text-ink-primary transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-ink-primary transition-colors">
                  Join as Business
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-ink-primary transition-colors">
                  Join as Creator
                </Link>
              </li>
              <li>
                <Link to="/admin/dashboard" className="hover:text-ink-primary transition-colors">
                  Admin Panel
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-surface-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
          <span>&copy; {new Date().getFullYear()} VYNORA. All rights reserved.</span>
          <span className="text-center sm:text-right">
            Designed with clean architecture &bull; Zero bloat &bull; Secure HttpOnly Sessions
          </span>
        </div>
      </div>
    </footer>
  );
}
