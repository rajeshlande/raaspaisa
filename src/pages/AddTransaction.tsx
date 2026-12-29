import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { X } from 'lucide-react';
import { useAccounts, useCategories, useCreateMutation, type TxKind } from '../hooks/data';
import { PREF_KEYS, readPref } from '../hooks/prefs';
import { todayISO } from '../lib/dates';
import { Button, ErrorText, Field, Input, Select } from '../components/ui';

export function AddTransaction() {
  const navigate = useNavigate();
  const accounts = useAccounts();
  const categories = useCategories();
  const create = useCreateMutation<Record<string, unknown>>('transactions', ['transactions']);

  const [kind, setKind] = useState<TxKind>('expense');
  const [accountId, setAccountId] = useState<string>(() => readPref(PREF_KEYS.defaultAccount) ?? '');
  const [categoryId, setCategoryId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(todayISO());
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const kindCategories = categories.data?.filter((c) => c.kind === kind) ?? [];
  const noAccounts = accounts.data?.length === 0;

  function chooseKind(next: TxKind) {
    setKind(next);
    setCategoryId(''); // a category belongs to one kind, so clear it when the kind changes
  }

  function resetForAnother() {
    setAmount('');
    setNote('');
    setCategoryId('');
    setFormError(null);
  }

  function submit(another: boolean) {
    const value = Number(amount);
    if (!amount || !Number.isFinite(value) || value <= 0) {
      setFormError('Enter an amount greater than zero.');
      return;
    }
    if (!accountId) {
      setFormError('Choose an account.');
      return;
    }
    if (!date) {
      setFormError('Choose a date.');
      return;
    }
    setFormError(null);
    create.mutate(
      {
        kind,
        account_id: accountId,
        category_id: categoryId || null,
        amount: Math.round(value * 100) / 100,
        occurred_on: date,
        note: note.trim() || null,
      },
      {
        onSuccess: () => {
          if (another) {
            setSaved('Saved. Add another below.');
            resetForAnother();
          } else {
            navigate('/transactions');
          }
        },
      },
    );
  }

  return (
    <main className="min-h-dvh bg-white p-4 md:p-8">
      <div className="mx-auto max-w-lg space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Add transaction</h1>
          <Link to="/transactions" aria-label="Close" className="grid min-h-11 min-w-11 place-items-center rounded-lg text-gray-700 hover:bg-gray-100">
            <X size={22} aria-hidden="true" />
          </Link>
        </header>

        {accounts.isLoading && <p className="text-sm text-gray-600">Loading accounts…</p>}

        {noAccounts ? (
          <p className="text-sm text-gray-700">
            Add an account first, on the <Link className="underline" to="/accounts">Accounts</Link> page.
          </p>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); submit(false); }} className="grid gap-4" noValidate>
            <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-2">
              {(['expense', 'income'] as const).map((k) => (
                <button
                  type="button"
                  key={k}
                  role="radio"
                  aria-checked={kind === k}
                  onClick={() => chooseKind(k)}
                  className={`min-h-11 rounded-lg border text-sm font-medium ${kind === k ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300'}`}
                >
                  {k === 'expense' ? 'Expense' : 'Income'}
                </button>
              ))}
            </div>

            <Field label="Amount (₹)">
              <Input
                name="amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                autoFocus
              />
            </Field>

            <Field label="Account">
              <Select name="account_id" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                <option value="" disabled>Choose an account</option>
                {accounts.data?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>

            <Field label="Category">
              <Select name="category_id" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Uncategorised</option>
                {kindCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>

            <Field label="Date">
              <Input name="occurred_on" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </Field>

            <Field label="Note">
              <Input name="note" maxLength={200} placeholder="Optional" value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>

            <ErrorText error={formError ? new Error(formError) : create.error} />
            {saved && !formError && <p role="status" className="text-sm text-green-700">{saved}</p>}

            <div className="grid gap-2 sm:grid-cols-2">
              <Button type="submit" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Save'}</Button>
              <Button type="button" variant="ghost" disabled={create.isPending} onClick={() => submit(true)}>
                Save and add another
              </Button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
