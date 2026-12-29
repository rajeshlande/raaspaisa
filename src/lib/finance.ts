/**
 * Pure finance rules. No I/O — everything is derived from accounts,
 * transactions, loans, and loan payments so the numbers stay auditable.
 */
import { differenceInCalendarDays, parseISO, startOfDay } from "date-fns";
import {
  ASSET_TYPES,
  LIABILITY_TYPES,
  type Account,
  type Loan,
  type LoanPayment,
  type Transaction,
} from "./types";

export const isLiability = (a: Pick<Account, "type">) => LIABILITY_TYPES.includes(a.type);
export const isAsset = (a: Pick<Account, "type">) => ASSET_TYPES.includes(a.type);

/**
 * Signed effect of one transaction on one account's *holding*:
 * income into it (+), expense out of it (−), transfer out (−), transfer in (+).
 */
export function holdingDelta(tx: Transaction, accountId: string): number {
  let d = 0;
  if (tx.account_id === accountId) d += tx.type === "income" ? tx.amount : -tx.amount;
  if (tx.type === "transfer" && tx.to_account_id === accountId) d += tx.amount;
  return d;
}

/**
 * Current balance. Assets: opening + holdings. Liabilities (credit cards,
 * other): the amount OWED = opening − holdings, so card spends raise what
 * is owed and payments (transfers into the card) lower it.
 */
export function accountBalance(account: Account, txs: Transaction[]): number {
  let sum = 0;
  for (const tx of txs) sum += holdingDelta(tx, account.id);
  return isLiability(account) ? account.opening_balance - sum : account.opening_balance + sum;
}

export interface NetworthSummary {
  assets: number;
  liabilities: number;
  networth: number;
}

export function networth(accounts: Account[], txs: Transaction[]): NetworthSummary {
  let assets = 0;
  let liabilities = 0;
  for (const a of accounts) {
    const bal = accountBalance(a, txs);
    if (isLiability(a)) liabilities += bal;
    else assets += bal;
  }
  return { assets, liabilities, networth: assets - liabilities };
}

/** Income/expense totals for the given yyyy-MM month. Transfers are excluded. */
export function monthTotals(txs: Transaction[], month: string) {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (!t.occurred_on.startsWith(month)) continue;
    if (t.type === "income") income += t.amount;
    else if (t.type === "expense") expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

/** Last-N-month income/expense series for trend charts (oldest first). */
export function monthlySeries(txs: Transaction[], months: string[]) {
  return months.map((m) => ({ month: m, ...monthTotals(txs, m) }));
}

/* ---------------------------- credit cards ----------------------------- */

function dateInMonth(year: number, monthIndex: number, day: number): Date {
  const last = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(day, last));
}

/** Next date on/after `from` whose day-of-month is `day`. */
export function nextOccurrence(day: number, from: Date): Date {
  const today = startOfDay(from);
  let d = dateInMonth(today.getFullYear(), today.getMonth(), day);
  if (d < today) d = dateInMonth(today.getFullYear(), today.getMonth() + 1, day);
  return d;
}

/** Most recent date on/before `from` whose day-of-month is `day`. */
export function previousOccurrence(day: number, from: Date): Date {
  const today = startOfDay(from);
  let d = dateInMonth(today.getFullYear(), today.getMonth(), day);
  if (d > today) d = dateInMonth(today.getFullYear(), today.getMonth() - 1, day);
  return d;
}

export interface CardStatus {
  owed: number;
  limit: number;
  utilization: number | null; // 0..n, null when no limit set
  available: number;
  nextDue: Date | null;
  lastDue: Date | null;
  lastPayment: string | null;
  overdue: boolean;
  daysToDue: number | null;
}

/**
 * Overdue rule (v1 simplification): the most recent due date is before today
 * and no payment (transfer into the card) has been recorded on/after it,
 * while an amount is still owed.
 */
export function cardStatus(account: Account, txs: Transaction[], today: Date): CardStatus {
  const owed = accountBalance(account, txs);
  const limit = account.credit_limit ?? 0;
  const lastPayment =
    txs
      .filter((t) => t.type === "transfer" && t.to_account_id === account.id)
      .map((t) => t.occurred_on)
      .sort()
      .at(-1) ?? null;

  const nextDue = account.due_day ? nextOccurrence(account.due_day, today) : null;
  const lastDue = account.due_day ? previousOccurrence(account.due_day, today) : null;
  const overdue =
    owed > 0 &&
    lastDue !== null &&
    lastDue < startOfDay(today) &&
    (lastPayment === null || parseISO(lastPayment) < lastDue);

  return {
    owed,
    limit,
    utilization: limit > 0 ? owed / limit : null,
    available: limit - owed,
    nextDue,
    lastDue,
    lastPayment,
    overdue,
    daysToDue: nextDue ? differenceInCalendarDays(nextDue, startOfDay(today)) : null,
  };
}

/* ------------------------------ lending -------------------------------- */

export interface LoanStatus {
  accruedInterest: number;
  repaid: number;
  outstanding: number;
  overdue: boolean;
  daysOverdue: number;
}

/**
 * Outstanding = principal + simple interest to `asOf` − repayments.
 * Simple interest: principal × rate% × days/365 (no compounding in v1).
 */
export function loanStatus(loan: Loan, payments: LoanPayment[], asOf: Date): LoanStatus {
  const repaid = payments.reduce((s, p) => s + p.amount, 0);
  if (loan.status === "settled") {
    return { accruedInterest: 0, repaid, outstanding: 0, overdue: false, daysOverdue: 0 };
  }
  const today = startOfDay(asOf);
  const days = Math.max(0, differenceInCalendarDays(today, parseISO(loan.start_date)));
  const accruedInterest =
    loan.interest_rate > 0
      ? Math.round(((loan.principal * loan.interest_rate) / 100) * (days / 365) * 100) / 100
      : 0;
  const outstanding = Math.max(0, loan.principal + accruedInterest - repaid);
  const due = loan.due_date ? parseISO(loan.due_date) : null;
  const daysOverdue = due && due < today ? differenceInCalendarDays(today, due) : 0;
  return {
    accruedInterest,
    repaid,
    outstanding,
    overdue: outstanding > 0 && daysOverdue > 0,
    daysOverdue,
  };
}

/* ------------------------------- budgets ------------------------------- */

/**
 * Returns a function giving expense spend for a category in a yyyy-MM month.
 * A category's spend includes its direct subcategories (one level deep).
 */
export function spendByCategoryTree(
  categories: { id: string; parent_id: string | null }[],
  txs: Transaction[],
  month: string,
): (categoryId: string) => number {
  const children = new Map<string, string[]>();
  for (const c of categories) {
    if (c.parent_id) children.set(c.parent_id, [...(children.get(c.parent_id) ?? []), c.id]);
  }
  const byCat = new Map<string, number>();
  for (const t of txs) {
    if (t.type !== "expense" || !t.category_id || !t.occurred_on.startsWith(month)) continue;
    byCat.set(t.category_id, (byCat.get(t.category_id) ?? 0) + t.amount);
  }
  return (categoryId: string) =>
    [categoryId, ...(children.get(categoryId) ?? [])].reduce((sum, id) => sum + (byCat.get(id) ?? 0), 0);
}
