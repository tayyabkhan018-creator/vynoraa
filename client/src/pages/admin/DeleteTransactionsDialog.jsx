import { useEffect, useRef, useState } from 'react';
import Button from '../../components/common/Button';
import { api } from '../../services/api';

const CONFIRM_WORD = 'DELETE';

// Deletes the transactions in `paymentIds`, or all `total` of them when no ids are given
export default function DeleteTransactionsDialog({ paymentIds, total, onClose, onDeleted }) {
  const deleteAll = !paymentIds;
  const count = deleteAll ? total : paymentIds.length;
  const noun = count === 1 ? 'transaction' : 'transactions';
  const dialogRef = useRef(null);
  const [typed, setTyped] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setDeleting(true);
    try {
      const res = await api.delete('/admin/payments', {
        body: JSON.stringify(deleteAll ? { confirm: typed.trim() } : { paymentIds }),
      });
      onDeleted(res.data.deletedCount);
    } catch (err) {
      setError(err.message || 'Could not delete the transaction history.');
      setDeleting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-transactions-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!deleting) onClose();
      }}
      className="w-[calc(100%-2rem)] max-w-md p-0 rounded-2xl border border-surface-border bg-surface-panel text-ink-secondary shadow-2xl backdrop:bg-ink-primary/60"
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4 text-sm leading-relaxed">
        <h2 id="delete-transactions-title" className="text-lg font-bold text-ink-primary">
          Delete {deleteAll ? 'all ' : ''}
          {count.toLocaleString()} {deleteAll ? '' : 'selected '}
          {noun}?
        </h2>
        <p>
          {deleteAll &&
            'This removes every subscription payment, escrow deposit and creator payout, including any hidden by your filters. '}
          Businesses and creators will lose {count === 1 ? 'it' : 'them'} from their payment history too.{' '}
          <strong className="text-ink-primary">You can't undo this.</strong>
        </p>
        <p>
          Accounts, campaigns and active subscriptions stay as they are. Unfinished payments and real contract deposits are
          kept too.
        </p>

        {error && (
          <p role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
            {error}
          </p>
        )}

        {deleteAll && (
          <label className="block">
            <span className="block font-semibold text-ink-primary mb-1.5">Type {CONFIRM_WORD} to confirm</span>
            <input
              type="text"
              autoComplete="off"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-surface-border rounded-lg text-ink-primary focus:border-brand-600"
            />
          </label>
        )}

        <div className="flex flex-wrap justify-end gap-3 pt-1">
          <Button variant="outline" disabled={deleting} onClick={onClose}>
            Keep {count === 1 ? 'transaction' : 'transactions'}
          </Button>
          <Button type="submit" variant="danger" loading={deleting} disabled={deleteAll && typed.trim() !== CONFIRM_WORD}>
            Delete {deleteAll ? 'all transactions' : `${count} ${noun}`}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
