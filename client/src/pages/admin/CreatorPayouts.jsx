import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api';
import Button from '../../components/common/Button';
import PaymentStatus from '../../components/common/PaymentStatus';
import ContractLink from './ContractLink';
import useSave from './useSave';

const METHODS = ['JazzCash', 'EasyPaisa', 'Bank Transfer'];
const fieldStyle = 'w-full px-3 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary';
const labelStyle = 'block font-semibold text-ink-primary mb-1.5';

function PayoutToSend({ payout, onPaid }) {
  const [method, setMethod] = useState(METHODS[0]);
  const [account, setAccount] = useState('');
  const [reference, setReference] = useState('');
  const { saving, error, save } = useSave(onPaid);
  const hasAccount = Boolean(payout.account_number);

  const handleSubmit = (event) => {
    event.preventDefault();
    save('paid', `/admin/payouts/${payout.id}/paid`, {
      reference_id: reference,
      payment_method: hasAccount ? payout.payment_method : method,
      account_number: hasAccount ? payout.account_number : account,
    });
  };

  return (
    <li className="p-5 space-y-4 text-sm text-ink-secondary">
      <div>
        <p className="text-base font-bold text-ink-primary">
          {payout.name}: PKR {Number(payout.amount).toLocaleString()}
        </p>
        <p>
          Approved work for <ContractLink item={payout} />
        </p>
        <p className="break-all">{payout.email}</p>
        {hasAccount ? (
          <p>
            Send it to {payout.payment_method}: <strong className="break-all select-all">{payout.account_number}</strong>
          </p>
        ) : (
          <p>The creator has not added an account yet. Ask them for it, then enter it here.</p>
        )}
      </div>
      <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        {!hasAccount && (
          <>
            <label>
              <span className={labelStyle}>Pay by</span>
              <select value={method} onChange={(event) => setMethod(event.target.value)} className={fieldStyle}>
                {METHODS.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelStyle}>
                {method === 'Bank Transfer' ? "Creator's IBAN, starting with PK" : `Creator's ${method} number`}
              </span>
              <input
                type="text"
                name="account"
                required
                autoComplete="off"
                value={account}
                onChange={(event) => setAccount(event.target.value)}
                className={fieldStyle}
              />
            </label>
          </>
        )}
        <label>
          <span className={labelStyle}>Transaction ID after you sent it</span>
          <input
            type="text"
            name="reference"
            required
            minLength={6}
            maxLength={40}
            autoComplete="off"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            className={fieldStyle}
          />
        </label>
        <Button type="submit" size="lg" loading={saving === 'paid'}>
          Mark as paid
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-rose-700">
          {error}
        </p>
      )}
    </li>
  );
}

function SentPayout({ payout }) {
  const isDemo = payout.payment_method.startsWith('Mock');
  return (
    <li className="p-5 flex flex-wrap items-start justify-between gap-3 text-sm text-ink-secondary">
      <div className="min-w-0">
        <p className="font-bold text-ink-primary">
          {payout.name}: PKR {Number(payout.amount).toLocaleString()}
        </p>
        <p>
          <ContractLink item={payout} />
        </p>
        <p className="break-all">
          {isDemo
            ? 'Demo payout, no real money was sent'
            : `${payout.payment_method} ${payout.account_number}, transaction ID ${payout.reference_id}`}
        </p>
      </div>
      <PaymentStatus status={payout.status} type="escrow_release" />
    </li>
  );
}

// Money owed to creators for approved work, and what was already sent
export default function CreatorPayouts({ onPaid }) {
  const [payouts, setPayouts] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () =>
      api
        .get('/admin/payouts')
        .then((res) => {
          setPayouts(res.data.payouts);
          setError('');
        })
        .catch((err) => setError(err.message)),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div className="space-y-3">
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
        <Button variant="outline" onClick={load}>
          Try again
        </Button>
      </div>
    );
  }
  if (!payouts) return <p className="text-sm text-ink-secondary">Loading payouts...</p>;

  const waiting = payouts.filter((payout) => payout.status === 'pending');
  const sent = payouts.filter((payout) => payout.status !== 'pending');
  const handlePaid = () => {
    load();
    onPaid();
  };

  return (
    <div className="space-y-6">
      <section aria-labelledby="payouts-waiting" className="rounded-xl border border-surface-border bg-surface-panel">
        <div className="p-5 border-b border-surface-border">
          <h2 id="payouts-waiting" className="text-base font-bold text-ink-primary">
            Payouts to send ({waiting.length})
          </h2>
          <p className="text-sm text-ink-secondary">
            Send the money from your own account first, then enter its transaction ID here. The creator gets a message.
          </p>
        </div>
        {waiting.length === 0 ? (
          <p className="p-5 text-sm text-ink-secondary">
            Nothing to send. A payout appears here when a business approves a creator's work.
          </p>
        ) : (
          <ul className="divide-y divide-surface-border">
            {waiting.map((payout) => (
              <PayoutToSend key={payout.id} payout={payout} onPaid={handlePaid} />
            ))}
          </ul>
        )}
      </section>

      {sent.length > 0 && (
        <section aria-labelledby="payouts-sent" className="rounded-xl border border-surface-border bg-surface-panel">
          <h2 id="payouts-sent" className="p-5 border-b border-surface-border text-base font-bold text-ink-primary">
            Payouts sent
          </h2>
          <ul className="divide-y divide-surface-border">
            {sent.map((payout) => (
              <SentPayout key={payout.id} payout={payout} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
