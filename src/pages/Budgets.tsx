import { useMemo, useState, type FormEvent } from 'react';
import { useCategories, useDeleteBudget, useBudgets, useSaveBudget, useTransactionsSince } from '../hooks/data';
import { formatINR } from '../lib/format';
import { isOffset } from '../lib/finance';
import { Button, Card, Empty, ErrorText, Input, Page, ListSkeleton, Select } from '../components/ui';

type Filter = 'all' | 'risk';

// A budget is "at risk" once spending reaches this share of its limit.
const AT_RISK = 0.9;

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
  const [filter, setFilter] = useState<Filter>('all');

  const categories = useCategories();
  const budgets = useBudgets(month);
  // Same query key as Reports, so the data is shared. Covers the six months shown above.
  const txs = useTransactionsSince(months[0]);

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    const rows = txs.data ?? [];
    for (const t of rows) {
      if (t.kind !== 'expense' || !t.category_id || !t.occurred_on.startsWith(month.slice(0, 7))) continue;
      map.set(t.category_id, (map.get(t.category_id) ?? 0) + Number(t.amount));
    }
    // A refund or cashback lowers the budget of the category it refunds (if that purchase is in the loaded months).
    const byId = new Map(rows.map((t) => [t.id, t]));
    for (const t of rows) {
      if (!isOffset(t) || !t.occurred_on.startsWith(month.slice(0, 7))) continue;
      const original = byId.get(t.refund_of_id as string);
      if (!original?.category_id) continue;
      map.set(original.category_id, (map.get(original.category_id) ?? 0) - Number(t.amount));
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

  const atRiskCount = expenseCategories.filter((c) => {
    const b = budgetByCategory.get(c.id)?.amount;
    return b !== undefined && b > 0 && (rolledUp.get(c.id) ?? 0) >= b * AT_RISK;
  }).length;
  const visibleCategories = expenseCategories.filter((c) => {
    if (filter === 'all') return true;
    const b = budgetByCategory.get(c.id)?.amount;
    return b !== undefined && b > 0 && (rolledUp.get(c.id) ?? 0) >= b * AT_RISK;
  });

  return (
    <Page
      title="Budgets"
      action={
        <Select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">
          {months.map((m) => (
            <option key={m} value={m}>{monthLabel(m)}</option>
          ))}
        </Select>
      }
    >
      {hasBudgets && (
        <Card className="p-0">
          <div className="grid divide-y divide-gray-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-5">
              <p className="text-sm text-gray-600">Planned</p>
              <p className="mt-1 text-2xl font-medium tabular-nums">{formatINR(totalBudget)}</p>
              <p className="text-xs text-gray-600">Monthly limits</p>
            </div>
            <div className="p-5">
              <p className="text-sm text-gray-600">Spent</p>
              <p className="mt-1 text-2xl font-medium tabular-nums">{formatINR(totalSpent)}</p>
              <p className="text-xs text-gray-600">In budgeted categories</p>
            </div>
            <div className="p-5">
              <p className="text-sm text-gray-600">{totalSpent > totalBudget ? 'Over by' : 'Remaining'}</p>
              <p className={`mt-1 text-2xl font-medium tabular-nums ${totalSpent > totalBudget ? 'text-red-700' : ''}`}>{formatINR(Math.abs(totalBudget - totalSpent))}</p>
              <p className="text-xs text-gray-600">{totalBudget > 0 ? `${Math.round((totalSpent / totalBudget) * 100)}% used` : ''}</p>
            </div>
          </div>
        </Card>
      )}

      <div role="radiogroup" aria-label="Show budgets" className="inline-flex gap-1 rounded-xl bg-gray-100 p-1">
        {([
          { value: 'all', label: 'All budgets', count: expenseCategories.length },
          { value: 'risk', label: 'At risk', count: atRiskCount },
        ] as const).map((f) => (
          <button
            type="button"
            key={f.value}
            role="radio"
            aria-checked={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium ${filter === f.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
          >
            {f.label}
            <span className="rounded bg-gray-100 px-1.5 text-xs tabular-nums text-gray-700">{f.count}</span>
          </button>
        ))}
      </div>

      {(categories.isLoading || budgets.isLoading) && <ListSkeleton rows={5} label="Loading budgets" />}
      {!categories.isLoading && expenseCategories.length === 0 && <Empty>No expense categories yet. They are set up when you sign up.</Empty>}
      {filter === 'risk' && visibleCategories.length === 0 && expenseCategories.length > 0 && (
        <Empty>No budgets are at risk this month.</Empty>
      )}

      {visibleCategories.length > 0 && (
        <Card className="p-0">
          <ul className="divide-y divide-gray-200">
            {visibleCategories.map((c) => (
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
        </Card>
      )}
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
    <li className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] md:items-center md:gap-6">
      <div className="min-w-0">
        <p className="truncate font-medium">{name}</p>
        <p className={`text-sm tabular-nums ${over ? 'font-medium text-red-700' : 'text-gray-600'}`}>
          {budget === null ? `Spent ${formatINR(spent)}, no budget set` : over ? `Over by ${formatINR(spent - budget)}` : `${formatINR(budget - spent)} left of ${formatINR(budget)}`}
        </p>
      </div>

      {budget !== null ? (
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100" role="meter" aria-label={`${name} spent`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share)}>
            <div className={`h-2 rounded-full ${over ? 'bg-red-700' : 'bg-blue-600'}`} style={{ width: `${share}%` }} />
          </div>
          <span className="w-10 text-right text-sm tabular-nums text-gray-600">{Math.round(share)}%</span>
        </div>
      ) : (
        <span className="text-sm text-gray-600">No limit</span>
      )}

      <form onSubmit={onSubmit} className="flex items-end gap-2">
        <label className="grid gap-1 text-sm font-medium text-gray-900">
          <span className="sr-only">Monthly budget for {name} (₹)</span>
          <Input type="number" inputMode="decimal" step="0.01" min="0" placeholder="Not set" value={value} onChange={(e) => setValue(e.target.value)} />
        </label>
        <Button type="submit" variant={dirty ? 'primary' : 'ghost'} disabled={!dirty || save.isPending || remove.isPending}>
          {value ? 'Save' : 'Clear'}
        </Button>
      </form>
      <div className="md:col-span-3"><ErrorText error={save.error ?? remove.error} /></div>
    </li>
  );
}
