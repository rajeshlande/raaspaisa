import type { Account, Investment, InvestmentKind } from '../hooks/data';
import { balanceDelta, isOffset, type BalanceRow } from './finance';

export const INVESTMENT_KINDS: { value: InvestmentKind; label: string; group: InvestmentGroup }[] = [
  { value: 'stock', label: 'Stock', group: 'market' },
  { value: 'etf', label: 'ETF', group: 'market' },
  { value: 'reit', label: 'REIT', group: 'market' },
  { value: 'invit', label: 'InvIT', group: 'market' },
  { value: 'mutual_fund', label: 'Mutual fund', group: 'market' },
  { value: 'sip', label: 'SIP in mutual fund', group: 'market' },
  { value: 'elss', label: 'ELSS (tax saver)', group: 'market' },
  { value: 'bond', label: 'Bond (government or corporate)', group: 'fixed' },
  { value: 'fd', label: 'Fixed deposit (FD)', group: 'fixed' },
  { value: 'rd', label: 'Recurring deposit (RD)', group: 'fixed' },
  { value: 'corporate_deposit', label: 'Corporate deposit', group: 'fixed' },
  { value: 'ppf', label: 'Public Provident Fund (PPF)', group: 'government' },
  { value: 'nps', label: 'National Pension System (NPS)', group: 'government' },
  { value: 'frsb', label: 'Floating Rate Savings Bond (FRSB)', group: 'government' },
  { value: 'scss', label: 'Senior Citizen Savings Scheme (SCSS)', group: 'government' },
  { value: 'pomis', label: 'Post Office Monthly Income Scheme', group: 'government' },
  { value: 'gold', label: 'Gold (physical or gold ETF)', group: 'gold' },
  { value: 'sgb', label: 'Sovereign Gold Bond (SGB)', group: 'gold' },
  { value: 'other', label: 'Other', group: 'other' },
];

export type InvestmentGroup = 'market' | 'fixed' | 'government' | 'gold' | 'other';

export const GROUP_LABELS: Record<InvestmentGroup, string> = {
  market: 'Market-linked',
  fixed: 'Fixed income',
  government: 'Government schemes',
  gold: 'Gold',
  other: 'Other',
};

export function kindLabel(kind: InvestmentKind): string {
  return INVESTMENT_KINDS.find((k) => k.value === kind)?.label ?? 'Other';
}

export function groupOf(kind: InvestmentKind): InvestmentGroup {
  return INVESTMENT_KINDS.find((k) => k.value === kind)?.group ?? 'other';
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Current value if one was entered, otherwise what was invested. */
export function valueOf(i: Pick<Investment, 'current_value' | 'invested'>): number {
  return Number(i.current_value ?? i.invested);
}

/** Gain as a percentage of the amount invested, or null when nothing was invested. */
export function gainPct(i: Pick<Investment, 'current_value' | 'invested'>): number | null {
  const invested = Number(i.invested);
  if (!(invested > 0)) return null;
  return ((valueOf(i) - invested) / invested) * 100;
}

function utc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Whole days from `from` to `to`. Negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

export const EMERGENCY_MONTHS = [3, 6, 12] as const;
export type EmergencyMonths = (typeof EMERGENCY_MONTHS)[number];

/** Account kinds counted towards the emergency fund: money you can reach quickly. */
export const LIQUID_KINDS: Account['kind'][] = ['bank', 'cash', 'wallet'];

/** Current balance of each account: opening balance plus every transaction. Same rule as the Accounts screen. */
export function balancesById(accounts: Account[], totals: BalanceRow[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const a of accounts) map.set(a.id, Number(a.opening_balance));
  for (const r of totals) {
    for (const id of [r.account_id, r.to_account_id]) {
      if (!id || !map.has(id)) continue;
      map.set(id, (map.get(id) ?? 0) + balanceDelta(r, id));
    }
  }
  return map;
}

export interface EmergencyFund {
  liquid: number;          // bank, cash and wallet balances today
  monthlyExpense: number;  // average of the last 3 full months, after refunds and cashback
  target: number;          // monthlyExpense × months
  progress: number;        // 0 to 1
  gap: number;             // how much more is needed to reach the target
  hasData: boolean;        // false when there are no expenses to measure against
}

/** Expenses for the 3 full calendar months before `today`, net of linked refunds, divided by 3. */
export function averageMonthlyExpense(
  txs: { kind: string; amount: number | string; occurred_on: string; refund_of_id?: string | null }[],
  today: string,
): number {
  const [y, m] = today.split('-').map(Number);
  const firstMonth = new Date(Date.UTC(y, m - 1 - 3, 1));
  const from = firstMonth.toISOString().slice(0, 10);
  const to = new Date(Date.UTC(y, m - 1, 0)).toISOString().slice(0, 10); // last day of the previous month
  let expense = 0;
  let offsets = 0;
  for (const t of txs) {
    if (t.occurred_on < from || t.occurred_on > to) continue;
    if (t.kind === 'expense') expense += Number(t.amount);
    else if (isOffset(t as Parameters<typeof isOffset>[0])) offsets += Number(t.amount);
  }
  return round2((expense - offsets) / 3);
}

export function emergencyFund(liquid: number, monthlyExpense: number, months: EmergencyMonths): EmergencyFund {
  const target = round2(monthlyExpense * months);
  const hasData = monthlyExpense > 0;
  return {
    liquid: round2(liquid),
    monthlyExpense,
    target,
    progress: hasData ? Math.min(1, Math.max(0, liquid / target)) : 0,
    gap: hasData ? round2(Math.max(0, target - liquid)) : 0,
    hasData,
  };
}
