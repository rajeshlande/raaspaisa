import { siAmericanexpress, siMastercard, siVisa, type SimpleIcon } from 'simple-icons';

export type PaymentMark = { label: string; src?: string; icon?: SimpleIcon; cash?: boolean };

// Logos from public/banks: UPI, IMPS and Digital Rupee from Wikimedia Commons (NPCI / RBI, public domain).
// Matched on keywords in the name the user typed, so "RuPay Credit Card on UPI" shows both RuPay and UPI.
const RULES: { test: RegExp; mark: PaymentMark }[] = [
  { test: /\brupay\b/i, mark: { label: 'RuPay', src: '/banks/RuPay.svg' } },
  { test: /\bupi\b/i, mark: { label: 'UPI', src: '/banks/UPI_logo.svg' } },
  { test: /\bimps\b/i, mark: { label: 'IMPS', src: '/banks/IMPS_logo.svg' } },
  { test: /digital rupee|e-?rupee|\bcbdc\b/i, mark: { label: 'Digital Rupee', src: '/banks/Digital_Rupee.svg' } },
  { test: /\bvisa\b/i, mark: { label: 'Visa', icon: siVisa } },
  { test: /master ?card/i, mark: { label: 'Mastercard', icon: siMastercard } },
  { test: /\bamex\b|american express/i, mark: { label: 'American Express', icon: siAmericanexpress } },
  { test: /\bcash\b/i, mark: { label: 'Cash', cash: true } },
];

/** Logo marks for a payment method name. Empty when nothing matches. */
export function paymentMarks(name: string): PaymentMark[] {
  const seen = new Set<string>();
  return RULES.filter((r) => r.test.test(name)).map((r) => r.mark).filter((m) => (seen.has(m.label) ? false : (seen.add(m.label), true)));
}
