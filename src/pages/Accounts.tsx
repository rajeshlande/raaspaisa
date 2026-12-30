import { useMemo, useState, type FormEvent } from 'react';
import { Banknote, CreditCard, Landmark, Plus, Smartphone, TrendingUp, Trash2, Wallet, X, Pencil, type LucideIcon } from 'lucide-react';
import {
  useAccountTotals, useAccounts, useCreateMutation, useDeleteMutation, useUpdateMutation,
  type Account, type AccountKind,
} from '../hooks/data';
import { formatINR } from '../lib/format';
import { balanceDelta } from '../lib/finance';
import { Button, Card, ChipGroup, Empty, ErrorText, Field, Input, Page, ListSkeleton } from '../components/ui';

const KINDS: { value: AccountKind; label: string; icon: LucideIcon }[] = [
  { value: 'bank', label: 'Bank', icon: Landmark },
  { value: 'cash', label: 'Cash', icon: Banknote },
  { value: 'wallet', label: 'Wallet / UPI', icon: Smartphone },
  { value: 'credit_card', label: 'Credit card', icon: CreditCard },
  { value: 'investment', label: 'Investment', icon: TrendingUp },
  { value: 'other', label: 'Other', icon: Wallet },
];

const kindInfo = (kind: AccountKind) => KINDS.find((k) => k.value === kind) ?? KINDS[KINDS.length - 1];

export function Accounts() {
  const accounts = useAccounts();
  const totals = useAccountTotals();
  const create = useCreateMutation<Record<string, unknown>>('accounts', ['accounts']);
  const [open, setOpen] = useState(false);
  const [addKind, setAddKind] = useState<AccountKind>('bank');

  // Balance = opening balance + income − expense, per account.
  const balances = useMemo(() => {
    const map = new Map<string, { balance: number; count: number }>();
    for (const r of totals.data ?? []) {
      for (const id of [r.account_id, r.to_account_id]) {
        if (!id) continue;
        const cur = map.get(id) ?? { balance: 0, count: 0 };
        cur.balance += balanceDelta(r, id);
        cur.count += 1;
        map.set(id, cur);
      }
    }
    return map;
  }, [totals.data]);

  const grandTotal = (accounts.data ?? []).reduce(
    (s, a) => s + Number(a.opening_balance) + (balances.get(a.id)?.balance ?? 0),
    0,
  );

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    create.mutate(
      { name: String(f.get('name')).trim(), kind: addKind, opening_balance: Number(f.get('opening_balance') || 0) },
      { onSuccess: () => { setOpen(false); setAddKind('bank'); e.currentTarget.reset(); } },
    );
  }

  return (
    <Page
      title="Accounts"
      action={
        <Button onClick={() => setOpen((o) => !o)}>
          {open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
          {open ? 'Cancel' : 'Add account'}
        </Button>
      }
    >
      {accounts.data && accounts.data.length > 0 && (
        <Card className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm text-gray-600">Total balance</p>
            <p className="mt-1 text-3xl font-medium tabular-nums">{formatINR(grandTotal)}</p>
          </div>
          <p className="text-sm text-gray-600">{accounts.data.length} account{accounts.data.length === 1 ? '' : 's'}</p>
        </Card>
      )}

      {open && (
        <Card>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><Input name="name" required maxLength={80} placeholder="HDFC savings" /></Field>
            <div className="sm:col-span-2"><ChipGroup label="Type" options={KINDS.map((k) => ({ value: k.value, label: k.label }))} value={addKind} onChange={setAddKind} /></div>
            <Field label="Opening balance (₹)"><Input name="opening_balance" type="number" step="0.01" defaultValue="0" /></Field>
            <div className="flex items-end"><Button type="submit" disabled={create.isPending}>Save account</Button></div>
            <div className="sm:col-span-2"><ErrorText error={create.error} /></div>
          </form>
        </Card>
      )}

      {accounts.isLoading && <ListSkeleton rows={3} label="Loading accounts" />}
      {accounts.data?.length === 0 && !open && <Empty>No accounts yet. Add a bank, cash, or wallet account to start.</Empty>}

      {(accounts.data?.length ?? 0) > 0 && (
        <Card className="p-0">
          <ul className="divide-y divide-gray-200">
            {accounts.data?.map((a) => (
              <AccountRow key={a.id} account={a} balance={Number(a.opening_balance) + (balances.get(a.id)?.balance ?? 0)} txCount={balances.get(a.id)?.count ?? 0} />
            ))}
          </ul>
        </Card>
      )}
    </Page>
  );
}

function AccountRow({ account, balance, txCount }: { account: Account; balance: number; txCount: number }) {
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [editKind, setEditKind] = useState<AccountKind>(account.kind);
  const update = useUpdateMutation<Record<string, unknown>>('accounts', ['accounts']);
  const del = useDeleteMutation('accounts', ['accounts', 'transactions']);
  const info = kindInfo(account.kind);
  const Icon = info.icon;

  function onSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    update.mutate(
      { id: account.id, values: { name: String(f.get('name')).trim(), kind: editKind, opening_balance: Number(f.get('opening_balance') || 0) } },
      { onSuccess: () => setEditing(false) },
    );
  }

  if (editing) {
    return (
      <li>
        <Card>
          <form onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><Input name="name" required maxLength={80} defaultValue={account.name} /></Field>
            <div className="sm:col-span-2"><ChipGroup label="Type" options={KINDS.map((k) => ({ value: k.value, label: k.label }))} value={editKind} onChange={setEditKind} /></div>
            <Field label="Opening balance (₹)"><Input name="opening_balance" type="number" step="0.01" defaultValue={Number(account.opening_balance)} /></Field>
            <div className="flex items-end gap-2">
              <Button type="submit" disabled={update.isPending}>Save</Button>
              <Button variant="ghost" type="button" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
            <div className="sm:col-span-2"><ErrorText error={update.error} /></div>
          </form>
        </Card>
      </li>
    );
  }

  return (
    <li className="space-y-3 p-4">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-gray-200 bg-white text-gray-900"><Icon size={20} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="truncate font-medium">{account.name}</p>
              <p className="text-sm text-gray-600">{info.label} · {txCount} transaction{txCount === 1 ? '' : 's'}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <p className="mr-2 font-medium tabular-nums">{formatINR(balance)}</p>
            <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => setEditing(true)} aria-label={`Edit ${account.name}`}><Pencil size={18} aria-hidden="true" /></Button>
            <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => setConfirming((c) => !c)} aria-label={`Delete ${account.name}`}><Trash2 size={18} aria-hidden="true" /></Button>
          </div>
        </div>
        {confirming && (
          <div role="alert" className="space-y-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
            <p>Delete {account.name}? {txCount > 0 ? `Its ${txCount} transaction${txCount === 1 ? '' : 's'} will be deleted too. ` : ''}This cannot be undone.</p>
            <div className="flex gap-2">
              <Button variant="danger" className="bg-red-700 text-white hover:bg-red-800" onClick={() => del.mutate(account.id)} disabled={del.isPending}>Delete</Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>Keep</Button>
            </div>
            <ErrorText error={del.error} />
          </div>
        )}
      </div>
    </li>
  );
}
