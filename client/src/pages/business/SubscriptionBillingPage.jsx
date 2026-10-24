import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import CheckoutModal from '../../components/common/CheckoutModal';
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  Clock,
  Sparkles,
  ArrowRight,
  RefreshCw,
  LogOut,
  Building,
  Check,
  Zap,
  Lock,
  DollarSign,
  AlertTriangle,
  Receipt,
  Search,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

export default function SubscriptionBillingPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [currentSub, setCurrentSub] = useState(null);
  const [usage, setUsage] = useState(null);
  const [escrowSummary, setEscrowSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Checkout modal state
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [selectedPlanToUpgrade, setSelectedPlanToUpgrade] = useState(null);

  // Transaction filter
  const [txFilter, setTxFilter] = useState('all'); // 'all' | 'subscription_fee' | 'escrow_hold' | 'escrow_release'

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [plansRes, currentSubRes, escrowRes, ledgerRes] = await Promise.all([
        api.get('/subscriptions/plans'),
        api.get('/subscriptions/current'),
        api.get('/payments/escrow/summary'),
        api.get('/payments/history'),
      ]);

      if (plansRes.status === 'success') {
        setPlans(plansRes.data?.plans || []);
      }
      if (currentSubRes.status === 'success') {
        setCurrentSub(currentSubRes.data?.subscription || null);
        setUsage(currentSubRes.data?.usage || null);
      }
      if (escrowRes.status === 'success') {
        setEscrowSummary(escrowRes.data || null);
      }
      if (ledgerRes.status === 'success') {
        setTransactions(ledgerRes.data?.transactions || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load billing and subscription data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenUpgrade = (plan) => {
    setSelectedPlanToUpgrade(plan);
    setCheckoutModalOpen(true);
  };

  const handleCheckoutSuccess = () => {
    loadData();
  };

  const filteredTransactions = transactions.filter((tx) => {
    if (txFilter === 'all') return true;
    return tx.type === txFilter;
  });

  return (
    <div className="min-h-screen bg-surface-ground">
      {/* Top Navbar */}
      <nav className="bg-surface-panel border-b border-surface-border sticky top-0 z-30 px-6 py-3.5 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo.svg" alt="VYNORA" className="h-8 w-auto" />
            </Link>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Billing & Subscriptions
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/business/dashboard"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
            >
              Dashboard
            </Link>
            <Link
              to="/business/campaigns"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden sm:inline"
            >
              Campaigns
            </Link>
            <Link
              to="/business/collaborations"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors hidden sm:inline"
            >
              Deliverables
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
              <CreditCard className="w-7 h-7 text-emerald-600" />
              <h1 className="text-2xl sm:text-3xl font-extrabold text-ink-primary tracking-tight">
                Subscriptions & Escrow Billing
              </h1>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              Manage your brand tier, quota limits, and track secure escrow deposits via JazzCash & EasyPaisa.
            </p>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-ink-secondary hover:text-ink-primary bg-surface-panel hover:bg-surface-subtle border border-surface-border rounded-lg shadow-sm transition-colors self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand-600 ${loading ? 'animate-spin' : ''}`} />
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

        {/* Top Active Quota & Escrow Overview Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card 1: Active Subscription Tier & Quota Meter */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Current Plan
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200">
                  {currentSub?.name || 'Starter'} Tier
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-ink-primary font-mono">
                  ₨ {Number(currentSub?.price_monthly || 0).toLocaleString()}
                </span>
                <span className="text-xs text-ink-muted">/ month</span>
              </div>

              {/* Quota Progress Bar */}
              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-ink-secondary">Campaign Quota Used</span>
                  <span className="text-ink-primary font-mono">
                    {usage?.active_campaigns || 0} of {usage?.max_allowed || 2} active
                  </span>
                </div>
                <div className="h-2.5 w-full bg-surface-subtle rounded-full overflow-hidden border border-surface-border">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      usage?.quota_reached
                        ? 'bg-rose-500'
                        : (usage?.active_campaigns || 0) >= (usage?.max_allowed || 2) * 0.7
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          ((usage?.active_campaigns || 0) / (usage?.max_allowed || 1)) * 100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-surface-border flex items-center justify-between text-xs">
              <span className="text-ink-muted">
                {usage?.quota_reached ? (
                  <span className="text-rose-600 font-semibold">Limit reached</span>
                ) : (
                  `${usage?.remaining_quota || 0} spots remaining`
                )}
              </span>
              {currentSub?.name !== 'Scale' && (
                <a
                  href="#plans"
                  className="font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  Upgrade &rarr;
                </a>
              )}
            </div>
          </div>

          {/* Card 2: Locked Escrow Balance */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Locked in Escrow
                </span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                  <Lock className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-amber-700 font-mono">
                  ₨ {Number(escrowSummary?.lockedInEscrow || 0).toLocaleString()}
                </span>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Funds safely reserved in VYNORA simulated escrow awaiting deliverable verification.
              </p>
            </div>

            <div className="mt-4 pt-4 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>{escrowSummary?.activeDealsCount || 0} deals currently in flight</span>
              <span className="text-amber-700 font-medium">Secured</span>
            </div>
          </div>

          {/* Card 3: Settled Deliverable Payouts */}
          <div className="bg-surface-panel border border-surface-border rounded-xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                  Settled Creator Payouts
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700 font-mono">
                  ₨ {Number(escrowSummary?.totalReleased || 0).toLocaleString()}
                </span>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Total earnings disbursed to micro-creators upon satisfactory deliverable approval.
              </p>
            </div>

            <div className="mt-4 pt-4 border-t border-surface-border flex items-center justify-between text-xs text-ink-secondary">
              <span>{escrowSummary?.completedDealsCount || 0} completed contracts</span>
              <span className="text-emerald-700 font-medium">Finalized</span>
            </div>
          </div>
        </div>

        {/* Subscription Plans Matrix Section */}
        <div id="plans" className="space-y-4 pt-4">
          <div className="text-center max-w-xl mx-auto mb-6">
            <h2 className="text-xl sm:text-2xl font-extrabold text-ink-primary">
              Choose the Plan for Your Growth
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-1">
              Unlock higher concurrent campaign capacity and verified business status. Paid with simulated JazzCash & EasyPaisa.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((p) => {
              const isCurrent = currentSub?.plan_id === p.id;
              const isGrowth = p.name === 'Growth';

              return (
                <div
                  key={p.id}
                  className={`bg-surface-panel rounded-2xl border p-6 shadow-sm flex flex-col justify-between relative transition-all ${
                    isCurrent
                      ? 'border-brand-500 ring-2 ring-brand-500/20'
                      : isGrowth
                      ? 'border-amber-400/80 shadow-md'
                      : 'border-surface-border'
                  }`}
                >
                  {isGrowth && !isCurrent && (
                    <span className="absolute -top-3 right-6 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500 text-white shadow-sm">
                      Most Popular
                    </span>
                  )}
                  {isCurrent && (
                    <span className="absolute -top-3 right-6 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-600 text-white shadow-sm">
                      Active Tier
                    </span>
                  )}

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-ink-primary">{p.name}</h3>
                      <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-surface-subtle text-ink-secondary">
                        {p.max_active_campaigns} campaigns
                      </span>
                    </div>

                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-ink-primary font-mono">
                        ₨ {Number(p.price_monthly).toLocaleString()}
                      </span>
                      <span className="text-xs text-ink-muted">/ month</span>
                    </div>

                    <p className="text-xs text-ink-muted mt-2">
                      {p.name === 'Starter'
                        ? 'Ideal for testing micro-influencer campaigns in Peshawar.'
                        : p.name === 'Growth'
                        ? 'Scaled outreach across multiple creators in KP & Islamabad.'
                        : 'Enterprise brands with nationwide multi-platform campaigns.'}
                    </p>

                    <ul className="mt-6 space-y-2.5 text-xs text-ink-secondary">
                      {Array.isArray(p.perks) &&
                        p.perks.map((perk, idx) => (
                          <li key={idx} className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            <span>{perk}</span>
                          </li>
                        ))}
                    </ul>
                  </div>

                  <div className="mt-8 pt-6 border-t border-surface-border">
                    {isCurrent ? (
                      <button
                        disabled
                        className="w-full py-2.5 rounded-xl border border-surface-border bg-surface-subtle text-ink-muted text-xs font-bold cursor-default"
                      >
                        Current Active Plan
                      </button>
                    ) : (
                      <button
                        onClick={() => handleOpenUpgrade(p)}
                        className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 ${
                          isGrowth
                            ? 'bg-amber-600 hover:bg-amber-700 text-white'
                            : 'bg-brand-600 hover:bg-brand-700 text-white'
                        }`}
                      >
                        Upgrade to {p.name}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Transactions & Escrow History Table */}
        <div className="bg-surface-panel border border-surface-border rounded-xl shadow-sm overflow-hidden">
          <div className="p-6 border-b border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-ink-primary">
                  Payments & Escrow Transactions Ledger
                </h2>
              </div>
              <p className="text-xs text-ink-muted mt-0.5">
                Audit trail for subscription receipts and collaboration escrow reserves.
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setTxFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  txFilter === 'all'
                    ? 'bg-brand-50 text-brand-700 border border-brand-200'
                    : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle'
                }`}
              >
                All ({transactions.length})
              </button>
              <button
                onClick={() => setTxFilter('subscription_fee')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  txFilter === 'subscription_fee'
                    ? 'bg-brand-50 text-brand-700 border border-brand-200'
                    : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle'
                }`}
              >
                Subscriptions
              </button>
              <button
                onClick={() => setTxFilter('escrow_hold')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  txFilter === 'escrow_hold'
                    ? 'bg-brand-50 text-brand-700 border border-brand-200'
                    : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle'
                }`}
              >
                Escrow Holds
              </button>
              <button
                onClick={() => setTxFilter('escrow_release')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  txFilter === 'escrow_release'
                    ? 'bg-brand-50 text-brand-700 border border-brand-200'
                    : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle'
                }`}
              >
                Released Payouts
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-subtle border-b border-surface-border text-ink-muted uppercase tracking-wider font-semibold">
                <tr>
                  <th className="py-3 px-6">Reference ID</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4">Item / Campaign</th>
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
                      Loading ledger entries...
                    </td>
                  </tr>
                ) : filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-ink-muted">
                      No transaction records found matching the filter.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-surface-subtle/50 transition-colors">
                      <td className="py-3.5 px-6 font-mono font-bold text-ink-primary whitespace-nowrap">
                        {tx.reference_id}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {tx.type === 'subscription_fee' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Subscription
                          </span>
                        )}
                        {tx.type === 'escrow_hold' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            Escrow Hold
                          </span>
                        )}
                        {tx.type === 'escrow_release' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Escrow Release
                          </span>
                        )}
                        {tx.type === 'refund' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            Refund
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-semibold text-ink-secondary">
                          {tx.payment_method}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-ink-secondary max-w-xs truncate">
                        {tx.campaign_title || (tx.type === 'subscription_fee' ? 'Plan Renewal' : 'General')}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-mono font-bold text-ink-primary">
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

      {/* Checkout Modal */}
      {selectedPlanToUpgrade && (
        <CheckoutModal
          isOpen={checkoutModalOpen}
          onClose={() => {
            setCheckoutModalOpen(false);
            setSelectedPlanToUpgrade(null);
          }}
          onSuccess={handleCheckoutSuccess}
          itemTitle={`Upgrade to ${selectedPlanToUpgrade.name} Tier`}
          itemDescription={`Unlocks up to ${selectedPlanToUpgrade.max_active_campaigns} concurrent campaigns`}
          amount={selectedPlanToUpgrade.price_monthly}
          type="subscription_fee"
          planId={selectedPlanToUpgrade.id}
        />
      )}
    </div>
  );
}
