/**
 * Reporting logic. Pure functions with no UI or network dependencies, so they
 * can be tested directly. Dates are yyyy-MM-dd strings (local calendar days).
 * Transfers are never counted as income or expense. Subcategories roll up
 * into their top-level category.
 */
import type { Account, Category, PaymentMethod, Transaction } from "./types";

export type PeriodPreset = "this-month" | "last-month" | "this-year" | "last-12-months" | "custom";

export interface Period {
  from: string; // inclusive, yyyy-MM-dd
  to: string; // inclusive, yyyy-MM-dd
}

const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const ym = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** Resolve a preset to a period. `custom` returns null: the caller supplies dates. */
export function periodFor(preset: PeriodPreset, today: Date): Period | null {
  const y = today.getFullYear();
  const m = today.getMonth();
  switch (preset) {
    case "this-month":
      return { from: ymd(new Date(y, m, 1)), to: ymd(new Date(y, m + 1, 0)) };
    case "last-month":
      return { from: ymd(new Date(y, m - 1, 1)), to: ymd(new Date(y, m, 0)) };
    case "this-year":
      return { from: ymd(new Date(y, 0, 1)), to: ymd(new Date(y, 11, 31)) };
    case "last-12-months":
      return { from: ymd(new Date(y, m - 11, 1)), to: ymd(new Date(y, m + 1, 0)) };
    case "custom":
      return null;
  }
}

/** Every yyyy-MM month touched by the period, oldest first. */
export function monthsIn(period: Period): string[] {
  const out: string[] = [];
  const [fy, fm] = period.from.split("-").map(Number);
  const [ty, tm] = period.to.split("-").map(Number);
  let y = fy;
  let m = fm;
  while (y < ty || (y === ty && m <= tm)) {
    out.push(`${y}-${pad(m)}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

export interface Totals {
  income: number;
  expense: number;
  net: number;
  savingsRate: number | null; // net / income, null when there is no income
  count: number;
}

export interface CategoryLine {
  id: string | null; // null = uncategorised
  name: string;
  amount: number;
  share: number; // 0..1 of the kind's total
  children: { name: string; amount: number }[];
}

export interface MethodLine {
  id: string | null;
  name: string;
  amount: number;
  count: number;
  share: number;
}

export interface MonthLine {
  month: string;
  income: number;
  expense: number;
  net: number;
}

export interface Report {
  period: Period;
  totals: Totals;
  monthly: MonthLine[];
  expenseByCategory: CategoryLine[];
  incomeByCategory: CategoryLine[];
  expenseByMethod: MethodLine[];
  transactions: Transaction[]; // in period, oldest first
}

export interface ReportInput {
  transactions: Transaction[];
  categories: Pick<Category, "id" | "name" | "kind" | "parent_id">[];
  paymentMethods: Pick<PaymentMethod, "id" | "name">[];
}

/** Transactions whose occurred_on falls in the period (inclusive). */
export function inPeriod(txs: Transaction[], period: Period): Transaction[] {
  return txs
    .filter((t) => t.occurred_on >= period.from && t.occurred_on <= period.to)
    .sort((a, b) => (a.occurred_on < b.occurred_on ? -1 : a.occurred_on > b.occurred_on ? 1 : 0));
}

function categoryLines(
  kind: "income" | "expense",
  txs: Transaction[],
  input: ReportInput,
): CategoryLine[] {
  const cats = new Map(input.categories.map((c) => [c.id, c]));
  const total = txs.filter((t) => t.type === kind).reduce((s, t) => s + t.amount, 0);
  const roots = new Map<string | null, { amount: number; children: Map<string, number> }>();

  for (const t of txs) {
    if (t.type !== kind) continue;
    const cat = t.category_id ? cats.get(t.category_id) : undefined;
    // A subcategory rolls up to its parent. Unknown categories fall back to uncategorised.
    const rootId = cat ? (cat.parent_id ?? cat.id) : null;
    const entry = roots.get(rootId) ?? { amount: 0, children: new Map<string, number>() };
    entry.amount += t.amount;
    if (cat && cat.parent_id) entry.children.set(cat.id, (entry.children.get(cat.id) ?? 0) + t.amount);
    roots.set(rootId, entry);
  }

  return [...roots.entries()]
    .map(([id, v]): CategoryLine => ({
      id,
      name: id === null ? "Uncategorised" : (cats.get(id)?.name ?? "Category"),
      amount: v.amount,
      share: total > 0 ? v.amount / total : 0,
      children: [...v.children.entries()]
        .map(([cid, amount]) => ({ name: cats.get(cid)?.name ?? "Subcategory", amount }))
        .sort((a, b) => b.amount - a.amount),
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function buildReport(input: ReportInput, period: Period): Report {
  const txs = inPeriod(input.transactions, period);
  const income = txs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const net = income - expense;

  const monthly = monthsIn(period).map((month) => {
    let mi = 0;
    let me = 0;
    for (const t of txs) {
      if (!t.occurred_on.startsWith(month)) continue;
      if (t.type === "income") mi += t.amount;
      else if (t.type === "expense") me += t.amount;
    }
    return { month, income: mi, expense: me, net: mi - me };
  });

  const methods = new Map(input.paymentMethods.map((p) => [p.id, p.name]));
  const byMethod = new Map<string | null, { amount: number; count: number }>();
  for (const t of txs) {
    if (t.type !== "expense") continue;
    const key = t.payment_method_id && methods.has(t.payment_method_id) ? t.payment_method_id : null;
    const e = byMethod.get(key) ?? { amount: 0, count: 0 };
    e.amount += t.amount;
    e.count += 1;
    byMethod.set(key, e);
  }
  const expenseByMethod: MethodLine[] = [...byMethod.entries()]
    .map(([id, v]) => ({
      id,
      name: id === null ? "Not recorded" : (methods.get(id) ?? "Method"),
      amount: v.amount,
      count: v.count,
      share: expense > 0 ? v.amount / expense : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    period,
    totals: {
      income,
      expense,
      net,
      savingsRate: income > 0 ? net / income : null,
      count: txs.length,
    },
    monthly,
    expenseByCategory: categoryLines("expense", txs, input),
    incomeByCategory: categoryLines("income", txs, input),
    expenseByMethod,
    transactions: txs,
  };
}

/** RFC 4180 CSV of the period's transactions, with readable names instead of ids. */
export function reportCsv(
  report: Report,
  input: ReportInput & { accounts: Pick<Account, "id" | "name">[] },
): string {
  const cats = new Map(input.categories.map((c) => [c.id, c]));
  const accounts = new Map(input.accounts.map((a) => [a.id, a.name]));
  const methods = new Map(input.paymentMethods.map((p) => [p.id, p.name]));
  const esc = (v: string | number) => {
    const s = String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ["Date", "Type", "Amount (INR)", "Account", "To account", "Category", "Subcategory", "Payment method", "Note"];
  const rows = report.transactions.map((t) => {
    const cat = t.category_id ? cats.get(t.category_id) : undefined;
    const parent = cat?.parent_id ? cats.get(cat.parent_id) : undefined;
    return [
      t.occurred_on,
      t.type,
      t.amount.toFixed(2),
      accounts.get(t.account_id) ?? "",
      t.to_account_id ? (accounts.get(t.to_account_id) ?? "") : "",
      parent ? parent.name : (cat?.name ?? ""),
      parent ? cat!.name : "",
      t.payment_method_id ? (methods.get(t.payment_method_id) ?? "") : "",
      t.note ?? "",
    ];
  });
  return [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n") + "\r\n";
}
