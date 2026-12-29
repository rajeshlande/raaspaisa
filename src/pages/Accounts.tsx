import { useMemo, useState, type FormEvent } from "react";
import { Button, Card, EmptyState, Field, Input, LoadingBlock, Modal, Select, Badge } from "@/components/ui";
import { useAccounts, useTableWrite, useTransactions } from "@/hooks/data";
import { accountBalance, isLiability } from "@/lib/finance";
import { inrPrecise, parseAmount } from "@/lib/format";
import { ACCOUNT_TYPE_LABEL, type Account, type AccountType } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

const TYPE_OPTIONS = Object.keys(ACCOUNT_TYPE_LABEL) as AccountType[];

export function Accounts() {
  const accounts = useAccounts();
  const txs = useTransactions();
  const [editing, setEditing] = useState<Account | "new" | null>(null);

  const balances = useMemo(
    () => new Map((accounts.data ?? []).map((a) => [a.id, accountBalance(a, txs.data ?? [])])),
    [accounts.data, txs.data],
  );

  const loading = accounts.isLoading || txs.isLoading;
  const error = accounts.error ?? txs.error;

  return (
    <div className="flex flex-col gap-lg">
      <header className="flex items-center justify-between gap-md">
        <div>
          <h1>Accounts</h1>
          <p className="text-[14px] text-secondary">Balances are calculated from your transactions.</p>
        </div>
        <Button onClick={() => setEditing("new")}>Add account</Button>
      </header>

      {loading && <LoadingBlock label="Loading accounts" />}
      {error && <p role="alert" className="text-[14px]">{errorMessage(error)}</p>}
      {accounts.data && accounts.data.length === 0 && (
        <EmptyState
          title="No accounts yet"
          body="Add a bank, wallet, or cash account so your income and expenses have somewhere to land."
          action={<Button onClick={() => setEditing("new")}>Add your first account</Button>}
        />
      )}

      {accounts.data && accounts.data.length > 0 && (
        <ul className="flex flex-col gap-sm">
          {accounts.data.map((a) => {
            const bal = balances.get(a.id) ?? 0;
            const owed = isLiability(a);
            return (
              <li key={a.id}>
                <Card className="flex items-center justify-between gap-md">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.name}</p>
                    <p className="text-[14px] text-secondary">{ACCOUNT_TYPE_LABEL[a.type]}</p>
                  </div>
                  <div className="flex items-center gap-md">
                    <div className="text-right">
                      <p className="tabular font-medium">{inrPrecise(bal)}</p>
                      <p className="text-[12px] text-secondary">{owed ? "Owed" : "Balance"}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setEditing(a)}>Edit</Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={editing !== null} title={editing === "new" || !editing ? "Add account" : "Edit account"} onClose={() => setEditing(null)}>
        {editing !== null && (
          <AccountForm key={editing === "new" ? "new" : editing.id} initial={editing === "new" ? null : editing} onDone={() => setEditing(null)} />
        )}
      </Modal>
    </div>
  );
}

/**
 * Create/edit an account. Pass `fixedType` to lock the type (e.g. credit cards
 * from the Credit cards page). Opening balance for liabilities = amount already owed.
 */
export function AccountForm({
  initial,
  fixedType,
  onDone,
}: {
  initial: Account | null;
  fixedType?: AccountType;
  onDone: () => void;
}) {
  const write = useTableWrite("accounts");
  const [name, setName] = useState(initial?.name ?? "");
  const [type, setType] = useState<AccountType>(fixedType ?? initial?.type ?? "bank");
  const [opening, setOpening] = useState(initial ? String(initial.opening_balance) : "0");
  const [limit, setLimit] = useState(initial?.credit_limit != null ? String(initial.credit_limit) : "");
  const [billingDay, setBillingDay] = useState(initial?.billing_day ? String(initial.billing_day) : "");
  const [dueDay, setDueDay] = useState(initial?.due_day ? String(initial.due_day) : "");
  const [error, setError] = useState<string | null>(null);

  const isCard = type === "credit_card";
  const liability = type === "credit_card" || type === "liability";

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const openingNum = parseAmount(opening || "0");
    if (!name.trim()) return setError("Give this account a name, like “HDFC Savings”.");
    if (Number.isNaN(openingNum) || openingNum < 0) return setError("Opening balance must be zero or more.");

    const values: Record<string, unknown> = {
      name: name.trim(),
      type,
      opening_balance: openingNum,
      credit_limit: null,
      billing_day: null,
      due_day: null,
    };
    if (isCard) {
      const limitNum = parseAmount(limit);
      const bill = Number(billingDay);
      const due = Number(dueDay);
      if (Number.isNaN(limitNum) || limitNum <= 0) return setError("Enter the card's credit limit.");
      if (!(bill >= 1 && bill <= 31)) return setError("Billing day must be between 1 and 31.");
      if (!(due >= 1 && due <= 31)) return setError("Due day must be between 1 and 31.");
      values.credit_limit = limitNum;
      values.billing_day = bill;
      values.due_day = due;
    }

    try {
      await write.mutateAsync({ id: initial?.id, values });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function onDelete() {
    if (!initial) return;
    if (!window.confirm(`Delete “${initial.name}” and all its transactions? This can't be undone.`)) return;
    try {
      await write.mutateAsync({ id: initial.id, remove: true });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-md">
      <Field label="Name">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
      <Field label="Type">
        {(id) => (
          <Select id={id} value={type} disabled={Boolean(fixedType)} onChange={(e) => setType(e.target.value as AccountType)}>
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>{ACCOUNT_TYPE_LABEL[t]}</option>
            ))}
          </Select>
        )}
      </Field>
      <Field
        label={liability ? "Amount owed today before tracking started" : "Opening balance"}
        hint="Use 0 if you start tracking from now."
      >
        {(id) => <Input id={id} inputMode="decimal" value={opening} onChange={(e) => setOpening(e.target.value)} />}
      </Field>

      {isCard && (
        <div className="flex flex-col gap-md rounded-md bg-surface-muted p-md">
          <Badge>Card details</Badge>
          <Field label="Credit limit (₹)">{(id) => <Input id={id} inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} />}</Field>
          <div className="grid grid-cols-2 gap-sm">
            <Field label="Billing day" hint="Statement date (1–31)">
              {(id) => <Input id={id} inputMode="numeric" value={billingDay} onChange={(e) => setBillingDay(e.target.value)} />}
            </Field>
            <Field label="Due day" hint="Payment due (1–31)">
              {(id) => <Input id={id} inputMode="numeric" value={dueDay} onChange={(e) => setDueDay(e.target.value)} />}
            </Field>
          </div>
        </div>
      )}

      {error && <p role="alert" className="text-[14px]">{error}</p>}
      <div className="flex items-center justify-between gap-sm pt-sm">
        {initial ? <Button type="button" variant="ghost" onClick={onDelete}>Delete</Button> : <span />}
        <Button type="submit" disabled={write.isPending}>{write.isPending ? "Saving…" : "Save account"}</Button>
      </div>
    </form>
  );
}
