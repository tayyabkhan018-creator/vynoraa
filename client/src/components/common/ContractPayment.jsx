import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import Button from './Button';
import CheckoutModal from './CheckoutModal';

const inputStyle = 'w-full px-3 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink-primary';

function Notice({ tone, title, children }) {
  const colors = tone === 'action' ? 'bg-rose-50 border-rose-200' : 'bg-amber-50 border-amber-200';
  return (
    <section className={`mb-8 p-5 rounded-2xl border text-sm text-ink-primary space-y-3 ${colors}`}>
      <h2 className="text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

function PayDeposit({ contract, onChange }) {
  const [accounts, setAccounts] = useState(null);
  const [error, setError] = useState('');

  const openCheckout = async () => {
    setError('');
    try {
      const res = await api.get('/payments/accounts');
      setAccounts(res.data.accounts);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <Button size="lg" onClick={openCheckout}>
        Pay PKR {Number(contract.agreed_rate).toLocaleString()} deposit
      </Button>
      {error && (
        <p role="alert" className="text-rose-700">
          {error}
        </p>
      )}
      {accounts && (
        <CheckoutModal
          isOpen
          accounts={accounts}
          collaborationId={contract.id}
          itemTitle="Contract deposit"
          itemDescription={contract.campaign_title}
          amount={contract.agreed_rate}
          onClose={() => {
            setAccounts(null);
            onChange();
          }}
        />
      )}
    </>
  );
}

function RefundDeposit({ contract, onChange }) {
  const [open, setOpen] = useState(false);
  const [reference, setReference] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post(`/admin/collaborations/${contract.id}/refund`, { reference_id: reference, reason });
      onChange();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <Button variant="danger" onClick={() => setOpen(true)}>
        Record a refund
      </Button>
    );
  }
  return (
    <form onSubmit={handleSubmit} className="space-y-3 max-w-lg">
      <p>
        First send PKR {Number(contract.agreed_rate).toLocaleString()} back to {contract.company_name} from your own
        account. Recording it here closes the contract, and <strong>you can't undo this.</strong>
      </p>
      <label className="block">
        <span className="block font-semibold mb-1.5">Transaction ID of the refund</span>
        <input
          type="text"
          required
          minLength={6}
          maxLength={40}
          autoComplete="off"
          value={reference}
          onChange={(event) => setReference(event.target.value)}
          className={inputStyle}
        />
      </label>
      <label className="block">
        <span className="block font-semibold mb-1.5">Reason. The business and the creator will see this.</span>
        <textarea
          required
          rows={2}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className={inputStyle}
        />
      </label>
      {error && (
        <p role="alert" className="text-rose-700">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button variant="outline" disabled={saving} onClick={() => setOpen(false)}>
          Go back
        </Button>
        <Button type="submit" variant="danger" loading={saving}>
          Record refund and close contract
        </Button>
      </div>
    </form>
  );
}

// What each side has to do next about the money of a contract. Shows nothing when there is nothing to do.
export default function ContractPayment({ contract, role, onChange }) {
  const { deposit_status: deposit, payout_status: payout } = contract;
  const needsDeposit = contract.status === 'in_progress' && ['unpaid', 'failed'].includes(deposit);
  const isChecking = contract.status === 'in_progress' && deposit === 'pending';

  if (role === 'business') {
    if (needsDeposit) {
      return (
        <Notice tone="action" title="Pay the deposit to start this contract">
          <p>
            VYNORA holds the money while the creator works, and pays the creator after you approve the work.
            {deposit === 'failed' && (
              <>
                {' '}
                Your last payment was not approved.{' '}
                <Link to={`/messages/support/${contract.business_user_id}`} className="font-semibold underline">
                  Read the reason
                </Link>
                , then send it again.
              </>
            )}
          </p>
          <PayDeposit contract={contract} onChange={onChange} />
        </Notice>
      );
    }
    if (isChecking) {
      return (
        <Notice title="We are checking your deposit">
          <p>The creator can start as soon as an admin approves it.</p>
        </Notice>
      );
    }
  }

  if (role === 'influencer') {
    if (needsDeposit || isChecking) {
      return (
        <Notice title="Wait before you start the work">
          <p>The business has not finished paying the deposit. You can send your proof here once VYNORA has the money.</p>
        </Notice>
      );
    }
    if (payout === 'pending') {
      return (
        <Notice title="Your payout is on its way">
          <p>
            Check that we have the right account to pay you on your{' '}
            <Link to="/influencer/earnings" className="font-semibold underline">
              earnings page
            </Link>
            .
          </p>
        </Notice>
      );
    }
  }

  if (role === 'admin' && contract.can_refund) {
    return (
      <Notice title="VYNORA is holding the deposit for this contract">
        <p>If the work can't be finished, you can pay the deposit back to the business.</p>
        <RefundDeposit contract={contract} onChange={onChange} />
      </Notice>
    );
  }
  return null;
}
