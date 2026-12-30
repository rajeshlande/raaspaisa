import { useMemo, useState, type FormEvent } from 'react';
import { Banknote, CreditCard, Landmark, Plus, Smartphone, TrendingUp, Trash2, Wallet, X, Pencil, type LucideIcon } from 'lucide-react';
import {
  useAccountTotals, useAccounts, useCreateMutation, useDeleteMutation, useUpdateMutation,
  type Account, type AccountKind,
} from '../hooks/data';
import { formatINR } from '../lib/format';
import { balanceDelta } from '../lib/finance';
import { Button, Card, ChipGroup, Empty, ErrorText, Field, Input, Page, ListSkeleton, Select } from '../components/ui';
import { BANKS, CARD_NETWORKS, bankIcon } from '../lib/banks';

const KINDS: { value: AccountKind; label: string; icon: LucideIcon }[] = [
  { value: 'bank', label: 'Bank', icon: Landmark },
  { value: 'cash', label: 'Cash', icon: Banknote },
  { value: 'wallet', label: 'Wallet / UPI', icon: Smartphone },
  { value: 'credit_card', label: 'Credit card', icon: CreditCard },
  { value: 'investment', label: 'Investment', icon: TrendingUp },
  { value: 'other', label: 'Other', icon: Wallet },
];

const kindInfo = (kind: AccountKind) => KINDS.find((k) => k.value === kind) ?? KINDS[KINDS.length - 1];

// Only bank and credit card accounts have a bank; only credit cards have a network.
const takesBank = (kind: AccountKind) => kind === 'bank' || kind === 'credit_card';
const takesNetwork = (kind: AccountKind) => kind === 'credit_card';

