import { useMemo, useState, type FormEvent } from 'react';
import { useBudgetSplit, useBudgets, useCategories, useDeleteBudget, useSaveBudgets, useSaveBudgetSplit, useTransactionsSince, type Budget } from '../hooks/data';
import { bucketTotals, DEFAULT_SPLIT, splitTotal, type Split } from '../lib/buckets';
import { useCountsInTotals } from '../hooks/totalable';
import { BucketCard } from '../components/BucketCard';
import { formatINR } from '../lib/format';
import { todayISO } from '../lib/dates';
import {
  budgetStatus, customWindow, daysInWindow, fetchFrom, lastThreeFullMonths, monthWindow, previousMonth, rollUp,
  spendInWindow, STATUS_LABEL, suggestedLimit, yearWindow, type BudgetPeriod, type BudgetStatus, type BudgetWindow,
} from '../lib/budgets';
import { Button, Card, Empty, ErrorText, Input, Page, ListSkeleton, Segmented, Select } from '../components/ui';

type Filter = 'all' | 'risk' | 'over' | 'none';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'risk', label: 'At risk' },
  { value: 'over', label: 'Over' },
  { value: 'none', label: 'No limit' },
];

const PERIODS: { value: BudgetPeriod; label: string }[] = [
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
  { value: 'custom', label: 'Custom range' },
];

const STATUS_CLASS: Record<BudgetStatus, string> = {
  none: 'bg-gray-100 text-gray-700',
  ok: 'bg-green-50 text-green-800',
  near: 'bg-amber-50 text-amber-900',
  over: 'bg-red-50 text-red-800',
};

