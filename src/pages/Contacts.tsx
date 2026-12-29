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

export function Contacts() {
  const contacts = useContacts();
  const loans = useLoans();
  const payments = useLoanPayments();
  const create = useCreateMutation<Record<string, unknown>>('contacts', ['contacts']);
  const del = useDeleteMutation('contacts', ['contacts', 'loans', 'loan_payments']);
  const [open, setOpen] = useState(false);
  const [relation, setRelation] = useState<Relation>('family');
  const [expanded, setExpanded] = useState<string | null>(null);

  // Outstanding amount per loan, from the shared lending rules (0 once settled).
  const outstanding = useMemo(() => {
    const out = new Map<string, number>();
    for (const l of loans.data ?? []) out.set(l.id, loanState(l, payments.data ?? []).left);
    return out;
  }, [loans.data, payments.data]);

  // Net per contact: positive means they owe you, negative means you owe them.
  function netFor(contactId: string): number {
    return (loans.data ?? [])
      .filter((l) => l.contact_id === contactId)
      .reduce((s, l) => {
        const o = outstanding.get(l.id) ?? 0;
        return s + (l.direction === 'lent' ? o : -o);
      }, 0);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    create.mutate(
      { name: String(f.get('name')), phone: String(f.get('phone') || '') || null, relation },
      { onSuccess: () => { setOpen(false); setRelation('family'); e.currentTarget.reset(); } },
    );
  }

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
      {contacts.isLoading && <ListSkeleton rows={4} label="Loading contacts" />}
      {contacts.data?.length === 0 && !open && <Empty>No contacts yet. Add family and friends you lend to or borrow from.</Empty>}
      <ul className="grid gap-3">
        {contacts.data?.map((c) => (
          <ContactRow
            key={c.id}
            contact={c}
            net={netFor(c.id)}
            loans={(loans.data ?? []).filter((l) => l.contact_id === c.id)}
            expanded={expanded === c.id}
            onToggle={() => setExpanded(expanded === c.id ? null : c.id)}
            onDelete={() => del.mutate(c.id)}
          />
        ))}
      </ul>
      <ErrorText error={del.error} />
    </Page>
  );
}

function ContactRow({ contact, net, loans, expanded, onToggle, onDelete }: {
  contact: Contact; net: number; loans: Loan[];
  expanded: boolean; onToggle: () => void; onDelete: () => void;
}) {
  const relation = RELATIONS.find(([v]) => v === contact.relation)?.[1] ?? 'Other';
  return (
    <li>
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium">{contact.name}</p>
            <p className="text-sm text-gray-600">{relation}{contact.phone ? ` · ${contact.phone}` : ''}</p>
            <p className="text-sm">{balanceText(net)}</p>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={onToggle} aria-expanded={expanded} aria-label={`${expanded ? 'Hide' : 'Show'} loans for ${contact.name}`}>
              {expanded ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
            </Button>
            <Button variant="danger" className="min-h-11 min-w-11 px-2" onClick={onDelete} aria-label={`Delete ${contact.name}`}><Trash2 size={18} aria-hidden="true" /></Button>
          </div>
        </div>
        {expanded && <LoanPanel contact={contact} loans={loans} />}
      </Card>
    </li>
  );
}

function balanceText(net: number): string {
  if (net === 0) return 'Settled';
  return net > 0 ? `Owes you ${formatINR(net)}` : `You owe ${formatINR(-net)}`;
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
