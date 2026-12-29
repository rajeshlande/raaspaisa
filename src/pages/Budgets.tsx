import { useMemo, useState, type FormEvent } from "react";
import { format, parseISO } from "date-fns";
import { useBudgets, useCategories, useHiddenItems, useTableWrite, useTransactions } from "@/hooks/data";
import type { Category } from "@/lib/types";
import { inr, monthKey } from "@/lib/format";
import { Button, Card, Field, Input, LoadingBlock, Select, StatCard } from "@/components/ui";
import { errorMessage } from "@/lib/utils";

/**
 * Monthly budgets for expense categories. Spend is computed from this month's
 * expense transactions in the category and its subcategories. Transfers and
 * income never count. Over and under are shown as text, not color alone.
 */
export function Budgets() {
  const [month, setMonth] = useState(monthKey());
  const categories = useCategories();
  const budgets = useBudgets(month);
  const transactions = useTransactions();
  const hidden = useHiddenItems();

  const cats = categories.data ?? [];
  const catById = useMemo(() => new Map(cats.map((c) => [c.id, c])), [cats]);
  const hiddenIds = useMemo(
    () => new Set((hidden.data ?? []).filter((h) => h.item_type === "category").map((h) => h.item_id)),
    [hidden.data],
  );

  // Spend for each category in the selected month, rolled up from its subcategories.
  const spentFor = useMemo(() => {
    const childIds = new Map<string, string[]>();
    for (const c of cats) {
      if (c.parent_id) childIds.set(c.parent_id, [...(childIds.get(c.parent_id) ?? []), c.id]);
    }
    const byCat = new Map<string, number>();
    for (const t of transactions.data ?? []) {
      if (t.type !== "expense" || !t.category_id || !t.occurred_on.startsWith(month)) continue;
      byCat.set(t.category_id, (byCat.get(t.category_id) ?? 0) + t.amount);
    }
    return (categoryId: string) => {
      const ids = [categoryId, ...(childIds.get(categoryId) ?? [])];
      return ids.reduce((sum, id) => sum + (byCat.get(id) ?? 0), 0);
    };
  }, [cats, transactions.data, month]);

  const label = (c: Category | undefined) => {
    if (!c) return "Category";
    const parent = c.parent_id ? catById.get(c.parent_id) : undefined;
    return parent ? `${parent.name} › ${c.name}` : c.name;
  };

  const rows = (budgets.data ?? []).map((b) => {
    const spent = spentFor(b.category_id);
    return { ...b, spent, left: b.amount - spent };
  }).sort((a, b) => label(catById.get(a.category_id)).localeCompare(label(catById.get(b.category_id))));

  const totalBudget = rows.reduce((s, r) => s + r.amount, 0);
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0);

  const loading = categories.isLoading || budgets.isLoading || transactions.isLoading;

  return (
    <div className="flex flex-col gap-lg">
      <header className="flex flex-wrap items-end justify-between gap-md">
        <div>
          <h1>Budgets</h1>
          <p className="text-[14px] text-secondary">Set a monthly limit for an expense category. Subcategory spending counts toward its parent.</p>
        </div>
        <div className="w-[200px]">
          <Field label="Month">{(id) => <Input id={id} type="month" value={month} onChange={(e) => setMonth(e.target.value)} />}</Field>
        </div>
      </header>

      {loading ? (
        <LoadingBlock label="Loading budgets" />
      ) : (
        <>
          <section aria-label="Month summary" className="grid grid-cols-1 gap-md sm:grid-cols-3">
            <StatCard label="Budgeted" value={inr(totalBudget)} hint={format(parseISO(`${month}-01`), "MMMM yyyy")} />
            <StatCard label="Spent" value={inr(totalSpent)} />
            <StatCard
              label={totalBudget - totalSpent < 0 ? "Over budget" : "Left to spend"}
              value={inr(Math.abs(totalBudget - totalSpent))}
            />
          </section>

          <BudgetForm month={month} existing={rows} hiddenIds={hiddenIds} cats={cats} label={label} />

          <Card className="flex flex-col gap-md">
            <h2>This month</h2>
            {rows.length === 0 ? (
              <p className="text-[14px] text-secondary">No budgets for this month yet. Add one above.</p>
            ) : (
              <ul className="flex flex-col gap-md" aria-label="Budgets">
                {rows.map((r) => (
                  <BudgetRow key={r.id} name={label(catById.get(r.category_id))} amount={r.amount} spent={r.spent} left={r.left} id={r.id} />
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function BudgetRow({
  id,
  name,
  amount,
  spent,
  left,
}: {
  id: string;
  name: string;
  amount: number;
  spent: number;
  left: number;
}) {
  const write = useTableWrite("budgets");
  const pct = amount > 0 ? Math.min(100, Math.round((spent / amount) * 100)) : 0;
  return (
    <li className="flex flex-col gap-xs">
      <div className="flex items-center justify-between gap-sm">
        <span className="truncate text-[14px] font-medium">{name}</span>
        <Button variant="ghost" size="sm" disabled={write.isPending} onClick={() => write.mutate({ id, remove: true })}>
          Remove
        </Button>
      </div>
      <div
        role="progressbar"
        aria-label={`${name} spent`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="h-[8px] w-full overflow-hidden rounded-full bg-surface-muted"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex flex-wrap justify-between gap-xs text-[12px] text-secondary">
        <span>Spent {inr(spent)} of {inr(amount)}</span>
        <span className="font-medium text-on-surface">
          {left < 0 ? `Over by ${inr(-left)}` : `${inr(left)} left`}
        </span>
      </div>
    </li>
  );
}

function BudgetForm({
  month,
  existing,
  hiddenIds,
  cats,
  label,
}: {
  month: string;
  existing: { id: string; category_id: string; amount: number }[];
  hiddenIds: Set<string>;
  cats: Category[];
  label: (c: Category | undefined) => string;
}) {
  const write = useTableWrite("budgets");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Only expense categories the user has not hidden (and whose parent is not hidden).
  const choices = cats.filter(
    (c) => c.kind === "expense" && !hiddenIds.has(c.id) && !(c.parent_id && hiddenIds.has(c.parent_id)),
  );

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!categoryId) return setError("Choose a category.");
    const value = Number(amount.replace(/,/g, ""));
    if (!Number.isFinite(value) || value <= 0) return setError("Enter an amount greater than 0.");
    const current = existing.find((b) => b.category_id === categoryId);
    try {
      if (current) {
        await write.mutateAsync({ id: current.id, values: { amount: value } });
      } else {
        await write.mutateAsync({ values: { category_id: categoryId, month: `${month}-01`, amount: value } });
      }
      setAmount("");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Card className="flex flex-col gap-md">
      <h2>Set a budget</h2>
      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-sm sm:grid-cols-[1fr_180px_auto] sm:items-end">
        <Field label="Category" hint="Choosing one that already has a budget updates it.">
          {(id) => (
            <Select id={id} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">Choose…</option>
              {choices.map((c) => (
                <option key={c.id} value={c.id}>{label(c)}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Monthly limit (₹)">
          {(id) => <Input id={id} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />}
        </Field>
        <Button type="submit" disabled={write.isPending}>Save</Button>
      </form>
      {error && <p role="alert" className="text-[14px]">{error}</p>}
    </Card>
  );
}
