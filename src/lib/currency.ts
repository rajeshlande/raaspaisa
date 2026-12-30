import { PREF_KEYS, readPref } from '../hooks/prefs';

export interface CurrencyInfo {
  code: string;
  name: string;
  /** Shown before the amount when the display style is "symbol". */
  symbol: string;
  /** Decimal places. Rupees and yen have none, as in everyday use. */
  digits: number;
}

// The common currencies. Every symbol uses glyphs in the PDF font (Hind), so exports render them.
export const CURRENCIES: CurrencyInfo[] = [
  { code: 'INR', name: 'Indian rupee', symbol: '₹', digits: 0 },
  { code: 'USD', name: 'US dollar', symbol: '$', digits: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', digits: 2 },
  { code: 'GBP', name: 'Pound sterling', symbol: '£', digits: 2 },
  { code: 'AED', name: 'UAE dirham', symbol: 'AED', digits: 2 },
  { code: 'SGD', name: 'Singapore dollar', symbol: 'S$', digits: 2 },
  { code: 'JPY', name: 'Japanese yen', symbol: '¥', digits: 0 },
  { code: 'AUD', name: 'Australian dollar', symbol: 'A$', digits: 2 },
  { code: 'CAD', name: 'Canadian dollar', symbol: 'CA$', digits: 2 },
];

export const DEFAULT_CURRENCY = 'INR';

export type CurrencyStyle = 'symbol' | 'code';

export function isCurrency(code: string | null | undefined): code is string {
  return !!code && CURRENCIES.some((c) => c.code === code);
}

export function currencyInfo(code: string | null | undefined): CurrencyInfo {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

/** The currency for summaries and for new accounts. Stored on this device. */
export function readDefaultCurrency(): string {
  const v = readPref(PREF_KEYS.defaultCurrency);
  return isCurrency(v) ? v : DEFAULT_CURRENCY;
}

export function readCurrencyStyle(): CurrencyStyle {
  return readPref(PREF_KEYS.currencyStyle) === 'code' ? 'code' : 'symbol';
}

/**
 * Formats an amount with its currency. Symbol style shows ₹1,234 or $1,234.00. Code style shows
 * INR 1,234 or USD 1,234.00. Indian grouping (1,23,456) is used for rupees.
 */
export function formatMoney(
  amount: number,
  code: string = readDefaultCurrency(),
  style: CurrencyStyle = readCurrencyStyle(),
  options: { decimals?: number } = {},
): string {
  const info = currencyInfo(code);
  const digits = options.decimals ?? info.digits;
  const number = new Intl.NumberFormat(info.code === 'INR' ? 'en-IN' : 'en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Math.abs(amount));
  const sign = amount < 0 ? '-' : '';
  if (style === 'code') return `${sign}${info.code} ${number}`;
  // Letter symbols such as AED need a space, so they do not run into the digits.
  const symbol = /[A-Za-z]$/.test(info.symbol) ? `${info.symbol} ` : info.symbol;
  return `${sign}${symbol}${number}`;
}