function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function monthLabel(iso: string): string {
  const [y, m] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function currentMonthStart(): string {
  return `${todayISO().slice(0, 7)}-01`;
}

export function Budgets() {
  const today = todayISO();
  const thisYear = Number(today.slice(0, 4));
  const [period, setPeriod] = useState<BudgetPeriod>('month');
  const [month, setMonth] = useState(currentMonthStart());
  const [year, setYear] = useState(thisYear);
  const [rangeStart, setRangeStart] = useState(currentMonthStart());
  const [rangeEnd, setRangeEnd] = useState(today);
  const [filter, setFilter] = useState<Filter>('all');
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const splitQuery = useBudgetSplit();
  const saveSplit = useSaveBudgetSplit();
  // The saved split (default 50 / 30 / 20 until one is saved). Edits stay in `splitDraft` until the user saves them.
  const savedSplit: Split = splitQuery.data ?? DEFAULT_SPLIT;
  const [splitDraft, setSplitDraft] = useState<Split | null>(null);
  const split = splitDraft ?? savedSplit;
  const splitDirty = splitDraft !== null && (['need', 'want', 'savings'] as const).some((k) => splitDraft[k] !== savedSplit[k]);
  const splitValid = splitTotal(split) === 100;

  const rangeError = period === 'custom' && rangeStart > rangeEnd ? 'The start date must be on or before the end date.' : null;
  const w: BudgetWindow = period === 'month' ? monthWindow(month) : period === 'year' ? yearWindow(year) : customWindow(rangeStart, rangeEnd);

  const categories = useCategories();
  const budgets = useBudgets(w);
  const prev = previousMonth(month);
  const prevBudgets = useBudgets(monthWindow(prev));
  const txs = useTransactionsSince(fetchFrom(w, today));
  const countsInTotals = useCountsInTotals();
  // Spending counts only accounts in the default currency.
  const totalTxs = useMemo(() => (txs.data ?? []).filter((t) => countsInTotals(t.account_id)), [txs.data, countsInTotals]);
  const save = useSaveBudgets();

  const expenseCategories = useMemo(() => (categories.data ?? []).filter((c) => c.kind === 'expense'), [categories.data]);
  const totals = useMemo(() => bucketTotals(totalTxs, w, categories.data ?? []), [totalTxs, categories.data, w.start, w.end]); // eslint-disable-line react-hooks/exhaustive-deps
  // Limits are set on main categories only. A main category's spending already includes its subcategories.
  const mainCategories = useMemo(() => expenseCategories.filter((c) => !c.parent_id), [expenseCategories]);

  const spent = useMemo(() => rollUp(spendInWindow(totalTxs, w), expenseCategories), [totalTxs, w.start, w.end, expenseCategories]); // eslint-disable-line react-hooks/exhaustive-deps
  const history = useMemo(() => rollUp(spendInWindow(totalTxs, lastThreeFullMonths(today)), expenseCategories), [totalTxs, today, expenseCategories]);

  const limitByCategory = useMemo(() => {
    const map = new Map<string, Budget>();
    for (const b of budgets.data ?? []) map.set(b.category_id, b);
    return map;
  }, [budgets.data]);

  const rows = mainCategories.map((c) => {
    const budget = limitByCategory.get(c.id) ?? null;
    const amount = budget ? Number(budget.amount) : null;
    const s = spent.get(c.id) ?? 0;
    return {
      c,
      budget,
      amount,
      spent: s,
      status: budgetStatus(s, amount),
      suggestion: amount === null ? suggestedLimit(history.get(c.id) ?? 0, w) : null,
    };
  });

  const budgeted = rows.filter((r) => r.amount !== null);
  const planned = budgeted.reduce((sum, r) => sum + (r.amount ?? 0), 0);
  const spentBudgeted = budgeted.reduce((sum, r) => sum + r.spent, 0);
  const overCount = rows.filter((r) => r.status === 'over').length;
  const riskCount = rows.filter((r) => r.status === 'near' || r.status === 'over').length;
  const noneCount = rows.filter((r) => r.status === 'none').length;
  const visible = rows.filter((r) => {
    if (filter === 'risk') return r.status === 'near' || r.status === 'over';
    if (filter === 'over') return r.status === 'over';
    if (filter === 'none') return r.status === 'none';
    return true;
  });

  // Planning: copy last month's limits (monthly view only), and fill empty categories with suggestions.
  const mainIds = new Set(mainCategories.map((c) => c.id));
  const copyable = period === 'month' ? (prevBudgets.data ?? []).filter((b) => mainIds.has(b.category_id) && !limitByCategory.has(b.category_id)) : [];
  const suggestable = rows.filter((r) => r.amount === null && r.suggestion !== null);

  async function copyLastMonth() {
    setCopyNote(null);
    await save.mutateAsync({ w, rows: copyable.map((b) => ({ category_id: b.category_id, amount: Number(b.amount) })) });
    setCopyNote(`Copied ${copyable.length} limit${copyable.length === 1 ? '' : 's'} from ${monthLabel(prev)}.`);
  }

  async function applySuggestions() {
    setCopyNote(null);
    await save.mutateAsync({ w, rows: suggestable.map((r) => ({ category_id: r.c.id, amount: r.suggestion as number })) });
    setCopyNote(`Set ${suggestable.length} suggested limit${suggestable.length === 1 ? '' : 's'}.`);
  }

  const windowLabel = period === 'month' ? monthLabel(month) : period === 'year' ? `Calendar year ${year}` : `${shortDate(rangeStart)} to ${shortDate(rangeEnd)}`;

  return (
    <Page title="Budgets">
      <BucketCard
        totals={totals}
        split={split}
        onSplitChange={(next: Split) => setSplitDraft(next)}
        windowLabel={windowLabel}
        dirty={splitDirty}
        canSave={splitValid}
        saving={saveSplit.isPending}
        onSave={() => saveSplit.mutate(split, { onSuccess: () => setSplitDraft(null) })}
        error={splitQuery.error ?? saveSplit.error}
      />
      <Card className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Segmented<BudgetPeriod> label="Budget period" options={PERIODS} value={period} onChange={setPeriod} />
          {period === 'month' && (
            <label className="grid gap-1 text-sm font-medium text-gray-900">
              Month
              <Select value={month} onChange={(e) => setMonth(e.target.value)}>
                {monthOptions(today).map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
              </Select>
            </label>
          )}
          {period === 'year' && (
            <label className="grid gap-1 text-sm font-medium text-gray-900">
              Year
              <Select value={year} onChange={(e) => setYear(Number(e.target.value))}>
                {[thisYear - 2, thisYear - 1, thisYear, thisYear + 1].map((y) => <option key={y} value={y}>{y}</option>)}
              </Select>
            </label>
          )}
          {period === 'custom' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium text-gray-900">
                From
                <Input type="date" value={rangeStart} onChange={(e) => setRangeStart(e.target.value)} />
              </label>
              <label className="grid gap-1 text-sm font-medium text-gray-900">
                To
                <Input type="date" value={rangeEnd} onChange={(e) => setRangeEnd(e.target.value)} />
              </label>
            </div>
          )}
        </div>
        <p className="text-sm text-gray-600">
          Showing {windowLabel}{rangeError ? '' : ` · ${daysInWindow(w.start, w.end)} day${daysInWindow(w.start, w.end) === 1 ? '' : 's'}`}
        </p>
        <ErrorText error={rangeError ? new Error(rangeError) : null} />
      </Card>

      {(budgeted.length > 0 || rows.some((r) => r.spent > 0)) && (
        <Card className="p-0">
          <div className="grid divide-y divide-gray-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-sm text-gray-600">Planned</p>
              <p className="mt-1 text-2xl font-medium tabular-nums">{formatINR(planned)}</p>
              <p className="text-xs text-gray-600">{budgeted.length} categor{budgeted.length === 1 ? 'y' : 'ies'} with a limit</p>
            </div>
            <div className="p-5">
              <p className="text-sm text-gray-600">Spent</p>
              <p className="mt-1 text-2xl font-medium tabular-nums">{formatINR(spentBudgeted)}</p>
              <p className="text-xs text-gray-600">In categories with a limit</p>
            </div>
            <div className="p-5">
              <p className="text-sm text-gray-600">{spentBudgeted > planned ? 'Over by' : 'Remaining'}</p>
              <p className={`mt-1 text-2xl font-medium tabular-nums ${spentBudgeted > planned ? 'text-red-700' : ''}`}>{formatINR(Math.abs(planned - spentBudgeted))}</p>
              <p className="text-xs text-gray-600">{planned > 0 ? `${Math.round((spentBudgeted / planned) * 100)}% used` : 'Set a limit to track spending'}</p>
            </div>
          </div>
        </Card>
      )}

      <Card className="space-y-3">
        <div>
          <h2 className="font-medium">Plan this {period === 'month' ? 'month' : period === 'year' ? 'year' : 'range'}</h2>
          <p className="text-sm text-gray-600">Limits are per main category, and include its subcategories. A suggestion is the average monthly spend over the last 3 full months, scaled to this {period === 'month' ? 'month' : 'period'}.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {period === 'month' && (
            <Button variant="ghost" onClick={copyLastMonth} disabled={copyable.length === 0 || save.isPending}>
              Copy {copyable.length} limit{copyable.length === 1 ? '' : 's'} from {monthLabel(prev)}
            </Button>
          )}
          <Button variant="ghost" onClick={applySuggestions} disabled={suggestable.length === 0 || save.isPending}>
            Set {suggestable.length} suggested limit{suggestable.length === 1 ? '' : 's'}
          </Button>
        </div>
        {copyNote && <p role="status" className="text-sm text-green-700">{copyNote}</p>}
        <ErrorText error={save.error} />
      </Card>

      <div role="radiogroup" aria-label="Show budgets" className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
        {FILTERS.map((f) => {
          const count = f.value === 'all' ? rows.length : f.value === 'risk' ? riskCount : f.value === 'over' ? overCount : noneCount;
          const selected = filter === f.value;
          return (
            <button
              type="button"
              key={f.value}
              role="radio"
              aria-checked={selected}
              onClick={() => setFilter(f.value)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium ${selected ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
            >
              {f.label}
              <span className="rounded bg-gray-100 px-1.5 text-xs tabular-nums text-gray-700">{count}</span>
            </button>
          );
        })}
      </div>

      {(categories.isLoading || budgets.isLoading) && <ListSkeleton rows={5} label="Loading budgets" />}
      {!categories.isLoading && mainCategories.length === 0 && <Empty>No expense categories yet. They are set up when you sign up.</Empty>}
      {visible.length === 0 && mainCategories.length > 0 && <Empty>No categories match this filter.</Empty>}

      {visible.length > 0 && (
        <Card className="p-0">
          <ul className="divide-y divide-gray-200">
            {visible.map((r) => (
              <BudgetRow
                key={`${r.c.id}-${w.period}-${w.start}-${w.end}`}
                w={w}
                categoryId={r.c.id}
                name={r.c.name}
                budget={r.budget}
                amount={r.amount}
                spent={r.spent}
                status={r.status}
                suggestion={r.suggestion}
              />
            ))}
          </ul>
        </Card>
      )}
      <ErrorText error={txs.error} />
    </Page>
  );
}

/** The current month and the 11 months before it. */
function monthOptions(today: string): string[] {
  const [y, m] = today.split('-').map(Number);
  const list: string[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    list.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`);
  }
  return list;
}

function BudgetRow({ w, categoryId, name, budget, amount, spent, status, suggestion }: {
  w: BudgetWindow; categoryId: string; name: string; budget: Budget | null; amount: number | null; spent: number;
  status: BudgetStatus; suggestion: number | null;
}) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [value, setValue] = useState<string>('');
  const save = useSaveBudgets();
  const remove = useDeleteBudget();
  const share = amount ? Math.min(100, (spent / amount) * 100) : 0;

  function startEdit() {
    setValue(amount === null ? (suggestion !== null ? String(suggestion) : '') : String(amount));
    setConfirming(false);
    setEditing(true);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const n = Number(value);
    if (!value || !Number.isFinite(n) || n <= 0) return;
    save.mutate(
      { w, rows: [{ category_id: categoryId, amount: Math.round(n * 100) / 100 }] },
      { onSuccess: () => setEditing(false) },
    );
  }

  function clear() {
    if (!budget) return;
    remove.mutate(budget.id, { onSuccess: () => setConfirming(false) });
  }

  const detail =
    status === 'none'
      ? `Spent ${formatINR(spent)} · no limit set`
      : status === 'over'
        ? `Over by ${formatINR(spent - (amount ?? 0))} of ${formatINR(amount ?? 0)}`
        : `${formatINR((amount ?? 0) - spent)} left of ${formatINR(amount ?? 0)}`;

  return (
    <li className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] md:items-center md:gap-6">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-medium">{name}</p>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASS[status]}`}>{STATUS_LABEL[status]}</span>
        </div>
        <p className={`text-sm tabular-nums ${status === 'over' ? 'font-medium text-red-700' : 'text-gray-600'}`}>{detail}</p>
        {amount === null && suggestion !== null && (
          <p className="text-xs text-gray-600">Suggested {formatINR(suggestion)} from the last 3 months</p>
        )}
      </div>

      {amount !== null ? (
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100" role="meter" aria-label={`${name} spent`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share)}>
            <div className={`h-2 rounded-full ${status === 'over' ? 'bg-red-700' : status === 'near' ? 'bg-amber-600' : 'bg-blue-600'}`} style={{ width: `${share}%` }} />
          </div>
          <span className="w-10 text-right text-sm tabular-nums text-gray-600">{Math.round(share)}%</span>
        </div>
      ) : (
        <span className="text-sm text-gray-600">No limit</span>
      )}

      <div className="flex flex-wrap gap-2 md:justify-end">
        {amount === null ? (
          <Button variant="ghost" className="min-h-11 px-3 text-sm" onClick={startEdit} aria-label={`Set limit for ${name}`} disabled={save.isPending}>
            Set limit
          </Button>
        ) : (
          <>
            <Button variant="ghost" className="min-h-11 px-3 text-sm" onClick={startEdit} aria-label={`Edit limit for ${name}`} disabled={save.isPending}>
              Edit
            </Button>
            <Button variant="danger" className="min-h-11 px-3 text-sm" onClick={() => { setEditing(false); setConfirming((c) => !c); }} aria-label={`Clear limit for ${name}`} disabled={remove.isPending}>
              Clear
            </Button>
          </>
        )}
      </div>

      {editing && (
        <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2 md:col-span-3">
          <label className="grid gap-1 text-sm font-medium text-gray-900">
            <span>Limit for {name} (₹)</span>
            <Input type="number" inputMode="decimal" step="0.01" min="0" placeholder={suggestion !== null ? String(suggestion) : 'Amount'} value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
          </label>
          <Button type="submit" disabled={!value || save.isPending}>{save.isPending ? 'Saving…' : 'Save limit'}</Button>
          <Button variant="ghost" type="button" onClick={() => setEditing(false)}>Cancel</Button>
        </form>
      )}

      {confirming && budget && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-800 md:col-span-3">
          <p className="flex-1">Remove the limit for “{name}”? Spending is still tracked.</p>
          <Button variant="danger" className="bg-red-700 text-white hover:bg-red-800" onClick={clear} disabled={remove.isPending}>Remove limit</Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
        </div>
      )}

      <div className="md:col-span-3"><ErrorText error={save.error ?? remove.error} /></div>
    </li>
  );
}
