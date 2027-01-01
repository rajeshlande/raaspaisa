import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { accountLabel } from '../lib/accounts';
import { useAccounts, useCategories, useCreateMutation, usePaymentMethods, useTransactions, type TxKind } from '../hooks/data';
import { PREF_KEYS, readPref } from '../hooks/prefs';
import { todayISO } from '../lib/dates';
import { formatINR } from '../lib/format';
import { suggestNotes } from '../lib/notes';
import { USAGE_FIELDS, sortByUsage } from '../lib/usage';
import { useRecordUsage, useUsage } from '../hooks/usage';
import { Button, Chip, ErrorText, Field, Input, Segmented, ListSkeleton, Select } from '../components/ui';
import { parseMessage } from '../lib/parseMessage';
import { CategoryCombobox, type CategoryOption } from '../components/CategoryCombobox';
import { LogoPicker } from '../components/LogoPicker';
import { AccountMini } from '../components/AccountMini';
import { PaymentMarks } from '../components/PaymentMarks';

type EntryKind = TxKind | 'transfer';

const TYPE_OPTIONS: { value: EntryKind; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

function shiftISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function AddTransaction() {
  const navigate = useNavigate();
  const accounts = useAccounts();
  const categories = useCategories();
  const paymentMethods = usePaymentMethods();
  const history = useTransactions();
  const recordUsage = useRecordUsage();
  const create = useCreateMutation<Record<string, unknown>>('transactions', ['transactions', 'accounts']);

  const [kind, setKind] = useState<EntryKind>('expense');
  const [accountId, setAccountId] = useState<string>(() => readPref(PREF_KEYS.defaultAccount) ?? '');
  const [toAccountId, setToAccountId] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [paymentMethodId, setPaymentMethodId] = useState<string>('');
  const [refundOfId, setRefundOfId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [date, setDate] = useState<string>(todayISO());
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const isTransfer = kind === 'transfer';
  const kindCategories = categories.data?.filter((c) => c.kind === kind) ?? [];
  const noAccounts = accounts.data?.length === 0;
  const needTwoAccounts = isTransfer && (accounts.data?.length ?? 0) < 2;
  const today = todayISO();
  const yesterday = shiftISO(today, -1);
  const value = Number(amount);
  const noteChips = useMemo(
    () => suggestNotes(history.data ?? [], kind, isTransfer ? null : categoryId || null, 8),
    [history.data, kind, isTransfer, categoryId],
  );
  const accountUsage = useUsage(USAGE_FIELDS.account);
  const toAccountUsage = useUsage(USAGE_FIELDS.toAccount);
  const categoryUsage = useUsage(USAGE_FIELDS.category(kind === 'income' ? 'income' : 'expense'));
  const methodUsage = useUsage(USAGE_FIELDS.paymentMethod);
  // Most used first on this device; ties keep the default order.
  const sortedAccounts = sortByUsage(accounts.data ?? [], (a) => a.id, accountUsage);
  const sortedToAccounts = sortByUsage(accounts.data ?? [], (a) => a.id, toAccountUsage);
  const sortedCategories = sortByUsage(kindCategories, (c) => c.id, categoryUsage);
  const categoryOptions = useMemo<CategoryOption[]>(() => [
    { id: '', label: 'Uncategorised', search: 'uncategorised' },
    ...sortedCategories.map((c) => {
      const parent = c.parent_id ? kindCategories.find((k) => k.id === c.parent_id)?.name ?? '' : '';
      return {
        id: c.id,
        label: parent ? `${parent} › ${c.name}` : c.name,
        search: `${c.name} ${parent}`.toLowerCase(),
      };
    }),
  ], [sortedCategories, kindCategories]);
  const sortedMethods = sortByUsage(paymentMethods.data ?? [], (m) => m.id, methodUsage);
  const noteOptions = useMemo(() => suggestNotes(history.data ?? [], kind, null, 100), [history.data, kind]);

  function chooseKind(next: EntryKind) {
    setKind(next);
    setCategoryId(''); // a category belongs to one kind
    setRefundOfId('');
    if (next !== 'transfer') setToAccountId('');
  }

  const [pasteText, setPasteText] = useState('');
  const [pasteMessage, setPasteMessage] = useState<string | null>(null);

  // Reads a pasted bank message into the form. The user still checks everything before saving.
  function fillFromMessage() {
    const parsed = parseMessage(pasteText);
    if (!parsed.readable || parsed.amount === null) {
      setPasteMessage('I could not find an amount in that message. You can fill the form by hand.');
      return;
    }
    setKind(parsed.kind === 'income' ? 'income' : 'expense');
    setCategoryId('');
    setToAccountId('');
    setAmount(String(parsed.amount));
    if (parsed.date) setDate(parsed.date);
    if (parsed.merchant) setNote(parsed.merchant);
    setPasteMessage(`Filled from the message. Check the amount, date and account before saving.${parsed.last4 ? ` Card ending ${parsed.last4} was found; choose the matching account.` : ''}`);
    setPasteText('');
  }

  function resetForAnother() {
    setAmount('');
    setNote('');
    setCategoryId('');
    setRefundOfId('');
    setFormError(null);
  }

  function submit(another: boolean) {
    if (!amount || !Number.isFinite(value) || value <= 0) {
      setFormError('Enter an amount greater than zero.');
      return;
    }
    if (!accountId) {
      setFormError(isTransfer ? 'Choose the account the money leaves.' : 'Choose an account.');
      return;
    }
    if (isTransfer && !toAccountId) {
      setFormError('Choose the account the money goes to.');
      return;
    }
    if (isTransfer && toAccountId === accountId) {
      setFormError('Choose two different accounts for a transfer.');
      return;
    }
    if (!date) {
      setFormError('Choose a date.');
      return;
    }
    setFormError(null);
    setSaved(null);
    const rounded = Math.round(value * 100) / 100;
    const picks = isTransfer
      ? [
          { field: USAGE_FIELDS.account, value: accountId },
          { field: USAGE_FIELDS.toAccount, value: toAccountId },
        ]
      : [
          { field: USAGE_FIELDS.account, value: accountId },
          ...(categoryId ? [{ field: USAGE_FIELDS.category(kind === 'income' ? 'income' : 'expense'), value: categoryId }] : []),
          ...(paymentMethodId ? [{ field: USAGE_FIELDS.paymentMethod, value: paymentMethodId }] : []),
        ];
    create.mutate(
      isTransfer
        ? {
            kind: 'transfer',
            account_id: accountId,
            to_account_id: toAccountId,
            category_id: null,
            payment_method_id: null,
            amount: rounded,
            occurred_on: date,
            note: note.trim() || null,
          }
        : {
            kind,
            account_id: accountId,
            to_account_id: null,
            category_id: categoryId || null,
            payment_method_id: paymentMethodId || null,
            amount: rounded,
            occurred_on: date,
            note: note.trim() || null,
            refund_of_id: kind === 'income' && refundOfId ? refundOfId : null,
          },
      {
        onSuccess: () => {
          recordUsage(picks);
          if (another) {
            setSaved(`Saved ${formatINR(rounded)}${isTransfer ? ' transfer' : ''}. Add another below.`);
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
        <header>
          <h1 className="text-2xl font-medium">Add transaction</h1>
        </header>

        {accounts.isLoading && <ListSkeleton rows={2} label="Loading accounts" />}

        {noAccounts ? (
          <p className="text-sm text-gray-900">
            Add an account first, on the <Link className="underline" to="/accounts">Accounts</Link> page.
          </p>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); submit(false); }} className="grid gap-6" noValidate>
            <details className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm">
              <summary className="cursor-pointer font-medium text-gray-900">Paste a bank message</summary>
              <div className="mt-3 space-y-3">
                <p className="text-gray-600">Copy the text of a bank SMS or email and paste it here. It fills in the form. Nothing is sent anywhere.</p>
                <label className="grid gap-1.5 font-medium text-gray-900">
                  <span className="sr-only">Message text</span>
                  <textarea
                    value={pasteText}
                    maxLength={5000}
                    rows={3}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder="Paste the message here"
                    className="w-full rounded-lg border border-gray-300 bg-white p-3 text-base font-normal text-gray-900 placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
                  />
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Button type="button" variant="ghost" onClick={fillFromMessage} disabled={!pasteText.trim()}>Fill from message</Button>
                  {pasteMessage && <p role="status" className="text-sm text-gray-900">{pasteMessage}</p>}
                </div>
              </div>
            </details>

            <Segmented<EntryKind> label="Type" options={TYPE_OPTIONS} value={kind} onChange={chooseKind} />

            <div className="space-y-1">
              <label htmlFor="amount" className="text-sm font-medium text-gray-900">Amount</label>
              <div className="flex items-center gap-2 border-b-2 border-gray-300 focus-within:border-gray-900">
                <span aria-hidden="true" className="text-3xl font-medium text-gray-500">₹</span>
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
                  className="min-h-14 w-full bg-transparent text-4xl font-medium text-gray-900 placeholder:text-gray-500 focus:outline-none"
                />
              </div>
            </div>

            <Field label={isTransfer ? 'From account' : 'Account'}>
              <LogoPicker
                label={isTransfer ? 'From account' : 'Account'}
                value={accountId}
                placeholder="Choose an account"
                onChange={setAccountId}
                options={sortedAccounts.map((a) => ({ id: a.id, text: accountLabel(a), content: <AccountMini account={a} /> }))}
              />
            </Field>

            {isTransfer ? (
              needTwoAccounts ? (
                <p className="text-sm text-gray-900">A transfer needs two accounts. Add another on the <Link className="underline" to="/accounts">Accounts</Link> page.</p>
              ) : (
                <Field label="To account">
                  <LogoPicker
                    label="To account"
                    value={toAccountId}
                    placeholder="Choose an account"
                    onChange={setToAccountId}
                    options={sortedToAccounts.filter((a) => a.id !== accountId).map((a) => ({ id: a.id, text: accountLabel(a), content: <AccountMini account={a} /> }))}
                  />
                </Field>
              )
            ) : (
              <>
                <CategoryCombobox
                  label="Category"
                  value={categoryId}
                  onChange={setCategoryId}
                  options={categoryOptions}
                />

                {kind === 'income' && (
                  <Field label="Reduces the cost of a purchase (optional)">
                    <Select value={refundOfId} onChange={(e) => setRefundOfId(e.target.value)}>
                      <option value="">Not linked, counts as income</option>
                      {(history.data ?? [])
                        .filter((t) => t.kind === 'expense')
                        .slice(0, 100)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {`${t.occurred_on} · ${t.note || categories.data?.find((c) => c.id === t.category_id)?.name || 'Expense'} · ${formatINR(Number(t.amount))}`}
                          </option>
                        ))}
                    </Select>
                  </Field>
                )}

                {paymentMethods.data && paymentMethods.data.length > 0 && (
                  <Field label="Payment method">
                    <LogoPicker
                      label="Payment method"
                      value={paymentMethodId}
                      placeholder="Not set"
                      onChange={setPaymentMethodId}
                      options={[
                        { id: '', text: 'Not set', content: <span>Not set</span> },
                        ...sortedMethods.map((m) => ({ id: m.id, text: m.name, content: <span className="flex min-w-0 items-center gap-2"><PaymentMarks name={m.name} /><span className="truncate">{m.name}</span></span> })),
                      ]}
                    />
                  </Field>
                )}
              </>
            )}

            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-900" id="date-label">Date</p>
              <div role="group" aria-labelledby="date-label" className="flex flex-wrap items-center gap-2">
                <Chip selected={date === today} onClick={() => setDate(today)}>Today</Chip>
                <Chip selected={date === yesterday} onClick={() => setDate(yesterday)}>Yesterday</Chip>
                <input name="occurred_on" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Date" required className="min-h-11 rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600" />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="note" className="text-sm font-medium text-gray-900">Note</label>
              <Input
                id="note"
                name="note"
                maxLength={200}
                list="note-suggestions"
                autoComplete="off"
                placeholder={isTransfer ? 'Optional, for example: card bill' : 'Optional, for example: milk and bread'}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <datalist id="note-suggestions">
                {noteOptions.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
              {noteChips.length > 0 && (
                <div role="group" aria-label="Notes from past entries" className="flex flex-wrap gap-2 pt-1">
                  {noteChips.map((n) => (
                    <Chip key={n} selected={note.trim() === n} onClick={() => setNote(n)}>{n}</Chip>
                  ))}
                </div>
              )}
            </div>

            <ErrorText error={formError ? new Error(formError) : create.error} />
            {saved && !formError && <p role="status" className="text-sm text-green-700">{saved}</p>}

            {/* Phones: the main action gets a full-width row at the thumb, the two secondary actions share the row below. Wider screens: one row. */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Button type="submit" className="col-span-2 order-first whitespace-nowrap px-3 sm:order-none sm:col-span-1" disabled={create.isPending || needTwoAccounts}>{create.isPending ? 'Saving…' : 'Save'}</Button>
              <Button type="button" variant="ghost" className="whitespace-nowrap px-3" disabled={create.isPending} onClick={() => navigate('/transactions')}>Cancel</Button>
              <Button type="button" variant="ghost" className="whitespace-nowrap px-3" disabled={create.isPending || needTwoAccounts} onClick={() => submit(true)}>Save &amp; Next</Button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
