import { useCountsInTotals } from '../hooks/totalable';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { AccountMini, accountOptions } from '../components/AccountMini';
import { LogoPicker } from '../components/LogoPicker';
import {
  useAccounts, useCreateMutation, useDeleteMutation, useLinkRenewal, useRecordRenewal, useSubscriptions,
  useTransactionsSince, useUpdateMutation, type Cycle, type Subscription, type SubscriptionCategory, type SubscriptionStatus, type Account } from '../hooks/data';
import { formatINR } from '../lib/format';
import { todayISO } from '../lib/dates';
import {
  CYCLES, SUB_CATEGORIES, addCycle, categoryLabel, cycleLabel, daysUntil, gstOn, monthlyCost, round2, suggestMatches, totalOf,
} from '../lib/subscriptions';
import { Button, Card, Empty, ErrorText, Field, Input, ListSkeleton, Page, Select } from '../components/ui';

export interface SubscriptionValues {
  trial_ends_on: string | null;
  name: string;
  provider: string | null;
  category: SubscriptionCategory;
  cycle: Cycle;
  base_amount: number;
  gst_amount: number;
  next_due: string;
  account_id: string | null;
  cancel_by: string | null;
  notes: string | null;
}

const STATUS_TABS: { value: SubscriptionStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'cancelled', label: 'Cancelled' },
];

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function Subscriptions() {
  const subs = useSubscriptions();
  const accounts = useAccounts();
  const txs = useTransactionsSince('1970-01-01');
  const create = useCreateMutation<Record<string, unknown>>('subscriptions', ['subscriptions']);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<SubscriptionStatus>('active');
  const [category, setCategory] = useState<'all' | SubscriptionCategory>('all');
  const today = todayISO();

  const list = useMemo(() => subs.data ?? [], [subs.data]);
  const countsInTotals = useCountsInTotals();
  const active = list.filter((s) => s.status === 'active');
  // Totals count only subscriptions paid from accounts in the default currency.
  const countable = active.filter((s) => countsInTotals(s.account_id));
  const monthly = round2(countable.reduce((sum, s) => sum + monthlyCost(s), 0));
  const soon = countable
    .filter((s) => { const d = daysUntil(today, s.next_due); return d >= 0 && d <= 30; })
    .sort((a, b) => a.next_due.localeCompare(b.next_due));
  const counts: Record<SubscriptionStatus, number> = {
    active: active.length,
    paused: list.filter((s) => s.status === 'paused').length,
    cancelled: list.filter((s) => s.status === 'cancelled').length,
  };
  const shown = list.filter((s) => s.status === tab && (category === 'all' || s.category === category));
  const accountName = (id: string | null) => { const a = (accounts.data ?? []).find((x) => x.id === id); return a ? <AccountMini account={a} /> : null; };

  function onCreate(v: SubscriptionValues) {
    create.mutate({ ...v, status: 'active' }, { onSuccess: () => setOpen(false) });
  }

  return (
    <Page
      title="Subscriptions"
      action={
        <Button onClick={() => setOpen((o) => !o)}>
          {open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
          {open ? 'Cancel' : 'Add subscription'}
        </Button>
      }
    >
      <p className="text-sm text-gray-600">Recurring payments in India: streaming, software, phone and broadband, utilities, insurance, rent and SIPs. Amounts include GST when you add it.</p>

      <div className="grid grid-cols-2 divide-x divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white lg:grid-cols-4 lg:divide-y-0">
        <Stat label="Monthly cost" value={formatINR(monthly)} sub="Active, spread over a month" />
        <Stat label="Yearly cost" value={formatINR(round2(monthly * 12))} sub="Active, at this rate" />
        <Stat label="Active" value={String(active.length)} sub={`${counts.paused} paused, ${counts.cancelled} cancelled`} />
        <Stat label="Renewing in 30 days" value={String(soon.length)} sub={soon.length ? formatINR(round2(soon.reduce((s, x) => s + totalOf(x), 0))) : 'Nothing due soon'} />
      </div>

      {open && (
        <Card>
          <SubscriptionForm accounts={accounts.data ?? []} onSubmit={onCreate} busy={create.isPending} error={create.error} submitLabel="Save subscription" />
        </Card>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Filter by status" className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
          {STATUS_TABS.map((t) => {
            const selected = tab === t.value;
            return (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(t.value)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium ${selected ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
              >
                {t.label}
                <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-xs tabular-nums text-gray-600">{counts[t.value]}</span>
              </button>
            );
          })}
        </div>
        <div className="w-full md:w-72">
          <Select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value as 'all' | SubscriptionCategory)}>
            <option value="all">All categories</option>
            {SUB_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </div>
      </div>

      {subs.isLoading && <ListSkeleton rows={4} label="Loading subscriptions" />}
      {list.length === 0 && !open && !subs.isLoading && <Empty>No subscriptions yet. Add a streaming plan, phone bill, rent, insurance premium or SIP.</Empty>}
      {list.length > 0 && shown.length === 0 && <Empty>No {STATUS_TABS.find((t) => t.value === tab)?.label.toLowerCase()} subscriptions{category === 'all' ? '' : ' in this category'}.</Empty>}

      {shown.length > 0 && (
        <Card className="p-0">
          <ul>
            {shown.map((s) => (
              <SubscriptionRow
                key={s.id}
                sub={s}
                accounts={accounts.data ?? []}
                accountName={accountName(s.account_id)}
                transactions={(txs.data ?? []).filter((t) => countsInTotals(t.account_id))}
                today={today}
              />
            ))}
          </ul>
        </Card>
      )}
      <p className="text-xs text-gray-600">Renewals are not added automatically. Record a payment when it happens, or link an existing expense from your transactions.</p>
    </Page>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="p-4 md:p-5">
      <p className="text-sm text-gray-600">{label}</p>
      <p className="mt-1 text-xl font-medium tabular-nums md:text-2xl">{value}</p>
      <p className="mt-1 text-xs text-gray-600">{sub}</p>
    </div>
  );
}

function SubscriptionRow({ sub, accounts, accountName, transactions, today }: {
  sub: Subscription;
  accounts: Account[];
  accountName: ReactNode;
  transactions: Parameters<typeof suggestMatches>[1];
  today: string;
}) {
  const [panel, setPanel] = useState<null | 'record' | 'matches' | 'edit'>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const update = useUpdateMutation<Record<string, unknown>>('subscriptions', ['subscriptions']);
  const del = useDeleteMutation('subscriptions', ['subscriptions', 'transactions']);
  const matches = useMemo(() => suggestMatches(sub, transactions), [sub, transactions]);
  const total = totalOf(sub);
  const days = daysUntil(today, sub.next_due);
  const trialLeft = sub.trial_ends_on ? daysUntil(today, sub.trial_ends_on) : null;
  const trialEnded = trialLeft !== null && trialLeft < 0;
  const dueText = sub.status !== 'active'
    ? 'Not renewing'
    : total === 0 && trialEnded ? 'Trial ended. Add the price to renew.'
    : days < 0 ? `Overdue since ${fmtDate(sub.next_due)}`
    : days === 0 ? 'Due today'
    : `Due ${fmtDate(sub.next_due)} (in ${days} day${days === 1 ? '' : 's'})`;
  const dueTone = sub.status !== 'active' ? 'text-gray-600' : days < 0 ? 'font-medium text-red-700' : days <= 7 ? 'text-amber-800' : 'text-gray-900';

  function setStatus(status: SubscriptionStatus) {
    update.mutate({ id: sub.id, values: { status } });
  }

  return (
    <li className="border-t border-gray-200 first:border-t-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 px-4 py-4 sm:px-5">
        <div className="min-w-0">
          <p className="truncate font-medium">{sub.name}{sub.provider ? <span className="font-normal text-gray-600"> · {sub.provider}</span> : null}</p>
          <p className="truncate text-sm text-gray-600">{categoryLabel(sub.category)} · {cycleLabel(sub.cycle)}{accountName ? <> · {accountName}</> : null}</p>
          <p className={`text-sm ${dueTone}`}>{dueText}</p>
          {sub.trial_ends_on ? <p className="text-sm text-gray-600">{trialEnded ? `Trial ended ${fmtDate(sub.trial_ends_on)}` : `Free trial until ${fmtDate(sub.trial_ends_on)}`}</p> : null}
        </div>
        <div className="text-right">
          <p className="font-medium tabular-nums">{total === 0 && sub.trial_ends_on ? 'Free' : formatINR(total)}</p>
          {Number(sub.gst_amount) > 0 && (
            <p className="text-xs text-gray-600 tabular-nums">{formatINR(Number(sub.base_amount))} + {formatINR(Number(sub.gst_amount))} GST</p>
          )}
        </div>

        <div className="col-span-2 flex flex-wrap gap-2">
          {sub.status !== 'cancelled' && (
            <Button variant="ghost" className="min-h-11 px-3" onClick={() => setPanel(panel === 'record' ? null : 'record')}>Record payment</Button>
          )}
          {sub.status !== 'cancelled' && (
            <Button variant="ghost" className="min-h-11 px-3" onClick={() => setPanel(panel === 'matches' ? null : 'matches')}>
              Suggested matches{matches.length > 0 ? ` (${matches.length})` : ''}
            </Button>
          )}
          <Button variant="ghost" className="min-h-11 px-3" onClick={() => setPanel(panel === 'edit' ? null : 'edit')}>Edit</Button>
          {sub.status === 'active' && <Button variant="ghost" className="min-h-11 px-3" onClick={() => setStatus('paused')}>Pause</Button>}
          {sub.status === 'paused' && <Button variant="ghost" className="min-h-11 px-3" onClick={() => setStatus('active')}>Resume</Button>}
          {sub.status !== 'cancelled' && <Button variant="ghost" className="min-h-11 px-3" onClick={() => setStatus('cancelled')}>Cancel subscription</Button>}
          {sub.status === 'cancelled' && <Button variant="ghost" className="min-h-11 px-3" onClick={() => setStatus('active')}>Reactivate</Button>}
          {!confirmDelete ? (
            <Button variant="danger" className="min-h-11 px-3" onClick={() => setConfirmDelete(true)} aria-label={`Delete ${sub.name}`}><Trash2 size={16} aria-hidden="true" />Delete</Button>
          ) : (
            <span role="alert" className="flex flex-wrap items-center gap-2 text-sm text-red-800">
              Delete {sub.name}? Its linked payments stay as expenses.
              <Button variant="danger" className="bg-red-700 text-white hover:bg-red-800" onClick={() => del.mutate(sub.id)} disabled={del.isPending}>Delete</Button>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Keep</Button>
            </span>
          )}
        </div>
        <div className="col-span-2"><ErrorText error={update.error ?? del.error} /></div>

        {panel === 'record' && (
          <div className="col-span-2"><RecordPayment sub={sub} accounts={accounts} onDone={() => setPanel(null)} /></div>
        )}
        {panel === 'matches' && (
          <div className="col-span-2"><Matches sub={sub} matches={matches} onDone={() => setPanel(null)} /></div>
        )}
        {panel === 'edit' && (
          <div className="col-span-2"><EditSubscription sub={sub} accounts={accounts} onDone={() => setPanel(null)} /></div>
        )}
      </div>
    </li>
  );
}

function RecordPayment({ sub, accounts, onDone }: { sub: Subscription; accounts: Account[]; onDone: () => void }) {
  const record = useRecordRenewal();
  const [accountId, setAccountId] = useState(sub.account_id ?? '');
  const [amount, setAmount] = useState(String(totalOf(sub)));
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!accountId) return setError('Choose the account the payment came from.');
    const value = round2(Number(amount));
    if (!(value > 0)) return setError('Enter the amount paid.');
    setError(null);
    record.mutate(
      { subscription_id: sub.id, name: sub.name, account_id: accountId, amount: value, occurred_on: date, next_due: addCycle(sub.next_due, sub.cycle) },
      { onSuccess: onDone },
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-lg bg-gray-50 p-4 sm:grid-cols-2">
      <p className="text-sm text-gray-600 sm:col-span-2">Adds an expense for this payment and moves the due date to {fmtDate(addCycle(sub.next_due, sub.cycle))}.</p>
      <Field label="Paid from">
        <LogoPicker label="Paid from" value={accountId} placeholder="Choose one" onChange={setAccountId} options={[{ id: '', text: 'Choose one', content: <span>Choose one</span> }, ...accountOptions(accounts)]} />
      </Field>
      <Field label="Amount paid (₹, incl. GST)"><Input type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <Field label="Date paid"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <div className="flex items-end gap-2">
        <Button type="submit" disabled={record.isPending}>{record.isPending ? 'Saving…' : 'Save payment'}</Button>
        <Button variant="ghost" type="button" onClick={onDone}>Cancel</Button>
      </div>
      <div className="sm:col-span-2"><ErrorText error={error ? new Error(error) : record.error} /></div>
    </form>
  );
}

function Matches({ sub, matches, onDone }: { sub: Subscription; matches: Parameters<typeof suggestMatches>[1]; onDone: () => void }) {
  const link = useLinkRenewal();
  return (
    <div className="space-y-3 rounded-lg bg-gray-50 p-4">
      {matches.length === 0 ? (
        <p className="text-sm text-gray-600">
          No matches. A match has the total or base amount, its note names {sub.name}{sub.provider ? ` or ${sub.provider}` : ''}, and it is dated up to 45 days before the due date or 10 days after it.
        </p>
      ) : (
        <>
          <p className="text-sm text-gray-600">Linking marks the expense as this renewal and moves the due date on. No new expense is added.</p>
          <ul className="divide-y divide-gray-200 rounded-lg bg-white">
            {matches.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate">{t.note}</p>
                  <p className="text-gray-600">{fmtDate(t.occurred_on)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="tabular-nums">{formatINR(Number(t.amount))}</span>
                  <Button
                    variant="ghost"
                    className="min-h-11 px-3"
                    disabled={link.isPending}
                    onClick={() => link.mutate({ transaction_id: t.id, subscription_id: sub.id, next_due: addCycle(sub.next_due, sub.cycle) }, { onSuccess: onDone })}
                  >
                    Link
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <ErrorText error={link.error} />
      <div><Button variant="ghost" onClick={onDone}>Close</Button></div>
    </div>
  );
}

function EditSubscription({ sub, accounts, onDone }: { sub: Subscription; accounts: Account[]; onDone: () => void }) {
  const update = useUpdateMutation<Record<string, unknown>>('subscriptions', ['subscriptions']);
  return (
    <div className="rounded-lg bg-gray-50 p-4">
      <SubscriptionForm
        initial={sub}
        accounts={accounts}
        busy={update.isPending}
        error={update.error}
        submitLabel="Save changes"
        onCancel={onDone}
        onSubmit={(v) => update.mutate({ id: sub.id, values: { ...v } }, { onSuccess: onDone })}
      />
    </div>
  );
}

function SubscriptionForm({ initial, accounts, onSubmit, busy, error, submitLabel, onCancel }: {
  initial?: Subscription;
  accounts: Account[];
  onSubmit: (v: SubscriptionValues) => void;
  busy: boolean;
  error: unknown;
  submitLabel: string;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [provider, setProvider] = useState(initial?.provider ?? '');
  const [category, setCategory] = useState<SubscriptionCategory>(initial?.category ?? 'digital');
  const [cycle, setCycle] = useState<Cycle>(initial?.cycle ?? 'monthly');
  const [base, setBase] = useState(initial ? String(Number(initial.base_amount)) : '');
  const [gst, setGst] = useState(initial ? String(Number(initial.gst_amount)) : '0');
  const [nextDue, setNextDue] = useState(initial?.next_due ?? todayISO());
  const [accountId, setAccountId] = useState(initial?.account_id ?? '');
  const [cancelBy, setCancelBy] = useState(initial?.cancel_by ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [trial, setTrial] = useState(!!initial?.trial_ends_on);
  const [trialEnds, setTrialEnds] = useState(initial?.trial_ends_on ?? '');
  const [localError, setLocalError] = useState<string | null>(null);
  const baseNum = Number(base);
  const gstNum = Number(gst || 0);
  const total = round2(baseNum + gstNum);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (trial) {
      if (!trialEnds) return setLocalError('Enter the day the free trial ends.');
    } else if (!(baseNum > 0)) {
      return setLocalError('Enter the price before GST.');
    }
    if (!(gstNum >= 0)) return setLocalError('GST cannot be negative.');
    setLocalError(null);
    onSubmit({
      trial_ends_on: trial ? trialEnds : null,
      name: name.trim(),
      provider: provider.trim() || null,
      category,
      cycle,
      base_amount: round2(baseNum),
      gst_amount: round2(gstNum),
      next_due: trial ? trialEnds : nextDue,
      account_id: accountId || null,
      cancel_by: cancelBy || null,
      notes: notes.trim() || null,
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="Netflix, Airtel, Home loan insurance" /></Field>
      <Field label="Provider (optional)"><Input value={provider} onChange={(e) => setProvider(e.target.value)} maxLength={60} placeholder="Netflix India" /></Field>
      <Field label="Category">
        <Select value={category} onChange={(e) => setCategory(e.target.value as SubscriptionCategory)}>
          {SUB_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </Select>
      </Field>
      <Field label="Billing cycle">
        <Select value={cycle} onChange={(e) => setCycle(e.target.value as Cycle)}>
          {CYCLES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </Select>
      </Field>
      <Field label={trial ? 'Price before GST (₹), optional during trial' : 'Price before GST (₹)'}><Input type="number" step="0.01" min={trial ? '0' : '0.01'} value={base} onChange={(e) => setBase(e.target.value)} required={!trial} /></Field>
      <div className="grid gap-2">
        <Field label="GST (₹)"><Input type="number" step="0.01" min="0" value={gst} onChange={(e) => setGst(e.target.value)} /></Field>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
          <span className="tabular-nums">Total {formatINR(total)}</span>
          <Button variant="ghost" type="button" className="min-h-9 px-3" onClick={() => setGst(String(gstOn(baseNum)))} disabled={!(baseNum > 0)}>
            Add 18% GST
          </Button>
        </div>
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm text-gray-900 sm:col-span-2">
        <input type="checkbox" checked={trial} onChange={(e) => setTrial(e.target.checked)} className="size-5 accent-gray-900" />
        This is a free trial
      </label>
      {trial ? (
        <Field label="Trial ends on"><Input type="date" value={trialEnds} onChange={(e) => setTrialEnds(e.target.value)} required /></Field>
      ) : (
        <Field label="Next renewal"><Input type="date" value={nextDue} onChange={(e) => setNextDue(e.target.value)} required /></Field>
      )}
      <Field label="Paid from (optional)">
        <LogoPicker label="Paid from (optional)" value={accountId} placeholder="Not set" onChange={setAccountId} options={[{ id: '', text: 'Not set', content: <span>Not set</span> }, ...accountOptions(accounts)]} />
      </Field>
      <Field label="Cancel by (optional)"><Input type="date" value={cancelBy} onChange={(e) => setCancelBy(e.target.value)} /></Field>
      <Field label="Notes (optional)"><Input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} placeholder="Annual plan, shared with family" /></Field>
      <div className="flex flex-wrap items-end gap-2 sm:col-span-2">
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : submitLabel}</Button>
        {onCancel && <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>}
      </div>
      <div className="sm:col-span-2"><ErrorText error={localError ? new Error(localError) : error} /></div>
    </form>
  );
}
