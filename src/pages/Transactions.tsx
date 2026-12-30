import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { accountLabel } from '../lib/accounts';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useAccounts, useCategories, useDeleteMutation, useTransactions } from '../hooks/data';
import { DEFAULT_CURRENCY, formatMoney } from '../lib/currency';
import { Button, Card, Empty, Page, ListSkeleton, Select } from '../components/ui';

type Filter = 'all' | 'income' | 'expense' | 'transfer';

const PAGE_SIZE = 20;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All activity' },
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expenses' },
  { value: 'transfer', label: 'Transfers' },
];

function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function Transactions() {
  const txs = useTransactions();
  const accounts = useAccounts();
  const categories = useCategories();
  const del = useDeleteMutation('transactions', ['transactions']);
  const [filter, setFilter] = useState<Filter>('all');
  const [month, setMonth] = useState<string>('all');
  const [page, setPage] = useState(0);

  const accName = (id: string) => { const a = accounts.data?.find((x) => x.id === id); return a ? accountLabel(a) : ''; };
  const catName = (id: string | null) => categories.data?.find((c) => c.id === id)?.name ?? 'Uncategorised';

  const all = useMemo(() => txs.data ?? [], [txs.data]);
  const months = useMemo(
    () => [...new Set(all.map((t) => t.occurred_on.slice(0, 7)))].sort().reverse(),
    [all],
  );
  const inMonth = useMemo(
    () => all.filter((t) => month === 'all' || t.occurred_on.startsWith(month)),
    [all, month],
  );
  const counts: Record<Filter, number> = {
    all: inMonth.length,
    income: inMonth.filter((t) => t.kind === 'income').length,
    expense: inMonth.filter((t) => t.kind === 'expense').length,
    transfer: inMonth.filter((t) => t.kind === 'transfer').length,
  };
  const filtered = useMemo(
    () => inMonth.filter((t) => filter === 'all' || t.kind === filter),
    [inMonth, filter],
  );
  // In and Out are totalled per currency, so amounts in different currencies are never added together.
  const currencyOf = (id: string) => accounts.data?.find((a) => a.id === id)?.currency ?? DEFAULT_CURRENCY;
  const sumsByCurrency = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const t of filtered) {
      if (t.kind !== 'income' && t.kind !== 'expense') continue;
      const code = currencyOf(t.account_id);
      const cur = map.get(code) ?? { income: 0, expense: 0 };
      cur[t.kind] += Number(t.amount);
      map.set(code, cur);
    }
    return [...map.entries()];
  }, [filtered, accounts.data]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount - 1);
  const rows = filtered.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(0);
  }

  function changeMonth(next: string) {
    setMonth(next);
    setPage(0);
  }

  return (
    <Page
      title="Transactions"
      action={
        <Link to="/transactions/new" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-gray-900 px-4 text-sm font-medium text-white hover:bg-gray-800">
          <Plus size={18} aria-hidden="true" />
          Add
        </Link>
      }
    >
      {txs.isLoading && <ListSkeleton rows={6} label="Loading transactions" />}
      {txs.data?.length === 0 && <Empty>No transactions yet.</Empty>}

      {all.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="radiogroup" aria-label="Filter by type" className="flex flex-wrap gap-1 rounded-xl bg-gray-100 p-1">
              {FILTERS.map((f) => (
                <button
                  type="button"
                  key={f.value}
                  role="radio"
                  aria-checked={filter === f.value}
                  onClick={() => changeFilter(f.value)}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium ${filter === f.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                >
                  {f.label}
                  <span className="rounded bg-gray-100 px-1.5 text-xs tabular-nums text-gray-700">{counts[f.value]}</span>
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-900">
              <span className="sr-only sm:not-sr-only">Period</span>
              <Select value={month} onChange={(e) => changeMonth(e.target.value)}>
                <option value="all">All dates</option>
                {months.map((m) => (
                  <option key={m} value={m}>{monthLabel(m)}</option>
                ))}
              </Select>
            </label>
          </div>

          <Card className="overflow-hidden p-0">
            {/* Desktop: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs text-gray-600">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Merchant or note</th>
                    <th scope="col" className="px-4 py-3 font-medium">Category</th>
                    <th scope="col" className="px-4 py-3 font-medium">Date</th>
                    <th scope="col" className="px-4 py-3 font-medium">Account</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Amount</th>
                    <th scope="col" className="px-2 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="max-w-xs truncate px-4 py-3 font-medium">{t.note || (t.kind === 'transfer' ? 'Transfer' : catName(t.category_id))}</td>
                      <td className="px-4 py-3 text-gray-600">{t.kind === 'transfer' ? 'Transfer' : catName(t.category_id)}</td>
                      <td className="px-4 py-3 tabular-nums text-gray-600">{t.occurred_on}</td>
                      <td className="px-4 py-3 text-gray-600">
                        {t.kind === 'transfer' ? `${accName(t.account_id)} → ${accName(t.to_account_id ?? '')}` : accName(t.account_id)}
                      </td>
                      <td className={`px-4 py-3 text-right font-medium tabular-nums ${t.kind === 'income' ? 'text-green-700' : ''}`}>
                        {t.kind === 'transfer' ? '⇄ ' : t.kind === 'income' ? '+' : '−'}{formatMoney(Number(t.amount), currencyOf(t.account_id))}
                      </td>
                      <td className="px-2 py-3">
                        <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => del.mutate(t.id)} aria-label={`Delete ${t.note || 'transaction'}`}>
                          <Trash2 size={18} aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile: list */}
            <ul className="divide-y divide-gray-100 md:hidden">
              {rows.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{t.note || (t.kind === 'transfer' ? 'Transfer' : catName(t.category_id))}</p>
                    <p className="truncate text-gray-600">
                      {t.occurred_on} · {t.kind === 'transfer' ? `${accName(t.account_id)} → ${accName(t.to_account_id ?? '')}` : `${accName(t.account_id)} · ${catName(t.category_id)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`tabular-nums ${t.kind === 'income' ? 'font-medium text-green-700' : 'font-medium'}`}>
                      {t.kind === 'transfer' ? '⇄ ' : t.kind === 'income' ? '+' : '−'}{formatMoney(Number(t.amount), currencyOf(t.account_id))}
                    </span>
                    <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => del.mutate(t.id)} aria-label={`Delete ${t.note || 'transaction'}`}>
                      <Trash2 size={18} aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>

            {filtered.length === 0 && <Empty>No transactions match this filter.</Empty>}

            {/* Totals and pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-4 py-3 text-sm">
              <p className="text-gray-600">
                <span className="font-medium text-gray-900 tabular-nums">{filtered.length}</span> transaction{filtered.length === 1 ? '' : 's'} ·
                {sumsByCurrency.map(([code, v]) => (
                  <span key={code} className="block sm:inline">
                    {' '}In <span className="tabular-nums text-gray-900">{formatMoney(v.income, code)}</span> · Out <span className="tabular-nums text-gray-900">{formatMoney(v.expense, code)}</span>
                  </span>
                ))}
              </p>
              <nav aria-label="Pages" className="flex items-center gap-2">
                <span className="text-gray-600 tabular-nums">Page {current + 1} of {pageCount}</span>
                <Button variant="ghost" className="min-h-11 min-w-11 px-2" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label="Previous page">
                  <ChevronLeft size={18} aria-hidden="true" />
                </Button>
                <Button variant="ghost" className="min-h-11 min-w-11 px-2" disabled={current >= pageCount - 1} onClick={() => setPage(current + 1)} aria-label="Next page">
                  <ChevronRight size={18} aria-hidden="true" />
                </Button>
              </nav>
            </div>
          </Card>
        </>
      )}
    </Page>
  );
}
