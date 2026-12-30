import { useMemo, useState, type FormEvent } from 'react';
import { Banknote, CreditCard, Landmark, Plus, Smartphone, TrendingUp, Trash2, Wallet, X, Pencil, type LucideIcon } from 'lucide-react';
import {
  useAccountTotals, useAccounts, useCreateMutation, useDeleteMutation, useUpdateMutation,
  type Account, type AccountKind,
} from '../hooks/data';
import { CURRENCIES, formatMoney } from '../lib/currency';
import { useDefaultCurrency } from '../hooks/data';
import { balanceDelta } from '../lib/finance';
import { Button, Card, ChipGroup, Empty, ErrorText, Field, Input, Page, ListSkeleton, Select } from '../components/ui';
import { AccountLogo, BankFields, cleanOptional, takesBank, takesDigits, takesNetwork, takesType } from '../components/AccountParts';
import { accountTypeLabel, cleanDigits } from '../lib/accounts';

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
  const defaultCurrency = useDefaultCurrency();
  const [addCurrency, setAddCurrency] = useState(defaultCurrency);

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

  // One total per currency. Amounts in different currencies are never added together.
  const totalsByCurrency = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of accounts.data ?? []) {
      map.set(a.currency, (map.get(a.currency) ?? 0) + Number(a.opening_balance) + (balances.get(a.id)?.balance ?? 0));
    }
    return [...map.entries()];
  }, [accounts.data, balances]);
  const count = accounts.data?.length ?? 0;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    create.mutate(
      {
        name: String(f.get('name')).trim(),
        kind: addKind,
        currency: addCurrency,
        opening_balance: Number(f.get('opening_balance') || 0),
        bank: takesBank(addKind) ? cleanOptional(f.get('bank')) : null,
        card_network: takesNetwork(addKind) ? cleanOptional(f.get('card_network')) : null,
        account_type: takesType(addKind) ? cleanOptional(f.get('account_type')) : null,
        last_digits: takesDigits(addKind) ? cleanDigits(f.get('last_digits')) : null,
      },
      { onSuccess: () => { setOpen(false); setAddKind('bank'); setAddCurrency(defaultCurrency); e.currentTarget.reset(); } },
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
            <Field label="Currency">
              <Select name="currency" value={addCurrency} onChange={(e) => setAddCurrency(e.target.value)}>
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
              </Select>
            </Field>
            <Field label={`Opening balance (${addCurrency})`}><Input name="opening_balance" type="number" step="0.01" defaultValue="0" /></Field>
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
              <ul className="space-y-1 text-right">
                {totalsByCurrency.map(([code, value]) => (
                  <li key={code} className="text-lg font-medium tabular-nums">{formatMoney(value, code)}{totalsByCurrency.length > 1 && <span className="ml-2 text-sm text-gray-600">{code}</span>}</li>
                ))}
              </ul>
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
          account_type: takesType(editKind) ? cleanOptional(f.get('account_type')) : null,
          last_digits: takesDigits(editKind) ? cleanDigits(f.get('last_digits')) : null,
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
          <BankFields kind={editKind} bank={account.bank} network={account.card_network} accountType={account.account_type} lastDigits={account.last_digits} />
          <Field label="Currency">
            <Select value={account.currency} disabled>
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
            </Select>
          </Field>
          <Field label={`Opening balance (${account.currency})`}><Input name="opening_balance" type="number" step="0.01" defaultValue={Number(account.opening_balance)} /></Field>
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
        <p className="truncate text-sm text-gray-600">{[account.bank, accountTypeLabel(account.account_type), info.label, account.last_digits ? `··${account.last_digits}` : null].filter(Boolean).join(' · ')} · {txCount} transaction{txCount === 1 ? '' : 's'}</p>
        <p className="mt-1 font-medium tabular-nums md:hidden">{formatMoney(balance, account.currency)}</p>
      </div>
      <p className="hidden shrink-0 text-right font-medium tabular-nums md:block md:w-40">{formatMoney(balance, account.currency)}</p>
      <Button variant="ghost" className="min-h-11 shrink-0 px-3" onClick={() => setEditing(true)} aria-label={`Edit ${account.name}`}>
        <Pencil size={16} aria-hidden="true" />Edit
      </Button>
    </li>
  );
}
