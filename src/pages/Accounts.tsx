import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Banknote, CreditCard, Landmark, Plus, Smartphone, TrendingUp, Trash2, Wallet, X, Pencil, type LucideIcon } from 'lucide-react';
import {
  useAccountTotals, useAccounts, useCreateMutation, useDeleteMutation, useUpdateMutation,
  type Account, type AccountKind,
} from '../hooks/data';
import { formatINR } from '../lib/format';
import { CURRENCIES, formatMoney, isInDefaultCurrency, otherCurrencyNote, readDefaultCurrency } from '../lib/currency';
import { balanceDelta } from '../lib/finance';
import { Button, Card, ChipGroup, Empty, ErrorText, Field, Input, Page, ListSkeleton, Select } from '../components/ui';
import { NetworkMark } from '../components/NetworkMark';
import { AccountLogo, BankFields, cleanOptional, takesBank, takesBroker, takesDepository, takesDigits, takesNetwork, takesType } from '../components/AccountParts';
import { accountTypeLabel, cleanDigits, typesFor } from '../lib/accounts';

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

  const balanceOf = (a: Account) => Number(a.opening_balance) + (balances.get(a.id)?.balance ?? 0);
  // A credit card counts as what it owes (never a credit), the same as the Credit cards screen.
  const owedOf = (a: Account) => Math.max(0, -balanceOf(a));
  const totalOf = (a: Account) => (a.kind === 'credit_card' ? -owedOf(a) : balanceOf(a));
  // Totals count only accounts in the default currency. Other accounts show their own balance.
  const grandTotal = (accounts.data ?? []).filter(isInDefaultCurrency).reduce((s, a) => s + totalOf(a), 0);
  const count = accounts.data?.length ?? 0;

  // One section per kind, in KINDS order. Empty kinds are left out.
  const groups = KINDS.map((k) => {
    const list = (accounts.data ?? []).filter((a) => a.kind === k.value);
    return { kind: k, list, total: list.filter(isInDefaultCurrency).reduce((sum, a) => sum + totalOf(a), 0) };
  }).filter((g) => g.list.length > 0);
  // Bank accounts are split again by account type. Accounts with no known type go last.
  const typeGroups = (list: Account[], types: readonly { value: string; label: string }[]) => {
    const known = new Set<string>(types.map((t) => t.value));
    return [
      ...types.map((t) => ({
        key: t.value,
        label: t.label,
        list: list.filter((a) => a.account_type === t.value),
      })),
      { key: 'none', label: 'No type set', list: list.filter((a) => !a.account_type || !known.has(a.account_type)) },
    ].filter((g) => g.list.length > 0);
  };

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    create.mutate(
      {
        name: String(f.get('name')).trim(),
        kind: addKind,
        opening_balance: Number(f.get('opening_balance') || 0),
        currency: String(f.get('currency') || 'INR'),
        bank: takesBank(addKind) ? cleanOptional(f.get('bank')) : null,
        card_network: takesNetwork(addKind) ? cleanOptional(f.get('card_network')) : null,
        account_type: takesType(addKind) ? cleanOptional(f.get('account_type')) : null,
        depository: takesDepository(addKind) ? cleanOptional(f.get('depository')) : null,
        broker: takesBroker(addKind) ? cleanOptional(f.get('broker')) : null,
        last_digits: takesDigits(addKind) ? cleanDigits(f.get('last_digits')) : null,
      },
      { onSuccess: () => { setOpen(false); setAddKind('bank'); e.currentTarget.reset(); } },
    );
  }

  return (
    <Page
      title="Accounts"
      action={
        <div className="flex flex-wrap gap-2">
          <Link to="/statements" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 hover:bg-gray-50">Statements</Link>
        <Button onClick={() => setOpen((o) => !o)}>
          {open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
          {open ? 'Cancel' : 'Add account'}
        </Button>
        </div>
      }
    >
      {open && (
        <Card>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><Input name="name" required maxLength={80} placeholder="HDFC savings" /></Field>
            <div className="sm:col-span-2"><ChipGroup label="Type" options={KINDS.map((k) => ({ value: k.value, label: k.label }))} value={addKind} onChange={setAddKind} /></div>
            <BankFields kind={addKind} />
            <Field label="Opening balance"><Input name="opening_balance" type="number" step="0.01" defaultValue="0" /></Field>
            <Field label="Currency"><Select name="currency" defaultValue={readDefaultCurrency()}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</Select></Field>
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
          <>
            {groups.map((g) => {
              const Icon = g.kind.icon;
              const row = (a: Account) => (a.kind === 'credit_card'
                ? <CreditCardRow key={a.id} account={a} owed={owedOf(a)} txCount={balances.get(a.id)?.count ?? 0} />
                : <AccountRow key={a.id} account={a} balance={balanceOf(a)} txCount={balances.get(a.id)?.count ?? 0} />);
              return (
                <Card key={g.kind.value} className="p-0">
                  <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 sm:px-5">
                    <h3 className="flex items-center gap-2 font-medium">
                      <Icon size={18} aria-hidden="true" className="text-gray-600" />
                      {g.kind.label}
                      <span className="text-sm font-normal text-gray-600">({g.list.length})</span>
                    </h3>
                    <p className="font-medium tabular-nums">{formatINR(g.total)}</p>
                  </div>
                  {takesType(g.kind.value) ? (
                    typeGroups(g.list, typesFor(g.kind.value)).map((tg) => (
                      <div key={tg.key}>
                        <p className="bg-gray-50 px-4 py-2 text-xs font-medium text-gray-600 sm:px-5">{tg.label} ({tg.list.length})</p>
                        <ul className="divide-y divide-gray-200">{tg.list.map(row)}</ul>
                      </div>
                    ))
                  ) : (
                    <ul className="divide-y divide-gray-200">{g.list.map(row)}</ul>
                  )}
                </Card>
              );
            })}
            <Card className="flex items-center justify-between gap-4 p-4 sm:px-5">
              <p className="font-medium">Total balance</p>
              <p className="text-lg font-medium tabular-nums">{formatINR(grandTotal)}</p>
              {otherCurrencyNote(accounts.data ?? []) && <p className="text-xs text-gray-600">{otherCurrencyNote(accounts.data ?? [])}</p>}
            </Card>
          </>
        )}
      </section>
    </Page>
  );
}

