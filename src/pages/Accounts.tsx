import { useState, type FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { useAccounts, useCreateMutation, useDeleteMutation, type AccountKind } from '../hooks/data';
import { formatINR } from '../lib/format';
import { Button, Card, ErrorText, Empty, Field, Input, Page, Select } from '../components/ui';

const KINDS: [AccountKind, string][] = [['bank', 'Bank'], ['cash', 'Cash'], ['wallet', 'Wallet (UPI)'], ['credit_card', 'Credit card'], ['investment', 'Investment'], ['other', 'Other']];

export function Accounts() {
  const accounts = useAccounts();
  const create = useCreateMutation<Record<string, unknown>>('accounts', ['accounts']);
  const del = useDeleteMutation('accounts', ['accounts', 'transactions']);
  const [open, setOpen] = useState(false);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    create.mutate(
      { name: String(f.get('name')), kind: String(f.get('kind')), opening_balance: Number(f.get('opening_balance') || 0) },
      { onSuccess: () => { setOpen(false); e.currentTarget.reset(); } },
    );
  }

  return (
    <Page title="Accounts" action={<Button onClick={() => setOpen((o) => !o)}>{open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}{open ? "Cancel" : "Add account"}</Button>}>
      {open && (
        <Card>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><Input name="name" required maxLength={80} placeholder="HDFC savings" /></Field>
            <Field label="Type"><Select name="kind" defaultValue="bank">{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
            <Field label="Opening balance (₹)"><Input name="opening_balance" type="number" step="0.01" defaultValue="0" /></Field>
            <div className="flex items-end"><Button type="submit" disabled={create.isPending}>Save account</Button></div>
            <div className="sm:col-span-2"><ErrorText error={create.error} /></div>
          </form>
        </Card>
      )}
      {accounts.data?.length === 0 && !open && <Empty>No accounts yet. Add a bank, cash, or wallet account to start.</Empty>}
      <ul className="grid gap-3">
        {accounts.data?.map((a) => (
          <li key={a.id}>
            <Card className="flex items-center justify-between gap-3">
              <div><p className="font-medium">{a.name}</p><p className="text-sm text-gray-600">{KINDS.find(([v]) => v === a.kind)?.[1]} · opening {formatINR(Number(a.opening_balance))}</p></div>
              <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => del.mutate(a.id)} aria-label={`Delete `}><Trash2 size={18} aria-hidden="true" /></Button>
            </Card>
          </li>
        ))}
      </ul>
    </Page>
  );
}
