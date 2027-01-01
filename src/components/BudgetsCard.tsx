import { useMemo } from 'react';
import { Link } from 'react-router';
import { useBudgets, useCategories, useTransactionsSince } from '../hooks/data';
import { formatINR } from '../lib/format';
import { useCountsInTotals } from '../hooks/totalable';
import { todayISO } from '../lib/dates';
import { budgetStatus, fetchFrom, monthWindow, rollUp, spendInWindow } from '../lib/budgets';

/** This month's budget warnings: categories over or near their limit. */
export function BudgetsCard() {
  const today = todayISO();
  const w = monthWindow(`${today.slice(0, 7)}-01`);
  const categories = useCategories();
  const budgets = useBudgets(w);
  const txs = useTransactionsSince(fetchFrom(w, today));
  const countsInTotals = useCountsInTotals();

  const expense = useMemo(() => (categories.data ?? []).filter((c) => c.kind === 'expense'), [categories.data]);
  const items = useMemo(() => {
    const spent = rollUp(spendInWindow((txs.data ?? []).filter((t) => countsInTotals(t.account_id)), w), expense);
    return (budgets.data ?? [])
      .map((b) => {
        const cat = expense.find((c) => c.id === b.category_id);
        const limit = Number(b.amount);
        const s = spent.get(b.category_id) ?? 0;
        return { id: b.category_id, name: cat?.name ?? 'Category', limit, spent: s, status: budgetStatus(s, limit), ratio: limit ? s / limit : 0 };
      })
      .filter((i) => i.status === 'over' || i.status === 'near')
      .sort((a, b) => b.ratio - a.ratio);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [budgets.data, txs.data, expense, countsInTotals]);

  const count = budgets.data?.length ?? 0;
  const over = items.filter((i) => i.status === 'over').length;
  const near = items.length - over;
  const loading = budgets.isLoading || txs.isLoading || categories.isLoading;

  return (
    <section aria-labelledby="budgets-card-heading" className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="budgets-card-heading" className="font-medium">Budgets this month</h2>
        <Link className="text-sm text-gray-600 hover:text-gray-900" to="/budgets">Budgets</Link>
      </div>
      {loading ? (
        <p className="text-sm text-gray-600">Loading budgets…</p>
      ) : count === 0 ? (
        <p className="text-sm text-gray-600">No limits set for this month. <Link className="underline" to="/budgets">Set limits</Link> to see warnings here.</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-green-700">All {count} limit{count === 1 ? '' : 's'} on track.</p>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            {over > 0 ? `${over} over` : ''}{over > 0 && near > 0 ? ' · ' : ''}{near > 0 ? `${near} near limit` : ''}
          </p>
          <ul className="mt-2 divide-y divide-gray-200">
            {items.slice(0, 3).map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0 truncate font-medium">{i.name}</span>
                <span className={`shrink-0 tabular-nums ${i.status === 'over' ? 'text-red-700' : 'text-amber-900'}`}>
                  {formatINR(i.spent)} of {formatINR(i.limit)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
