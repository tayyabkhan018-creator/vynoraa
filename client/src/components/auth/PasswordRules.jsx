import { Check, Circle } from 'lucide-react';
import { PASSWORD_RULES } from '../../utils/password';

// Ticks off each password rule as the person types
export default function PasswordRules({ id, password }) {
  return (
    <ul id={id} className="mt-2 grid sm:grid-cols-2 gap-x-4 gap-y-1 text-sm">
      {PASSWORD_RULES.map(({ label, test }) => {
        const met = test(password);
        const Icon = met ? Check : Circle;
        return (
          <li key={label} className={`flex items-center gap-2 ${met ? 'text-emerald-700 font-semibold' : 'text-ink-secondary'}`}>
            <Icon className="w-4 h-4 flex-none" aria-hidden="true" />
            {label}
            {met && <span className="sr-only">, done</span>}
          </li>
        );
      })}
    </ul>
  );
}
