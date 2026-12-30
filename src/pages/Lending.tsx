import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useContacts, useCreateMutation, useLoanPayments, useLoans, type Loan } from '../hooks/data';
import { formatINR } from '../lib/format';
import { todayISO } from '../lib/dates';
import { loanState } from '../lib/lending';
import { Button, Card, Empty, ErrorText, Field, Input, Page, ListSkeleton, Select } from '../components/ui';

type Tab = 'all' | 'lent' | 'borrowed' | 'overdue' | 'settled';

const TABS: { value: Tab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'lent', label: 'Owed to you' },
  { value: 'borrowed', label: 'You owe' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'settled', label: 'Settled' },
];

const PAGE_SIZES = [10, 20, 50] as const;
const DESKTOP_QUERY = '(min-width: 768px)';

type Row = { loan: Loan; principal: number; left: number; repaid: number; settlement: number | null; writtenOff: number; settled: boolean };

function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** True on tablet and desktop widths. Switches the list between a table and stacked cards. */
function useIsDesktop(): boolean {
  const [is, setIs] = useState(() => window.matchMedia(DESKTOP_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => setIs(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return is;
}

export function Lending() {
  const loans = useLoans();
  const payments = useLoanPayments();
  const contacts = useContacts();
  const [tab, setTab] = useState<Tab>('all');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const isDesktop = useIsDesktop();
  const today = todayISO();

  const rows = useMemo<Row[]>(
    () =>
      (loans.data ?? []).map((l) => {
        const st = loanState(l, payments.data ?? []);
        return { loan: l, principal: st.principal, left: st.left, repaid: st.repaid, settlement: st.settlement, writtenOff: st.writtenOff, settled: st.settled };
      }),
    [loans.data, payments.data],
  );

  const lentOut = rows.filter((r) => r.loan.direction === 'lent' && !r.settled).reduce((s, r) => s + r.left, 0);
  const borrowed = rows.filter((r) => r.loan.direction === 'borrowed' && !r.settled).reduce((s, r) => s + r.left, 0);

  const isOutstanding = (r: Row) => !r.settled && r.left > 0;
  const isOverdue = (r: Row) => isOutstanding(r) && !!r.loan.due_on && r.loan.due_on < today;
  const counts: Record<Tab, number> = {
    all: rows.length,
    lent: rows.filter((r) => isOutstanding(r) && r.loan.direction === 'lent').length,
    borrowed: rows.filter((r) => isOutstanding(r) && r.loan.direction === 'borrowed').length,
    overdue: rows.filter(isOverdue).length,
    settled: rows.filter((r) => r.settled || r.left === 0).length,
  };

  const filtered = rows.filter((r) => {
    switch (tab) {
      case 'lent': return isOutstanding(r) && r.loan.direction === 'lent';
      case 'borrowed': return isOutstanding(r) && r.loan.direction === 'borrowed';
      case 'overdue': return isOverdue(r);
      case 'settled': return r.settled || r.left === 0;
      default: return true;
    }
  });

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageRows = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);
  const from = filtered.length === 0 ? 0 : safePage * pageSize + 1;
  const to = safePage * pageSize + pageRows.length;
  // Money still owed across the filtered loans. Settled loans count as zero.
  const sumLeft = filtered.reduce((s, r) => s + (r.settled ? 0 : r.left), 0);

  const name = (id: string) => contacts.data?.find((c) => c.id === id)?.name ?? 'Unknown contact';
  const isLoading = loans.isLoading || payments.isLoading;

  function chooseTab(next: Tab) {
    setTab(next);
    setPage(0);
  }

  function choosePageSize(next: number) {
    setPageSize(next);
    setPage(0);
  }

  return (
    <Page title="Lending / Borrowing">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-gray-600">Owed to you</p><p className="text-2xl font-medium">{formatINR(lentOut)}</p></Card>
        <Card><p className="text-sm text-gray-600">You owe</p><p className="text-2xl font-medium">{formatINR(borrowed)}</p></Card>
        <Card><p className="text-sm text-gray-600">Net position</p><p className="text-2xl font-medium">{formatINR(lentOut - borrowed)}</p></Card>
      </div>

      <div role="radiogroup" aria-label="Show loans" className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
        {TABS.map((t) => {
          const selected = tab === t.value;
          return (
            <button
              type="button"
              key={t.value}
              role="radio"
              aria-checked={selected}
              onClick={() => chooseTab(t.value)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium ${selected ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
            >
              {t.label}
              <span className="rounded bg-gray-100 px-1.5 text-xs tabular-nums text-gray-700">{counts[t.value]}</span>
            </button>
          );
        })}
      </div>

      {isLoading && <ListSkeleton rows={4} label="Loading loans" />}
      {!isLoading && rows.length === 0 && (
        <Empty>No loans yet. Add one from a contact on the <Link className="underline" to="/contacts">Contacts</Link> page.</Empty>
      )}
      {!isLoading && rows.length > 0 && filtered.length === 0 && <Empty>No loans in this view.</Empty>}

      {pageRows.length > 0 && (
        <Card className="p-0">
          {isDesktop ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="border-b border-gray-200 text-gray-600">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Contact</th>
                    <th scope="col" className="px-4 py-3 font-medium">Direction</th>
                    <th scope="col" className="px-4 py-3 font-medium">Given</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Repaid</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Balance left</th>
                    <th scope="col" className="px-4 py-3 font-medium">Due</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {pageRows.map((r) => (
                    <LoanRow key={r.loan.id} row={r} name={name(r.loan.contact_id)} today={today} />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {groupRows(pageRows, today).map((g) => (
                <section key={g.key} aria-labelledby={`group-${g.key}`}>
                  <h2 id={`group-${g.key}`} className={`px-4 pb-1 pt-3 text-xs font-medium uppercase tracking-wide ${g.tone}`}>
                    {g.label} <span className="tabular-nums text-gray-500">({g.rows.length})</span>
                  </h2>
                  <ul className="divide-y divide-gray-100">
                    {g.rows.map((r) => (
                      <MobileLoan key={r.loan.id} row={r} name={name(r.loan.contact_id)} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </Card>
      )}

      {filtered.length > 0 && (
        <Card className="p-0">
          <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm sm:px-5">
            <p className="font-medium">Sum · {filtered.length} loan{filtered.length === 1 ? '' : 's'}</p>
            <p className="font-medium tabular-nums">{formatINR(sumLeft)}</p>
          </div>
          <nav aria-label="Loan pages" className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 text-sm sm:px-5">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-gray-600">
                <span>Rows</span>
                <Select value={pageSize} onChange={(e) => choosePageSize(Number(e.target.value))} aria-label="Loans per page">
                  {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              </label>
              <p className="tabular-nums text-gray-600">{from}–{to} of {filtered.length}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => setPage(safePage - 1)} disabled={safePage === 0} aria-label="Previous page">
                <ChevronLeft size={18} aria-hidden="true" />
              </Button>
              <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => setPage(safePage + 1)} disabled={safePage >= pageCount - 1} aria-label="Next page">
                <ChevronRight size={18} aria-hidden="true" />
              </Button>
            </div>
          </nav>
        </Card>
      )}
    </Page>
  );
}

const AVATAR_TONES = [
  'bg-rose-100 text-rose-800',
  'bg-emerald-100 text-emerald-800',
  'bg-sky-100 text-sky-800',
  'bg-amber-100 text-amber-900',
  'bg-violet-100 text-violet-800',
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';
}

/** Initials in a colour picked from the name, so the same contact always gets the same colour. */
function Avatar({ name }: { name: string }) {
  const hash = [...name].reduce((h, c) => h + c.charCodeAt(0), 0);
  return (
    <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full text-xs font-semibold ${AVATAR_TONES[hash % AVATAR_TONES.length]}`}>
      {initialsOf(name)}
    </span>
  );
}

/** A small date label, as in the reference list. */
function DateChip({ iso }: { iso: string }) {
  const [y, m, d] = iso.split('-').map(Number);
  const label = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return <span className="rounded border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-xs tabular-nums text-gray-700">{label}</span>;
}

type GroupKey = 'overdue' | 'lent' | 'borrowed' | 'settled';

const GROUP_LABEL: Record<GroupKey, { label: string; tone: string }> = {
  overdue: { label: 'Overdue', tone: 'text-red-700' },
  lent: { label: 'Owed to you', tone: 'text-gray-600' },
  borrowed: { label: 'You owe', tone: 'text-gray-600' },
  settled: { label: 'Settled', tone: 'text-gray-600' },
};

/** Each loan falls in exactly one group. Overdue takes priority over the direction. */
function groupOf(r: Row, today: string): GroupKey {
  if (r.settled || r.left === 0) return 'settled';
  if (r.loan.due_on && r.loan.due_on < today) return 'overdue';
  return r.loan.direction === 'lent' ? 'lent' : 'borrowed';
}

/** Keeps the order of the rows and groups them under headings, in a fixed order. */
function groupRows(rows: Row[], today: string) {
  const order: GroupKey[] = ['overdue', 'lent', 'borrowed', 'settled'];
  return order
    .map((key) => ({ key, ...GROUP_LABEL[key], rows: rows.filter((r) => groupOf(r, today) === key) }))
    .filter((g) => g.rows.length > 0);
}

function StatusChip({ row, today }: { row: Row; today: string }) {
  if (row.settled || row.left === 0) {
    return (
      <span className="inline-flex flex-col">
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">Settled</span>
        {row.settled && <span className="mt-1 text-xs text-gray-600">{formatINR(row.settlement ?? 0)} received{row.writtenOff > 0 ? `, ${formatINR(row.writtenOff)} written off` : ''}</span>}
      </span>
    );
  }
  if (row.loan.due_on && row.loan.due_on < today) {
    return <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800">Overdue</span>;
  }
  return <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800">Open</span>;
}

/** Add transaction (a repayment) and Settle (what was received, the rest written off) for one loan. */
function useLoanActions(row: Row) {
  const { loan, left } = row;
  const addPayment = useCreateMutation<Record<string, unknown>>('loan_payments', ['loan_payments']);
  const [mode, setMode] = useState<null | 'payment' | 'settle'>(null);
  const canAct = !row.settled && left > 0;

  function onSubmit(e: FormEvent<HTMLFormElement>, settle: boolean) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const amount = Number(f.get('amount'));
    const paid_on = String(f.get('paid_on'));
    addPayment.mutate(
      settle ? { loan_id: loan.id, amount, paid_on, kind: 'settlement' } : { loan_id: loan.id, amount, paid_on },
      { onSuccess: () => { setMode(null); e.currentTarget.reset(); } },
    );
  }

  function buttons(size: string) {
    if (!canAct) return null;
    return (
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" className={size} aria-expanded={mode === 'payment'} onClick={() => setMode(mode === 'payment' ? null : 'payment')}>
          {mode === 'payment' ? 'Cancel' : 'Add transaction'}
        </Button>
        <Button variant="ghost" className={size} aria-expanded={mode === 'settle'} onClick={() => setMode(mode === 'settle' ? null : 'settle')}>
          {mode === 'settle' ? 'Cancel' : 'Settle'}
        </Button>
      </div>
    );
  }

  const forms = (
    <>
      {mode === 'payment' && (
        <form onSubmit={(e) => onSubmit(e, false)} className="grid gap-3 sm:grid-cols-3">
          <Field label="Amount (₹)"><Input name="amount" type="number" step="0.01" min="0.01" max={left} required /></Field>
          <Field label="Date"><Input name="paid_on" type="date" defaultValue={todayISO()} required /></Field>
          <div className="flex items-end"><Button type="submit" disabled={addPayment.isPending}>Save transaction</Button></div>
          <div className="sm:col-span-3"><ErrorText error={addPayment.error} /></div>
        </form>
      )}
      {mode === 'settle' && (
        <form onSubmit={(e) => onSubmit(e, true)} className="grid gap-3 sm:grid-cols-3">
          <p className="text-gray-600 sm:col-span-3">Enter what you actually received. The rest of the {formatINR(left)} is written off and the loan closes.</p>
          <Field label="Amount received (₹)"><Input name="amount" type="number" step="0.01" min="0" max={left} required /></Field>
          <Field label="Date"><Input name="paid_on" type="date" defaultValue={todayISO()} required /></Field>
          <div className="flex items-end"><Button type="submit" disabled={addPayment.isPending}>Confirm settlement</Button></div>
          <div className="sm:col-span-3"><ErrorText error={addPayment.error} /></div>
        </form>
      )}
    </>
  );

  return { mode, buttons, forms };
}

function LoanRow({ row, name, today }: { row: Row; name: string; today: string }) {
  const { loan, principal, left, repaid } = row;
  const { mode, buttons, forms } = useLoanActions(row);
  const direction = loan.direction === 'lent' ? 'Owed to you' : 'You owe';

  return (
    <>
      <tr className="align-middle">
        <td className="px-4 py-3">
          <p className="font-medium">{name}</p>
          {loan.note && <p className="max-w-xs truncate text-xs text-gray-600">{loan.note}</p>}
        </td>
        <td className="px-4 py-3">{direction}</td>
        <td className="px-4 py-3 tabular-nums">{shortDate(loan.given_on)}</td>
        <td className="px-4 py-3 text-right tabular-nums">{formatINR(repaid)} <span className="text-gray-600">of {formatINR(principal)}</span></td>
        <td className="px-4 py-3 text-right font-medium tabular-nums">{row.settled ? '—' : formatINR(left)}</td>
        <td className="px-4 py-3 tabular-nums">{loan.due_on ? shortDate(loan.due_on) : '—'}</td>
        <td className="px-4 py-3"><StatusChip row={row} today={today} /></td>
        <td className="px-4 py-3">{buttons('min-h-11 px-3')}</td>
      </tr>
      {mode && (
        <tr>
          <td colSpan={8} className="bg-gray-50 px-4 py-4">{forms}</td>
        </tr>
      )}
    </>
  );
}

/** Phone card: name, due date, status and balance. Tap to open the rest, the actions, and the forms. */
function MobileLoan({ row, name }: { row: Row; name: string }) {
  const { loan, principal, left, repaid } = row;
  const { mode, buttons, forms } = useLoanActions(row);
  const [open, setOpen] = useState(false);
  const direction = loan.direction === 'lent' ? 'Owed to you' : 'You owe';
  const panelId = `loan-${loan.id}-details`;

  return (
    <li className="text-sm">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left"
      >
        <Avatar name={name} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-gray-900">{name}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-2 text-gray-600">
            <DateChip iso={loan.due_on ?? loan.given_on} />
            <span>{direction}</span>
          </span>
        </span>
        <span className={`shrink-0 text-right font-medium tabular-nums ${row.settled ? 'text-gray-600' : loan.direction === 'lent' ? 'text-green-700' : 'text-red-700'}`}>
          {row.settled ? 'Settled' : formatINR(left)}
        </span>
      </button>

      {open && (
        <div id={panelId} className="space-y-3 px-4 pb-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-gray-700">
            <dt className="text-gray-600">Direction</dt><dd>{direction}</dd>
            <dt className="text-gray-600">Given</dt><dd className="tabular-nums">{shortDate(loan.given_on)}</dd>
            <dt className="text-gray-600">Repaid</dt><dd className="tabular-nums">{formatINR(repaid)} of {formatINR(principal)}</dd>
            {loan.note && (<><dt className="text-gray-600">Note</dt><dd className="min-w-0 break-words">{loan.note}</dd></>)}
          </dl>
          {buttons('min-h-11 px-3')}
          {forms}
        </div>
      )}
      {!open && mode && <div className="px-4 pb-4">{forms}</div>}
    </li>
  );
}
