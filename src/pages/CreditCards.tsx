import { Link } from 'react-router';
import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import { useAccountTotals, useAccounts, useCreateMutation, useUpdateMutation, type Account } from '../hooks/data';
import { amcStatus, amcTotal, daysBetween, dueDates, sharedLimitKey, type AmcStatus } from '../lib/cards';
import { formatINR } from '../lib/format';
import { balanceDelta } from '../lib/finance';
import { formatDay, todayISO } from '../lib/dates';
import { Button, Card, Empty, ErrorText, Field, Input, Page, ListSkeleton, Select } from '../components/ui';
import { BankFields, cleanOptional } from '../components/AccountParts';
import { CreditCardVisual } from '../components/CreditCardVisual';
import { PayBillForm } from '../components/PayBillForm';
import { CARD_COLOURS } from '../lib/cardLook';
import { cleanDigits } from '../lib/accounts';

interface CardStatus { label: string; tone: 'ok' | 'soon' | 'overdue' | 'none' }

// Blank optional fields are stored as null.
function optionalNumber(v: FormDataEntryValue | null): number | null {
  const s = String(v ?? '').trim();
  return s ? Number(s) : null;
}
function optionalDate(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? '').trim();
  return s || null;
}

export function CreditCards() {
  const accounts = useAccounts();
  const totals = useAccountTotals();
  const create = useCreateMutation<Record<string, unknown>>('accounts', ['accounts']);
  const [open, setOpen] = useState(false);
  const today = todayISO();

  const cards = useMemo(() => (accounts.data ?? []).filter((a) => a.kind === 'credit_card'), [accounts.data]);

  // Per card: amount owed, payments received (income into the card), and the dated payment list.
  const perCard = useMemo(() => {
    const map = new Map<string, { balance: number; payments: string[]; dated: { date: string; delta: number }[] }>();
    for (const r of totals.data ?? []) {
      for (const id of [r.account_id, r.to_account_id]) {
        if (!id) continue;
        const cur = map.get(id) ?? { balance: 0, payments: [], dated: [] };
        const delta = balanceDelta(r, id);
        cur.balance += delta;
        cur.dated.push({ date: r.occurred_on, delta });
        // Money coming into a card (income or a transfer in) is a payment towards it.
        if (delta > 0) cur.payments.push(r.occurred_on);
        map.set(id, cur);
      }
    }
    return map;
  }, [totals.data]);

  // Expenses per card, for the AMC waiver spend.
  const expensesByCard = useMemo(() => {
    const map = new Map<string, { occurred_on: string; amount: number }[]>();
    for (const r of totals.data ?? []) {
      if (r.kind !== 'expense' || !r.account_id) continue;
      const list = map.get(r.account_id) ?? [];
      list.push({ occurred_on: r.occurred_on, amount: Number(r.amount) });
      map.set(r.account_id, list);
    }
    return map;
  }, [totals.data]);

  const owedOf = (card: Account) => Math.max(0, -(Number(card.opening_balance) + (perCard.get(card.id)?.balance ?? 0)));

  // Amount owed as of a date (inclusive): what a statement on that date would bill.
  const owedOn = (card: Account, date: string) => {
    const dated = perCard.get(card.id)?.dated ?? [];
    const balance = dated.reduce((s, t) => (t.date <= date ? s + t.delta : s), 0);
    return Math.max(0, -(Number(card.opening_balance) + balance));
  };

  // Cards from the same bank share one limit: the largest limit entered, and the owed amounts added together.
  const groups = useMemo(() => {
    const map = new Map<string, { limit: number | null; owed: number; members: Account[] }>();
    for (const card of cards) {
      const key = sharedLimitKey(card);
      const g = map.get(key) ?? { limit: null, owed: 0, members: [] };
      g.members.push(card);
      g.owed += owedOf(card);
      if (card.credit_limit) g.limit = Math.max(g.limit ?? 0, Number(card.credit_limit));
      map.set(key, g);
    }
    return map;
  }, [cards, perCard]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = cards.map((card) => {
    const info = perCard.get(card.id);
    const owed = owedOf(card);
    const group = groups.get(sharedLimitKey(card))!;
    const limit = group.limit;
    const utilisation = limit ? group.owed / limit : null;
    const due = dueDates(card.due_day, today);
    const statement = dueDates(card.billing_day, today); // lastDue = last statement, nextDue = next statement
    const paidSinceLastDue = !!due.lastDue && (info?.payments ?? []).some((d) => d >= due.lastDue!);
    const status = cardStatus(owed, due, paidSinceLastDue, today, card.due_day);
    const others = group.members.filter((c) => c.id !== card.id);
    const shared = others.length > 0 ? { others: others.map((c) => c.name), owed: group.owed } : null;
    const amc = amcStatus(card, expensesByCard.get(card.id) ?? [], today);
    // Unbilled: expenses dated after the last statement (billing) date. Unknown when no billing day is set.
    const unbilled = statement.lastDue
      ? (expensesByCard.get(card.id) ?? []).reduce((s, e) => (e.occurred_on > statement.lastDue! ? s + e.amount : s), 0)
      : null;
    // Billed: the owed amount on the last statement date, worked out from transactions. Falls back to the entered amount when there is no billing day.
    const billed = card.billing_day && statement.lastDue ? owedOn(card, statement.lastDue) : null;
    return { card, owed, unbilled, billed, limit, utilisation, due, status, statement, shared, amc };
  });

  const totalOwed = rows.reduce((s, r) => s + r.owed, 0);
  const bankCount = new Set(cards.map((c) => (c.bank ?? '').trim().toLowerCase()).filter(Boolean)).size;
  const coBrandedCount = cards.filter((c) => c.cobrand_partner).length;
  const sharedLimitCount = [...groups.values()].filter((g) => g.members.length > 1 && g.members.some((m) => m.bank)).length;
  // A shared limit counts once, not once per card.
  const totalLimit = [...groups.values()].reduce((s, g) => s + (g.limit ?? 0), 0);
  const overall = totalLimit ? totalOwed / totalLimit : null;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const owedNow = Number(f.get('owed') || 0);
    create.mutate(
      {
        name: String(f.get('name')).trim(),
        kind: 'credit_card',
        opening_balance: -Math.abs(owedNow),
        credit_limit: Number(f.get('credit_limit')),
        billing_day: Number(f.get('billing_day')),
        due_day: Number(f.get('due_day')),
        bank: cleanOptional(f.get('bank')),
        card_network: cleanOptional(f.get('card_network')),
        last_digits: cleanDigits(f.get('last_digits')),
        statement_amount: optionalNumber(f.get('statement_amount')),
        card_colour: String(f.get('card_colour') || 'blue'),
        cobrand_partner: cleanOptional(f.get('cobrand_partner')),
        share_limit: f.get('share_limit') === 'on',
        amc_amount: optionalNumber(f.get('amc_amount')),
        amc_gst_percent: optionalNumber(f.get('amc_gst_percent')) ?? 0,
        amc_date: optionalDate(f.get('amc_date')),
        amc_waiver_spend: optionalNumber(f.get('amc_waiver_spend')),
      },
      { onSuccess: () => { setOpen(false); e.currentTarget.reset(); } },
    );
  }

  return (
    <Page
      title="Credit cards"
      action={
        <div className="flex flex-wrap gap-2">
          <Link to="/statements" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 hover:bg-gray-50">Statements</Link>
        <Button onClick={() => setOpen((o) => !o)}>
          {open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
          {open ? 'Cancel' : 'Add card'}
        </Button>
        </div>
      }
    >
      {cards.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card><p className="text-sm text-gray-600">Owed on all cards</p><p className="text-2xl font-medium">{formatINR(totalOwed)}</p></Card>
          <Card><p className="text-sm text-gray-600">Total limit</p><p className="text-2xl font-medium">{totalLimit ? formatINR(totalLimit) : '—'}</p></Card>
          <Card><p className="text-sm text-gray-600">Utilisation</p><p className="text-2xl font-medium">{overall === null ? '—' : `${Math.round(overall * 100)}%`}</p></Card>
        </div>
      )}

      {cards.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4" aria-label="Card statistics">
          <Card><p className="text-sm text-gray-600">Cards</p><p className="text-2xl font-medium tabular-nums">{cards.length}</p></Card>
          <Card><p className="text-sm text-gray-600">Banks</p><p className="text-2xl font-medium tabular-nums">{bankCount}</p></Card>
          <Card><p className="text-sm text-gray-600">Co-branded</p><p className="text-2xl font-medium tabular-nums">{coBrandedCount}</p></Card>
          <Card><p className="text-sm text-gray-600">Shared limits</p><p className="text-2xl font-medium tabular-nums">{sharedLimitCount}</p><p className="text-xs text-gray-600">Groups of 2 or more cards</p></Card>
        </div>
      )}

      {open && (
        <Card>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Card name"><Input name="name" required maxLength={80} placeholder="HDFC Regalia" /></Field>
            <Field label="Credit limit (₹)"><Input name="credit_limit" type="number" step="1" min="1" required /></Field>
            <Field label="Billing day (1–31)"><Input name="billing_day" type="number" min="1" max="31" required /></Field>
            <Field label="Due day (1–31)"><Input name="due_day" type="number" min="1" max="31" required /></Field>
            <Field label="Statement amount, if no billing day (₹)"><Input name="statement_amount" type="number" step="0.01" min="0" /></Field>
            <BankFields kind="credit_card" />
            <Field label="Co-brand partner (optional)"><Input name="cobrand_partner" maxLength={60} placeholder="Amazon Pay, IRCTC" /></Field>
            <Field label="Card colour"><Select name="card_colour" defaultValue="blue">{CARD_COLOURS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></Field>
            <AmcFields initial={null} />
            <ShareLimitBox defaultChecked />
            <Field label="Already owed (₹)"><Input name="owed" type="number" step="0.01" min="0" defaultValue="0" /></Field>
            <div className="flex items-end"><Button type="submit" disabled={create.isPending}>Save card</Button></div>
            <div className="sm:col-span-2"><ErrorText error={create.error} /></div>
          </form>
        </Card>
      )}

      {accounts.isLoading && <ListSkeleton rows={3} label="Loading cards" />}
      {cards.length === 0 && !open && !accounts.isLoading && (
        <Empty>No credit cards yet. Add one with its limit, billing day, and due day.</Empty>
      )}

      <ul className="grid grid-cols-1 gap-3">
        {rows.map((r) => <CardRow key={r.card.id} {...r} accounts={accounts.data ?? []} />)}
      </ul>

      <p className="text-xs text-gray-600">A card payment counts as a payment when money moves into the card, either as income into the card or as a transfer from another account.</p>
    </Page>
  );
}

