import { useMemo, useState } from 'react';
import { useAccounts, useAddDraftTransaction, useCategories, useIgnorePendingMessage, useLinkPendingMessage, usePendingMessages, useSavePendingMessage, useTransactions, type MessageDraft, type MessageSource, type PendingMessage } from '../hooks/data';
import { accountLabel } from '../lib/accounts';
import { formatINR } from '../lib/format';
import { todayISO } from '../lib/dates';
import { parseMessage } from '../lib/parseMessage';
import { findMatches } from '../lib/messages';
import { Button, Card, Empty, ErrorText, Field, Input, ListSkeleton, Page, Select } from '../components/ui';

const MAX_TEXT = 5000;
type Tab = 'pending' | 'done' | 'ignored';

const TABS: { value: Tab; label: string }[] = [
  { value: 'pending', label: 'To review' },
  { value: 'done', label: 'Imported' },
  { value: 'ignored', label: 'Ignored' },
];

function tabOf(m: PendingMessage): Tab {
  if (m.status === 'pending') return 'pending';
  if (m.status === 'ignored') return 'ignored';
  return 'done';
}

function shortDate(iso: string | null): string {
  if (!iso) return 'No date';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function Inbox() {
  const messages = usePendingMessages();
  const save = useSavePendingMessage();
  const [text, setText] = useState('');
  const [source, setSource] = useState<MessageSource>('sms');
  const [readError, setReadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('pending');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const all = useMemo(() => messages.data ?? [], [messages.data]);
  const counts: Record<Tab, number> = {
    pending: all.filter((m) => tabOf(m) === 'pending').length,
    done: all.filter((m) => tabOf(m) === 'done').length,
    ignored: all.filter((m) => tabOf(m) === 'ignored').length,
  };
  const visible = all.filter((m) => tabOf(m) === tab);
  const selected = visible.find((m) => m.id === selectedId) ?? visible[0] ?? null;

  function readAndSave() {
    setReadError(null);
    if (!text.trim()) return setReadError('Paste a message first.');
    const parsed = parseMessage(text);
    if (!parsed.readable || parsed.amount === null) {
      return setReadError('I could not find an amount in this message. Check that you pasted the whole message.');
    }
    const draft: MessageDraft = {
      amount: parsed.amount,
      kind: parsed.kind,
      date: parsed.date,
      time: parsed.time,
      merchant: parsed.merchant,
      last4: parsed.last4,
    };
    save.mutate(
      { source, raw_text: text.slice(0, MAX_TEXT), draft },
      { onSuccess: () => { setText(''); setTab('pending'); } },
    );
  }

  return (
    <Page title="Inbox">
      <Card className="space-y-4">
        <div>
          <h2 className="font-medium">Paste a bank message</h2>
          <p className="text-sm text-gray-600">Copy the text of a bank email or SMS and paste it here. The app reads the amount, date and merchant, then you check and add it.</p>
        </div>
        <div role="radiogroup" aria-label="Message type" className="inline-flex gap-1 rounded-xl bg-gray-100 p-1">
          {(['sms', 'email'] as const).map((s) => (
            <button
              type="button"
              key={s}
              role="radio"
              aria-checked={source === s}
              onClick={() => setSource(s)}
              className={`min-h-11 rounded-lg px-4 text-sm font-medium ${source === s ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
            >
              {s === 'sms' ? 'SMS' : 'Email'}
            </button>
          ))}
        </div>
        <Field label="Message text">
          <textarea
            value={text}
            maxLength={MAX_TEXT}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            placeholder="Paste the message here"
            className="w-full rounded-lg border border-gray-300 bg-white p-3 text-base text-gray-900 placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
          />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-gray-600">{text.length} / {MAX_TEXT} characters. Text is saved to your account only.</p>
          <Button onClick={readAndSave} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Read message'}</Button>
        </div>
        {readError && <p role="alert" className="text-sm text-red-700">{readError}</p>}
        <ErrorText error={save.error} />
      </Card>

      <div role="radiogroup" aria-label="Status" className="inline-flex flex-wrap gap-1 rounded-xl bg-gray-100 p-1">
        {TABS.map((t) => (
          <button
            type="button"
            key={t.value}
            role="radio"
            aria-checked={tab === t.value}
            onClick={() => { setTab(t.value); setSelectedId(null); }}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium ${tab === t.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
          >
            {t.label}
            <span className="rounded bg-gray-100 px-1.5 text-xs tabular-nums text-gray-700">{counts[t.value]}</span>
          </button>
        ))}
      </div>

      {messages.isLoading && <ListSkeleton rows={3} label="Loading messages" />}
      <ErrorText error={messages.error} />

      {!messages.isLoading && visible.length === 0 && (
        <Empty>{all.length === 0 ? 'No pasted messages yet. Paste one above.' : 'Nothing here.'}</Empty>
      )}

      {visible.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <Card className="p-0">
            <ul className="divide-y divide-gray-200">
              {visible.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(m.id)}
                    aria-current={selected?.id === m.id ? 'true' : undefined}
                    className={`flex w-full items-start justify-between gap-3 p-4 text-left ${selected?.id === m.id ? 'bg-gray-50' : 'hover:bg-gray-50'}`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{m.draft.merchant ?? (m.draft.kind === 'income' ? 'Income' : 'Expense')}</p>
                      <p className="truncate text-sm text-gray-600">{shortDate(m.draft.date)} · {m.source === 'sms' ? 'SMS' : 'Email'}{m.draft.last4 ? ` · ••${m.draft.last4}` : ''}</p>
                    </div>
                    <span className={`shrink-0 tabular-nums ${m.draft.kind === 'income' ? 'font-medium text-green-700' : 'font-medium'}`}>
                      {m.draft.kind === 'income' ? '+' : '−'}{m.draft.amount === null ? '—' : formatINR(m.draft.amount)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          {selected && <MessageDetail key={selected.id} message={selected} />}
        </div>
      )}
    </Page>
  );
}

function MessageDetail({ message }: { message: PendingMessage }) {
  const accounts = useAccounts();
  const categories = useCategories();
  const txs = useTransactions();
  const link = useLinkPendingMessage();
  const ignore = useIgnorePendingMessage();
  const add = useAddDraftTransaction();

  const d = message.draft;
  const [kind, setKind] = useState<'income' | 'expense'>(d.kind);
  const [amount, setAmount] = useState<string>(d.amount === null ? '' : String(d.amount));
  const [date, setDate] = useState<string>(d.date ?? todayISO());
  const [note, setNote] = useState<string>(d.merchant ?? '');
  const [accountId, setAccountId] = useState<string>(message.account_id ?? '');
  const [categoryId, setCategoryId] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);

  const isPending = message.status === 'pending';
  const categoryOptions = (categories.data ?? []).filter((c) => c.kind === kind);
  const numericAmount = Number(amount);
  const matches = useMemo(
    () => findMatches(txs.data ?? [], { amount: Number.isFinite(numericAmount) && amount ? numericAmount : null, kind, date }),
    [txs.data, amount, kind, date, numericAmount],
  );
  const matched = message.matched_transaction_id ? (txs.data ?? []).find((t) => t.id === message.matched_transaction_id) : undefined;

  function addTransaction() {
    setFormError(null);
    if (!accountId) return setFormError('Choose an account.');
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return setFormError('Enter an amount above zero.');
    if (!date) return setFormError('Choose a date.');
    add.mutate({
      messageId: message.id,
      values: {
        account_id: accountId,
        category_id: categoryId || null,
        kind,
        amount: Math.round(numericAmount * 100) / 100,
        occurred_on: date,
        note: note.trim() || null,
      },
    });
  }

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium">{isPending ? 'Check and add' : statusLabel(message.status)}</h2>
        <span className="text-xs text-gray-600">{message.source === 'sms' ? 'SMS' : 'Email'} · {new Date(message.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
      </div>

      <details className="rounded-lg bg-gray-50 p-3 text-sm">
        <summary className="cursor-pointer font-medium">Original message</summary>
        <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-gray-900">{message.raw_text}</pre>
      </details>

      {isPending ? (
        <>
          <div role="radiogroup" aria-label="Type" className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
            {(['expense', 'income'] as const).map((k) => (
              <button
                type="button"
                key={k}
                role="radio"
                aria-checked={kind === k}
                onClick={() => { setKind(k); setCategoryId(''); }}
                className={`min-h-11 rounded-lg px-3 text-sm font-medium ${kind === k ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}
              >
                {k === 'expense' ? 'Expense' : 'Income'}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount (₹)"><Input type="number" inputMode="decimal" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
            <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Merchant or note"><Input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} /></Field>
            <Field label="Account">
              <Select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                <option value="">Choose an account</option>
                {(accounts.data ?? []).map((a) => <option key={a.id} value={a.id}>{accountLabel(a)}</option>)}
              </Select>
            </Field>
            <Field label="Category">
              <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Uncategorised</option>
                {categoryOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
          </div>
          {d.last4 && <p className="text-sm text-gray-600">Card or account ending {d.last4} was found in the message. Choose the matching account above.</p>}

          <section aria-labelledby="matches-heading" className="space-y-2">
            <h3 id="matches-heading" className="text-sm font-medium">Possible matches</h3>
            {matches.length === 0 ? (
              <p className="text-sm text-gray-600">No transaction with the same amount, type and date (within 2 days). Add it as new.</p>
            ) : (
              <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200">
                {matches.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.note || 'Transaction'}</p>
                      <p className="text-gray-600 tabular-nums">{shortDate(t.occurred_on)} · {formatINR(Number(t.amount))}</p>
                    </div>
                    <Button variant="ghost" onClick={() => link.mutate({ id: message.id, transactionId: t.id })} disabled={link.isPending}>Link</Button>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-gray-600">Linking attaches this message to the existing transaction and keeps your totals unchanged.</p>
          </section>

          <ErrorText error={formError ? new Error(formError) : null} />
          <ErrorText error={add.error ?? link.error ?? ignore.error} />

          <div className="flex flex-wrap justify-between gap-2 border-t border-gray-200 pt-4">
            <Button variant="ghost" onClick={() => ignore.mutate(message.id)} disabled={ignore.isPending}>Ignore</Button>
            <Button onClick={addTransaction} disabled={add.isPending}>{add.isPending ? 'Adding…' : 'Add transaction'}</Button>
          </div>
        </>
      ) : (
        <div className="space-y-2 text-sm">
          <p>Amount: <span className="font-medium tabular-nums">{d.amount === null ? '—' : formatINR(d.amount)}</span> · {d.kind === 'income' ? 'Income' : 'Expense'} · {shortDate(d.date)}</p>
          {message.status === 'linked' && <p className="text-gray-600">Linked to {matched ? `${matched.note || 'a transaction'} (${shortDate(matched.occurred_on)})` : 'an existing transaction'}.</p>}
          {message.status === 'added' && <p className="text-gray-600">Added as a new transaction.</p>}
          {message.status === 'ignored' && <p className="text-gray-600">Ignored. It will not be added.</p>}
        </div>
      )}
    </Card>
  );
}

function statusLabel(s: PendingMessage['status']): string {
  return { pending: 'To review', linked: 'Linked', added: 'Imported', ignored: 'Ignored' }[s];
}
