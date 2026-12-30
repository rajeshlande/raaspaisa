import type { TxKind } from '../hooks/data';

/** A transaction row as it affects account balances. */
export interface BalanceRow {
  account_id: string;
  to_account_id?: string | null;
  kind: TxKind | 'transfer';
  amount: number;
}

/**
 * How one transaction changes one account's balance.
 * Income adds, expense subtracts, and a transfer subtracts from the source and adds to the destination.
 */
export function balanceDelta(row: BalanceRow, accountId: string): number {
  const amount = Number(row.amount);
  if (row.kind === 'transfer') {
    if (row.account_id === accountId) return -amount;
    if (row.to_account_id === accountId) return amount;
    return 0;
  }
  if (row.account_id !== accountId) return 0;
  return row.kind === 'income' ? amount : -amount;
}

/**
 * A credit that reduces the cost of a purchase (refund, cashback, reward redemption).
 * It is money in, but not income: it lowers the spending total of the purchase it points to.
 */
export function isOffset(row: { kind: string; refund_of_id?: string | null }): boolean {
  return row.kind === 'income' && !!row.refund_of_id;
}
