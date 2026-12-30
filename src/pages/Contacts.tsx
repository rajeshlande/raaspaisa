import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2, X, ChevronDown, ChevronUp } from 'lucide-react';
import {
  useContacts, useCreateMutation, useDeleteMutation, useLoanPayments, useLoans,
  type Contact, type Loan, type LoanDirection, type Relation,
} from '../hooks/data';
import { formatINR } from '../lib/format';
import { todayISO } from '../lib/dates';
import { loanState } from '../lib/lending';
import { Button, Card, ChipGroup, Empty, ErrorText, Field, Input, Page, Segmented, ListSkeleton } from '../components/ui';

const RELATIONS: [Relation, string][] = [['family', 'Family'], ['friend', 'Friend'], ['colleague', 'Colleague'], ['other', 'Other']];
type Tab = 'all' | Relation;

// Columns on desktop: name, relation, phone, status, balance. Phones show name and status only.
const ROW_GRID = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 px-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto_minmax(0,1fr)] md:px-5';

type Status = { label: string; tone: string };

export function Contacts() {
  const contacts = useContacts();
  const loans = useLoans();
  const payments = useLoanPayments();
  const create = useCreateMutation<Record<string, unknown>>('contacts', ['contacts']);
  const del = useDeleteMutation('contacts', ['contacts', 'loans', 'loan_payments']);
  const [open, setOpen] = useState(false);
  const [relation, setRelation] = useState<Relation>('family');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState('');
  const today = todayISO();

  // Outstanding amount per loan, from the shared lending rules (0 once settled).
  const outstanding = useMemo(() => {
    const out = new Map<string, number>();
    for (const l of loans.data ?? []) out.set(l.id, loanState(l, payments.data ?? []).left);
    return out;
  }, [loans.data, payments.data]);

  // Per contact: net balance (positive means they owe you) and whether any open loan is past its due date.
  const summary = useMemo(() => {
    const map = new Map<string, { net: number; overdue: boolean }>();
    for (const c of contacts.data ?? []) map.set(c.id, { net: 0, overdue: false });
    for (const l of loans.data ?? []) {
      const s = map.get(l.contact_id);
      if (!s) continue;
      const o = outstanding.get(l.id) ?? 0;
      s.net += l.direction === 'lent' ? o : -o;
      if (o > 0 && l.due_on && l.due_on < today) s.overdue = true;
    }
    return map;
  }, [contacts.data, loans.data, outstanding, today]);

  const relationOf = (c: Contact): Relation => c.relation ?? 'other';
  const counts = useMemo(() => {
    const m: Record<string, number> = { all: contacts.data?.length ?? 0 };
    for (const [v] of RELATIONS) m[v] = 0;
    for (const c of contacts.data ?? []) m[relationOf(c)] += 1;
    return m;
  }, [contacts.data]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (contacts.data ?? []).filter((c) =>
      (tab === 'all' || relationOf(c) === tab) &&
      (!q || c.name.toLowerCase().includes(q) || (c.phone ?? '').toLowerCase().includes(q)),
    );
  }, [contacts.data, tab, query]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    create.mutate(
      { name: String(f.get('name')), phone: String(f.get('phone') || '') || null, relation },
      { onSuccess: () => { setOpen(false); setRelation('family'); e.currentTarget.reset(); } },
    );
  }

  const tabs: { value: Tab; label: string }[] = [{ value: 'all', label: 'All' }, ...RELATIONS.map(([value, label]) => ({ value, label }))];

  return (
    <Page title="Contacts" action={<Button onClick={() => setOpen((o) => !o)}>{open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}{open ? 'Cancel' : 'Add contact'}</Button>}>
      {open && (
        <Card>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Name"><Input name="name" required maxLength={80} /></Field>
            <Field label="Phone"><Input name="phone" type="tel" inputMode="tel" maxLength={20} placeholder="Optional" /></Field>
            <div className="sm:col-span-2"><ChipGroup label="Relation" options={RELATIONS.map(([value, label]) => ({ value, label }))} value={relation} onChange={setRelation} /></div>
            <div className="flex items-end"><Button type="submit" disabled={create.isPending}>Save contact</Button></div>
            <div className="sm:col-span-2"><ErrorText error={create.error} /></div>
          </form>
        </Card>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Filter by relation" className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
          {tabs.map((t) => {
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
                <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-xs tabular-nums text-gray-600">{counts[t.value] ?? 0}</span>
              </button>
            );
          })}
        </div>
        <div className="w-full md:w-64">
          <Input type="search" aria-label="Search by name or phone" placeholder="Name or phone" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {contacts.isLoading && <ListSkeleton rows={4} label="Loading contacts" />}
      {contacts.data?.length === 0 && !open && <Empty>No contacts yet. Add family and friends you lend to or borrow from.</Empty>}
      {(contacts.data?.length ?? 0) > 0 && visible.length === 0 && <Empty>No contacts match this filter.</Empty>}

      {visible.length > 0 && (
        <Card className="overflow-hidden p-0">
          <div aria-hidden="true" className={`${ROW_GRID} hidden h-10 border-b border-gray-200 text-xs text-gray-600 md:grid`}>
            <span>Name</span>
            <span>Relation</span>
            <span>Phone</span>
            <span>Status</span>
            <span className="text-right">Balance</span>
          </div>
          <ul>
            {visible.map((c) => (
              <ContactRow
                key={c.id}
                contact={c}
                summary={summary.get(c.id) ?? { net: 0, overdue: false }}
                loans={(loans.data ?? []).filter((l) => l.contact_id === c.id)}
                expanded={expanded === c.id}
                onToggle={() => setExpanded(expanded === c.id ? null : c.id)}
                onDelete={() => del.mutate(c.id)}
              />
            ))}
          </ul>
        </Card>
      )}
      <ErrorText error={del.error} />
    </Page>
  );
}

