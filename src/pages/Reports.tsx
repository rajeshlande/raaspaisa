import { useMemo, useState } from 'react';
import { useCategories, useTransactionsSince } from '../hooks/data';
import { formatINR } from '../lib/format';
import { Card, Empty, Field, Page, Select } from '../components/ui';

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

  const months = useMemo(() => {
    const list: string[] = [];
    for (let i = 5; i >= 0; i--) list.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
    return list;
  }, [now.getFullYear(), now.getMonth()]);

  const totals = useMemo(() => months.map((m) => {
    const inMonth = txs.filter((t) => t.occurred_on.startsWith(m));
    return {
      month: m,
      income: inMonth.filter((t) => t.kind === 'income').reduce((s, t) => s + Number(t.amount), 0),
      expense: inMonth.filter((t) => t.kind === 'expense').reduce((s, t) => s + Number(t.amount), 0),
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
    const total = [...sums.values()].reduce((s, v) => s + v, 0);
    const rows = [...sums.entries()]
      .map(([id, amount]) => ({
        id,
        name: id === 'none' ? 'Uncategorised' : categories.data?.find((c) => c.id === id)?.name ?? 'Other',
        amount,
        share: total ? amount / total : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
    return { rows, total };
  }, [txs, month, categories.data]);

  return (
    <Page title="Reports">
      {error && <p role="alert" className="text-sm text-red-700">{(error as Error).message}</p>}
      {isLoading && <p className="text-sm text-gray-600">Loading…</p>}

      <Card>
        <h2 className="mb-4 font-medium">Income and spending, last 6 months</h2>
        {txs.length === 0 && !isLoading ? (
          <Empty>No transactions in the last six months yet.</Empty>
        ) : (
          <div className="space-y-4">
            {totals.map((t) => (
              <div key={t.month} className="space-y-1">
                <div className="flex justify-between text-sm"><span className="font-medium">{monthLabel(t.month)}</span><span className="text-gray-600">In {formatINR(t.income)} · Out {formatINR(t.expense)}</span></div>
                <div className="h-2 w-full rounded bg-gray-100" role="img" aria-label={`${monthLabel(t.month)}: income ${formatINR(t.income)}, spending ${formatINR(t.expense)}`}>
                  <div className="h-2 rounded bg-green-600" style={{ width: `${(t.income / maxValue) * 100}%` }} />
                </div>
                <div className="h-2 w-full rounded bg-gray-100" aria-hidden="true">
                  <div className="h-2 rounded bg-gray-900" style={{ width: `${(t.expense / maxValue) * 100}%` }} />
                </div>
              </div>
            ))}
            <p className="flex gap-4 text-xs text-gray-600"><span className="inline-flex items-center gap-1"><span className="size-2 rounded bg-green-600" />Income</span><span className="inline-flex items-center gap-1"><span className="size-2 rounded bg-gray-900" />Spending</span></p>
          </div>
        )}
      </Card>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-medium">Spending by category</h2>
          <div className="w-44">
            <Field label="Month">
              <Select value={month} onChange={(e) => setMonth(e.target.value)}>
                {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
              </Select>
            </Field>
          </div>
        </div>
        {byCategory.rows.length === 0 ? (
          <Empty>No spending in {monthLabel(month)}.</Empty>
        ) : (
          <>
            <p className="text-sm text-gray-700">Total spent: <span className="font-semibold">{formatINR(byCategory.total)}</span></p>
            <ul className="space-y-3">
              {byCategory.rows.map((r) => (
                <li key={r.id} className="space-y-1">
                  <div className="flex justify-between text-sm"><span>{r.name}</span><span>{formatINR(r.amount)} · {Math.round(r.share * 100)}%</span></div>
                  <div className="h-2 w-full rounded bg-gray-100" aria-hidden="true"><div className="h-2 rounded bg-gray-900" style={{ width: `${r.share * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </Page>
  );
}
