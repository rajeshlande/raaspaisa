import { PREF_KEYS, readPref } from '../hooks/prefs';

/** Currencies an account can use. Schema 0.28.0 has a check with the same list. */
export const CURRENCIES = [
  { code: 'INR', name: 'Indian rupee' },
  { code: 'USD', name: 'US dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'Pound sterling' },
  { code: 'AED', name: 'UAE dirham' },
  { code: 'SGD', name: 'Singapore dollar' },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]['code'];

/** How amounts are shown: with the symbol (₹) or the code (INR). */
export type CurrencyDisplay = 'symbol' | 'code';

export function isCurrencyCode(v: string | null | undefined): v is CurrencyCode {
  return CURRENCIES.some((c) => c.code === v);
}

/** The Settings default currency, kept on this device. Rupee when none is set. */
export function readDefaultCurrency(): CurrencyCode {
  const v = readPref(PREF_KEYS.defaultCurrency);
  return isCurrencyCode(v) ? v : 'INR';
}

export function readCurrencyDisplay(): CurrencyDisplay {
  return readPref(PREF_KEYS.currencyDisplay) === 'code' ? 'code' : 'symbol';
}

/** Formats an amount in a currency, e.g. ₹1,500 or INR 1,500. Whole rupees, no decimals. */
export function formatMoney(amount: number, currency: string = 'INR', display: CurrencyDisplay = readCurrencyDisplay()): string {
  const code = isCurrencyCode(currency) ? currency : 'INR';
  const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: code, currencyDisplay: display === 'code' ? 'code' : 'symbol', maximumFractionDigits: 0 });
  // Intl puts a space after the code (INR 1,500). Keep the shape the app has always shown for the rupee symbol.
  return display === 'code' ? fmt.format(amount).replace(/\u00a0/g, ' ') : fmt.format(amount);
}

/** True when an account uses the Settings default currency. Totals count only these accounts. */
export function isInDefaultCurrency(a: { currency?: string | null }): boolean {
  return (a.currency ?? 'INR') === readDefaultCurrency();
}

/** A short note for a total that leaves out accounts in other currencies, or null when none are left out. */
export function otherCurrencyNote(accounts: { currency?: string | null }[]): string | null {
  const n = accounts.filter((a) => !isInDefaultCurrency(a)).length;
  if (n === 0) return null;
  return `${n} account${n === 1 ? ' is' : 's are'} in another currency and not in these totals.`;
}
