import { useCallback, useEffect, useState } from 'react';
import { api, resolveUploadUrl } from '../../services/api';
import Button from '../../components/common/Button';
import ContractLink from './ContractLink';
import useSave from './useSave';

const REFRESH_MS = 30000;
const fieldStyle = 'w-full px-3 py-2 text-sm bg-white border border-surface-border rounded-lg text-ink-primary';

function PaymentToCheck({ payment, onDone }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const { saving, error, save } = useSave(onDone);
  const path = `/admin/payments/${payment.id}/review`;

  return (
    <li className="p-4 space-y-3 text-sm text-ink-secondary">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-bold text-ink-primary">
            {payment.name}: PKR {Number(payment.amount).toLocaleString()}
          </p>
          <p>
            {payment.type === 'subscription_fee' ? (
              'Business plan, 30 days'
            ) : (
              <>
                Deposit for <ContractLink item={payment} />
              </>
            )}
          </p>
          <p className="break-all">
            {payment.payment_method}, transaction ID <strong>{payment.reference_id}</strong>
          </p>
          <p className="break-all">
            {payment.email}, {new Date(payment.created_at).toLocaleString()}
          </p>
          <a
            href={resolveUploadUrl(payment.proof_screenshot_url)}
            target="_blank"
            rel="noreferrer"
            className="inline-block py-1 font-semibold text-brand-600 underline"
          >
            Open screenshot
          </a>
        </div>
        {!rejecting && (
          <div className="flex gap-2">
            <Button variant="danger" disabled={saving} onClick={() => setRejecting(true)}>
              Reject
            </Button>
            <Button loading={saving === 'approve'} onClick={() => save('approve', path, { action: 'approve' })}>
              Approve
            </Button>
          </div>
        )}
      </div>

      {rejecting && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save('reject', path, { action: 'reject', reason });
          }}
          className="space-y-2"
        >
          <label className="block">
            <span className="block font-semibold text-ink-primary mb-1.5">
              Why are you rejecting it? The business will see this.
            </span>
            <textarea
              required
              autoFocus
              rows={2}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={fieldStyle}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={saving} onClick={() => setRejecting(false)}>
              Go back
            </Button>
            <Button type="submit" variant="danger" loading={saving === 'reject'}>
              Reject payment
            </Button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
    </li>
  );
}

function TaskList({ title, hint, children }) {
  return (
    <section className="rounded-xl border border-amber-200 bg-surface-panel">
      <div className="p-4 rounded-t-xl bg-amber-50 border-b border-amber-200">
        <h2 className="text-base font-bold text-ink-primary">{title}</h2>
        <p className="text-sm text-ink-secondary">{hint}</p>
      </div>
      <ul className="divide-y divide-surface-border">{children}</ul>
    </section>
  );
}

// Payments an admin has to check, and a reminder of payouts to send. Shows nothing while none are waiting.
export default function PendingPayments({ onReviewed, onOpenPayouts }) {
  const [{ payments, payouts }, setPending] = useState({ payments: [], payouts: [] });

  const load = useCallback(
    () =>
      api
        .get('/admin/payments/pending')
        .then((res) => setPending(res.data))
        .catch(() => {}), // the next refresh tries again
    []
  );

  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  const handleDone = () => {
    load();
    onReviewed();
  };

  return (
    <>
      {payments.length > 0 && (
        <TaskList
          title={`${payments.length} ${payments.length === 1 ? 'payment' : 'payments'} to check`}
          hint="Find each payment in your own JazzCash, EasyPaisa or bank account before you approve it. A screenshot can be faked."
        >
          {payments.map((payment) => (
            <PaymentToCheck key={payment.id} payment={payment} onDone={handleDone} />
          ))}
        </TaskList>
      )}
      {payouts.length > 0 && onOpenPayouts && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-base font-bold text-ink-primary">
            {payouts.length} creator {payouts.length === 1 ? 'payout' : 'payouts'} to send
          </p>
          <Button onClick={onOpenPayouts}>Open payouts</Button>
        </div>
      )}
    </>
  );
}
