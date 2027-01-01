import type { Account, Category, Contact, Investment, Loan, LoanPayment, Transaction, TxSummaryRow } from '../hooks/data';
import { accountLabel, accountTypeLabel } from './accounts';
import { balanceDelta, isOffset } from './finance';
import { GROUP_LABELS, gainPct, groupOf, kindLabel, round2, valueOf, type InvestmentGroup } from './investments';
import { loanState } from './lending';

// ---- Shared types ----------------------------------------------------------------------------

export type ColKind = 'text' | 'money' | 'pct' | 'num';
export type Cell = string | number;

export interface ReportTable {
  name: string;
  headers: string[];
  kinds: ColKind[];
  rows: Cell[][];
  /** True when the last row is a total and should be shown in bold. */
  totalRow?: boolean;
}

export interface Kpi { label: string; value: number; kind: 'money' | 'pct' | 'num' }

/** Everything an export needs for the view on screen. */
export interface ReportDoc {
  title: string;
  subtitle: string;
  kpis: Kpi[];
  tables: ReportTable[];
}

export const ALL_ACCOUNTS = 'all';

// ---- Dates -----------------------------------------------------------------------------------

const pad = (n: number) => String(n).padStart(2, '0');

export function monthKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}

export function monthBounds(key: string): { from: string; to: string } {
  const [y, m] = key.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return { from: `${key}-01`, to: `${key}-${pad(last)}` };
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function dayLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** The month picker offers the last 12 months, newest first. */
export function pickerMonths(nowKey: string): string[] {
  return Array.from({ length: 12 }, (_, i) => shiftMonth(nowKey, -i));
}

/**
 * Transactions are fetched from 16 months before the current month. That covers the 12 months in the
 * picker plus the 6-month comparison that ends at the oldest picker month.
 */
export function fetchFrom(nowKey: string): string {
  return `${shiftMonth(nowKey, -16)}-01`;
}

// ---- Flows -----------------------------------------------------------------------------------

export function matchesAccount(t: { account_id: string; to_account_id?: string | null }, accountId: string): boolean {
  return accountId === ALL_ACCOUNTS || t.account_id === accountId || t.to_account_id === accountId;
}

export interface Flow { income: number; expense: number; transfer: number; net: number }

/**
 * Money in and out for a set of transactions. Refunds and cashback lower expense rather than adding
 * to income. Transfers are shown on their own, and net cash flow also takes them away, as the
 * Reports reference does.
 */
export function flowOf(txs: Transaction[], accountId: string): Flow {
  let income = 0;
  let expense = 0;
  let transfer = 0;
  for (const t of txs) {
    if (!matchesAccount(t, accountId)) continue;
    const amount = Number(t.amount);
    if (t.kind === 'transfer') transfer += amount;
    else if (isOffset(t)) expense -= amount;
    else if (t.kind === 'income') income += amount;
    else expense += amount;
  }
  return { income: round2(income), expense: round2(expense), transfer: round2(transfer), net: round2(income - expense - transfer) };
}

function inMonth(t: Transaction, key: string): boolean {
  return t.occurred_on.startsWith(key);
}

// ---- Category breakdowns (Spending and Income) -----------------------------------------------

export interface BreakdownRow { name: string; amount: number; share: number }

/**
 * Totals by category. `by: 'main'` adds each subcategory into its main category; `by: 'sub'` keeps each
 * category as it is stored, with subcategories on their own rows.
 */
export function categoryBreakdown(
  txs: Transaction[],
  kind: 'expense' | 'income',
  month: string,
  accountId: string,
  categories: Category[],
  by: 'main' | 'sub' = 'sub',
): { rows: BreakdownRow[]; total: number; count: number } {
  const byId = new Map(txs.map((t) => [t.id, t]));
  const sums = new Map<string, number>();
  let count = 0;
  const keyOf = (categoryId: string | null | undefined): string => {
    if (!categoryId) return 'none';
    if (by === 'sub') return categoryId;
    const c = categories.find((x) => x.id === categoryId);
    return c?.parent_id ?? categoryId;
  };
  const add = (key: string, amount: number) => sums.set(key, (sums.get(key) ?? 0) + amount);

  for (const t of txs) {
    if (!inMonth(t, month) || !matchesAccount(t, accountId)) continue;
    if (kind === 'expense') {
      if (t.kind === 'expense') {
        add(keyOf(t.category_id), Number(t.amount));
        count++;
      } else if (isOffset(t)) {
        // A refund lowers spending in the category of the purchase it refunds.
        const original = byId.get(t.refund_of_id as string);
        add(keyOf(original?.category_id), -Number(t.amount));
      }
    } else if (t.kind === 'income' && !isOffset(t)) {
      add(keyOf(t.category_id), Number(t.amount));
      count++;
    }
  }

  const positive = [...sums.entries()].filter(([, amount]) => amount > 0);
  const total = round2(positive.reduce((s, [, amount]) => s + amount, 0));
  const rows = positive
    .map(([id, amount]) => ({
      name: id === 'none' ? 'Uncategorised' : categories.find((c) => c.id === id)?.name ?? 'Other',
      amount: round2(amount),
      share: total ? amount / total : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
  return { rows, total, count };
}

// ---- Monthly comparison ----------------------------------------------------------------------

export interface MonthRow extends Flow { key: string; label: string }

export function monthlyRows(txs: Transaction[], endKey: string, accountId: string): MonthRow[] {
  const keys = Array.from({ length: 6 }, (_, i) => shiftMonth(endKey, i - 5));
  return keys.map((key) => ({ key, label: monthLabel(key), ...flowOf(txs.filter((t) => inMonth(t, key)), accountId) }));
}

// ---- Cash flow -------------------------------------------------------------------------------

export interface DayRow extends Flow { date: string; label: string; cumulative: number }

/** One row per day from the first of the month up to the last day, or today for the current month. */
export function dailyRows(txs: Transaction[], month: string, accountId: string, today: string): DayRow[] {
  const { from, to } = monthBounds(month);
  const end = today.startsWith(month) ? today : to;
  const byDay = new Map<string, Transaction[]>();
  for (const t of txs) {
    if (!inMonth(t, month)) continue;
    const list = byDay.get(t.occurred_on) ?? [];
    list.push(t);
    byDay.set(t.occurred_on, list);
  }
  const rows: DayRow[] = [];
  let cumulative = 0;
  const cursor = new Date(`${from}T00:00:00`);
  for (;;) {
    const date = `${cursor.getFullYear()}-${pad(cursor.getMonth() + 1)}-${pad(cursor.getDate())}`;
    if (date > end) break;
    const flow = flowOf(byDay.get(date) ?? [], accountId);
    cumulative = round2(cumulative + flow.net);
    rows.push({ date, label: dayLabel(date), ...flow, cumulative });
    cursor.setDate(cursor.getDate() + 1);
  }
  return rows;
}

// ---- Investments -----------------------------------------------------------------------------

export function investmentsDoc(list: Investment[], today: string): { doc: ReportDoc; groups: { label: string; value: number; share: number }[] } {
  const active = list.filter((i) => i.status === 'active');
  const invested = round2(active.reduce((s, i) => s + Number(i.invested), 0));
  const value = round2(active.reduce((s, i) => s + valueOf(i), 0));
  const gain = round2(value - invested);

  const groupOrder = Object.keys(GROUP_LABELS) as InvestmentGroup[];
  const groups = groupOrder
    .map((g) => {
      const v = round2(active.filter((i) => groupOf(i.kind) === g).reduce((s, i) => s + valueOf(i), 0));
      return { label: GROUP_LABELS[g], value: v, share: value ? v / value : 0 };
    })
    .filter((g) => g.value > 0);

  const holdings: Cell[][] = active
    .slice()
    .sort((a, b) => valueOf(b) - valueOf(a))
    .map((i) => {
      const pct = gainPct(i);
      return [i.name, kindLabel(i.kind), GROUP_LABELS[groupOf(i.kind)], round2(Number(i.invested)), round2(valueOf(i)), pct === null ? '—' : pct];
    });

  return {
    groups,
    doc: {
      title: 'Investments',
      subtitle: `Active holdings · as of ${dayLabel(today)} · matured and sold holdings are left out`,
      kpis: [
        { label: 'Invested', value: invested, kind: 'money' },
        { label: 'Current value', value, kind: 'money' },
        { label: 'Gain / loss', value: gain, kind: 'money' },
        { label: 'Gain %', value: invested ? gain / invested : 0, kind: 'pct' },
      ],
      tables: [
        {
          name: 'Holdings',
          headers: ['Name', 'Type', 'Group', 'Invested', 'Current value', 'Gain %'],
          kinds: ['text', 'text', 'text', 'money', 'money', 'pct'],
          rows: holdings,
        },
        {
          name: 'Allocation',
          headers: ['Group', 'Value', 'Share'],
          kinds: ['text', 'money', 'pct'],
          rows: groups.map((g) => [g.label, g.value, g.share]),
        },
      ],
    },
  };
}

// ---- Lending / Borrowing ---------------------------------------------------------------------

export type LoanStatus = 'Overdue' | 'Open' | 'Settled';

export interface LoanRowView {
  id: string;
  name: string;
  direction: 'lent' | 'borrowed';
  principal: number;
  repaid: number;
  left: number;
  dueOn: string | null;
  status: LoanStatus;
}

export function loanRows(loans: Loan[], payments: LoanPayment[], contacts: Contact[], today: string): LoanRowView[] {
  return loans.map((l) => {
    const st = loanState(l, payments);
    const status: LoanStatus = st.settled ? 'Settled' : l.due_on && l.due_on < today && st.left > 0 ? 'Overdue' : 'Open';
    return {
      id: l.id,
      name: contacts.find((c) => c.id === l.contact_id)?.name ?? 'Contact',
      direction: l.direction,
      principal: Number(l.principal),
      repaid: st.repaid,
      left: st.left,
      dueOn: l.due_on,
      status,
    };
  });
}

export function lendingDoc(rows: LoanRowView[], today: string): ReportDoc {
  const open = rows.filter((r) => r.status !== 'Settled');
  const owedToYou = round2(open.filter((r) => r.direction === 'lent').reduce((s, r) => s + r.left, 0));
  const youOwe = round2(open.filter((r) => r.direction === 'borrowed').reduce((s, r) => s + r.left, 0));
  return {
    title: 'Lending / Borrowing',
    subtitle: `All loans · as of ${dayLabel(today)}`,
    kpis: [
      { label: 'Owed to you', value: owedToYou, kind: 'money' },
      { label: 'You owe', value: youOwe, kind: 'money' },
      { label: 'Net', value: round2(owedToYou - youOwe), kind: 'money' },
      { label: 'Overdue loans', value: rows.filter((r) => r.status === 'Overdue').length, kind: 'num' },
    ],
    tables: [
      {
        name: 'Loans',
        headers: ['Contact', 'Direction', 'Principal', 'Repaid', 'Still owed', 'Due', 'Status'],
        kinds: ['text', 'text', 'money', 'money', 'money', 'text', 'text'],
        rows: rows.map((r) => [
          r.name,
          r.direction === 'lent' ? 'Owed to you' : 'You owe',
          r.principal,
          r.repaid,
          r.left,
          r.dueOn ? dayLabel(r.dueOn) : '—',
          r.status,
        ]),
      },
    ],
  };
}

// ---- Accounts --------------------------------------------------------------------------------

/** Order in which accounts are grouped, on screen and in exports. */
export const ACCOUNT_KIND_ORDER: Account['kind'][] = ['bank', 'cash', 'wallet', 'credit_card', 'investment', 'other'];

export interface AccountRowView { id: string; label: string; kindName: string; bank: string; digits: string; balance: number; kind: Account['kind'] }

export function accountRows(accounts: Account[], totals: TxSummaryRow[], accountId: string): AccountRowView[] {
  const rank = (k: Account['kind']) => ACCOUNT_KIND_ORDER.indexOf(k);
  return accounts
    .filter((a) => accountId === ALL_ACCOUNTS || a.id === accountId)
    .map((a) => {
      const movement = totals.reduce((s, r) => s + balanceDelta(r, a.id), 0);
      const kindName = [kindLabel2(a.kind), accountTypeLabel(a.account_type)].filter(Boolean).join(' · ');
      return {
        id: a.id,
        label: accountLabel(a),
        kindName,
        bank: a.bank ?? '—',
        digits: a.last_digits ? `•••• ${a.last_digits}` : '—',
        balance: round2(Number(a.opening_balance) + movement),
        kind: a.kind,
      };
    })
    .sort((x, y) => rank(x.kind) - rank(y.kind));
}

function kindLabel2(kind: Account['kind']): string {
  const map: Record<Account['kind'], string> = { bank: 'Bank', cash: 'Cash', wallet: 'Wallet / UPI', credit_card: 'Credit card', investment: 'Investment', other: 'Other' };
  return map[kind];
}

export function accountsDoc(rows: AccountRowView[], today: string): ReportDoc {
  const liquid = round2(rows.filter((r) => r.kind === 'bank' || r.kind === 'cash' || r.kind === 'wallet').reduce((s, r) => s + r.balance, 0));
  const cardsOwed = round2(rows.filter((r) => r.kind === 'credit_card' && r.balance < 0).reduce((s, r) => s - r.balance, 0));
  const net = round2(rows.reduce((s, r) => s + r.balance, 0));
  return {
    title: 'Accounts',
    subtitle: `Balances as of ${dayLabel(today)}`,
    kpis: [
      { label: 'Bank, cash and wallets', value: liquid, kind: 'money' },
      { label: 'Card balances owed', value: cardsOwed, kind: 'money' },
      { label: 'Net balance', value: net, kind: 'money' },
      { label: 'Accounts', value: rows.length, kind: 'num' },
    ],
    tables: [
      {
        name: 'Accounts',
        headers: ['Account', 'Type', 'Bank', 'Last digits', 'Balance'],
        kinds: ['text', 'text', 'text', 'text', 'money'],
        rows: rows.map((r) => [r.label, r.kindName, r.bank, r.digits, r.balance]),
      },
    ],
  };
}

// ---- Transaction-based documents (Spending, Income, Monthly, Cash flow) ----------------------

export function spendingDoc(bd: ReturnType<typeof categoryBreakdown>, title: string, month: string, accountName: string): ReportDoc {
  return {
    title,
    subtitle: `${monthLabel(month)} · ${accountName}`,
    kpis: [
      { label: title === 'Income' ? 'Total income' : 'Total spending', value: bd.total, kind: 'money' },
      { label: title === 'Income' ? 'Income entries' : 'Expense entries', value: bd.count, kind: 'num' },
      { label: 'Categories', value: bd.rows.length, kind: 'num' },
    ],
    tables: [
      {
        name: 'By category',
        headers: ['Category', 'Share', 'Amount'],
        kinds: ['text', 'pct', 'money'],
        rows: [...bd.rows.map((r) => [r.name, r.share, r.amount] as Cell[]), ['Total', 1, bd.total]],
        totalRow: true,
      },
    ],
  };
}

export function monthlyDoc(rows: MonthRow[], accountName: string): ReportDoc {
  const sum = (k: keyof Flow) => round2(rows.reduce((s, r) => s + r[k], 0));
  return {
    title: 'Monthly comparison',
    subtitle: `${rows[0]?.label ?? ''} to ${rows[rows.length - 1]?.label ?? ''} · ${accountName}`,
    kpis: [
      { label: 'Income', value: sum('income'), kind: 'money' },
      { label: 'Expenses', value: sum('expense'), kind: 'money' },
      { label: 'Transfers', value: sum('transfer'), kind: 'money' },
      { label: 'Net cash flow', value: sum('net'), kind: 'money' },
    ],
    tables: [
      {
        name: 'Months',
        headers: ['Month', 'Income', 'Expenses', 'Transfers', 'Net cash flow'],
        kinds: ['text', 'money', 'money', 'money', 'money'],
        rows: [...rows].reverse().map((r) => [r.label, r.income, r.expense, r.transfer, r.net]),
      },
    ],
  };
}

export function cashFlowDoc(days: DayRow[], flow: Flow, month: string, accountName: string): ReportDoc {
  return {
    title: 'Cash flow',
    subtitle: `${monthLabel(month)} · ${accountName}`,
    kpis: [
      { label: 'Income', value: flow.income, kind: 'money' },
      { label: 'Expenses', value: flow.expense, kind: 'money' },
      { label: 'Transfers', value: flow.transfer, kind: 'money' },
      { label: 'Net cash flow', value: flow.net, kind: 'money' },
    ],
    tables: [
      {
        name: 'Daily',
        headers: ['Date', 'Income', 'Expenses', 'Transfers', 'Net cash flow'],
        kinds: ['text', 'money', 'money', 'money', 'money'],
        rows: [...days].reverse().map((d) => [d.label, d.income, d.expense, d.transfer, d.net]),
      },
    ],
  };
}
