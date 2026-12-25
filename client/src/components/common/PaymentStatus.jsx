const STATUSES = {
  pending: ['Waiting for approval', 'bg-amber-50 text-amber-800 border-amber-200'],
  successful: ['Successful', 'bg-emerald-50 text-emerald-700 border-emerald-200'],
  failed: ['Not approved', 'bg-rose-50 text-rose-700 border-rose-200'],
};

export default function PaymentStatus({ status, type }) {
  const [statusLabel, colors] = STATUSES[status];
  const label = type === 'escrow_release' && status === 'pending' ? 'Not sent yet' : statusLabel;
  return <span className={`inline-block px-2 py-0.5 rounded border text-xs font-semibold ${colors}`}>{label}</span>;
}
