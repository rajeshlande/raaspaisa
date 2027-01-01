import type { Category, CategoryBucket, Transaction } from '../hooks/data';
import { spendInWindow, type BudgetWindow } from './budgets';

export type Bucket = CategoryBucket;

export const BUCKETS: { value: Bucket; label: string; short: string }[] = [
  { value: 'need', label: 'Needs', short: 'Need' },
  { value: 'want', label: 'Wants', short: 'Want' },
  { value: 'savings', label: 'Savings / Investments', short: 'Savings / Investments' },
];

export type Split = Record<Bucket, number>;

/** Share of income for each bucket, in percent. Default 50 / 30 / 20. */
export const DEFAULT_SPLIT: Split = { need: 50, want: 30, savings: 20 };

export function parseSplit(raw: string | null): Split {
  if (!raw) return DEFAULT_SPLIT;
  try {
    const v = JSON.parse(raw) as Partial<Record<Bucket, unknown>>;
    const pick = (k: Bucket) => {
      const n = Number(v[k]);
      return Number.isFinite(n) && n >= 0 && n <= 100 ? n : DEFAULT_SPLIT[k];
    };
    return { need: pick('need'), want: pick('want'), savings: pick('savings') };
  } catch {
    return DEFAULT_SPLIT;
  }
}

export function splitTotal(s: Split): number {
  return s.need + s.want + s.savings;
}

/** Buckets are set on main categories. A subcategory always uses its main category's bucket. */
export function effectiveBucket(c: Category, all: Category[]): Bucket | null {
  if (c.parent_id) return all.find((p) => p.id === c.parent_id)?.bucket ?? null;
  return c.bucket;
}

export interface BucketTotals {
  /** Income in the window. */
  income: number;
  /** Spending in the window, by bucket. */
  spent: Record<Bucket, number>;
  /** Spending with no bucket: uncategorised, or in a category without one. */
  unbucketed: number;
}

export function bucketTotals(txs: Transaction[], w: BudgetWindow, categories: Category[]): BucketTotals {
  const inWindow = (t: Transaction) => t.occurred_on >= w.start && t.occurred_on <= w.end;
  const income = txs.reduce((sum, t) => (t.kind === 'income' && inWindow(t) ? sum + Number(t.amount) : sum), 0);

  const spent: Record<Bucket, number> = { need: 0, want: 0, savings: 0 };
  let unbucketed = 0;
  const expenseCategories = categories.filter((c) => c.kind === 'expense');

  for (const [id, amount] of spendInWindow(txs, w)) {
    const c = expenseCategories.find((x) => x.id === id);
    const b = c ? effectiveBucket(c, categories) : null;
    if (b) spent[b] += amount;
    else unbucketed += amount;
  }
  // Uncategorised expenses are not in the category map, so add them separately.
  for (const t of txs) {
    if (t.kind === 'expense' && !t.category_id && inWindow(t)) unbucketed += Number(t.amount);
  }

  return { income, spent, unbucketed };
}
