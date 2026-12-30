import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import { useAccountTotals, useAccounts, useCreateMutation, useUpdateMutation, type Account } from '../hooks/data';
import { daysBetween, dueDates } from '../lib/cards';
import { formatINR } from '../lib/format';
import { balanceDelta } from '../lib/finance';
import { formatDay, todayISO } from '../lib/dates';
import { Button, Card, Empty, ErrorText, Field, Input, Page, ListSkeleton, Select } from '../components/ui';
import { BankFields, cleanOptional } from '../components/AccountParts';
import { CreditCardVisual } from '../components/CreditCardVisual';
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
    const map = new Map<string, { balance: number; payments: string[] }>();
    for (const r of totals.data ?? []) {
      for (const id of [r.account_id, r.to_account_id]) {
        if (!id) continue;
        const cur = map.get(id) ?? { balance: 0, payments: [] };
        const delta = balanceDelta(r, id);
        cur.balance += delta;
        // Money coming into a card (income or a transfer in) is a payment towards it.
        if (delta > 0) cur.payments.push(r.occurred_on);
        map.set(id, cur);
      }
    }
    return map;
  }, [totals.data]);

  const rows = cards.map((card) => {
    const info = perCard.get(card.id);
    const owed = Math.max(0, -(Number(card.opening_balance) + (info?.balance ?? 0)));
    const limit = card.credit_limit ? Number(card.credit_limit) : null;
    const utilisation = limit ? owed / limit : null;
    const due = dueDates(card.due_day, today);
    const paidSinceLastDue = !!due.lastDue && (info?.payments ?? []).some((d) => d >= due.lastDue!);
    const status = cardStatus(owed, due, paidSinceLastDue, today, card.due_day);
    return { card, owed, limit, utilisation, due, status };
  });

  const totalOwed = rows.reduce((s, r) => s + r.owed, 0);
  const totalLimit = rows.reduce((s, r) => s + (r.limit ?? 0), 0);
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
        statement_date: optionalDate(f.get('statement_date')),
        card_colour: String(f.get('card_colour') || 'blue'),
      },
      { onSuccess: () => { setOpen(false); e.currentTarget.reset(); } },
    );
  }

  return (
    <Page
      title="Credit cards"
      action={
        <Button onClick={() => setOpen((o) => !o)}>
          {open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
          {open ? 'Cancel' : 'Add card'}
        </Button>
      }
    >
      {cards.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card><p className="text-sm text-gray-600">Owed on all cards</p><p className="text-2xl font-medium">{formatINR(totalOwed)}</p></Card>
          <Card><p className="text-sm text-gray-600">Total limit</p><p className="text-2xl font-medium">{totalLimit ? formatINR(totalLimit) : '—'}</p></Card>
          <Card><p className="text-sm text-gray-600">Utilisation</p><p className="text-2xl font-medium">{overall === null ? '—' : `${Math.round(overall * 100)}%`}</p></Card>
        </div>
      )}

      {open && (
        <Card>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Card name"><Input name="name" required maxLength={80} placeholder="HDFC Regalia" /></Field>
            <Field label="Credit limit (₹)"><Input name="credit_limit" type="number" step="1" min="1" required /></Field>
            <Field label="Billing day (1–31)"><Input name="billing_day" type="number" min="1" max="31" required /></Field>
            <Field label="Due day (1–31)"><Input name="due_day" type="number" min="1" max="31" required /></Field>
            <Field label="Last statement amount (₹)"><Input name="statement_amount" type="number" step="0.01" min="0" /></Field>
            <Field label="Statement date"><Input name="statement_date" type="date" /></Field>
            <BankFields kind="credit_card" />
            <Field label="Card colour"><Select name="card_colour" defaultValue="blue">{CARD_COLOURS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></Field>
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

      <ul className="grid gap-3">
        {rows.map((r) => <CardRow key={r.card.id} {...r} />)}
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

function CardRow({ card, owed, limit, utilisation, status, due }: {
  card: Account; owed: number; limit: number | null; utilisation: number | null;
  due: { lastDue: string | null; nextDue: string | null }; status: CardStatus;
}) {
  const [editing, setEditing] = useState(false);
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
          statement_date: optionalDate(f.get('statement_date')),
          card_colour: String(f.get('card_colour') || 'blue'),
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
            <Field label="Last statement amount (₹)"><Input name="statement_amount" type="number" step="0.01" min="0" defaultValue={card.statement_amount ?? ''} /></Field>
            <Field label="Statement date"><Input name="statement_date" type="date" defaultValue={card.statement_date ?? ''} /></Field>
            <BankFields kind="credit_card" bank={card.bank} network={card.card_network} lastDigits={card.last_digits} />
            <Field label="Card colour"><Select name="card_colour" defaultValue={card.card_colour}>{CARD_COLOURS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></Field>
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
            <p className={`text-sm ${toneClass[status.tone]}`}>{status.label}</p>
          </div>
          <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => setEditing(true)} aria-label={`Edit ${card.name}`}><Pencil size={18} aria-hidden="true" /></Button>
        </div>

        <CreditCardVisual card={card} nextDue={due.nextDue} />

        <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <div><p className="text-gray-600">Limit</p><p className="font-medium">{limit ? formatINR(limit) : 'Not set'}</p></div>
          <div>
            <p className="text-gray-600">Bill</p>
            <p className="font-medium">{bill}</p>
            {card.statement_date ? <p className="text-xs text-gray-600">Statement {formatDay(card.statement_date)}</p> : null}
          </div>
          <div><p className="text-gray-600">Owed now</p><p className="font-medium">{formatINR(owed)}</p></div>
        </div>

        {limit ? (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-gray-600"><span>Utilisation</span><span>{Math.round((utilisation ?? 0) * 100)}%</span></div>
            <div className="h-2 w-full rounded bg-gray-100" role="meter" aria-label={`${card.name} utilisation`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(barWidth)}>
              <div className={`h-2 rounded ${barWidth >= 75 ? 'bg-red-700' : 'bg-gray-900'}`} style={{ width: `${barWidth}%` }} />
            </div>
          </div>
        ) : null}

        <p className="text-xs text-gray-600">Billing day {card.billing_day ?? '—'} · Due day {card.due_day ?? '—'}</p>
      </Card>
    </li>
  );
}
