import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import DemoPaymentNotice from '../../components/common/DemoPaymentNotice';
import PaymentStatus from '../../components/common/PaymentStatus';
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
  Image as ImageIcon,
} from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');
const resolveUploadUrl = (url) => (url && url.startsWith('/uploads/') ? `${API_ORIGIN}${url}` : url);

export default function SubscriptionBillingPage() {
  const { user, logout, checkAuth } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [currentSub, setCurrentSub] = useState(null);
  const [usage, setUsage] = useState(null);
  const [escrowSummary, setEscrowSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]); // empty while payments are a demo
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
      const [plansRes, currentSubRes, escrowRes, ledgerRes, accountsRes] = await Promise.all([
        api.get('/subscriptions/plans'),
        api.get('/subscriptions/current'),
        api.get('/payments/escrow/summary'),
        api.get('/payments/history'),
        api.get('/payments/accounts'),
      ]);

      setAccounts(accountsRes.data.accounts);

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

  const isActive = Boolean(currentSub);
  const paymentsAreReal = accounts.length > 0;
  const lastPlanPayment = transactions.find((tx) => tx.type === 'subscription_fee');
  const isWaiting = lastPlanPayment?.status === 'pending';

  // An admin approved the payment after this page was opened, so unlock the rest of the site
  const needsNewSession = isActive && !user.subscription_active && !checkoutModalOpen;
  useEffect(() => {
    if (needsNewSession) checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsNewSession]);

  const daysLeft = currentSub?.expires_at
    ? Math.max(0, Math.ceil((new Date(currentSub.expires_at) - Date.now()) / 86400000))
    : 0;
  const registrationPlan = plans[0];

  const filteredTransactions = transactions.filter((tx) => {
    if (txFilter === 'all') return true;
    return tx.type === txFilter;
  });

  return (
    <div className="min-h-screen bg-surface-ground">
      {/* Top Navbar */}
      <nav className="bg-street-sky sticky top-0 z-30 px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <img src="/logo.svg" alt="VYNORA" className="h-8 w-auto" />
            </Link>
            <span className="hidden sm:inline-flex text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Billing & Subscriptions
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/messages"
              className="text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
            >
              Messages
            </Link>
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
              Manage your brand tier, quota limits, and see the deposits for your contracts.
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

        {!loading && !paymentsAreReal && <DemoPaymentNotice />}

        {!loading && isWaiting && (
          <p role="status" className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-ink-primary">
            <strong>We are checking your payment.</strong> Transaction ID {lastPlanPayment.reference_id}. Your plan starts
            when an admin approves it. Use Refresh to see the latest status.
          </p>
        )}
        {!loading && lastPlanPayment?.status === 'failed' && (
          <p role="status" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-ink-primary">
            <strong>Your last payment was not approved.</strong>{' '}
            <Link to={`/messages/support/${user.id}`} className="font-semibold text-brand-600 underline">
              Read the reason from the admins
            </Link>
            , then send it again.
          </p>
        )}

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

        {/* Registration / renewal status banner */}
        {!loading && (
          <div
            className={`p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              isActive
                ? daysLeft <= 5
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-emerald-50 border-emerald-200'
                : 'bg-rose-50 border-rose-200'
            }`}
          >
            <div>
              <span className="block text-sm font-bold text-ink-primary">
                {isActive
                  ? `Business subscription active: ${daysLeft} day${daysLeft === 1 ? '' : 's'} left`
                  : 'Activate your business account'}
              </span>
              <span className="block text-xs text-ink-secondary mt-0.5">
                {isActive
                  ? `Renews at ₨ 3,000 per month. Expires on ${new Date(currentSub.expires_at).toLocaleDateString()}. Renewing early adds 30 days.`
                  : 'Pay the ₨ 3,000 monthly registration fee to unlock your dashboard, campaigns and creator discovery.'}
              </span>
            </div>
            {registrationPlan && !isWaiting && (
              <button
                onClick={() => handleOpenUpgrade(registrationPlan)}
                className="px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 whitespace-nowrap"
              >
                {isActive ? 'Renew for 30 days' : 'Pay ₨ 3,000 & Activate'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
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
                  {currentSub?.name || 'No active plan'}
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
                    {usage?.active_campaigns || 0} of {usage?.max_allowed || 0} active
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
              {!isActive && (
                <a
                  href="#plans"
                  className="font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  Activate &rarr;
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
                Deposits waiting for you to approve the creator's work.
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
              Business Registration Plan
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-1">
              One simple monthly fee for full access to VYNORA. {paymentsAreReal ? 'It starts when an admin approves your payment.' : "During the demo you don't pay anything."}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 max-w-md mx-auto">
            {plans.map((p) => {
              const isCurrent = currentSub?.plan_id === p.id;
              const isGrowth = false;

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
                    <span className="absolute -top-3 right-6 text-[12px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500 text-white shadow-sm">
                      Most Popular
                    </span>
                  )}
                  {isCurrent && (
                    <span className="absolute -top-3 right-6 text-[12px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-600 text-white shadow-sm">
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
                      Monthly business registration. Billed every 30 days.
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
                        Active (renew from the banner above)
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
                        Pay ? {Number(p.price_monthly).toLocaleString()}{paymentsAreReal ? '' : ' (demo)'} & Activate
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
                  <th className="py-3 px-4">Proof</th>
                  <th className="py-3 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-ink-muted">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-emerald-600 mb-2" />
                      Loading ledger entries...
                    </td>
                  </tr>
                ) : filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-ink-muted">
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
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[12px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Subscription
                          </span>
                        )}
                        {tx.type === 'escrow_hold' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[12px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            Escrow Hold
                          </span>
                        )}
                        {tx.type === 'escrow_release' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[12px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Escrow Release
                          </span>
                        )}
                        {tx.type === 'refund' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[12px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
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

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {tx.proof_screenshot_url ? (
                          <a
                            href={resolveUploadUrl(tx.proof_screenshot_url)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 text-[12px] font-semibold transition-colors"
                          >
                            <ImageIcon className="w-3 h-3" />
                            View Proof
                          </a>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        <PaymentStatus status={tx.status} />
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
          onSuccess={loadData}
          accounts={accounts}
          itemTitle={`${selectedPlanToUpgrade.name}: 30 days`}
          itemDescription={`Business registration with up to ${selectedPlanToUpgrade.max_active_campaigns} active campaigns`}
          amount={selectedPlanToUpgrade.price_monthly}
        />
      )}
    </div>
  );
}
