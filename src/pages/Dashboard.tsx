import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { BudgetsCard } from '../components/BudgetsCard';
import { AccountMini } from '../components/AccountMini';
import { CalendarDays, Plus } from 'lucide-react';
import { useAccounts, useCategories, useSubscriptions, useTransactionsSince } from '../hooks/data';
import { isInDefaultCurrency, otherCurrencyNote } from '../lib/currency';
import { daysUntil, totalOf } from '../lib/subscriptions';
import { formatINR } from '../lib/format';
import { isOffset } from '../lib/finance';
import { todayISO } from '../lib/dates';
import { Empty, ErrorText, Field, Input, ListSkeleton, Skeleton } from '../components/ui';

type PeriodMode = 'all' | 'month' | 'range';

const ALL_FROM = '1970-01-01';
const ALL_TO = '9999-12-31';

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
  const [mode, setMode] = useState<PeriodMode>('all');
  const [month, setMonth] = useState(currentMonth());
  const [rangeFrom, setRangeFrom] = useState(monthStart(currentMonth()));
  const [rangeTo, setRangeTo] = useState(todayISO());

  const rangeError = mode === 'range' && rangeFrom > rangeTo ? 'The start date must be on or before the end date.' : null;
  const start = mode === 'all' ? ALL_FROM : mode === 'month' ? monthStart(month) : rangeFrom;
  const end = mode === 'all' ? ALL_TO : mode === 'month' ? monthEnd(month) : rangeTo;
  const periodLabel = mode === 'all'
    ? 'All dates'
    : mode === 'month'
      ? monthLabel(month)
      : `${longDate(rangeFrom)} to ${longDate(rangeTo)}`;

  // Load from the earliest date so the balance is complete. The query covers all rows up to the limit.
  const accounts = useAccounts();
  const txs = useTransactionsSince('1970-01-01');
  const categories = useCategories();
  const subs = useSubscriptions();

  // Totals count only accounts in the default currency (see lib/currency.ts).
  const defaultAccounts = useMemo(() => (accounts.data ?? []).filter(isInDefaultCurrency), [accounts.data]);
  const defaultIds = useMemo(() => new Set(defaultAccounts.map((a) => a.id)), [defaultAccounts]);
  const all = useMemo(() => (txs.data ?? []).filter((t) => defaultIds.has(t.account_id)), [txs.data, defaultIds]);
  const inPeriod = useMemo(
    () => all.filter((t) => t.occurred_on >= start && t.occurred_on <= end),
    [all, start, end],
  );

  // Refunds, cashback and reward credits that point at a purchase lower that purchase's cost. They are not income.
  const offsetTotal = inPeriod.filter((t) => isOffset(t)).reduce((s, t) => s + Number(t.amount), 0);
  const income = inPeriod.filter((t) => t.kind === 'income' && !isOffset(t)).reduce((s, t) => s + Number(t.amount), 0);
  const expense = inPeriod.filter((t) => t.kind === 'expense').reduce((s, t) => s + Number(t.amount), 0) - offsetTotal;
  const net = income - expense;
  const openingTotal = defaultAccounts.reduce((s, a) => s + Number(a.opening_balance), 0);
  const balance = openingTotal + all.reduce((s, t) => s + (t.kind === 'transfer' ? 0 : t.kind === 'income' ? t.amount : -t.amount), 0);

  // Spending by main category. Subcategory spend rolls up to its main category.
  const catById = useMemo(() => new Map((categories.data ?? []).map((c) => [c.id, c])), [categories.data]);
  const allById = useMemo(() => new Map(all.map((t) => [t.id, t])), [all]);
  const topSpend = useMemo(() => {
    const mainOf = (id: string | null) => {
      if (!id) return null;
      const c = catById.get(id);
      if (!c) return null;
      return c.parent_id ? catById.get(c.parent_id) ?? c : c;
    };
    const byMain = new Map<string, { name: string; total: number }>();
    const add = (key: string, name: string, amount: number) => {
      const entry = byMain.get(key) ?? { name, total: 0 };
      entry.total += amount;
      byMain.set(key, entry);
    };
    for (const t of inPeriod) {
      if (t.kind !== 'expense') continue;
      const main = mainOf(t.category_id);
      add(main?.id ?? 'uncategorised', main?.name ?? 'Uncategorised', Number(t.amount));
    }
    // A linked credit lowers the category of the purchase it refunds.
    for (const t of inPeriod) {
      if (!isOffset(t)) continue;
      const original = allById.get(t.refund_of_id as string);
      if (!original) continue;
      const main = mainOf(original.category_id);
      add(main?.id ?? 'uncategorised', main?.name ?? 'Uncategorised', -Number(t.amount));
    }
    return [...byMain.values()].filter((r) => r.total > 0).sort((a, b) => b.total - a.total).slice(0, 5);
  }, [inPeriod, catById, allById]);
  const topMax = topSpend[0]?.total ?? 0;

  // Renewals due in the next 30 days. They are listed here and do not change the totals above.
  const today = todayISO();
  const upcoming = useMemo(
    () => (subs.data ?? [])
      .filter((s) => s.status === 'active' && daysUntil(today, s.next_due) >= 0 && daysUntil(today, s.next_due) <= 30)
      .sort((a, b) => a.next_due.localeCompare(b.next_due))
      .slice(0, 5),
    [subs.data, today],
  );

  const recent = inPeriod.slice(0, 6);
  const loaded = !txs.isPending && !accounts.isPending;
  const hasData = inPeriod.length > 0;

  const [chartMode, setChartMode] = useState<'cumulative' | 'daily'>('cumulative');
  const series = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const t of inPeriod) {
      if (t.kind === 'transfer') continue;
      const v = t.kind === 'income' ? Number(t.amount) : -Number(t.amount);
      byDay.set(t.occurred_on, (byDay.get(t.occurred_on) ?? 0) + v);
    }
    let running = 0;
    return [...byDay.keys()].sort().map((day) => {
      const daily = byDay.get(day) ?? 0;
      running += daily;
      return { day, daily, cumulative: running };
    });
  }, [inPeriod]);

  const transfers = inPeriod.filter((t) => t.kind === 'transfer');
  const transferTotal = transfers.reduce((s, t) => s + Number(t.amount), 0);
  const incomeCount = inPeriod.filter((t) => t.kind === 'income' && !isOffset(t)).length;
  const offsetCount = inPeriod.filter((t) => isOffset(t)).length;
  const expenseCount = inPeriod.filter((t) => t.kind === 'expense').length;
  const accountName = (id: string) => { const a = (accounts.data ?? []).find((x) => x.id === id); return a ? <AccountMini account={a} /> : null; };

  return (
    <section className="mx-auto w-full max-w-[1600px] space-y-5 p-4 md:p-8 xl:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-medium text-gray-900">Overview</h1>
          <p className="text-sm text-gray-600">
            {greeting(now.getHours())} · {now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
            {' · '}Total balance <span className="font-medium tabular-nums text-gray-900">{loaded ? formatINR(balance) : '…'}</span>
          </p>
          {otherCurrencyNote(accounts.data ?? []) && <p className="text-xs text-gray-600">{otherCurrencyNote(accounts.data ?? [])}</p>}
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label className="relative flex min-h-11 min-w-0 flex-1 items-center sm:flex-none">
            <span className="sr-only">Period</span>
            <CalendarDays size={16} aria-hidden="true" className="pointer-events-none absolute left-3 text-gray-600" />
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as PeriodMode)}
              className="min-h-11 w-full appearance-none rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-8 text-sm font-medium text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 sm:w-44"
            >
              <option value="all">All dates</option>
              <option value="month">Month</option>
              <option value="range">Date range</option>
            </select>
          </label>
          <Link to="/transactions/new" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-gray-900 px-4 text-sm font-medium text-white hover:bg-gray-800">
            <Plus size={18} aria-hidden="true" />
            <span className="hidden sm:inline">Add transaction</span>
            <span className="sm:hidden">Add</span>
          </Link>
        </div>
      </header>

      {mode !== 'all' && (
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3 rounded-xl border border-gray-200 bg-white p-4">
          {mode === 'month' ? (
            <div className="w-full sm:w-64">
              <Field label="Month">
                <Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
              </Field>
            </div>
          ) : (
            <>
              <div className="w-full sm:w-56">
                <Field label="From">
                  <Input type="date" value={rangeFrom} max={rangeTo} onChange={(e) => e.target.value && setRangeFrom(e.target.value)} />
                </Field>
              </div>
              <div className="w-full sm:w-56">
                <Field label="To">
                  <Input type="date" value={rangeTo} min={rangeFrom} onChange={(e) => e.target.value && setRangeTo(e.target.value)} />
                </Field>
              </div>
            </>
          )}
          <p className="flex min-h-11 items-center text-sm text-gray-600">
            Showing&nbsp;<span className="font-medium text-gray-900">{periodLabel}</span>
          </p>
          <ErrorText error={rangeError ? new Error(rangeError) : null} />
        </div>
      )}

      {/* Summary strip: two columns on phones, one row on desktop */}
      <div className="grid grid-cols-2 divide-x divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white lg:grid-cols-4 lg:divide-y-0">
        <Stat label="Net cash flow" sub={`${inPeriod.length} transactions`} value={loaded ? `${net >= 0 ? '+' : '−'}${formatINR(Math.abs(net))}` : null} tone={net >= 0 ? 'text-green-700' : 'text-red-700'} />
        <Stat label="Income" sub={`${incomeCount} transaction${incomeCount === 1 ? '' : 's'}`} value={loaded ? formatINR(income) : null} tone="text-green-700" />
        <Stat label="Expenses" sub={offsetCount > 0 ? `${expenseCount} transactions, after ${offsetCount} refund or cashback` : `${expenseCount} transaction${expenseCount === 1 ? '' : 's'}`} value={loaded ? formatINR(expense) : null} />
        <Stat label="Transfers" sub={`${transfers.length} transaction${transfers.length === 1 ? '' : 's'}, not counted above`} value={loaded ? formatINR(transferTotal) : null} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Cash flow */}
        <section aria-labelledby="cashflow-heading" className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="cashflow-heading" className="font-medium">Cash flow</h2>
            <div role="radiogroup" aria-label="Chart view" className="inline-flex gap-1 rounded-lg bg-gray-100 p-1">
              {(['cumulative', 'daily'] as const).map((v) => (
                <button
                  type="button"
                  key={v}
                  role="radio"
                  aria-checked={chartMode === v}
                  onClick={() => setChartMode(v)}
                  className={`min-h-9 rounded-md px-3 text-sm font-medium ${chartMode === v ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}
                >
                  {v === 'cumulative' ? 'Cumulative' : 'Daily'}
                </button>
              ))}
            </div>
          </div>
          {!loaded ? (
            <Skeleton className="h-56 w-full" />
          ) : series.length < 2 ? (
            <Empty>Not enough transactions in this period to draw a line.</Empty>
          ) : (
            <CashFlowChart series={series} mode={chartMode} />
          )}
        </section>

        {/* Spending by category */}
        <section aria-labelledby="spend-heading" className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="spend-heading" className="font-medium">Where the money went</h2>
            <Link className="text-sm text-gray-600 hover:text-gray-900" to="/reports">Reports</Link>
          </div>
          {!loaded ? (
            <ListSkeleton rows={4} label="Loading spending" />
          ) : topSpend.length === 0 ? (
            <p className="text-sm text-gray-600">No spending in this period.</p>
          ) : (
            <ul className="space-y-4">
              {topSpend.map((row) => (
                <li key={row.name}>
                  <div className="mb-1.5 flex justify-between gap-3 text-sm">
                    <span className="truncate">{row.name}</span>
                    <span className="shrink-0 tabular-nums text-gray-600">{formatINR(row.total)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100" role="presentation">
                    <div className="h-2 rounded-full bg-blue-600" style={{ width: `${Math.max(4, (row.total / topMax) * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <BudgetsCard />

      {upcoming.length > 0 && (
        <section aria-labelledby="renewals-heading" className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="renewals-heading" className="font-medium">Upcoming renewals</h2>
            <Link className="text-sm text-gray-600 hover:text-gray-900" to="/subscriptions">Subscriptions</Link>
          </div>
          <ul className="divide-y divide-gray-200">
            {upcoming.map((s) => {
              const days = daysUntil(today, s.next_due);
              return (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.name}</p>
                    <p className="text-gray-600">{shortDate(s.next_due)} · {days === 0 ? 'today' : `in ${days} day${days === 1 ? '' : 's'}`}</p>
                  </div>
                  <span className="shrink-0 tabular-nums">{formatINR(totalOf(s))}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Recent transactions */}
      <section aria-labelledby="recent-heading" className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 id="recent-heading" className="font-medium">Recent transactions</h2>
          <Link className="text-sm text-gray-600 hover:text-gray-900" to="/transactions">All transactions</Link>
        </div>
        {!loaded ? (
          <div className="px-5 pb-5"><ListSkeleton rows={4} label="Loading transactions" /></div>
        ) : !hasData ? (
          <div className="px-5 pb-5"><Empty>No transactions in this period. Try another period, or add one with +.</Empty></div>
        ) : (
          <ul className="divide-y divide-gray-200 border-t border-gray-200">
            {recent.map((t) => {
              const cat = t.category_id ? catById.get(t.category_id) : undefined;
              const label = t.kind === 'transfer' ? 'Transfer' : cat?.name ?? (t.kind === 'income' ? 'Income' : 'Expense');
              const sign = t.kind === 'transfer' ? '⇄ ' : t.kind === 'income' ? '+' : '−';
              return (
                <li key={t.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{t.note || label}</p>
                    <p className="truncate text-gray-600">{shortDate(t.occurred_on)} · {accountName(t.account_id)} · {label}</p>
                  </div>
                  <span className={`shrink-0 tabular-nums font-medium ${t.kind === 'income' ? 'text-green-700' : t.kind === 'expense' ? 'text-red-700' : 'text-blue-700'}`}>{sign}{formatINR(Number(t.amount))}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}

function Stat({ label, sub, value, tone = '' }: { label: string; sub: string; value: string | null; tone?: string }) {
  return (
    <div className="p-4 md:p-5">
      <p className="text-sm text-gray-600">{label}</p>
      <p className={`mt-1 text-xl font-medium tabular-nums md:text-2xl ${tone}`}>{value ?? <Skeleton className="h-7 w-28" />}</p>
      <p className="mt-1 text-xs text-gray-600">{sub}</p>
    </div>
  );
}

/** Line chart of net cash flow. Cumulative runs from zero at the start of the period; daily shows each day's net. */
function CashFlowChart({ series, mode }: { series: { day: string; daily: number; cumulative: number }[]; mode: 'cumulative' | 'daily' }) {
  const W = 640;
  const H = 200;
  const PAD_X = 8;
  const PAD_Y = 12;
  const values = series.map((p) => (mode === 'cumulative' ? p.cumulative : p.daily));
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const x = (i: number) => PAD_X + (i / (series.length - 1)) * (W - PAD_X * 2);
  const y = (v: number) => PAD_Y + (1 - (v - min) / span) * (H - PAD_Y * 2);
  const line = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${line} L${x(values.length - 1).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`;
  const last = values[values.length - 1];
  const first = series[0].day;
  const lastDay = series[series.length - 1].day;
  const shortDay = (iso: string) => {
    const [yy, mm, dd] = iso.split('-').map(Number);
    return new Date(yy, mm - 1, dd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${mode === 'cumulative' ? 'Cumulative' : 'Daily'} net cash flow from ${shortDay(first)} to ${shortDay(lastDay)}. Latest ${formatINR(Math.abs(last))}${last < 0 ? ' negative' : ''}.`} className="w-full">
        <line x1={PAD_X} x2={W - PAD_X} y1={y(0)} y2={y(0)} className="stroke-gray-300" strokeDasharray="4 4" />
        {mode === 'cumulative' && <path d={area} className="fill-blue-600/10" />}
        <path d={line} fill="none" className="stroke-blue-600" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <circle cx={x(values.length - 1)} cy={y(last)} r={4} className="fill-blue-600" />
      </svg>
      <div className="mt-2 flex justify-between text-xs tabular-nums text-gray-600">
        <span>{shortDay(first)}</span>
        <span>{formatINR(max)} high · {formatINR(min)} low</span>
        <span>{shortDay(lastDay)}</span>
      </div>
    </div>
  );
}
