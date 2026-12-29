import { useMemo, useState, type FormEvent } from "react";
import { Badge, Button, Card, EmptyState, Field, Input, LoadingBlock, Modal, Select, Textarea } from "@/components/ui";
import { useAccounts, useCategories, useHiddenItems, useMonthTotals, usePaymentMethods, useTableWrite, useTransactionPage } from "@/hooks/data";
import { monthKey, fmtDate, inrPrecise, parseAmount, todayISO } from "@/lib/format";
import { inr } from "@/lib/format";
import type { Account, Category, Transaction, TxType } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

const TYPE_LABEL: Record<TxType, string> = { income: "Income", expense: "Expense", transfer: "Transfer" };

export function Transactions() {
  const accounts = useAccounts();
  const categories = useCategories();
  const [typeFilter, setTypeFilter] = useState<"all" | TxType>("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [month, setMonth] = useState(monthKey());
  const [editing, setEditing] = useState<Transaction | "new" | null>(null);

  const paymentMethods = usePaymentMethods();
  const accountName = useMemo(() => new Map((accounts.data ?? []).map((a) => [a.id, a.name])), [accounts.data]);
  const catName = useMemo(() => new Map((categories.data ?? []).map((c) => [c.id, c.name])), [categories.data]);
  const pmName = useMemo(() => new Map((paymentMethods.data ?? []).map((p) => [p.id, p.name])), [paymentMethods.data]);

  // The list is paged and filtered on the server; totals cover the whole month.
  const page = useTransactionPage({ month, type: typeFilter, accountId: accountFilter });
  const totalsQuery = useMonthTotals(month);
  const rows = useMemo(() => (page.data?.pages ?? []).flatMap((p) => p.rows), [page.data]);
  const matching = page.data?.pages[0]?.count ?? 0;
  const totals = totalsQuery.data ?? { income: 0, expense: 0, net: 0 };
  const loading = page.isLoading || accounts.isLoading;
  const hasAccounts = (accounts.data ?? []).length > 0;

  return (
    <div className="flex flex-col gap-lg">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1>Transactions</h1>
          <p className="text-[14px] text-secondary">Income, expenses, and transfers between your accounts.</p>
        </div>
        <Button onClick={() => setEditing("new")} disabled={!hasAccounts}>Add transaction</Button>
      </header>

      {!loading && !hasAccounts && (
        <EmptyState title="Add an account first" body="Every transaction belongs to an account. Create one in Accounts, then come back here." />
      )}

      <Card className="grid grid-cols-1 gap-sm sm:grid-cols-4">
        <Field label="Month">{(id) => <Input id={id} type="month" value={month} onChange={(e) => setMonth(e.target.value)} />}</Field>
        <Field label="Type">
          {(id) => (
            <Select id={id} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as "all" | TxType)}>
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="transfer">Transfer</option>
            </Select>
          )}
        </Field>
        <Field label="Account">
          {(id) => (
            <Select id={id} value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)}>
              <option value="all">All accounts</option>
              {(accounts.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          )}
        </Field>
        <div className="flex flex-col justify-end gap-xs text-[14px]">
          <span className="text-secondary">In {inr(totals.income)} · Out {inr(totals.expense)}</span>
          <span className="tabular font-medium">Net {totals.net < 0 ? "−" : "+"}{inr(Math.abs(totals.net))}</span>
        </div>
      </Card>

      {loading && <LoadingBlock label="Loading transactions" />}
      {page.error && <p role="alert" className="text-[14px]">{errorMessage(page.error)}</p>}
      {!loading && rows.length === 0 && hasAccounts && (
        <EmptyState title="Nothing matches these filters" body="Try another month or clear the type and account filters." />
      )}

      {rows.length > 0 && (
        <ul className="flex flex-col divide-y divide-border-subtle overflow-hidden rounded-md bg-surface">
          {rows.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => setEditing(t)}
                className="flex min-h-[56px] w-full items-center justify-between gap-md px-md py-sm text-left hover:bg-surface-muted"
              >
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">
                    {t.note || (t.category_id ? catName.get(t.category_id) : null) || TYPE_LABEL[t.type]}
                  </p>
                  <p className="truncate text-[12px] text-secondary">
                    {fmtDate(t.occurred_on)} · {accountName.get(t.account_id) ?? "Account"}
                    {t.type === "transfer" && ` → ${accountName.get(t.to_account_id ?? "") ?? "Account"}`}
                    {t.payment_method_id && pmName.get(t.payment_method_id) ? ` · ${pmName.get(t.payment_method_id)}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-sm">
                  <Badge>{TYPE_LABEL[t.type]}</Badge>
                  <span className="tabular min-w-[96px] text-right text-[14px] font-medium">
                    {t.type === "income" ? "+" : t.type === "expense" ? "−" : ""}
                    {inrPrecise(t.amount)}
                  </span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {rows.length > 0 && (
        <div className="flex flex-col items-start gap-sm">
          <p className="text-[12px] text-secondary">Showing {rows.length} of {matching}</p>
          {page.hasNextPage && (
            <Button variant="secondary" onClick={() => void page.fetchNextPage()} disabled={page.isFetchingNextPage}>
              {page.isFetchingNextPage ? "Loading more" : "Load more"}
            </Button>
          )}
        </div>
      )}

      <Modal
        open={editing !== null}
        title={editing === "new" || !editing ? "Add transaction" : "Edit transaction"}
        onClose={() => setEditing(null)}
      >
        {editing !== null && (
          <TransactionForm
            key={editing === "new" ? "new" : editing.id}
            initial={editing === "new" ? null : editing}
            accounts={accounts.data ?? []}
            onDone={() => setEditing(null)}
          />
        )}
      </Modal>
    </div>
  );
}

/**
 * Income / expense / transfer entry. `defaults` lets other pages pre-fill it
 * (e.g. "Record spend" on a card, or "Record payment" into a card).
 */
export function TransactionForm({
  initial,
  accounts,
  defaults,
  onDone,
}: {
  initial: Transaction | null;
  accounts: Account[];
  defaults?: Partial<Pick<Transaction, "type" | "account_id" | "to_account_id">>;
  onDone: () => void;
}) {
  const categories = useCategories();
  const paymentMethods = usePaymentMethods();
  const hidden = useHiddenItems();
  const write = useTableWrite("transactions");

  const [type, setType] = useState<TxType>(initial?.type ?? defaults?.type ?? "expense");
  const [paymentId, setPaymentId] = useState(initial?.payment_method_id ?? "");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [date, setDate] = useState(initial?.occurred_on ?? todayISO());
  const [accountId, setAccountId] = useState(initial?.account_id ?? defaults?.account_id ?? accounts[0]?.id ?? "");
  const [toAccountId, setToAccountId] = useState(initial?.to_account_id ?? defaults?.to_account_id ?? "");
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [error, setError] = useState<string | null>(null);

  const kind = type === "income" ? "income" : "expense";
  // Hidden items are left out of pickers, except the one already on this transaction.
  const hiddenCats = new Set((hidden.data ?? []).filter((h) => h.item_type === "category").map((h) => h.item_id));
  const hiddenPms = new Set((hidden.data ?? []).filter((h) => h.item_type === "payment_method").map((h) => h.item_id));
  const catById = new Map((categories.data ?? []).map((c) => [c.id, c]));
  // A subcategory is left out when it or its parent is hidden.
  const isCatHidden = (c: Category) => hiddenCats.has(c.id) || (c.parent_id !== null && hiddenCats.has(c.parent_id));
  const cats = (categories.data ?? []).filter(
    (c) => c.kind === kind && (!isCatHidden(c) || c.id === initial?.category_id),
  );
  const catLabel = (c: Category) => {
    const parent = c.parent_id ? catById.get(c.parent_id) : undefined;
    return parent ? `${parent.name} › ${c.name}` : c.name;
  };
  const pmOptions = (paymentMethods.data ?? []).filter(
    (p) => !hiddenPms.has(p.id) || p.id === initial?.payment_method_id,
  );

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const amt = parseAmount(amount);
    if (Number.isNaN(amt) || amt <= 0) return setError("Enter an amount greater than zero.");
    if (!accountId) return setError("Choose an account.");
    if (type === "transfer") {
      if (!toAccountId) return setError("Choose the account the money moves to.");
      if (toAccountId === accountId) return setError("Pick two different accounts for a transfer.");
    }
    try {
      await write.mutateAsync({
        id: initial?.id,
        values: {
          type,
          amount: amt,
          occurred_on: date,
          account_id: accountId,
          to_account_id: type === "transfer" ? toAccountId : null,
          category_id: type === "transfer" ? null : categoryId || null,
          payment_method_id: type === "transfer" ? null : paymentId || null,
          note: note.trim() || null,
        },
      });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function onDelete() {
    if (!initial) return;
    if (!window.confirm("Delete this transaction? Balances will update.")) return;
    try {
      await write.mutateAsync({ id: initial.id, remove: true });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-md">
      <Field label="Type">
        {(id) => (
          <Select id={id} value={type} onChange={(e) => setType(e.target.value as TxType)}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
            <option value="transfer">Transfer between accounts</option>
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-sm">
        <Field label="Amount (₹)" hint="Numbers only">
          {(id) => <Input id={id} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />}
        </Field>
        <Field label="Date">{(id) => <Input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
      </div>
      <Field label={type === "transfer" ? "From account" : "Account"}>
        {(id) => (
          <Select id={id} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        )}
      </Field>
      {type === "transfer" ? (
        <Field label="To account" hint="Paying a credit card? Choose the card here.">
          {(id) => (
            <Select id={id} value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
              <option value="">Choose…</option>
              {accounts.filter((a) => a.id !== accountId).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
          )}
        </Field>
      ) : (
        <>
          <Field label="Category">
            {(id) => (
              <Select id={id} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Uncategorised</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{catLabel(c)}</option>)}
              </Select>
            )}
          </Field>
          <Field label="Payment method" hint="How the money moved. Manage these in Settings.">
            {(id) => (
              <Select id={id} value={paymentId} onChange={(e) => setPaymentId(e.target.value)}>
                <option value="">Not recorded</option>
                {pmOptions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            )}
          </Field>
        </>
      )}
      <Field label="Note (optional)">{(id) => <Textarea id={id} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
      {error && <p role="alert" className="text-[14px]">{error}</p>}
      <div className="flex items-center justify-between gap-sm pt-sm">
        {initial ? <Button type="button" variant="ghost" onClick={onDelete}>Delete</Button> : <span />}
        <Button type="submit" disabled={write.isPending}>{write.isPending ? "Saving…" : "Save transaction"}</Button>
      </div>
    </form>
  );
}
