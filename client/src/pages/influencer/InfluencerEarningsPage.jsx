import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import {
  Coins,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  LogOut,
  Smartphone,
  CreditCard,
  Building,
  Check,
  Receipt,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

export default function InfluencerEarningsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [escrowSummary, setEscrowSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Payout method settings
  const [payoutMethod, setPayoutMethod] = useState('JazzCash');
  const [payoutAccount, setPayoutAccount] = useState('03129876543');
  const [payoutSaved, setPayoutSaved] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [escrowRes, ledgerRes] = await Promise.all([
        api.get('/payments/escrow/summary'),
        api.get('/payments/history'),
      ]);

      if (escrowRes.status === 'success') {
        setEscrowSummary(escrowRes.data || null);
      }
      if (ledgerRes.status === 'success') {
        setTransactions(ledgerRes.data?.transactions || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load earnings and payout history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSavePayoutMethod = (e) => {
    e.preventDefault();
    setPayoutSaved(true);
    setTimeout(() => setPayoutSaved(false), 3000);
  };

  return (
    <div className="min-h-screen bg-surface-ground">
      {/* Top Navbar */}
      <nav className="bg-surface-panel border-b border-surface-border sticky top-0 z-30 px-6 py-3.5 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo.svg" alt="VYNORA" className="h-8 w-auto" />
            </Link>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
              Creator Earnings & Payouts
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/influencer/dashboard"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
            >
              Dashboard
            </Link>
            <Link
              to="/campaigns"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden sm:inline"
            >
              Browse Gigs
            </Link>
            <Link
              to="/influencer/collaborations"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden sm:inline"
            >
              Collaborations
            </Link>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Coins className="w-7 h-7 text-emerald-600" />
              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink-primary tracking-tight">
                Creator Wallet & Payout Ledger
              </h1>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              Track earnings disbursed from brand sponsors and escrow reserves held in active production.
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-ink-secondary hover:text-ink-primary bg-surface-panel hover:bg-surface-subtle border border-surface-border rounded-lg shadow-sm transition-colors self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-rose-600 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="font-bold text-rose-700">
              Dismiss
            </button>
          </div>
        )}

        {/* 3 Earnings Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Realized Earnings */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Total Disbursed Earnings
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono">
                  ₨ {Number(escrowSummary?.totalEarned || 0).toLocaleString()}
                </span>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Payouts settled directly upon deliverable approval by business partners.
              </p>
            </div>

            <div className="mt-4 pt-4 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>{escrowSummary?.paidDealsCount || 0} completed sponsorships</span>
              <span className="text-emerald-700 font-semibold">Cleared</span>
            </div>
          </div>

          {/* In-Flight Escrow Pipeline */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Secured in Escrow
                </span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-amber-700 font-mono">
                  ₨ {Number(escrowSummary?.pendingEscrow || 0).toLocaleString()}
                </span>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Brand deposit locked in platform escrow, guaranteed upon submission & approval.
              </p>
            </div>

            <div className="mt-4 pt-4 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>{escrowSummary?.pendingDealsCount || 0} gigs in progress</span>
              <span className="text-amber-700 font-semibold">Protected</span>
            </div>
          </div>

          {/* Average Deal Value */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Minimum Base Rate
                </span>
                <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-ink-primary font-mono">
                  ₨ {Number(user?.profile?.min_rate || 0).toLocaleString()}
                </span>
                <span className="text-xs text-ink-muted">/ deliverable</span>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Your standard baseline collaboration rate displayed to verified brand sponsors.
              </p>
            </div>

            <div className="mt-4 pt-4 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>City: {user?.profile?.city || 'Pakistan'}</span>
              <Link
                to="/influencer/profile"
                className="font-bold text-rose-600 hover:text-rose-700"
              >
                Edit Rate &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* Payout Channel Configuration Card */}
        <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm">
          <div className="max-w-2xl">
            <h2 className="text-base font-bold text-ink-primary">
              Simulated Pakistani Payout Account
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Set your preferred mobile wallet or bank account for receiving sponsorship disbursements.
            </p>

            <form onSubmit={handleSavePayoutMethod} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink-primary mb-1">
                    Payout Provider
                  </label>
                  <select
                    value={payoutMethod}
                    onChange={(e) => setPayoutMethod(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surface-subtle border border-surface-border rounded-lg text-ink-primary focus:outline-none focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="JazzCash">JazzCash Mobile Wallet</option>
                    <option value="EasyPaisa">EasyPaisa Mobile Account</option>
                    <option value="Bank Transfer">Direct Bank Transfer / Raast</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-primary mb-1">
                    Account / Mobile Number
                  </label>
                  <div className="relative">
                    <Smartphone className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={payoutAccount}
                      onChange={(e) => setPayoutAccount(e.target.value)}
                      placeholder="03129876543"
                      className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-surface-border rounded-lg text-ink-primary font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                {payoutSaved && (
                  <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <Check className="w-4 h-4 text-emerald-600" />
                    Payout destination updated successfully!
                  </span>
                )}
                <button
                  type="submit"
                  className="ml-auto px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                >
                  Save Payout Details
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Payout & Escrow Transaction History Table */}
        <div className="bg-surface-panel border border-surface-border rounded-xl shadow-sm overflow-hidden">
          <div className="p-6 border-b border-surface-border flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-ink-primary">
                  Payout & Escrow Disbursement Ledger
                </h2>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                Official audit trail of all brand payouts credited to your account.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle border-b border-surface-border text-ink-muted uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-6">Reference ID</th>
                  <th className="py-3 px-4">Brand Sponsor</th>
                  <th className="py-3 px-4">Campaign</th>
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-ink-muted">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-emerald-600 mb-2" />
                      Loading payout ledger...
                    </td>
                  </tr>
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-ink-muted">
                      No payout records found yet. Complete brand deliverables to receive disbursements.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-surface-subtle/50 transition-colors">
                      <td className="py-3.5 px-6 font-mono font-bold text-ink-primary whitespace-nowrap">
                        {tx.reference_id}
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-ink-primary whitespace-nowrap">
                        {tx.company_name || 'Brand Sponsor'}
                      </td>

                      <td className="py-3.5 px-4 text-ink-secondary max-w-xs truncate">
                        {tx.campaign_title || 'Deliverable Milestone'}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-medium text-ink-secondary">
                        {tx.payment_method}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-mono font-bold text-emerald-700">
                        ₨ {Number(tx.amount).toLocaleString()}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-mono text-ink-muted">
                        {new Date(tx.created_at).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                          <Check className="w-2.5 h-2.5" />
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