function statusFor(summary: { net: number; overdue: boolean }): Status {
  if (summary.overdue) return { label: 'Overdue', tone: 'bg-red-50 text-red-700' };
  if (summary.net > 0) return { label: 'Owes you', tone: 'bg-green-50 text-green-700' };
  if (summary.net < 0) return { label: 'You owe', tone: 'bg-amber-50 text-amber-800' };
  return { label: 'Settled', tone: 'bg-gray-100 text-gray-700' };
}

function balanceCell(net: number): { text: string; tone: string } {
  if (net === 0) return { text: 'Nothing', tone: 'text-gray-600' };
  return net > 0
    ? { text: `+${formatINR(net)}`, tone: 'text-green-700' }
    : { text: `−${formatINR(-net)}`, tone: 'text-gray-900' };
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

function ContactRow({ contact, summary, loans, expanded, onToggle, onDelete }: {
  contact: Contact; summary: { net: number; overdue: boolean }; loans: Loan[];
  expanded: boolean; onToggle: () => void; onDelete: () => void;
}) {
  const relation = RELATIONS.find(([v]) => v === contact.relation)?.[1] ?? 'Other';
  const status = statusFor(summary);
  const balance = balanceCell(summary.net);
  const panelId = `contact-panel-${contact.id}`;
  return (
    <li className="border-t border-gray-200 first:border-t-0">
      <div className={`${ROW_GRID} py-3 md:h-14 md:py-0`}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="flex min-w-0 items-center gap-3 rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-gray-100 text-xs font-medium text-gray-700">{initials(contact.name)}</span>
          <span className="min-w-0">
            <span className="block truncate font-medium">{contact.name}</span>
            <span className="block truncate text-sm text-gray-600 md:hidden">{relation} · <span className={balance.tone}>{balance.text}</span></span>
          </span>
          {expanded ? <ChevronUp size={16} aria-hidden="true" className="ml-1 shrink-0 text-gray-600" /> : <ChevronDown size={16} aria-hidden="true" className="ml-1 shrink-0 text-gray-600" />}
        </button>
        <span className="hidden truncate text-sm text-gray-600 md:block">{relation}</span>
        <span className="hidden truncate text-sm text-gray-600 md:block">{contact.phone || '—'}</span>
        <span className={`justify-self-end rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${status.tone}`}>{status.label}</span>
        <span className={`hidden text-right text-sm font-medium tabular-nums md:block ${balance.tone}`}>{balance.text}</span>
      </div>
      {expanded && (
        <div id={panelId} className="space-y-4 px-4 pb-5 md:px-5">
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-gray-600">{relation}{contact.phone ? ` · ${contact.phone}` : ''}</p>
            <Button variant="danger" className="min-h-11 px-3" onClick={onDelete} aria-label={`Delete ${contact.name}`}>
              <Trash2 size={16} aria-hidden="true" />Delete contact
            </Button>
          </div>
          <LoanPanel contact={contact} loans={loans} />
        </div>
      )}
    </li>
  );
}

function LoanPanel({ contact, loans }: { contact: Contact; loans: Loan[] }) {
  const addLoan = useCreateMutation<Record<string, unknown>>('loans', ['loans']);
  const addPayment = useCreateMutation<Record<string, unknown>>('loan_payments', ['loan_payments']);
  const delLoan = useDeleteMutation('loans', ['loans', 'loan_payments']);
  const [repayFor, setRepayFor] = useState<string | null>(null);
  const [direction, setDirection] = useState<LoanDirection>('lent');
  const [settleFor, setSettleFor] = useState<string | null>(null);
  const payments = useLoanPayments();

  function onAddLoan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    addLoan.mutate(
      {
        contact_id: contact.id,
        direction,
        principal: Number(f.get('principal')),
        given_on: String(f.get('given_on')),
        due_on: String(f.get('due_on') || '') || null,
        note: String(f.get('note') || '') || null,
      },
      { onSuccess: () => { setDirection('lent'); e.currentTarget.reset(); } },
    );
  }

  function onSettle(e: FormEvent<HTMLFormElement>, loanId: string) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    addPayment.mutate(
      { loan_id: loanId, amount: Number(f.get('amount')), paid_on: String(f.get('paid_on')), kind: 'settlement' },
      { onSuccess: () => { setSettleFor(null); e.currentTarget.reset(); } },
    );
  }

  function onRepay(e: FormEvent<HTMLFormElement>, loanId: string) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    addPayment.mutate(
      { loan_id: loanId, amount: Number(f.get('amount')), paid_on: String(f.get('paid_on')) },
      { onSuccess: () => { setRepayFor(null); e.currentTarget.reset(); } },
    );
  }

  return (
    <div className="space-y-4 border-t border-gray-100 pt-4">
      {loans.length === 0 ? (
        <p className="text-sm text-gray-600">No loans with {contact.name} yet.</p>
      ) : (
        <ul className="space-y-3">
          {loans.map((l) => {
            const st = loanState(l, payments.data ?? []);
            const left = st.left;
            return (
              <li key={l.id} className="space-y-2 rounded-lg bg-gray-50 p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{l.direction === 'lent' ? `Lent to ${contact.name}` : `Borrowed from ${contact.name}`}</p>
                    <p className="text-gray-600">Given {l.given_on}{l.due_on ? ` · Due ${l.due_on}` : ''}{l.note ? ` · ${l.note}` : ''}</p>
                    {st.settled ? (
                      <p>Settled for {formatINR(st.settlement ?? 0)}{st.writtenOff > 0 ? `, ${formatINR(st.writtenOff)} written off` : ''}</p>
                    ) : (
                      <p>{formatINR(left)} left of {formatINR(st.principal)}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {left > 0 && (
                      <Button variant="ghost" className="min-h-11 px-3" onClick={() => { setRepayFor(repayFor === l.id ? null : l.id); setSettleFor(null); }}>
                        {repayFor === l.id ? 'Cancel' : 'Record payment'}
                      </Button>
                    )}
                    {left > 0 && (
                      <Button variant="ghost" className="min-h-11 px-3" onClick={() => { setSettleFor(settleFor === l.id ? null : l.id); setRepayFor(null); }}>
                        {settleFor === l.id ? 'Cancel' : 'Settle'}
                      </Button>
                    )}
                    <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={() => delLoan.mutate(l.id)} aria-label={`Delete loan with ${contact.name}`}><Trash2 size={18} aria-hidden="true" /></Button>
                  </div>
                </div>
                {repayFor === l.id && (
                  <form onSubmit={(e) => onRepay(e, l.id)} className="grid gap-3 sm:grid-cols-3">
                    <Field label="Amount (₹)"><Input name="amount" type="number" step="0.01" min="0.01" max={left} required /></Field>
                    <Field label="Date"><Input name="paid_on" type="date" defaultValue={todayISO()} required /></Field>
                    <div className="flex items-end"><Button type="submit" disabled={addPayment.isPending}>Save payment</Button></div>
                  </form>
                )}
                {settleFor === l.id && (
                  <form onSubmit={(e) => onSettle(e, l.id)} className="grid gap-3 sm:grid-cols-3">
                    <p className="text-gray-600 sm:col-span-3">Enter what you actually received. The rest of the {formatINR(left)} is written off and the loan closes.</p>
                    <Field label="Amount received (₹)"><Input name="amount" type="number" step="0.01" min="0" max={left} required /></Field>
                    <Field label="Date"><Input name="paid_on" type="date" defaultValue={todayISO()} required /></Field>
                    <div className="flex items-end"><Button type="submit" disabled={addPayment.isPending}>Confirm settlement</Button></div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={onAddLoan} className="grid gap-3 sm:grid-cols-2">
        <p className="text-sm font-medium sm:col-span-2">Add a loan</p>
        <div className="sm:col-span-2">
          <Segmented<LoanDirection>
            label="Direction"
            options={[{ value: 'lent', label: 'I lent money' }, { value: 'borrowed', label: 'I borrowed money' }]}
            value={direction}
            onChange={setDirection}
          />
        </div>
        <Field label="Amount (₹)"><Input name="principal" type="number" step="0.01" min="0.01" required /></Field>
        <Field label="Date given"><Input name="given_on" type="date" defaultValue={todayISO()} required /></Field>
        <Field label="Due date"><Input name="due_on" type="date" /></Field>
        <Field label="Note"><Input name="note" maxLength={200} placeholder="Optional" /></Field>
        <div className="sm:col-span-2 space-y-2">
          <ErrorText error={addLoan.error ?? addPayment.error} />
          <Button type="submit" disabled={addLoan.isPending}>Save loan</Button>
        </div>
      </form>
    </div>
  );
}
