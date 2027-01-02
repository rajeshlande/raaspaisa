import { balanceDelta, type BalanceRow } from './finance';
import { dueDates } from './cards';

// Account statement rules: one list of lines for a period, with an opening balance, money in and out, and a closing balance.

export interface StatementTx extends BalanceRow {
  id: string;
  category_id: string | null;
  occurred_on: string;
  note: string | null;
  kind: BalanceRow['kind'];
}

export interface StatementLine {
  date: string;
  description: string;
  money_in: number;
  money_out: number;
  balance: number;
}

export interface Statement {
  opening: number;
  moneyIn: number;
  moneyOut: number;
  closing: number;
  lines: StatementLine[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/** A calendar month as a first and last day. monthValue is "YYYY-MM". */
export function monthRange(monthValue: string): { from: string; to: string } {
  const [y, m] = monthValue.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return { from: `${y}-${mm}-01`, to: `${y}-${mm}-${String(last).padStart(2, '0')}` };
}

/**
 * The billing cycle of a card, as first and last day.
 * "last" is the cycle that ended on the last statement date. "current" runs from that statement to today.
 */
export function cardCycle(billingDay: number, today: string, which: 'last' | 'current'): { from: string; to: string } | null {
  const { lastDue } = dueDates(billingDay, today);
  if (!lastDue) return null;
  if (which === 'current') return { from: addDays(lastDue, 1), to: today };
  // The statement before lastDue is the last statement on or before the day before it.
  const prev = dueDates(billingDay, addDays(lastDue, -1)).lastDue;
  return { from: prev ? addDays(prev, 1) : addDays(lastDue, -31), to: lastDue };
}

/**
 * Builds the statement for one account.
 * sign is 1 for bank and wallet accounts. Cards use -1, so the balance reads as "owed" (a positive number).
 * transactions must include every row that touches the account, not only the latest 200.
 */
export function buildStatement(
  account: { id: string; opening_balance: number },
  transactions: StatementTx[],
  from: string,
  to: string,
  sign: 1 | -1,
  describe: (tx: StatementTx, accountId: string) => string,
): Statement {
  const sorted = [...transactions].sort((a, b) => (a.occurred_on === b.occurred_on ? 0 : a.occurred_on < b.occurred_on ? -1 : 1));
  let raw = Number(account.opening_balance);
  for (const t of sorted) {
    if (t.occurred_on < from) raw += balanceDelta(t, account.id);
  }
  const opening = round2(sign * raw);
  let moneyIn = 0;
  let moneyOut = 0;
  const lines: StatementLine[] = [];
  for (const t of sorted) {
    if (t.occurred_on < from || t.occurred_on > to) continue;
    const delta = balanceDelta(t, account.id);
    if (delta === 0) continue;
    raw += delta;
    const inAmt = delta > 0 ? delta : 0;
    const outAmt = delta < 0 ? -delta : 0;
    moneyIn += inAmt;
    moneyOut += outAmt;
    lines.push({
      date: t.occurred_on,
      description: describe(t, account.id),
      money_in: round2(inAmt),
      money_out: round2(outAmt),
      balance: round2(sign * raw),
    });
  }
  return {
    opening,
    moneyIn: round2(moneyIn),
    moneyOut: round2(moneyOut),
    closing: round2(sign * raw),
    lines,
  };
}

/** Card expenses dated after `after` (the last statement date). Payments and transfers are not purchases, so they are left out. */
export function unbilledSince(transactions: StatementTx[], accountId: string, after: string): number {
  const total = transactions
    .filter((t) => t.kind === 'expense' && t.account_id === accountId && t.occurred_on > after)
    .reduce((s, t) => s + Number(t.amount), 0);
  return round2(total);
}
