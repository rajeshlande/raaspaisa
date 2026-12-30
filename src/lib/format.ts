import { formatMoney } from './currency';

/**
 * Formats an amount in the default currency. The name is kept from when the app used rupees only.
 * Use formatMoney with an account's currency for amounts that belong to one account.
 */
export function formatINR(amount: number): string {
  return formatMoney(amount);
}