/** A credit card on Accounts: same figures as the Credit cards screen. Editing happens there. */
function CreditCardRow({ account, owed, txCount }: { account: Account; owed: number; txCount: number }) {
  const limit = account.credit_limit ? Number(account.credit_limit) : null;
  return (
    <li className="flex items-center gap-3 p-4 sm:gap-4 sm:px-5">
      <AccountLogo account={account} Icon={CreditCard} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{account.name}</p>
        <p className="flex min-w-0 items-center gap-1.5 text-sm text-gray-600">
          {account.bank ? <span className="truncate">{account.bank}</span> : null}
          {account.bank && (account.card_network || account.last_digits) ? <span aria-hidden="true">·</span> : null}
          <NetworkMark network={account.card_network} />
          {account.last_digits ? <span className="shrink-0 tabular-nums">··{account.last_digits}</span> : null}
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{txCount} transaction{txCount === 1 ? '' : 's'}</span>
        </p>
        <p className="mt-1 text-sm text-gray-600 md:hidden">Owed {formatINR(owed)}{limit ? ` of ${formatINR(limit)}` : ''}</p>
      </div>
      <div className="hidden shrink-0 text-right md:block md:w-48">
        <p className="font-medium tabular-nums">Owed {formatINR(owed)}</p>
        <p className="text-xs text-gray-600">{limit ? `Limit ${formatINR(limit)}` : 'Limit not set'}</p>
      </div>
      <Link to="/credit-cards" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 hover:bg-gray-50" aria-label={`Edit ${account.name} on the Credit cards screen`}>
        <Pencil size={16} aria-hidden="true" />Edit
      </Link>
    </li>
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
          currency: String(f.get('currency') || 'INR'),
          bank: takesBank(editKind) ? cleanOptional(f.get('bank')) : null,
          card_network: takesNetwork(editKind) ? cleanOptional(f.get('card_network')) : null,
          account_type: takesType(editKind) ? cleanOptional(f.get('account_type')) : null,
          depository: takesDepository(editKind) ? cleanOptional(f.get('depository')) : null,
          broker: takesBroker(editKind) ? cleanOptional(f.get('broker')) : null,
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
          <BankFields kind={editKind} bank={account.bank} network={account.card_network} accountType={account.account_type} lastDigits={account.last_digits} depository={account.depository} broker={account.broker} />
          <Field label="Opening balance"><Input name="opening_balance" type="number" step="0.01" defaultValue={Number(account.opening_balance)} /></Field>
          <Field label="Currency"><Select name="currency" defaultValue={account.currency}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</Select></Field>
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
        <p className="truncate text-sm text-gray-600">{[account.bank, account.broker, accountTypeLabel(account.account_type), account.depository, info.label, account.last_digits ? `··${account.last_digits}` : null].filter(Boolean).join(' · ')} · {txCount} transaction{txCount === 1 ? '' : 's'}</p>
        <p className="mt-1 font-medium tabular-nums md:hidden">{formatMoney(balance, account.currency)}</p>
      </div>
      <p className="hidden shrink-0 text-right font-medium tabular-nums md:block md:w-40">{formatMoney(balance, account.currency)}</p>
      <Button variant="ghost" className="min-h-11 shrink-0 px-3" onClick={() => setEditing(true)} aria-label={`Edit ${account.name}`}>
        <Pencil size={16} aria-hidden="true" />Edit
      </Button>
    </li>
  );
}
