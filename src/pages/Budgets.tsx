import { useMemo, useState, type FormEvent } from 'react';
import { useCategories, useDeleteBudget, useBudgets, useSaveBudget, useTransactionsSince } from '../hooks/data';
import { formatINR } from '../lib/format';
import { Button, Card, ChipGroup, Empty, ErrorText, Input, Page, ListSkeleton } from '../components/ui';

function monthStart(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

function monthLabel(iso: string): string {
  const [y, m] = iso.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function Budgets() {
  const now = new Date();
  const months = useMemo(() => {
    const list: string[] = [];
    for (let i = 5; i >= 0; i--) list.push(monthStart(new Date(now.getFullYear(), now.getMonth() - i, 1)));
    return list;
  }, [now.getFullYear(), now.getMonth()]); // eslint-disable-line react-hooks/exhaustive-deps
  const [month, setMonth] = useState(monthStart(now));

  const categories = useCategories();
  const budgets = useBudgets(month);
  // Same query key as Reports, so the data is shared. Covers the six months shown above.
  const txs = useTransactionsSince(months[0]);

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of txs.data ?? []) {
      if (t.kind !== 'expense' || !t.category_id || !t.occurred_on.startsWith(month.slice(0, 7))) continue;
      map.set(t.category_id, (map.get(t.category_id) ?? 0) + Number(t.amount));
    }
    return map;
  }, [txs.data, month]);

  const budgetByCategory = useMemo(() => {
    const map = new Map<string, { id: string; amount: number }>();
    for (const b of budgets.data ?? []) map.set(b.category_id, { id: b.id, amount: Number(b.amount) });
    return map;
  }, [budgets.data]);

  const expenseCategories = (categories.data ?? []).filter((c) => c.kind === 'expense');
  const nameOf = (id: string) => expenseCategories.find((c) => c.id === id)?.name ?? '';

  // A main category's spend includes its subcategories. Each transaction still counts once in the total.
  const rolledUp = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of expenseCategories) {
      const own = spentByCategory.get(c.id) ?? 0;
      const children = expenseCategories
        .filter((k) => k.parent_id === c.id)
        .reduce((s, k) => s + (spentByCategory.get(k.id) ?? 0), 0);
      map.set(c.id, own + children);
    }
    return map;
  }, [expenseCategories, spentByCategory]);

  const totalBudget = expenseCategories.reduce((s, c) => s + (budgetByCategory.get(c.id)?.amount ?? 0), 0);
  const totalSpent = [...spentByCategory.values()].reduce((s, v) => s + v, 0);
  const hasBudgets = totalBudget > 0;

  return (
    <Page title="Budgets">
      <ChipGroup label="Month" options={months.map((m) => ({ value: m, label: monthLabel(m) }))} value={month} onChange={setMonth} />

      {hasBudgets && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card><p className="text-sm text-gray-600">Budgeted</p><p className="text-2xl font-semibold">{formatINR(totalBudget)}</p></Card>
          <Card><p className="text-sm text-gray-600">Spent</p><p className="text-2xl font-semibold">{formatINR(totalSpent)}</p></Card>
          <Card>
            <p className="text-sm text-gray-600">{totalSpent > totalBudget ? 'Over by' : 'Left'}</p>
            <p className={`text-2xl font-semibold ${totalSpent > totalBudget ? 'text-red-700' : ''}`}>{formatINR(Math.abs(totalBudget - totalSpent))}</p>
          </Card>
        </div>
      )}

      {(categories.isLoading || budgets.isLoading) && <ListSkeleton rows={5} label="Loading budgets" />}
      {!categories.isLoading && expenseCategories.length === 0 && <Empty>No expense categories yet. They are set up when you sign up.</Empty>}

      <ul className="grid gap-3">
        {expenseCategories.map((c) => (
          <BudgetRow
            key={`${c.id}-${month}`}
            categoryId={c.id}
            name={c.parent_id ? `${nameOf(c.parent_id)} › ${c.name}` : c.name}
            month={month}
            budgetId={budgetByCategory.get(c.id)?.id ?? null}
            budget={budgetByCategory.get(c.id)?.amount ?? null}
            spent={rolledUp.get(c.id) ?? 0}
          />
        ))}
      </ul>
      <ErrorText error={txs.error} />
    </Page>
  );
}

function BudgetRow({ categoryId, name, month, budgetId, budget, spent }: {
  categoryId: string; name: string; month: string; budgetId: string | null; budget: number | null; spent: number;
}) {
  const [value, setValue] = useState<string>(budget === null ? '' : String(budget));
  const save = useSaveBudget();
  const remove = useDeleteBudget();
  const over = budget !== null && spent > budget;
  const share = budget ? Math.min(100, (spent / budget) * 100) : 0;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const amount = Number(value);
    if (!value) {
      if (budgetId) remove.mutate(budgetId);
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) return;
    save.mutate({ category_id: categoryId, month, amount: Math.round(amount * 100) / 100 });
  }

  const dirty = value !== (budget === null ? '' : String(budget));

  return (
    <li>
      <Card className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{name}</p>
            <p className={`text-sm ${over ? 'font-semibold text-red-700' : 'text-gray-600'}`}>
              {budget === null ? `Spent ${formatINR(spent)}, no budget set` : over ? `Over by ${formatINR(spent - budget)}` : `${formatINR(budget - spent)} left of ${formatINR(budget)}`}
            </p>
          </div>
        </div>
        {budget !== null && (
          <div className="h-2 w-full rounded bg-gray-100" role="meter" aria-label={`${name} spent`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share)}>
            <div className={`h-2 rounded ${over ? 'bg-red-700' : 'bg-gray-900'}`} style={{ width: `${share}%` }} />
          </div>
        )}
        <form onSubmit={onSubmit} className="flex items-end gap-2">
          <label className="grid flex-1 gap-1 text-sm font-medium text-gray-800">
            Monthly budget (₹)
            <Input type="number" inputMode="decimal" step="0.01" min="0" placeholder="Not set" value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
          <Button type="submit" variant={dirty ? 'primary' : 'ghost'} disabled={!dirty || save.isPending || remove.isPending}>
            {value ? 'Save' : 'Clear'}
          </Button>
        </form>
        <ErrorText error={save.error ?? remove.error} />
      </Card>
    </li>
  );
}
