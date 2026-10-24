import { useState } from 'react';
import { api } from '../../services/api';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  CreditCard,
  Building2,
  Copy,
  Check,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';

export default function CheckoutModal({
  isOpen,
  onClose,
  onSuccess,
  itemTitle = 'Plan Subscription',
  itemDescription = 'Upgrade your VYNORA brand tier',
  amount = 4500,
  type = 'subscription_fee', // 'subscription_fee' | 'escrow_hold'
  planId = null,
  collaborationId = null,
}) {
  const [method, setMethod] = useState('JazzCash'); // 'JazzCash' | 'EasyPaisa' | 'Bank Transfer'
  const [accountNumber, setAccountNumber] = useState('03001234567');
  const [pin, setPin] = useState('1234');
  const [step, setStep] = useState('input'); // 'input' | 'processing' | 'success'
  const [processingMsg, setProcessingMsg] = useState('');
  const [resultData, setResultData] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handlePay = async (e) => {
    e.preventDefault();
    if (!accountNumber || accountNumber.trim().length < 10) {
      setError('Please enter a valid 11-digit mobile wallet number (e.g. 03001234567)');
      return;
    }
    if (!pin || pin.length < 4) {
      setError('Please enter your 4-digit PIN / MPIN');
      return;
    }

    setError(null);
    setStep('processing');
    setProcessingMsg(`Connecting to ${method} Sandbox Gateway...`);

    // Simulate 1.2s realistic gateway handshake
    setTimeout(async () => {
      setProcessingMsg(`Authorizing payment of PKR ${amount.toLocaleString()}...`);
      try {
        const payload = {
          type,
          plan_id: planId,
          collaboration_id: collaborationId,
          payment_method: method,
          account_number: accountNumber.trim(),
          otp_pin: pin.trim(),
        };

        const res = await api.post('/payments/checkout/simulate', payload);
        if (res.status === 'success') {
          setResultData(res.data);
          setStep('success');
          if (onSuccess) {
            onSuccess(res.data);
          }
        }
      } catch (err) {
        setError(err.message || 'Payment simulation failed. Please try again.');
        setStep('input');
      }
    }, 1200);
  };

  const copyReference = () => {
    if (resultData?.reference_id) {
      navigator.clipboard.writeText(resultData.reference_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleClose = () => {
    setStep('input');
    setError(null);
    setResultData(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink-primary/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-surface-panel border border-surface-border rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-scale-up">
        {/* Modal Header */}
        <div className="p-6 border-b border-surface-border flex items-center justify-between bg-surface-subtle/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink-primary">
                {step === 'success' ? 'Payment Confirmed' : 'Simulated Pakistani Checkout'}
              </h2>
              <p className="text-xs text-ink-muted">
                {step === 'success' ? 'Digital Transaction Receipt' : 'JazzCash / EasyPaisa Direct Sandbox'}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-border/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: Input details */}
          {step === 'input' && (
            <form onSubmit={handlePay} className="space-y-5">
              {/* Item summary box */}
              <div className="p-4 rounded-xl bg-surface-subtle border border-surface-border flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-ink-primary block">{itemTitle}</span>
                  <span className="text-xs text-ink-muted block mt-0.5">{itemDescription}</span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-ink-muted block uppercase tracking-wider font-semibold">
                    Amount
                  </span>
                  <span className="text-lg font-extrabold text-emerald-700 font-mono">
                    ₨ {Number(amount).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                  Select Pakistani Payment Gateway
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {/* JazzCash */}
                  <button
                    type="button"
                    onClick={() => setMethod('JazzCash')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      method === 'JazzCash'
                        ? 'border-amber-500 bg-amber-500/[0.08] ring-2 ring-amber-500/20'
                        : 'border-surface-border bg-surface-panel hover:bg-surface-subtle'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-black text-amber-400 font-extrabold text-xs flex items-center justify-center mb-2">
                      JC
                    </div>
                    <span className="text-xs font-bold text-ink-primary block">JazzCash</span>
                    <span className="text-[10px] text-ink-muted block">Mobile Wallet</span>
                  </button>

                  {/* EasyPaisa */}
                  <button
                    type="button"
                    onClick={() => setMethod('EasyPaisa')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      method === 'EasyPaisa'
                        ? 'border-emerald-500 bg-emerald-500/[0.08] ring-2 ring-emerald-500/20'
                        : 'border-surface-border bg-surface-panel hover:bg-surface-subtle'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center mb-2">
                      EP
                    </div>
                    <span className="text-xs font-bold text-ink-primary block">EasyPaisa</span>
                    <span className="text-[10px] text-ink-muted block">Direct Pay</span>
                  </button>

                  {/* Bank Transfer / Raast */}
                  <button
                    type="button"
                    onClick={() => setMethod('Bank Transfer')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      method === 'Bank Transfer'
                        ? 'border-indigo-500 bg-indigo-500/[0.08] ring-2 ring-indigo-500/20'
                        : 'border-surface-border bg-surface-panel hover:bg-surface-subtle'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-extrabold text-xs flex items-center justify-center mb-2">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-ink-primary block">Raast / Bank</span>
                    <span className="text-[10px] text-ink-muted block">Instant Transfer</span>
                  </button>
                </div>
              </div>

              {/* Account Number & PIN inputs */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-primary mb-1">
                    {method === 'Bank Transfer' ? 'Account Number / IBAN' : `${method} Mobile Number`}
                  </label>
                  <div className="relative">
                    <Smartphone className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      placeholder="03001234567"
                      className="w-full pl-9 pr-3 py-2 text-xs bg-surface-subtle border border-surface-border rounded-lg text-ink-primary font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                  </div>
                  <span className="text-[10px] text-ink-muted mt-0.5 block">
                    Use any 11-digit Pakistani mobile number for sandbox testing
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-primary mb-1">
                    MPIN / OTP Authorization
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="••••"
                    className="w-full px-3 py-2 text-xs bg-surface-subtle border border-surface-border rounded-lg text-ink-primary font-mono tracking-widest focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                  <span className="text-[10px] text-ink-muted mt-0.5 block">
                    Simulated MPIN (e.g. 1234)
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 text-xs font-semibold text-ink-secondary hover:text-ink-primary transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                >
                  Confirm & Pay ₨ {Number(amount).toLocaleString()}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: Processing animation */}
          {step === 'processing' && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-500/30 flex items-center justify-center animate-spin">
                <RefreshCw className="w-8 h-8 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink-primary">Processing Transaction</h3>
                <p className="text-xs text-ink-muted mt-1 animate-pulse">{processingMsg}</p>
              </div>
            </div>
          )}

          {/* STEP 3: Success digital receipt */}
          {step === 'success' && resultData && (
            <div className="space-y-5 animate-fade-in">
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center mb-2">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-ink-primary">Payment Successful!</h3>
                <p className="text-xs text-ink-muted mt-0.5">{resultData.description}</p>
              </div>

              {/* Receipt Voucher */}
              <div className="p-4 rounded-xl bg-surface-subtle border border-surface-border space-y-3 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-surface-border">
                  <span className="text-ink-muted font-medium">Transaction Reference</span>
                  <div className="flex items-center gap-1.5 font-mono font-bold text-ink-primary">
                    <span>{resultData.reference_id}</span>
                    <button
                      onClick={copyReference}
                      className="p-1 hover:bg-surface-border/60 rounded text-ink-muted transition-colors"
                      title="Copy Reference ID"
                    >
                      {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Amount Paid</span>
                  <span className="font-bold text-emerald-700 font-mono text-sm">
                    ₨ {Number(resultData.amount).toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Payment Channel</span>
                  <span className="font-semibold text-ink-primary">
                    {resultData.payment_method} ({resultData.account_number})
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Timestamp</span>
                  <span className="font-mono text-ink-secondary">
                    {new Date(resultData.timestamp).toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">Status</span>
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 uppercase text-[10px]">
                    Verified
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
