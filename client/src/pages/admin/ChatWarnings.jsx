import { useEffect, useState } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { api } from '../../services/api';

const REFRESH_MS = 15000;

// Tells the admin when a brand or creator tried to share contact details in chat
export default function ChatWarnings({ dialogOpen, onOpen }) {
  const [unreviewed, setUnreviewed] = useState(null);

  // Also runs when the list opens or closes, so reviewed warnings leave the count at once
  useEffect(() => {
    let ignore = false;
    const load = () =>
      api
        .get('/admin/chat-warnings/unreviewed')
        .then((res) => !ignore && setUnreviewed(res.data))
        .catch(() => {}); // the next refresh tries again
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      ignore = true;
      clearInterval(timer);
    };
  }, [dialogOpen]);

  if (!unreviewed) return null;

  const { total, senders } = unreviewed;
  const hasWarnings = total > 0;
  const Icon = hasWarnings ? AlertTriangle : ShieldCheck;

  return (
    <div
      role="status"
      className={`px-4 py-3 rounded-xl border text-sm flex flex-wrap items-center justify-between gap-3 ${
        hasWarnings ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-surface-panel border-surface-border'
      }`}
    >
      <p className="flex items-center gap-2 min-w-0">
        <Icon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
        <span>
          {hasWarnings ? (
            <>
              <strong>
                {total} blocked chat {total === 1 ? 'message' : 'messages'} to review.
              </strong>{' '}
              {senders === 1 ? '1 account' : `${senders} accounts`} tried to share a phone number or email.
            </>
          ) : (
            'No new chat warnings.'
          )}
        </span>
      </p>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onOpen}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
          hasWarnings
            ? 'bg-rose-600 hover:bg-rose-700 text-white'
            : 'bg-white border border-surface-border text-ink-primary hover:border-brand-600'
        }`}
      >
        {hasWarnings ? 'Review warnings' : 'View past warnings'}
      </button>
    </div>
  );
}
