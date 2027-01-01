import { siMastercard, siVisa, type SimpleIcon } from 'simple-icons';
import type { CardNetwork } from '../hooks/data';

// Same marks as the card visual, drawn in dark ink for light backgrounds. RuPay uses its logo, other networks are text.
const MARKS: Partial<Record<string, { icon: SimpleIcon; label: string }>> = {
  visa: { icon: siVisa, label: 'Visa' },
  mastercard: { icon: siMastercard, label: 'Mastercard' },
};

// RuPay logo: Wikimedia Commons, National Payments Corporation of India, public domain.
export const RUPAY_LOGO = '/banks/RuPay.svg';
const AMEX_LOGO = '/banks/american-express.svg';

const TEXT: Partial<Record<string, string>> = { other: 'CARD' };

/** Card network shown inline, for example before the last digits. Renders nothing when no network is set. */
export function NetworkMark({ network }: { network: CardNetwork | null }) {
  if (!network) return null;
  const mark = MARKS[network];
  if (mark) {
    return (
      <svg viewBox="0 0 24 24" className="h-3.5 w-auto shrink-0" focusable="false" role="img" aria-label={mark.label}>
        <path d={mark.icon.path} fill={`#${mark.icon.hex}`} />
      </svg>
    );
  }
  if (network === 'rupay') {
    return <img src={RUPAY_LOGO} alt="RuPay" className="h-3.5 w-auto shrink-0" />;
  }
  if (network === 'amex') {
    return <img src={AMEX_LOGO} alt="American Express" className="h-4 w-auto shrink-0" />;
  }
  const text = TEXT[network];
  return text ? <span className="shrink-0 rounded border border-gray-300 px-1 text-[11px] font-semibold leading-4 text-gray-900">{text}</span> : null;
}
