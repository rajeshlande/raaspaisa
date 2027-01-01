import { useMemo, useState, type FormEvent } from 'react';
import { accountOptions } from './AccountMini';
import { LogoPicker } from './LogoPicker';
import { useAccounts, useCategories, usePaymentMethods, useSetSubscriptionTotal, useUpdateMutation, type Transaction } from '../hooks/data';
import { PaymentMarks } from './PaymentMarks';
import { CategoryCombobox, type CategoryOption } from './CategoryCombobox';
import { Button, Card, ErrorText, Field, Input } from './ui';

/**
 * Edit the main fields of a transaction: amount, date, account, category and note.
 * The kind (income, expense, transfer) does not change. Links such as refunds and subscriptions are kept.
 * Payment method can be changed on income and expenses.
 * If the payment is linked to a subscription, a changed amount also sets the subscription's price (GST rate kept).
 */
export function EditTransaction({ tx, onDone }: { tx: Transaction; onDone: () => void }) {
  const accounts = useAccounts();
  const categories = useCategories();
  const update = useUpdateMutation<Record<string, unknown>>('transactions', ['transactions']);
  const setSubscriptionTotal = useSetSubscriptionTotal();
  const [amount, setAmount] = useState(String(tx.amount));
  const [date, setDate] = useState(tx.occurred_on);
  const [note, setNote] = useState(tx.note ?? '');
  const [accountId, setAccountId] = useState(tx.account_id);
  const [toAccountId, setToAccountId] = useState(tx.to_account_id ?? '');
  const [categoryId, setCategoryId] = useState(tx.category_id ?? '');
  const [paymentMethodId, setPaymentMethodId] = useState(tx.payment_method_id ?? '');
  const paymentMethods = usePaymentMethods();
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

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!amountValid || !transferValid || !date || !accountId) return;
    const newAmount = Math.round(n * 100) / 100;
    // A payment linked to a subscription sets the subscription's price when its amount changes.
    if (!isTransfer && tx.subscription_id && newAmount !== Math.round(Number(tx.amount) * 100) / 100) {
      try {
        await setSubscriptionTotal.mutateAsync({ subscription_id: tx.subscription_id, total: newAmount });
      } catch {
        return; // The error is shown below; the transaction is left unchanged.
      }
    }
    const values: Record<string, unknown> = {
      amount: newAmount,
      occurred_on: date,
      note: note.trim() || null,
      account_id: accountId,
    };
    if (isTransfer) values.to_account_id = toAccountId;
    else {
      values.category_id = categoryId || null;
      values.payment_method_id = paymentMethodId || null;
    }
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
          <LogoPicker label={isTransfer ? 'From account' : 'Account'} value={accountId} placeholder="Choose an account" onChange={setAccountId} options={accountOptions(accountChoices)} />
        </Field>
        {isTransfer ? (
          <Field label="To account">
            <LogoPicker label="To account" value={toAccountId} placeholder="Choose an account" onChange={setToAccountId} options={accountOptions(accountChoices.filter((a) => a.id !== accountId))} />
          </Field>
        ) : (
          <div className="sm:col-span-2">
            <CategoryCombobox label="Category" options={categoryOptions} value={categoryId} onChange={setCategoryId} />
          </div>
        )}
        {!isTransfer && paymentMethods.data && paymentMethods.data.length > 0 && (
          <div className="sm:col-span-2">
            <Field label="Payment method">
              <LogoPicker
                label="Payment method"
                value={paymentMethodId}
                placeholder="Not set"
                onChange={setPaymentMethodId}
                options={[
                  { id: '', text: 'Not set', content: <span>Not set</span> },
                  ...[...paymentMethods.data].sort((a, b) => a.name.localeCompare(b.name)).map((m) => ({ id: m.id, text: m.name, content: <span className="flex min-w-0 items-center gap-2"><PaymentMarks name={m.name} /><span className="truncate">{m.name}</span></span> })),
                ]}
              />
            </Field>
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
          <Button type="submit" disabled={update.isPending || setSubscriptionTotal.isPending || !amountValid || !transferValid || !date || !accountId}>
            {update.isPending || setSubscriptionTotal.isPending ? 'Saving…' : 'Save changes'}
          </Button>
          <Button variant="ghost" type="button" onClick={onDone}>Cancel</Button>
        </div>
        <div className="sm:col-span-2"><ErrorText error={update.error ?? setSubscriptionTotal.error} /></div>
      </form>
    </Card>
  );
}