function BankFields({ kind, bank, network }: { kind: AccountKind; bank?: string | null; network?: string | null }) {
  return (
    <>
      {takesBank(kind) && (
        <Field label="Bank">
          <Select name="bank" defaultValue={bank ?? ''}>
            <option value="">Not set</option>
            {BANKS.map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
          </Select>
        </Field>
      )}
      {takesNetwork(kind) && (
        <Field label="Card network">
          <Select name="card_network" defaultValue={network ?? ''}>
            <option value="">Not set</option>
            {CARD_NETWORKS.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}
          </Select>
        </Field>
      )}
    </>
  );
}

function cleanOptional(value: FormDataEntryValue | null): string | null {
  const v = String(value ?? '').trim();
  return v ? v : null;
}

/** The logo tile: a card network badge, a bank's brand icon, a bank monogram, or the kind icon. */
function AccountLogo({ account, Icon }: { account: Account; Icon: LucideIcon }) {
  if (account.kind === 'credit_card' && account.card_network) {
    const net = CARD_NETWORKS.find((n) => n.value === account.card_network);
    return (
      <span aria-hidden="true" className="grid h-10 min-w-12 shrink-0 place-items-center rounded-lg border border-gray-200 bg-white px-2 text-xs font-semibold text-gray-900">
        {net?.badge ?? 'CARD'}
      </span>
    );
  }
  const icon = bankIcon(account.bank);
  if (icon) {
    return (
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg border border-gray-200 bg-white">
        <svg viewBox="0 0 24 24" className="size-5" role="presentation" focusable="false">
          <path d={icon.path} fill={`#${icon.hex}`} />
        </svg>
      </span>
    );
  }
  if (account.bank) {
    const letters = account.bank.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    return <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg border border-gray-200 bg-gray-100 text-xs font-semibold text-gray-700">{letters}</span>;
  }
  return <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-gray-200 bg-white text-gray-900"><Icon size={20} aria-hidden="true" /></span>;
}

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
  const count = accounts.data?.length ?? 0;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    create.mutate(
      {
        name: String(f.get('name')).trim(),
        kind: addKind,
        opening_balance: Number(f.get('opening_balance') || 0),
        bank: takesBank(addKind) ? cleanOptional(f.get('bank')) : null,
        card_network: takesNetwork(addKind) ? cleanOptional(f.get('card_network')) : null,
      },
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
      {open && (
        <Card>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><Input name="name" required maxLength={80} placeholder="HDFC savings" /></Field>
            <div className="sm:col-span-2"><ChipGroup label="Type" options={KINDS.map((k) => ({ value: k.value, label: k.label }))} value={addKind} onChange={setAddKind} /></div>
            <BankFields kind={addKind} />
            <Field label="Opening balance (₹)"><Input name="opening_balance" type="number" step="0.01" defaultValue="0" /></Field>
            <div className="flex items-end"><Button type="submit" disabled={create.isPending}>Save account</Button></div>
            <div className="sm:col-span-2"><ErrorText error={create.error} /></div>
          </form>
        </Card>
      )}

      <section aria-labelledby="accounts-heading" className="space-y-3">
        <div>
          <h2 id="accounts-heading" className="font-medium">Accounts</h2>
          <p className="text-sm text-gray-600">
            {count > 0 ? `${count} account${count === 1 ? '' : 's'}. Each balance is the opening balance plus all its transactions.` : 'Each balance is the opening balance plus all its transactions.'}
          </p>
        </div>

        {accounts.isLoading && <ListSkeleton rows={3} label="Loading accounts" />}
        {accounts.data?.length === 0 && !open && <Empty>No accounts yet. Add a bank, cash, or wallet account to start.</Empty>}

        {count > 0 && (
          <Card className="p-0">
            <ul className="divide-y divide-gray-200">
              {accounts.data?.map((a) => (
                <AccountRow key={a.id} account={a} balance={Number(a.opening_balance) + (balances.get(a.id)?.balance ?? 0)} txCount={balances.get(a.id)?.count ?? 0} />
              ))}
            </ul>
            <div className="flex items-center justify-between gap-4 border-t border-gray-200 px-4 py-4 sm:px-5">
              <p className="font-medium">Total balance</p>
              <p className="text-lg font-medium tabular-nums">{formatINR(grandTotal)}</p>
            </div>
          </Card>
        )}
      </section>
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
      {
        id: account.id,
        values: {
          name: String(f.get('name')).trim(),
          kind: editKind,
          opening_balance: Number(f.get('opening_balance') || 0),
          bank: takesBank(editKind) ? cleanOptional(f.get('bank')) : null,
          card_network: takesNetwork(editKind) ? cleanOptional(f.get('card_network')) : null,
        },
      },
      { onSuccess: () => setEditing(false) },
    );
  }

  function cancelEdit() {
    setEditing(false);
    setConfirming(false);
    setEditKind(account.kind);
  }

  if (editing) {
    return (
      <li className="p-4 sm:p-5">
        <form onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><Input name="name" required maxLength={80} defaultValue={account.name} /></Field>
          <div className="sm:col-span-2"><ChipGroup label="Type" options={KINDS.map((k) => ({ value: k.value, label: k.label }))} value={editKind} onChange={setEditKind} /></div>
          <BankFields kind={editKind} bank={account.bank} network={account.card_network} />
          <Field label="Opening balance (₹)"><Input name="opening_balance" type="number" step="0.01" defaultValue={Number(account.opening_balance)} /></Field>
          <div className="flex items-end gap-2">
            <Button type="submit" disabled={update.isPending}>Save</Button>
            <Button variant="ghost" type="button" onClick={cancelEdit}>Cancel</Button>
          </div>
          <div className="sm:col-span-2"><ErrorText error={update.error} /></div>
        </form>
        <div className="mt-5 border-t border-gray-200 pt-4">
          {!confirming ? (
            <Button variant="danger" className="min-h-11 px-3" onClick={() => setConfirming(true)} aria-label={`Delete ${account.name}`}>
              <Trash2 size={16} aria-hidden="true" />Delete account
            </Button>
          ) : (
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

  return (
    <li className="flex items-center gap-3 p-4 sm:gap-4 sm:px-5">
      <AccountLogo account={account} Icon={Icon} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{account.name}</p>
        <p className="truncate text-sm text-gray-600">{account.bank ? `${account.bank} · ` : ''}{info.label} · {txCount} transaction{txCount === 1 ? '' : 's'}</p>
        <p className="mt-1 font-medium tabular-nums md:hidden">{formatINR(balance)}</p>
      </div>
      <p className="hidden shrink-0 text-right font-medium tabular-nums md:block md:w-40">{formatINR(balance)}</p>
      <Button variant="ghost" className="min-h-11 shrink-0 px-3" onClick={() => setEditing(true)} aria-label={`Edit ${account.name}`}>
        <Pencil size={16} aria-hidden="true" />Edit
      </Button>
    </li>
  );
}
