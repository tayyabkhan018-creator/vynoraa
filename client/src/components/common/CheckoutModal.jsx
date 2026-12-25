import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { api } from '../../services/api';
import Button from './Button';
import DemoPaymentNotice from './DemoPaymentNotice';
import ManualPaymentForm from './ManualPaymentForm';

const DEMO_METHODS = ['JazzCash', 'EasyPaisa', 'Bank Transfer'];

// Checkout for a business plan, or for a contract deposit when `collaborationId` is set. With `accounts` the brand pays to one of them and an admin approves it.
// Without any it is a demo, which asks for no payment proof because no money moves.
export default function CheckoutModal({ isOpen, onClose, onSuccess, itemTitle, itemDescription, amount, accounts, collaborationId }) {
  const isDemo = accounts.length === 0;
  const methods = isDemo ? DEMO_METHODS : accounts.map((account) => account.method);
  const dialogRef = useRef(null);
  const [method, setMethod] = useState(methods[0]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (isOpen) dialogRef.current?.showModal();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/payments/checkout/simulate', {
        type: 'subscription_fee',
        payment_method: method,
      });
      setReceipt(res.data);
      onSuccess?.(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="checkout-title"
      onClose={onClose}
      onCancel={(event) => submitting && event.preventDefault()}
      className="w-[calc(100%-2rem)] max-w-lg p-0 rounded-2xl border border-surface-border bg-surface-panel text-ink-primary shadow-2xl backdrop:bg-ink-primary/60"
    >
      <div className="p-5 border-b border-surface-border flex items-center justify-between gap-4">
        <h2 id="checkout-title" className="text-xl font-bold">
          {receipt ? 'Demo payment recorded' : sent ? 'Payment sent for approval' : isDemo ? 'Demo checkout' : itemTitle}
        </h2>
        <button
          type="button"
          aria-label="Close"
          disabled={submitting}
          onClick={() => dialogRef.current.close()}
          className="w-11 h-11 -mr-2 flex items-center justify-center rounded-xl text-ink-secondary hover:bg-surface-subtle"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {sent ? (
        <div className="p-5 space-y-5">
          <p role="status">We will check your payment. {collaborationId ? 'The creator can start' : 'Your plan starts'} as soon as an admin approves it.</p>
          <Button size="lg" className="w-full" onClick={() => dialogRef.current.close()}>
            Done
          </Button>
        </div>
      ) : receipt ? (
        <div className="p-5 space-y-5">
          <p role="status" className="flex items-start gap-2.5 text-base">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" aria-hidden="true" />
            Your business account is active. No money was moved.
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-ink-muted">Plan</dt>
            <dd className="text-right font-semibold">{itemTitle}</dd>
            <dt className="text-ink-muted">Demo amount</dt>
            <dd className="text-right font-semibold">PKR {Number(receipt.amount).toLocaleString()}</dd>
            <dt className="text-ink-muted">Reference</dt>
            <dd className="text-right font-semibold break-all">{receipt.reference_id}</dd>
          </dl>
          <Button size="lg" className="w-full" onClick={() => dialogRef.current.close()}>
            Done
          </Button>
        </div>
      ) : (
        <div className="p-5 space-y-5">
          {isDemo && <DemoPaymentNotice />}

          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-bold">{itemTitle}</p>
              <p className="text-sm text-ink-muted">{itemDescription}</p>
            </div>
            <p className="text-lg font-bold whitespace-nowrap">PKR {Number(amount).toLocaleString()}</p>
          </div>

          <fieldset>
            <legend className="text-sm font-semibold mb-2">{isDemo ? 'Payment method to show in the demo' : 'How will you pay?'}</legend>
            <div className="grid grid-flow-col auto-cols-fr gap-2">
              {methods.map((option) => (
                <label
                  key={option}
                  className={`min-h-[52px] px-2 flex items-center justify-center rounded-xl border-2 text-center text-sm font-bold cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                    method === option ? 'border-brand-600 bg-street-sun' : 'border-surface-border hover:border-brand-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value={option}
                    checked={method === option}
                    disabled={submitting}
                    onChange={() => setMethod(option)}
                    className="sr-only"
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>

          {isDemo ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <p role="alert" className="text-sm text-rose-700">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" loading={submitting} className="w-full">
                Complete demo payment
              </Button>
            </form>
          ) : (
            <ManualPaymentForm
              collaborationId={collaborationId}
              account={accounts.find((account) => account.method === method)}
              onSavingChange={setSubmitting}
              onSent={() => {
                setSent(true);
                onSuccess?.();
              }}
            />
          )}
        </div>
      )}
    </dialog>
  );
}
