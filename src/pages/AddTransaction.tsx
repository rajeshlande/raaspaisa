import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useAccounts, useCategories, useCreateMutation, type TxKind } from '../hooks/data';
import { Button, ErrorText, Field, Input, Select } from '../components/ui';
import { PREF_KEYS, readPref } from '../hooks/prefs';

export function AddTransaction() {
  const navigate = useNavigate();
  const accounts = useAccounts();
  const categories = useCategories();
  const create = useCreateMutation<Record<string, unknown>>('transactions', ['transactions']);
  const [kind, setKind] = useState<TxKind>('expense');

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    create.mutate(
      {
        kind,
        account_id: String(f.get('account_id')),
        category_id: String(f.get('category_id')) || null,
        amount: Number(f.get('amount')),
        occurred_on: String(f.get('occurred_on')),
        note: String(f.get('note') || '') || null,
      },
      { onSuccess: () => navigate('/transactions') },
    );
  }

  const noAccounts = accounts.data?.length === 0;
  return (
    <main className="min-h-dvh bg-white p-4 md:p-8">
      <div className="mx-auto max-w-lg space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Add transaction</h1>
          <Button variant="ghost" onClick={() => navigate(-1)}>Close</Button>
        </header>
        {noAccounts ? (
          <p className="text-sm text-gray-700">Add an account first, on the Accounts page.</p>
        ) : (
          <form onSubmit={onSubmit} className="grid gap-4">
            <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-2">
              {(['expense', 'income'] as const).map((k) => (
                <button type="button" key={k} role="radio" aria-checked={kind === k} onClick={() => setKind(k)}
                  className={`min-h-11 rounded-lg border text-sm font-medium ${kind === k ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300'}`}>
                  {k === 'expense' ? 'Expense' : 'Income'}
                </button>
              ))}
            </div>
            <Field label="Amount (₹)"><Input name="amount" type="number" inputMode="decimal" step="0.01" min="0.01" required /></Field>
            <Field label="Account">
              <Select name="account_id" required defaultValue={readPref(PREF_KEYS.defaultAccount) ?? ''}>
                <option value="" disabled>Choose an account</option>
                {accounts.data?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
            <Field label="Category">
              <Select name="category_id" defaultValue="">
                <option value="">Uncategorised</option>
                {categories.data?.filter((c) => c.kind === kind).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Date"><Input name="occurred_on" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></Field>
            <Field label="Note"><Input name="note" maxLength={200} placeholder="Optional" /></Field>
            <ErrorText error={create.error} />
            <Button type="submit" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Save'}</Button>
          </form>
        )}
      </div>
    </main>
  );
}
