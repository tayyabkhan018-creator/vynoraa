import { Info } from 'lucide-react';

// Shown while no payment account is set in server/.env
export default function DemoPaymentNotice() {
  return (
    <p className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-ink-primary flex items-start gap-2.5">
      <Info className="w-5 h-5 mt-px text-amber-700 flex-shrink-0" aria-hidden="true" />
      <span>
        <strong>Payments are a demo.</strong> Do not send any money. Amounts here are for demonstration only.
      </span>
    </p>
  );
}
