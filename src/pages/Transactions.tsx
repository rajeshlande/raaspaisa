import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { AccountMini } from '../components/AccountMini';
import { PaymentMarks } from '../components/PaymentMarks';
import { CARD_NETWORKS } from '../lib/banks';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAccounts, useCategories, useDeleteMutation, usePaymentMethods, useTransactions, type Transaction } from '../hooks/data';
import { EditTransaction } from '../components/EditTransaction';
import { formatINR } from '../lib/format';
import { formatMoney, isInDefaultCurrency, readDefaultCurrency } from '../lib/currency';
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
  const [editing, setEditing] = useState<Transaction | null>(null);

  const paymentMethods = usePaymentMethods();
  const findAccount = (id: string) => accounts.data?.find((x) => x.id === id);
  // Network labels already shown by the account mark on this row, so the payment logo does not repeat them.
  const shownNetworks = (t: Transaction) => [t.account_id, t.to_account_id].flatMap((id) => {
    const a = id ? findAccount(id) : undefined;
    const label = a?.kind === 'credit_card' && a.card_network ? CARD_NETWORKS.find((n) => n.value === a.card_network)?.label : undefined;
    return label ? [label] : [];
  });
  const payName = (id: string | null) => (id ? paymentMethods.data?.find((x) => x.id === id)?.name ?? '' : '');
  const accNode = (id: string) => { const a = findAccount(id); return a ? <AccountMini account={a} /> : null; };
  // Amount colour: income green, expense red, transfer blue.
  const amountClass = (kind: string) => (kind === 'income' ? 'text-green-700' : kind === 'expense' ? 'text-red-700' : 'text-blue-700');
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
  // In and Out count only accounts in the default currency. Unknown accounts still count until loaded.
  const totalable = (t: Transaction) => { const a = findAccount(t.account_id); return !a || isInDefaultCurrency(a); };
  const income = filtered.filter((t) => t.kind === 'income' && totalable(t)).reduce((s, t) => s + Number(t.amount), 0);
  const expense = filtered.filter((t) => t.kind === 'expense' && totalable(t)).reduce((s, t) => s + Number(t.amount), 0);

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
          {editing && <EditTransaction key={editing.id} tx={editing} onDone={() => setEditing(null)} />}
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
                        {t.kind === 'transfer' ? (
                          <span className="inline-flex max-w-full flex-wrap items-center gap-1">{accNode(t.account_id)}<span aria-hidden="true">→</span>{accNode(t.to_account_id ?? '')}</span>
                        ) : accNode(t.account_id)}
                        {payName(t.payment_method_id) ? (
                          <span className="mt-1 flex items-center gap-1.5 text-xs text-gray-600"><PaymentMarks name={payName(t.payment_method_id)} skip={shownNetworks(t)} /><span className="truncate">{payName(t.payment_method_id)}</span></span>
                        ) : null}
                      </td>
                      <td className={`px-4 py-3 text-right font-medium tabular-nums ${amountClass(t.kind)}`}>
                        {t.kind === 'transfer' ? '⇄ ' : t.kind === 'income' ? '+' : '−'}{formatMoney(Number(t.amount), findAccount(t.account_id)?.currency ?? readDefaultCurrency())}
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex gap-1">
                          <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => setEditing(t)} aria-label={`Edit ${t.note || 'transaction'}`}>
                            <Pencil size={18} aria-hidden="true" />
                          </Button>
                          <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => del.mutate(t.id)} aria-label={`Delete ${t.note || 'transaction'}`}>
                            <Trash2 size={18} aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile: list */}
            <ul className="divide-y divide-gray-100 md:hidden">
              {rows.map((t) => (
                <li key={t.id} className="p-3 text-sm">
                  {/* Note and amount on one line; the note gets the full width and wraps if long. */}
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 break-words font-medium">{t.note || (t.kind === 'transfer' ? 'Transfer' : catName(t.category_id))}</p>
                    <span className={`shrink-0 whitespace-nowrap font-medium tabular-nums ${amountClass(t.kind)}`}>
                      {t.kind === 'transfer' ? '⇄ ' : t.kind === 'income' ? '+' : '−'}{formatMoney(Number(t.amount), findAccount(t.account_id)?.currency ?? readDefaultCurrency())}
                    </span>
                  </div>
                  {/* Date, account and category wrap onto as many lines as needed; actions keep 44px touch areas with no extra row height. */}
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p className="min-w-0 text-xs leading-5 text-gray-600">
                      {t.occurred_on} · {t.kind === 'transfer' ? (
                        <span className="inline-flex max-w-full flex-wrap items-center gap-1 align-middle">{accNode(t.account_id)}<span aria-hidden="true">→</span>{accNode(t.to_account_id ?? '')}</span>
                      ) : (
                        <span className="inline-flex max-w-full flex-wrap items-center gap-1 align-middle">{accNode(t.account_id)}<span aria-hidden="true">·</span><span>{catName(t.category_id)}</span>{payName(t.payment_method_id) ? <><span aria-hidden="true">·</span><PaymentMarks name={payName(t.payment_method_id)} skip={shownNetworks(t)} /></> : null}</span>
                      )}
                    </p>
                    <div className="-my-2 flex shrink-0 items-center">
                      <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => setEditing(t)} aria-label={`Edit ${t.note || 'transaction'}`}>
                        <Pencil size={18} aria-hidden="true" />
                      </Button>
                      <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => del.mutate(t.id)} aria-label={`Delete ${t.note || 'transaction'}`}>
                        <Trash2 size={18} aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {filtered.length === 0 && <Empty>No transactions match this filter.</Empty>}

            {/* Totals and pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-4 py-3 text-sm">
              <p className="text-gray-600">
                <span className="font-medium text-gray-900 tabular-nums">{filtered.length}</span> transaction{filtered.length === 1 ? '' : 's'} ·
                {' '}In <span className="tabular-nums text-gray-900">{formatINR(income)}</span> · Out <span className="tabular-nums text-gray-900">{formatINR(expense)}</span>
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