function cardStatus(owed: number, due: { lastDue: string | null; nextDue: string | null }, paid: boolean, today: string, dueDay: number | null): CardStatus {
  if (!dueDay) return { label: 'No due date set', tone: 'none' };
  if (owed <= 0) return { label: 'No balance owed', tone: 'ok' };
  if (due.lastDue && !paid && due.lastDue < today) return { label: `Overdue since ${due.lastDue}`, tone: 'overdue' };
  if (due.nextDue) {
    const days = daysBetween(today, due.nextDue);
    if (days <= 7) return { label: `Due ${due.nextDue} (${days === 0 ? 'today' : `in ${days} day${days === 1 ? '' : 's'}`})`, tone: 'soon' };
    return { label: `Due ${due.nextDue}`, tone: 'ok' };
  }
  return { label: 'No due date set', tone: 'none' };
}

const toneClass: Record<CardStatus['tone'], string> = {
  ok: 'text-gray-900',
  soon: 'text-amber-800',
  overdue: 'font-medium text-red-700',
  none: 'text-gray-600',
};

function AmcFields({ initial }: { initial: Account | null }) {
  const [hasAmc, setHasAmc] = useState(initial?.amc_amount != null);
  return (
    <fieldset className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
      <legend className="mb-1 text-sm font-medium text-gray-900">Annual fee</legend>
      <div className="flex min-h-11 items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={hasAmc}
          onClick={() => setHasAmc((v) => !v)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${hasAmc ? 'bg-gray-900' : 'bg-gray-300'}`}
        >
          <span className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${hasAmc ? 'translate-x-5' : 'translate-x-0.5'}`} />
        </button>
        <span className="text-sm text-gray-900">{hasAmc ? 'Has AMC' : 'Free card'}</span>
      </div>
      {hasAmc ? (
        <>
          <Field label="AMC before GST (₹)"><Input name="amc_amount" type="number" step="0.01" min="0" required defaultValue={initial?.amc_amount ?? ''} /></Field>
          <Field label="GST on AMC (%)"><Input name="amc_gst_percent" type="number" step="0.01" min="0" defaultValue={initial?.amc_gst_percent ?? 18} /></Field>
          <Field label="AMC renewal date (optional)"><Input name="amc_date" type="date" defaultValue={initial?.amc_date ?? ''} /></Field>
          <Field label="Waive AMC if spend reaches (₹, optional)"><Input name="amc_waiver_spend" type="number" step="1" min="0" defaultValue={initial?.amc_waiver_spend ?? ''} /></Field>
          <p className="text-xs text-gray-600 sm:col-span-2">Examples: Amex Membership Rewards ₹1,50,000. Tata Neu Infinity HDFC ₹3,00,000. HDFC Millennia ₹1,00,000 in 12 months. Flipkart Axis ₹3,50,000. Check your card's fees page, as these change.</p>
        </>
      ) : null}
    </fieldset>
  );
}

