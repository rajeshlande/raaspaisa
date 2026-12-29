import { Link } from 'react-router';
import { Plus } from 'lucide-react';
import { useAccounts, useCategories, useTransactions } from '../hooks/data';
import { formatINR } from '../lib/format';
import { Card, Empty } from '../components/ui';

function greeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function Dashboard() {
  const accounts = useAccounts();
  const txs = useTransactions();
  const categories = useCategories();

  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const all = txs.data ?? [];
  const thisMonth = all.filter((t) => t.occurred_on.startsWith(monthPrefix));
  const income = thisMonth.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = thisMonth.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);
  const net = income - expense;
  const openingTotal = (accounts.data ?? []).reduce((s, a) => s + Number(a.opening_balance), 0);
  const balance = openingTotal + all.reduce((s, t) => s + (t.kind === 'transfer' ? 0 : t.kind === 'income' ? t.amount : -t.amount), 0);

  // Spending this month by main category. Subcategory spend rolls up to its main category.
  const catById = new Map((categories.data ?? []).map((c) => [c.id, c]));
  const mainOf = (id: string | null) => {
    if (!id) return null;
    const c = catById.get(id);
    if (!c) return null;
    return c.parent_id ? catById.get(c.parent_id) ?? c : c;
  };
  const byMain = new Map<string, { name: string; total: number }>();
  for (const t of thisMonth) {
    if (t.kind !== 'expense') continue;
    const main = mainOf(t.category_id);
    const key = main?.id ?? 'uncategorised';
    const entry = byMain.get(key) ?? { name: main?.name ?? 'Uncategorised', total: 0 };
    entry.total += t.amount;
    byMain.set(key, entry);
  }
  const topSpend = [...byMain.values()].sort((a, b) => b.total - a.total).slice(0, 5);
  const topMax = topSpend[0]?.total ?? 0;

  const recent = all.slice(0, 5);
  const loaded = !txs.isPending && !accounts.isPending;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6 p-4 md:p-8">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-gray-600">{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-2xl font-semibold text-gray-900">{greeting(now.getHours())}</h1>
        </div>
        <Link to="/transactions/new" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-gray-900 px-4 text-sm font-medium text-white hover:bg-gray-800 md:hidden">
          <Plus size={18} aria-hidden="true" />Add
        </Link>
      </header>

      <Card className="p-5">
        <p className="text-sm text-gray-600">Total balance</p>
        <p className="mt-1 text-3xl font-semibold tabular-nums text-gray-900">{formatINR(balance)}</p>
        <p className="mt-3 text-sm text-gray-600">
          This month: <span className={net >= 0 ? 'font-medium text-green-700' : 'font-medium text-red-700'}>{net >= 0 ? '+' : '−'}{formatINR(Math.abs(net))}</span> net
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-sm text-gray-600">Income</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-gray-900">{formatINR(income)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-gray-600">Spent</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-gray-900">{formatINR(expense)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-gray-600">Left over</p>
          <p className={`mt-1 text-xl font-semibold tabular-nums ${net >= 0 ? 'text-green-700' : 'text-red-700'}`}>{formatINR(net)}</p>
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-medium">Where the money went</h2>
          <Link className="text-sm text-gray-700 underline" to="/reports">Reports</Link>
        </div>
        {topSpend.length === 0 ? (
          <p className="text-sm text-gray-600">No spending this month yet.</p>
        ) : (
          <ul className="grid gap-3">
            {topSpend.map((row) => (
              <li key={row.name}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="truncate pr-3 text-gray-800">{row.name}</span>
                  <span className="shrink-0 tabular-nums text-gray-900">{formatINR(row.total)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-100" role="presentation">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.max(4, (row.total / topMax) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-medium">Recent transactions</h2>
          <Link className="text-sm text-gray-700 underline" to="/transactions">View all</Link>
        </div>
        {!loaded ? (
          <p className="py-4 text-sm text-gray-600">Loading…</p>
        ) : recent.length === 0 ? (
          <Empty>No transactions yet. Add your first one to see it here.</Empty>
        ) : (
          <ul className="divide-y divide-gray-100">
            {recent.map((t) => {
              const cat = t.category_id ? catById.get(t.category_id) : undefined;
              const label = t.kind === 'transfer' ? 'Transfer' : cat?.name ?? (t.kind === 'income' ? 'Income' : 'Expense');
              const sign = t.kind === 'transfer' ? '⇄ ' : t.kind === 'income' ? '+' : '−';
              return (
                <li key={t.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-gray-900">{t.note || label}</p>
                    <p className="truncate text-xs text-gray-600">{label} · {shortDate(t.occurred_on)}</p>
                  </div>
                  <span className={`shrink-0 tabular-nums ${t.kind === 'income' ? 'text-green-700' : 'text-gray-900'}`}>{sign}{formatINR(t.amount)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}
