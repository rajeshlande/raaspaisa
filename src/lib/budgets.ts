import { isOffset } from './finance';

export type BudgetPeriod = 'month' | 'year' | 'custom';

/** A budget window, both ends inclusive, as ISO dates (YYYY-MM-DD). */
export interface BudgetWindow { period: BudgetPeriod; start: string; end: string }

/** A category is "near limit" once spending reaches this share of its limit. */
export const NEAR_LIMIT = 0.9;

export type BudgetStatus = 'none' | 'ok' | 'near' | 'over';

export const STATUS_LABEL: Record<BudgetStatus, string> = {
  none: 'No limit',
  ok: 'On track',
  near: 'Near limit',
  over: 'Over',
};

export function budgetStatus(spent: number, limit: number | null | undefined): BudgetStatus {
  if (!limit || limit <= 0) return 'none';
  if (spent > limit) return 'over';
  if (spent >= limit * NEAR_LIMIT) return 'near';
  return 'ok';
}

const DAY = 86_400_000;

function utc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function iso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Whole days in an inclusive window. */
export function daysInWindow(start: string, end: string): number {
  return Math.round((utc(end) - utc(start)) / DAY) + 1;
}

export function monthWindow(month: string): BudgetWindow {
  const [y, m] = month.split('-').map(Number);
  return { period: 'month', start: `${y}-${String(m).padStart(2, '0')}-01`, end: iso(Date.UTC(y, m, 0)) };
}

export function yearWindow(year: number): BudgetWindow {
  return { period: 'year', start: `${year}-01-01`, end: `${year}-12-31` };
}

export function customWindow(start: string, end: string): BudgetWindow {
  return { period: 'custom', start, end };
}

/** How many months a window covers. A calendar month is 1, a calendar year is 12, a custom range is its length in months. */
export function monthsInWindow(w: BudgetWindow): number {
  if (w.period === 'month') return 1;
  if (w.period === 'year') return 12;
  return daysInWindow(w.start, w.end) / 30.4375;
}

/** Spend per category inside a window. Refunds and cashback lower the category they refund. */
export function spendInWindow(
  txs: { id: string; kind: string; amount: number | string; category_id: string | null; occurred_on: string; refund_of_id?: string | null }[],
  w: { start: string; end: string },
): Map<string, number> {
  const map = new Map<string, number>();
  const byId = new Map(txs.map((t) => [t.id, t]));
  for (const t of txs) {
    if (t.occurred_on < w.start || t.occurred_on > w.end) continue;
    if (t.kind === 'expense' && t.category_id) {
      map.set(t.category_id, (map.get(t.category_id) ?? 0) + Number(t.amount));
    } else if (isOffset(t as Parameters<typeof isOffset>[0])) {
      const original = byId.get(t.refund_of_id as string);
      if (!original?.category_id) continue;
      map.set(original.category_id, (map.get(original.category_id) ?? 0) - Number(t.amount));
    }
  }
  return map;
}

/** A main category's spend includes its subcategories. Each transaction still counts once in the total. */
export function rollUp(
  spent: Map<string, number>,
  categories: { id: string; parent_id: string | null }[],
): Map<string, number> {
  const out = new Map<string, number>();
  for (const c of categories) {
    const own = spent.get(c.id) ?? 0;
    const children = categories.filter((k) => k.parent_id === c.id).reduce((s, k) => s + (spent.get(k.id) ?? 0), 0);
    out.set(c.id, own + children);
  }
  return out;
}

/** The suggested limit for a window: average monthly spend over the last 3 full months, scaled to the window, rounded up to ₹100. */
export function suggestedLimit(spendLast3Months: number, w: BudgetWindow): number | null {
  const monthly = spendLast3Months / 3;
  if (!(monthly > 0)) return null;
  return Math.ceil((monthly * monthsInWindow(w)) / 100) * 100;
}

/** Last 3 full calendar months before `today`, as a window. */
export function lastThreeFullMonths(today: string): { start: string; end: string } {
  const [y, m] = today.split('-').map(Number);
  const start = iso(Date.UTC(y, m - 1 - 3, 1));
  const end = iso(Date.UTC(y, m - 1, 0));
  return { start, end };
}

/** The earliest date a screen needs transactions from, so one query covers the window and the suggestion history. */
export function fetchFrom(w: BudgetWindow, today: string): string {
  const { start } = lastThreeFullMonths(today);
  return w.start < start ? w.start : start;
}

/** Previous calendar month of a monthly window. */
export function previousMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return iso(Date.UTC(y, m - 2, 1));
}
