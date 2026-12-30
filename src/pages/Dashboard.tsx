import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Plus } from 'lucide-react';
import { useAccounts, useCategories, useTransactionsSince } from '../hooks/data';
import { formatINR } from '../lib/format';
import { todayISO } from '../lib/dates';
import { Empty, ErrorText, Field, Input, Segmented, ListSkeleton, Skeleton } from '../components/ui';

type PeriodMode = 'month' | 'range';

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function monthStart(month: string): string {
  return `${month}-01`;
}

function monthEnd(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return `${month}-${String(last).padStart(2, '0')}`;
}

function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function Dashboard() {
  const now = new Date();
  const [mode, setMode] = useState<PeriodMode>('month');
  const [month, setMonth] = useState(currentMonth());
  const [rangeFrom, setRangeFrom] = useState(monthStart(currentMonth()));
  const [rangeTo, setRangeTo] = useState(todayISO());

  const rangeError = mode === 'range' && rangeFrom > rangeTo ? 'The start date must be on or before the end date.' : null;
  const start = mode === 'month' ? monthStart(month) : rangeFrom;
  const end = mode === 'month' ? monthEnd(month) : rangeTo;
  const periodLabel = mode === 'month'
    ? monthLabel(month)
    : `${longDate(rangeFrom)} to ${longDate(rangeTo)}`;

  // Load from the earliest date so the balance is complete. The query covers all rows up to the limit.
  const accounts = useAccounts();
  const txs = useTransactionsSince('1970-01-01');
  const categories = useCategories();

  const all = useMemo(() => txs.data ?? [], [txs.data]);
  const inPeriod = useMemo(
    () => all.filter((t) => t.occurred_on >= start && t.occurred_on <= end),
    [all, start, end],
  );

  const income = inPeriod.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = inPeriod.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);
  const net = income - expense;
  const openingTotal = (accounts.data ?? []).reduce((s, a) => s + Number(a.opening_balance), 0);
  const balance = openingTotal + all.reduce((s, t) => s + (t.kind === 'transfer' ? 0 : t.kind === 'income' ? t.amount : -t.amount), 0);

  // Spending by main category. Subcategory spend rolls up to its main category.
  const catById = useMemo(() => new Map((categories.data ?? []).map((c) => [c.id, c])), [categories.data]);
  const topSpend = useMemo(() => {
    const mainOf = (id: string | null) => {
      if (!id) return null;
      const c = catById.get(id);
      if (!c) return null;
      return c.parent_id ? catById.get(c.parent_id) ?? c : c;
    };
    const byMain = new Map<string, { name: string; total: number }>();
    for (const t of inPeriod) {
      if (t.kind !== 'expense') continue;
      const main = mainOf(t.category_id);
      const key = main?.id ?? 'uncategorised';
      const entry = byMain.get(key) ?? { name: main?.name ?? 'Uncategorised', total: 0 };
      entry.total += t.amount;
      byMain.set(key, entry);
    }
    return [...byMain.values()].sort((a, b) => b.total - a.total).slice(0, 5);
  }, [inPeriod, catById]);
  const topMax = topSpend[0]?.total ?? 0;

  const recent = inPeriod.slice(0, 5);
  const loaded = !txs.isPending && !accounts.isPending;
  const hasData = inPeriod.length > 0;

  return (
    <section className="mx-auto w-full max-w-[1600px] space-y-6 p-4 md:p-8 xl:px-10">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-base-content/70">{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-2xl font-medium">{greeting(now.getHours())}</h1>
        </div>
        <Link to="/transactions/new" className="btn btn-primary btn-md shrink-0 md:hidden">
          <Plus size={18} aria-hidden="true" />Add
        </Link>
      </header>

      <div className="card bg-base-100 border border-base-300 shadow-none">
        <div className="card-body gap-4 p-5">
          <Segmented<PeriodMode>
            label="Period"
            value={mode}
            onChange={setMode}
            options={[{ value: 'month', label: 'Month' }, { value: 'range', label: 'Date range' }]}
          />
          {mode === 'month' ? (
            <Field label="Month">
              <Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            </Field>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="From">
                <Input type="date" value={rangeFrom} max={rangeTo} onChange={(e) => e.target.value && setRangeFrom(e.target.value)} />
              </Field>
              <Field label="To">
                <Input type="date" value={rangeTo} min={rangeFrom} onChange={(e) => e.target.value && setRangeTo(e.target.value)} />
              </Field>
            </div>
          )}
          <ErrorText error={rangeError ? new Error(rangeError) : null} />
          <p className="text-sm text-base-content/70">Showing <span className="font-medium text-base-content">{periodLabel}</span></p>
        </div>
      </div>

      <div className="stats stats-vertical w-full border border-base-300 bg-base-100 shadow-none sm:stats-horizontal">
        <div className="stat">
          <p className="stat-title">Total balance</p>
          <p className="stat-value text-3xl tabular-nums">{loaded ? formatINR(balance) : <Skeleton className="h-9 w-40" />}</p>
          <p className="stat-desc whitespace-normal">All accounts, all dates. Transfers do not change this total.</p>
        </div>
        <div className="stat">
          <p className="stat-title">Income</p>
          <p className="stat-value text-xl tabular-nums">{loaded ? formatINR(income) : <Skeleton className="h-7 w-24" />}</p>
        </div>
        <div className="stat">
          <p className="stat-title">Spent</p>
          <p className="stat-value text-xl tabular-nums">{loaded ? formatINR(expense) : <Skeleton className="h-7 w-24" />}</p>
        </div>
        <div className="stat">
          <p className="stat-title">Net</p>
          <p className={`stat-value text-xl tabular-nums ${net >= 0 ? 'text-success' : 'text-error'}`}>{loaded ? <>{net >= 0 ? '+' : '−'}{formatINR(Math.abs(net))}</> : <Skeleton className="h-7 w-24" />}</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <div className="card bg-base-100 border border-base-300 shadow-none">
        <div className="card-body p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="card-title text-base font-medium">Where the money went</h2>
            <Link className="link link-hover text-sm" to="/reports">Reports</Link>
          </div>
          {!loaded ? (
            <ListSkeleton rows={3} label="Loading spending" />
          ) : topSpend.length === 0 ? (
            <p className="text-sm text-base-content/70">No spending in this period.</p>
          ) : (
            <ul className="grid gap-4">
              {topSpend.map((row) => (
                <li key={row.name}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="truncate pr-3">{row.name}</span>
                    <span className="shrink-0 tabular-nums">{formatINR(row.total)}</span>
                  </div>
                  <div
                    className="progress h-2"
                    role="presentation"
                  >
                    <div
                      className="progress-bar progress-primary"
                      style={{ width: `${Math.max(4, (row.total / topMax) * 100)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card bg-base-100 border border-base-300 shadow-none">
        <div className="card-body p-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="card-title text-base font-medium">Recent transactions</h2>
            <Link className="link link-hover text-sm" to="/transactions">View all</Link>
          </div>
          {!loaded ? (
            <ListSkeleton rows={4} label="Loading transactions" />
          ) : !hasData ? (
            <Empty>No transactions in this period. Try another month or range, or add one with +.</Empty>
          ) : (
            <ul className="divide-y divide-base-300">
              {recent.map((t) => {
                const cat = t.category_id ? catById.get(t.category_id) : undefined;
                const label = t.kind === 'transfer' ? 'Transfer' : cat?.name ?? (t.kind === 'income' ? 'Income' : 'Expense');
                const sign = t.kind === 'transfer' ? '⇄ ' : t.kind === 'income' ? '+' : '−';
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.note || label}</p>
                      <p className="truncate text-xs text-base-content/70">{label} · {shortDate(t.occurred_on)}</p>
                    </div>
                    <span className={`shrink-0 tabular-nums ${t.kind === 'income' ? 'text-success' : ''}`}>{sign}{formatINR(t.amount)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
      </div>
    </section>
  );
}
