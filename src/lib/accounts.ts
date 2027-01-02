/** Bank account types. */
export const ACCOUNT_TYPES = [
  { value: 'savings', label: 'Savings' },
  { value: 'current', label: 'Current' },
  { value: 'salary', label: 'Salary' },
  { value: 'nre', label: 'NRE' },
  { value: 'nro', label: 'NRO' },
  { value: 'other', label: 'Other' },
] as const;

/** Investment account types: a demat account holds shares and funds; a trading account places orders. */
export const INVESTMENT_ACCOUNT_TYPES = [
  { value: 'demat', label: 'Demat' },
  { value: 'trading', label: 'Trading' },
] as const;

/** Brokers offered as suggestions for a demat or trading account. Any other name can be typed in. */
export const BROKERS = [
  'Zerodha', 'Groww', 'Upstox', 'Angel One', 'ICICI Direct', 'HDFC Securities', 'Kotak Securities', 'Axis Direct',
  'SBI Securities', '5paisa', 'Motilal Oswal', 'Paytm Money', 'Dhan', 'Fyers', 'Sharekhan', 'Edelweiss', 'IIFL',
  'Sush Finance', 'Bajaj Broking', 'Nuvama', 'Geojit', 'Samco', 'Choice', 'Mirae Asset',
] as const;

/** Indian securities depositories. A demat account is held with one of them. */
export const DEPOSITORIES = [
  { value: 'NSDL', label: 'NSDL' },
  { value: 'CDSL', label: 'CDSL' },
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number]['value'] | (typeof INVESTMENT_ACCOUNT_TYPES)[number]['value'];

/** The account types offered for an account kind. */
export function typesFor(kind: string): readonly { value: string; label: string }[] {
  return kind === 'investment' ? INVESTMENT_ACCOUNT_TYPES : ACCOUNT_TYPES;
}

export function accountTypeLabel(value: string | null | undefined): string | null {
  return [...ACCOUNT_TYPES, ...INVESTMENT_ACCOUNT_TYPES].find((t) => t.value === value)?.label ?? null;
}

/** Up to 6 digits, digits only. Empty or invalid input gives null. */
export function cleanDigits(value: FormDataEntryValue | string | null): string | null {
  const v = String(value ?? '').trim();
  return /^[0-9]{1,6}$/.test(v) ? v : null;
}

/** Name with the last digits, so accounts from the same bank can be told apart. */
export function accountLabel(a: { name: string; last_digits?: string | null }): string {
  return a.last_digits ? `${a.name} ··${a.last_digits}` : a.name;
}
