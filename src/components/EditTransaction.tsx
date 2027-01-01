import { useMemo, useState, type FormEvent } from 'react';
import { accountLabel } from '../lib/accounts';
import { useAccounts, useCategories, useUpdateMutation, type Transaction } from '../hooks/data';
import { CategoryCombobox, type CategoryOption } from './CategoryCombobox';
import { Button, Card, ErrorText, Field, Input, Select } from './ui';

/**
 * Edit the main fields of a transaction: amount, date, account, category and note.
 * The kind (income, expense, transfer) does not change. Links such as refunds and subscriptions are kept.
 */
export function EditTransaction({ tx, onDone }: { tx: Transaction; onDone: () => void }) {
  const accounts = useAccounts();
  const categories = useCategories();
  const update = useUpdateMutation<Record<string, unknown>>('transactions', ['transactions']);
  const [amount, setAmount] = useState(String(tx.amount));
  const [date, setDate] = useState(tx.occurred_on);
  const [note, setNote] = useState(tx.note ?? '');
  const [accountId, setAccountId] = useState(tx.account_id);
  const [toAccountId, setToAccountId] = useState(tx.to_account_id ?? '');
  const [categoryId, setCategoryId] = useState(tx.category_id ?? '');
  const isTransfer = tx.kind === 'transfer';

  const categoryOptions = useMemo<CategoryOption[]>(() => {
    const all = categories.data ?? [];
    return [
      { id: '', label: 'Uncategorised', search: 'uncategorised' },
      ...all
        .filter((c) => c.kind === tx.kind)
        .map((c) => {
          const parent = c.parent_id ? all.find((p) => p.id === c.parent_id)?.name ?? '' : '';
          return { id: c.id, label: parent ? `${parent} › ${c.name}` : c.name, search: `${c.name} ${parent}`.toLowerCase() };
        }),
    ];
  }, [categories.data, tx.kind]);

  const n = Number(amount);
  const amountValid = Number.isFinite(n) && n > 0;
  const transferValid = !isTransfer || (toAccountId !== '' && toAccountId !== accountId);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!amountValid || !transferValid || !date || !accountId) return;
    const values: Record<string, unknown> = {
      amount: Math.round(n * 100) / 100,
      occurred_on: date,
      note: note.trim() || null,
      account_id: accountId,
    };
    if (isTransfer) values.to_account_id = toAccountId;
    else values.category_id = categoryId || null;
    update.mutate({ id: tx.id, values }, { onSuccess: onDone });
  }

  const accountChoices = accounts.data ?? [];

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-medium">Edit {isTransfer ? 'transfer' : tx.kind}</h2>
        <Button variant="ghost" type="button" onClick={onDone}>Close</Button>
      </div>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (₹)">
          <Input type="number" inputMode="decimal" step="0.01" min="0" required value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Date">
          <Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label={isTransfer ? 'From account' : 'Account'}>
          <Select value={accountId} onChange={(e) => setAccountId(e.target.value)} required>
            {accountChoices.map((a) => <option key={a.id} value={a.id}>{accountLabel(a)}</option>)}
          </Select>
        </Field>
        {isTransfer ? (
          <Field label="To account">
            <Select value={toAccountId} onChange={(e) => setToAccountId(e.target.value)} required>
              <option value="">Choose an account</option>
              {accountChoices.filter((a) => a.id !== accountId).map((a) => <option key={a.id} value={a.id}>{accountLabel(a)}</option>)}
            </Select>
          </Field>
        ) : (
          <div className="sm:col-span-2">
            <CategoryCombobox label="Category" options={categoryOptions} value={categoryId} onChange={setCategoryId} />
          </div>
        )}
        <div className="sm:col-span-2">
          <Field label="Note (optional)">
            <Input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Merchant or note" />
          </Field>
        </div>
        {!amountValid && amount !== '' && <p role="alert" className="text-sm text-red-700 sm:col-span-2">Enter an amount greater than zero.</p>}
        {!transferValid && isTransfer && <p role="alert" className="text-sm text-red-700 sm:col-span-2">Choose a different account for the transfer to.</p>}
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" disabled={update.isPending || !amountValid || !transferValid || !date || !accountId}>
            {update.isPending ? 'Saving…' : 'Save changes'}
          </Button>
          <Button variant="ghost" type="button" onClick={onDone}>Cancel</Button>
        </div>
        <div className="sm:col-span-2"><ErrorText error={update.error} /></div>
      </form>
    </Card>
  );
}
