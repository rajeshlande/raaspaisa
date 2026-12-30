import { useMemo, useState, type ReactElement } from 'react';
import { useCategories, useTransactionsSince } from '../hooks/data';
import { formatINR } from '../lib/format';
import { isOffset } from '../lib/finance';
import { Card, Empty, Page, ListSkeleton, Select } from '../components/ui';

type View = 'spending' | 'monthly';

// Greys for the other slices. The accent (blue) is reserved for the largest category.
const SLICE_TONES = ['#1f2937', '#4b5563', '#9ca3af', '#d1d5db', '#6b7280'];
const ACCENT = '#2563eb';
const MAX_SLICES = 6;

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function Reports() {
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const { data: txs = [], isLoading, error } = useTransactionsSince(monthKey(sixMonthsAgo) + '-01');
  const categories = useCategories();
  const [month, setMonth] = useState(monthKey(now));
  const [view, setView] = useState<View>('spending');

  const months = useMemo(() => {
    const list: string[] = [];
    for (let i = 5; i >= 0; i--) list.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
    return list;
  }, [now.getFullYear(), now.getMonth()]);

  const totals = useMemo(() => months.map((m) => {
    const inMonth = txs.filter((t) => t.occurred_on.startsWith(m));
    return {
      month: m,
      income: inMonth.filter((t) => t.kind === 'income' && !isOffset(t)).reduce((s, t) => s + Number(t.amount), 0),
      // Refunds and cashback lower spending in the month they arrive.
      expense: inMonth.filter((t) => t.kind === 'expense').reduce((s, t) => s + Number(t.amount), 0)
        - inMonth.filter((t) => isOffset(t)).reduce((s, t) => s + Number(t.amount), 0),
    };
  }), [txs, months]);

  const maxValue = Math.max(1, ...totals.flatMap((t) => [t.income, t.expense]));

  const byCategory = useMemo(() => {
    const sums = new Map<string, number>();
    for (const t of txs) {
      if (t.kind !== 'expense' || !t.occurred_on.startsWith(month)) continue;
      const key = t.category_id ?? 'none';
      sums.set(key, (sums.get(key) ?? 0) + Number(t.amount));
    }
    const byId = new Map(txs.map((t) => [t.id, t]));
    for (const t of txs) {
      if (!isOffset(t) || !t.occurred_on.startsWith(month)) continue;
      const original = byId.get(t.refund_of_id as string);
      const key = original?.category_id ?? 'none';
      sums.set(key, (sums.get(key) ?? 0) - Number(t.amount));
    }
    const total = [...sums.values()].reduce((s, v) => s + v, 0);
    const rows = [...sums.entries()]
      .map(([id, amount]) => ({
        id,
        name: id === 'none' ? 'Uncategorised' : categories.data?.find((c) => c.id === id)?.name ?? 'Other',
        amount,
        share: total ? amount / total : 0,
      }))
      .filter((r) => r.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    return { rows, total };
  }, [txs, month, categories.data]);

  // The largest categories get their own slice; the rest are grouped as "Other".
  const slices = useMemo(() => {
    const top = byCategory.rows.slice(0, MAX_SLICES);
    const rest = byCategory.rows.slice(MAX_SLICES).reduce((s, r) => s + r.amount, 0);
    const list = top.map((r, i) => ({ name: r.name, amount: r.amount, share: r.share, color: i === 0 ? ACCENT : SLICE_TONES[i - 1] ?? '#9ca3af' }));
    if (rest > 0) list.push({ name: 'Other', amount: rest, share: byCategory.total ? rest / byCategory.total : 0, color: '#e5e7eb' });
    return list;
  }, [byCategory]);

  const R = 56;
  const C = 2 * Math.PI * R;

  return (
    <Page
      title="Reports"
      action={
        view === 'spending' ? (
          <Select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">
            {months.map((m) => (
              <option key={m} value={m}>{monthLabel(m)}</option>
            ))}
          </Select>
        ) : null
      }
    >
      {error && <p role="alert" className="text-sm text-red-700">{(error as Error).message}</p>}
      {isLoading && <ListSkeleton rows={4} label="Loading reports" />}

      <div role="radiogroup" aria-label="Report view" className="inline-flex gap-1 rounded-xl bg-gray-100 p-1">
        {([
          { value: 'spending', label: 'Spending' },
          { value: 'monthly', label: 'Monthly comparison' },
        ] as const).map((v) => (
          <button
            type="button"
            key={v.value}
            role="radio"
            aria-checked={view === v.value}
            onClick={() => setView(v.value)}
            className={`min-h-11 rounded-lg px-3 text-sm font-medium ${view === v.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {view === 'spending' ? (
        <Card className="space-y-6">
          {byCategory.rows.length === 0 ? (
            <Empty>No spending in {monthLabel(month)}.</Empty>
          ) : (
            <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="mx-auto w-full max-w-64">
                <svg viewBox="0 0 160 160" role="img" aria-label={`Spending by category, total ${formatINR(byCategory.total)}`} className="w-full">
                  <g transform="rotate(-90 80 80)">
                    {slices.reduce<{ nodes: ReactElement[]; offset: number }>((acc, s, i) => {
                      const len = s.share * C;
                      acc.nodes.push(
                        <circle
                          key={`${s.name}-${i}`}
                          cx="80"
                          cy="80"
                          r={R}
                          fill="none"
                          stroke={s.color}
                          strokeWidth="20"
                          strokeDasharray={`${len} ${C - len}`}
                          strokeDashoffset={-acc.offset}
                        />,
                      );
                      acc.offset += len;
                      return acc;
                    }, { nodes: [], offset: 0 }).nodes}
                  </g>
                  <text x="80" y="74" textAnchor="middle" className="fill-gray-600" style={{ fontSize: 9 }}>Total spending</text>
                  <text x="80" y="90" textAnchor="middle" className="fill-gray-900" style={{ fontSize: 13, fontWeight: 500 }}>{formatINR(byCategory.total)}</text>
                </svg>
              </div>

              <ul className="divide-y divide-gray-200 text-sm">
                {slices.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="flex min-w-0 items-center gap-2">
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ background: s.color }} />
                      <span className="truncate">{s.name}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-4 tabular-nums">
                      <span className="w-10 text-right text-gray-600">{Math.round(s.share * 100)}%</span>
                      <span className="w-28 text-right font-medium">{formatINR(s.amount)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      ) : (
        <Card>
          {txs.length === 0 && !isLoading ? (
            <Empty>No transactions in the last six months yet.</Empty>
          ) : (
            <div className="space-y-5">
              {totals.map((t) => (
                <div key={t.month} className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{monthLabel(t.month)}</span>
                    <span className="tabular-nums text-gray-600">In {formatINR(t.income)} · Out {formatINR(t.expense)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100" role="img" aria-label={`${monthLabel(t.month)}: income ${formatINR(t.income)}, spending ${formatINR(t.expense)}`}>
                    <div className="h-2 rounded-full bg-blue-600" style={{ width: `${(t.income / maxValue) * 100}%` }} />
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
                    <div className="h-2 rounded-full bg-gray-900" style={{ width: `${(t.expense / maxValue) * 100}%` }} />
                  </div>
                </div>
              ))}
              <p className="flex gap-4 text-xs text-gray-600">
                <span className="inline-flex items-center gap-1"><span className="size-2 rounded-sm bg-blue-600" />Income</span>
                <span className="inline-flex items-center gap-1"><span className="size-2 rounded-sm bg-gray-900" />Spending</span>
              </p>
            </div>
          )}
        </Card>
      )}
    </Page>
  );
}
