import { useState } from 'react';
import { api } from '../../services/api';
import Button from '../../components/common/Button';

const METHODS = ['JazzCash', 'EasyPaisa', 'Bank Transfer'];
const fieldStyle = 'w-full px-3 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary';

function Payout({ payout, lastAccount, onSaved }) {
  const [editing, setEditing] = useState(!payout.account_number);
  const [method, setMethod] = useState(
    payout.account_number ? payout.payment_method : lastAccount?.payment_method || METHODS[0]
  );
  const [account, setAccount] = useState(payout.account_number || lastAccount?.account_number || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.patch(`/payments/payouts/${payout.id}/account`, { payment_method: method, account_number: account });
      setEditing(false);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className="p-5 space-y-3 text-sm text-ink-primary">
      <p>
        <strong>PKR {Number(payout.amount).toLocaleString()}</strong> for {payout.campaign_title}
      </p>
      {editing ? (
        <form onSubmit={handleSubmit} className="grid sm:grid-cols-[1fr_2fr_auto] gap-3 items-end">
          <label>
            <span className="block font-semibold mb-1.5">Pay me by</span>
            <select value={method} onChange={(event) => setMethod(event.target.value)} className={fieldStyle}>
              {METHODS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="block font-semibold mb-1.5">
              {method === 'Bank Transfer' ? 'IBAN, starting with PK' : `${method} mobile number`}
            </span>
            <input
              type="text"
              required
              autoComplete="off"
              value={account}
              onChange={(event) => setAccount(event.target.value)}
              className={fieldStyle}
            />
          </label>
          <Button type="submit" size="lg" loading={saving}>
            Save account
          </Button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p>
            We will send it to your {method} account <strong className="break-all">{account}</strong>.
          </p>
          <Button variant="outline" onClick={() => setEditing(true)}>
            Change account
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-rose-700">
          {error}
        </p>
      )}
    </li>
  );
}

// Approved work that VYNORA still has to pay for
export default function PendingPayouts({ transactions, onSaved }) {
  const payouts = transactions.filter((tx) => tx.type === 'escrow_release');
  const waiting = payouts.filter((tx) => tx.status === 'pending');
  if (waiting.length === 0) return null;

  return (
    <section aria-labelledby="pending-payouts-title" className="rounded-xl border border-amber-200 bg-surface-panel">
      <div className="p-5 rounded-t-xl bg-amber-50 border-b border-amber-200">
        <h2 id="pending-payouts-title" className="text-base font-bold text-ink-primary">
          Tell us where to send your money
        </h2>
        <p className="text-sm text-ink-secondary">
          Check the number carefully. VYNORA sends each payout by hand and messages you when it is done.
        </p>
      </div>
      <ul className="divide-y divide-surface-border">
        {waiting.map((payout) => (
          <Payout
            key={payout.id}
            payout={payout}
            lastAccount={payouts.find((tx) => tx.account_number)}
            onSaved={onSaved}
          />
        ))}
      </ul>
    </section>
  );
}
