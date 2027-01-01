import { Banknote } from 'lucide-react';
import { paymentMarks } from '../lib/paymentMethods';

/** Logos for a payment method name, for example UPI, RuPay or Cash. `skip` hides logos already shown elsewhere on the row. */
export function PaymentMarks({ name, skip = [] }: { name: string; skip?: string[] }) {
  const marks = paymentMarks(name).filter((m) => !skip.includes(m.label));
  if (marks.length === 0) return null;
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      {marks.map((m) =>
        m.src ? (
          <img key={m.label} src={m.src} alt={m.label} title={m.label} className="h-4 w-auto max-w-16 object-contain" />
        ) : m.icon ? (
          <svg key={m.label} viewBox="0 0 24 24" className="h-4 w-4" role="img" aria-label={m.label} focusable="false">
            <path d={m.icon.path} fill={`#${m.icon.hex}`} />
          </svg>
        ) : (
          <Banknote key={m.label} size={16} className="text-gray-700" role="img" aria-label={m.label} />
        ),
      )}
    </span>
  );
}
