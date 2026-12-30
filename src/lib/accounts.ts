export const ACCOUNT_TYPES = [
  { value: 'savings', label: 'Savings' },
  { value: 'current', label: 'Current' },
  { value: 'salary', label: 'Salary' },
  { value: 'nre', label: 'NRE' },
  { value: 'nro', label: 'NRO' },
  { value: 'other', label: 'Other' },
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number]['value'];

export function accountTypeLabel(value: string | null | undefined): string | null {
  return ACCOUNT_TYPES.find((t) => t.value === value)?.label ?? null;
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