function ShareLimitBox({ defaultChecked }: { defaultChecked: boolean }) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm text-gray-900 sm:col-span-2">
      <input type="checkbox" name="share_limit" defaultChecked={defaultChecked} className="size-5 accent-gray-900" />
      <span>Share this bank's limit with other cards from the same bank (on by default)</span>
    </label>
  );
}

function CardRow({ card, owed, unbilled, billed, limit, utilisation, status, due, statement, shared, amc, accounts }: {
  card: Account; owed: number; unbilled: number | null; billed: number | null; limit: number | null; utilisation: number | null;
  due: { lastDue: string | null; nextDue: string | null }; status: CardStatus;
  statement: { lastDue: string | null; nextDue: string | null };
  shared: { others: string[]; owed: number } | null;
  amc: AmcStatus;
  accounts: Account[];
}) {
  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState(false);
  const update = useUpdateMutation<Record<string, unknown>>('accounts', ['accounts']);

  function onSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    update.mutate(
      {
        id: card.id,
        values: {
          name: String(f.get('name')).trim(),
          credit_limit: Number(f.get('credit_limit')),
          billing_day: Number(f.get('billing_day')),
          due_day: Number(f.get('due_day')),
          bank: cleanOptional(f.get('bank')),
          card_network: cleanOptional(f.get('card_network')),
          last_digits: cleanDigits(f.get('last_digits')),
          statement_amount: optionalNumber(f.get('statement_amount')),
          card_colour: String(f.get('card_colour') || 'blue'),
          cobrand_partner: cleanOptional(f.get('cobrand_partner')),
          share_limit: f.get('share_limit') === 'on',
          amc_amount: optionalNumber(f.get('amc_amount')),
          amc_gst_percent: optionalNumber(f.get('amc_gst_percent')) ?? 0,
          amc_date: optionalDate(f.get('amc_date')),
          amc_waiver_spend: optionalNumber(f.get('amc_waiver_spend')),
        },
      },
      { onSuccess: () => setEditing(false) },
    );
  }

  if (editing) {
    return (
      <li>
        <Card>
          <form onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
            <Field label="Card name"><Input name="name" required maxLength={80} defaultValue={card.name} /></Field>
            <Field label="Credit limit (₹)"><Input name="credit_limit" type="number" step="1" min="1" required defaultValue={card.credit_limit ?? ''} /></Field>
            <Field label="Billing day (1–31)"><Input name="billing_day" type="number" min="1" max="31" required defaultValue={card.billing_day ?? ''} /></Field>
            <Field label="Due day (1–31)"><Input name="due_day" type="number" min="1" max="31" required defaultValue={card.due_day ?? ''} /></Field>
            <Field label="Statement amount, if no billing day (₹)"><Input name="statement_amount" type="number" step="0.01" min="0" defaultValue={card.statement_amount ?? ''} /></Field>
            <BankFields kind="credit_card" bank={card.bank} network={card.card_network} lastDigits={card.last_digits} />
            <Field label="Co-brand partner (optional)"><Input name="cobrand_partner" maxLength={60} defaultValue={card.cobrand_partner ?? ''} placeholder="Amazon Pay, IRCTC" /></Field>
            <Field label="Card colour"><Select name="card_colour" defaultValue={card.card_colour}>{CARD_COLOURS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></Field>
            <AmcFields initial={card} />
            <ShareLimitBox defaultChecked={card.share_limit} />
            <div className="flex items-end gap-2"><Button type="submit" disabled={update.isPending}>Save</Button><Button variant="ghost" type="button" onClick={() => setEditing(false)}>Cancel</Button></div>
            <div className="sm:col-span-2"><ErrorText error={update.error} /></div>
          </form>
        </Card>
      </li>
    );
  }

  const barWidth = Math.min(100, (utilisation ?? 0) * 100);
  const bill = card.statement_amount != null ? formatINR(Number(card.statement_amount)) : '—';
  return (
    <li>
      <Card className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-medium">{card.name}{card.last_digits ? <span className="font-normal text-gray-600"> ··{card.last_digits}</span> : null}</p>
            {card.cobrand_partner ? <p className="text-xs text-gray-600">Co-brand · {card.cobrand_partner}</p> : null}
            <p className={`text-sm ${toneClass[status.tone]}`}>{status.label}</p>
          </div>
          <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => setEditing(true)} aria-label={`Edit ${card.name}`}><Pencil size={18} aria-hidden="true" /></Button>
        </div>

        <CreditCardVisual card={card} nextDue={due.nextDue} />

        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div><p className="text-gray-600">Owed</p><p className="font-medium tabular-nums">{formatINR(owed)}</p></div>
          <div><p className="text-gray-600">Unbilled</p><p className="font-semibold tabular-nums">{unbilled === null ? '—' : formatINR(unbilled)}</p></div>
          <div><p className="text-gray-600">Limit</p><p className="font-medium">{limit ? formatINR(limit) : 'Not set'}</p></div>
          <div>
            <p className="text-gray-600">Billed</p>
            <p className="font-medium tabular-nums">{billed !== null ? formatINR(billed) : bill}</p>
            {statement.lastDue ? <p className="text-xs text-gray-600">Statement {formatDay(statement.lastDue)}</p> : null}
            {statement.nextDue ? <p className="text-xs text-gray-600">Next statement {formatDay(statement.nextDue)}</p> : null}
          </div>
        </div>

        <div className="space-y-2">
          <Button variant="ghost" className="min-h-11 w-full px-3 sm:w-auto" aria-expanded={paying} onClick={() => setPaying((v) => !v)}>
            {paying ? 'Close' : 'Pay bill'}
          </Button>
          {paying ? (
            <PayBillForm card={card} accounts={accounts} suggested={billed && billed > 0 ? billed : owed} onDone={() => setPaying(false)} />
          ) : null}
        </div>

        {shared ? (
          <p className="text-xs text-gray-600">Shares a limit with {shared.others.join(', ')}. Shared owed {formatINR(shared.owed)}.</p>
        ) : null}

        {limit ? (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-gray-600"><span>{shared ? 'Shared utilisation' : 'Utilisation'}</span><span>{Math.round((utilisation ?? 0) * 100)}%</span></div>
            <div className="h-2 w-full rounded bg-gray-100" role="meter" aria-label={`${card.name} utilisation`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(barWidth)}>
              <div className={`h-2 rounded ${barWidth >= 75 ? 'bg-red-700' : 'bg-gray-900'}`} style={{ width: `${barWidth}%` }} />
            </div>
          </div>
        ) : null}

        {card.amc_amount ? (
          <div className="space-y-1 rounded-lg bg-gray-50 p-3 text-sm">
            <p className="font-medium">AMC {formatINR(amcTotal(card))} incl. GST{amc.next ? ` · next ${formatDay(amc.next)}` : ''}</p>
            <p className={`text-xs ${toneClass[amc.tone]}`}>{amc.label}</p>
            {amc.target !== null ? (
              <div className="h-2 w-full rounded bg-gray-200" role="meter" aria-label={`${card.name} spend towards AMC waiver`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(100, (amc.spend / amc.target) * 100))}>
                <div className={`h-2 rounded ${amc.spend >= amc.target ? 'bg-green-700' : 'bg-gray-900'}`} style={{ width: `${Math.min(100, (amc.spend / amc.target) * 100)}%` }} />
              </div>
            ) : null}
            {amc.target !== null ? <p className="text-xs text-gray-600">Spend this cycle {formatINR(amc.spend)} of {formatINR(amc.target)}</p> : null}
          </div>
        ) : null}
        <p className="text-xs text-gray-600">Billing day {card.billing_day ?? '—'} · Due day {card.due_day ?? '—'}</p>
      </Card>
    </li>
  );
}
