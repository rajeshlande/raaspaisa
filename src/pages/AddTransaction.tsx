import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { X } from 'lucide-react';
import { useAccounts, useCategories, useCreateMutation, usePaymentMethods, type TxKind } from '../hooks/data';
import { PREF_KEYS, readPref } from '../hooks/prefs';
import { todayISO } from '../lib/dates';
import { formatINR } from '../lib/format';
import { Button, ErrorText, Field, Input } from '../components/ui';

function shiftISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${selected ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 bg-white text-gray-800 hover:bg-gray-50'}`}
    >
      {children}
    </button>
  );
}

export function AddTransaction() {
  const navigate = useNavigate();
  const accounts = useAccounts();
  const categories = useCategories();
  const paymentMethods = usePaymentMethods();
  const create = useCreateMutation<Record<string, unknown>>('transactions', ['transactions']);

  const [kind, setKind] = useState<TxKind>('expense');
  const [accountId, setAccountId] = useState<string>(() => readPref(PREF_KEYS.defaultAccount) ?? '');
  const [categoryId, setCategoryId] = useState<string>('');
  const [paymentMethodId, setPaymentMethodId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(todayISO());
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const kindCategories = categories.data?.filter((c) => c.kind === kind) ?? [];
  const noAccounts = accounts.data?.length === 0;
  const today = todayISO();
  const yesterday = shiftISO(today, -1);
  const value = Number(amount);

  function chooseKind(next: TxKind) {
    setKind(next);
    setCategoryId(''); // a category belongs to one kind
  }

  function resetForAnother() {
    setAmount('');
    setNote('');
    setCategoryId('');
    setFormError(null);
  }

  function submit(another: boolean) {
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
    setSaved(null);
    create.mutate(
      {
        kind,
        account_id: accountId,
        category_id: categoryId || null,
        payment_method_id: paymentMethodId || null,
        amount: Math.round(value * 100) / 100,
        occurred_on: date,
        note: note.trim() || null,
      },
      {
        onSuccess: () => {
          if (another) {
            setSaved(`Saved ${formatINR(Math.round(value * 100) / 100)}. Add another below.`);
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
          <form onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); submit(false); }} className="grid gap-6" noValidate>
            <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
              {(['expense', 'income'] as const).map((k) => (
                <button
                  type="button"
                  key={k}
                  role="radio"
                  aria-checked={kind === k}
                  onClick={() => chooseKind(k)}
                  className={`min-h-11 rounded-lg text-sm font-medium ${kind === k ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}
                >
                  {k === 'expense' ? 'Expense' : 'Income'}
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <label htmlFor="amount" className="text-sm font-medium text-gray-800">Amount</label>
              <div className="flex items-center gap-2 border-b-2 border-gray-300 focus-within:border-gray-900">
                <span aria-hidden="true" className="text-3xl font-semibold text-gray-500">₹</span>
                <input
                  id="amount"
                  name="amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  placeholder="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  autoFocus
                  className="min-h-14 w-full bg-transparent text-4xl font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-800" id="account-label">Account</p>
              <div role="group" aria-labelledby="account-label" className="flex flex-wrap gap-2">
                {accounts.data?.map((a) => (
                  <Chip key={a.id} selected={accountId === a.id} onClick={() => setAccountId(a.id)}>{a.name}</Chip>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-800" id="category-label">Category</p>
              <div role="group" aria-labelledby="category-label" className="flex flex-wrap gap-2">
                <Chip selected={categoryId === ''} onClick={() => setCategoryId('')}>Uncategorised</Chip>
                {kindCategories.map((c) => (
                  <Chip key={c.id} selected={categoryId === c.id} onClick={() => setCategoryId(c.id)}>{c.name}</Chip>
                ))}
              </div>
            </div>

            {paymentMethods.data && paymentMethods.data.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-800" id="method-label">Payment method</p>
                <div role="group" aria-labelledby="method-label" className="flex flex-wrap gap-2">
                  <Chip selected={paymentMethodId === ''} onClick={() => setPaymentMethodId('')}>Not set</Chip>
                  {paymentMethods.data.map((m) => (
                    <Chip key={m.id} selected={paymentMethodId === m.id} onClick={() => setPaymentMethodId(m.id)}>{m.name}</Chip>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-800" id="date-label">Date</p>
              <div role="group" aria-labelledby="date-label" className="flex flex-wrap items-center gap-2">
                <Chip selected={date === today} onClick={() => setDate(today)}>Today</Chip>
                <Chip selected={date === yesterday} onClick={() => setDate(yesterday)}>Yesterday</Chip>
                <input name="occurred_on" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" required className="min-h-11 rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600" />
              </div>
            </div>

            <Field label="Note">
              <Input name="note" maxLength={200} placeholder="Optional, for example: milk and bread" value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>

            <ErrorText error={formError ? new Error(formError) : create.error} />
            {saved && !formError && <p role="status" className="text-sm text-green-700">{saved}</p>}

            <div className="grid gap-2 sm:grid-cols-2">
              <Button type="submit" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Save'}</Button>
              <Button type="button" variant="ghost" disabled={create.isPending} onClick={() => submit(true)}>Save and add another</Button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
