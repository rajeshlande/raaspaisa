import { Link } from 'react-router';
import { Plus, Trash2 } from 'lucide-react';
import { useAccounts, useCategories, useDeleteMutation, useTransactions } from '../hooks/data';
import { formatINR } from '../lib/format';
import { Button, Card, Empty, Page, ListSkeleton } from '../components/ui';

export function Transactions() {
  const txs = useTransactions();
  const accounts = useAccounts();
  const categories = useCategories();
  const del = useDeleteMutation('transactions', ['transactions']);
  const accName = (id: string) => accounts.data?.find((a) => a.id === id)?.name ?? '';
  const catName = (id: string | null) => categories.data?.find((c) => c.id === id)?.name ?? 'Uncategorised';

  return (
    <Page
      title="Transactions"
      action={
        <Link to="/transactions/new" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-gray-900 px-4 text-sm font-medium text-white">
          <Plus size={18} aria-hidden="true" />
          Add
        </Link>
      }
    >
      {txs.isLoading && <ListSkeleton rows={6} label="Loading transactions" />}
      {txs.data?.length === 0 && <Empty>No transactions yet.</Empty>}
      <Card className="p-0">
        <ul className="divide-y divide-gray-100">
          {txs.data?.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 p-4 text-sm">
              <div className="min-w-0">
                {t.kind === 'transfer' ? (
                  <>
                    <p className="truncate font-medium">{t.note || 'Transfer'}</p>
                    <p className="text-gray-600">{t.occurred_on} · {accName(t.account_id)} → {accName(t.to_account_id ?? '')}</p>
                  </>
                ) : (
                  <>
                    <p className="truncate font-medium">{t.note || catName(t.category_id)}</p>
                    <p className="text-gray-600">{t.occurred_on} · {accName(t.account_id)} · {catName(t.category_id)}</p>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className={t.kind === 'income' ? 'font-medium text-green-700' : 'font-medium'}>
                  {t.kind === 'transfer' ? '⇄ ' : t.kind === 'income' ? '+' : '−'}{formatINR(t.amount)}
                </span>
                <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => del.mutate(t.id)} aria-label={`Delete ${t.note || 'transaction'}`}>
                  <Trash2 size={18} aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}
