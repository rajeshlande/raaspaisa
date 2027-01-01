import { formatMoney, readDefaultCurrency } from './currency';

/** Formats an amount in the Settings default currency (rupee unless changed). Accounts use their own currency. */
export function formatINR(amount: number): string {
  return formatMoney(amount, readDefaultCurrency());
}
