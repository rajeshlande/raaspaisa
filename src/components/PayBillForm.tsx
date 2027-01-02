import { useState, type FormEvent } from 'react';
import { useCreateMutation, type Account } from '../hooks/data';
import { accountLabel } from '../lib/accounts';
import { todayISO } from '../lib/dates';
import { Button, ErrorText, Field, Input, Select } from './ui';

// Records a card bill payment as a transfer from a bank or wallet account into the card.
// The transfer counts as a payment on the card, so the due status and owed amount update.
export function PayBillForm({ card, accounts, suggested, onDone }: {
  card: Account;
  accounts: Account[];
  suggested: number;
  onDone: () => void;
}) {
  const create = useCreateMutation<Record<string, unknown>>('transactions', ['transactions', 'accounts']);
  // A payment can only come from a non-card account in the same currency as the card.
  const sources = accounts.filter((a) => a.kind !== 'credit_card' && a.currency === card.currency);
  const [from, setFrom] = useState<string>(sources[0]?.id ?? '');
  const [amount, setAmount] = useState<string>(suggested > 0 ? String(Math.round(suggested * 100) / 100) : '');
  const [date, setDate] = useState<string>(todayISO());
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = Number(amount);
    if (!from) {
      setError('Choose the account the money leaves.');
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (!date) {
      setError('Choose a date.');
      return;
    }
    setError(null);
    create.mutate(
      {
        kind: 'transfer',
        account_id: from,
        to_account_id: card.id,
        category_id: null,
        payment_method_id: null,
        amount: Math.round(value * 100) / 100,
        occurred_on: date,
        note: `Bill payment for ${card.name}`,
      },
      { onSuccess: onDone },
    );
  }

  if (sources.length === 0) {
    return (
      <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-900">
        Add a bank or wallet account in {card.currency} first, on the Accounts page, to pay this bill from it.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-lg bg-gray-50 p-3 sm:grid-cols-3" noValidate aria-label={`Pay bill for ${card.name}`}>
      <Field label="Paid from">
        <Select value={from} onChange={(e) => setFrom(e.target.value)}>
          {sources.map((a) => (
            <option key={a.id} value={a.id}>{accountLabel(a)}</option>
          ))}
        </Select>
      </Field>
      <Field label="Amount">
        <Input type="number" inputMode="decimal" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      <Field label="Date">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <div className="flex flex-col gap-2 sm:col-span-3 sm:flex-row sm:justify-end">
        <Button type="submit" className="min-h-11 whitespace-nowrap px-3" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Record payment'}</Button>
      </div>
      <ErrorText error={error ? new Error(error) : create.error} />
    </form>
  );
}
