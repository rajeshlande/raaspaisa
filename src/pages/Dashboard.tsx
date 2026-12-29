import { Link } from 'react-router';
import { useAccounts, useTransactions } from '../hooks/data';
import { formatINR } from '../lib/format';
import { Card, Empty, Page } from '../components/ui';

export function Dashboard() {
  const accounts = useAccounts();
  const txs = useTransactions();
  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const thisMonth = (txs.data ?? []).filter((t) => t.occurred_on.startsWith(monthPrefix));
  const income = thisMonth.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = thisMonth.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);
  const openingTotal = (accounts.data ?? []).reduce((s, a) => s + Number(a.opening_balance), 0);
  const balance = openingTotal + (txs.data ?? []).reduce((s, t) => s + (t.kind === 'transfer' ? 0 : t.kind === 'income' ? t.amount : -t.amount), 0);

  return (
    <Page title="Dashboard">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-gray-600">Balance</p><p className="text-2xl font-semibold">{formatINR(balance)}</p></Card>
        <Card><p className="text-sm text-gray-600">Income this month</p><p className="text-2xl font-semibold">{formatINR(income)}</p></Card>
        <Card><p className="text-sm text-gray-600">Spent this month</p><p className="text-2xl font-semibold">{formatINR(expense)}</p></Card>
      </div>
      <Card>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-medium">Recent transactions</h2><Link className="text-sm underline" to="/transactions">View all</Link></div>
        {(txs.data ?? []).length === 0 ? <Empty>No transactions yet. Use the + button to add one.</Empty> : (
          <ul className="divide-y divide-gray-100">
            {(txs.data ?? []).slice(0, 5).map((t) => (
              <li key={t.id} className="flex justify-between py-2 text-sm"><span>{t.note || t.occurred_on}</span><span className={t.kind === 'income' ? 'text-green-700' : 'text-gray-900'}>{t.kind === 'transfer' ? '⇄ ' : t.kind === 'income' ? '+' : '−'}{formatINR(t.amount)}</span></li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  );
}
