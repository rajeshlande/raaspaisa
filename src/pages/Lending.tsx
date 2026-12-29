import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useContacts, useLoanPayments, useLoans, type Loan } from '../hooks/data';
import { formatINR } from '../lib/format';
import { todayISO } from '../lib/dates';
import { loanState } from '../lib/lending';
import { Card, Empty, Page, ListSkeleton } from '../components/ui';

export function Lending() {
  const loans = useLoans();
  const payments = useLoanPayments();
  const contacts = useContacts();
  const [showSettled, setShowSettled] = useState(false);

  const { rows, lentOut, borrowed } = useMemo(() => {
    const rows = (loans.data ?? []).map((l) => {
      const st = loanState(l, payments.data ?? []);
      return { loan: l, principal: st.principal, left: st.left, repaid: st.repaid, settlement: st.settlement, writtenOff: st.writtenOff, settled: st.settled };
    });
    const lentOut = rows.filter((r) => r.loan.direction === 'lent').reduce((s, r) => s + r.left, 0);
    const borrowed = rows.filter((r) => r.loan.direction === 'borrowed').reduce((s, r) => s + r.left, 0);
    return { rows, lentOut, borrowed };
  }, [loans.data, payments.data]);

  const name = (id: string) => contacts.data?.find((c) => c.id === id)?.name ?? 'Unknown contact';
  const outstanding = rows.filter((r) => !r.settled && r.left > 0);
  const today = todayISO();
  const overdue = outstanding.filter((r) => r.loan.due_on && r.loan.due_on < today);
  const settled = rows.filter((r) => r.settled || r.left === 0);
  const isLoading = loans.isLoading || payments.isLoading;

  return (
    <Page title="Lending / Borrowing">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-gray-600">Owed to you</p><p className="text-2xl font-semibold">{formatINR(lentOut)}</p></Card>
        <Card><p className="text-sm text-gray-600">You owe</p><p className="text-2xl font-semibold">{formatINR(borrowed)}</p></Card>
        <Card><p className="text-sm text-gray-600">Net position</p><p className="text-2xl font-semibold">{formatINR(lentOut - borrowed)}</p></Card>
      </div>

      {isLoading && <ListSkeleton rows={4} label="Loading loans" />}
      {!isLoading && rows.length === 0 && (
        <Empty>No loans yet. Add one from a contact on the <Link className="underline" to="/contacts">Contacts</Link> page.</Empty>
      )}

      {overdue.length > 0 && (
        <Card className="space-y-3 border-red-200">
          <h2 className="font-medium text-red-700">Overdue ({overdue.length})</h2>
          <LoanList items={overdue} name={name} />
        </Card>
      )}

      <LoanGroup title="Owed to you" items={outstanding.filter((r) => r.loan.direction === 'lent')} name={name} empty="Nothing outstanding." />
      <LoanGroup title="You owe" items={outstanding.filter((r) => r.loan.direction === 'borrowed')} name={name} empty="Nothing outstanding." />

      {settled.length > 0 && (
        <Card className="space-y-3">
          <button onClick={() => setShowSettled((s) => !s)} aria-expanded={showSettled} className="min-h-11 text-sm font-medium underline">
            {showSettled ? 'Hide' : 'Show'} settled loans ({settled.length})
          </button>
          {showSettled && <LoanList items={settled} name={name} />}
        </Card>
      )}
    </Page>
  );
}

type Row = { loan: Loan; principal: number; left: number; repaid: number; settlement: number | null; writtenOff: number; settled: boolean };

function LoanGroup({ title, items, name, empty }: { title: string; items: Row[]; name: (id: string) => string; empty: string }) {
  return (
    <Card className="space-y-3">
      <h2 className="font-medium">{title}</h2>
      {items.length === 0 ? <p className="text-sm text-gray-600">{empty}</p> : <LoanList items={items} name={name} />}
    </Card>
  );
}

function LoanList({ items, name }: { items: Row[]; name: (id: string) => string }) {
  return (
    <ul className="divide-y divide-gray-100">
      {items.map(({ loan, principal, left, repaid, settlement, writtenOff, settled }) => (
        <li key={loan.id} className="flex items-start justify-between gap-3 py-3 text-sm">
          <div className="min-w-0">
            <p className="truncate font-medium">{name(loan.contact_id)}</p>
            <p className="text-gray-600">Given {loan.given_on}{loan.due_on ? ` · Due ${loan.due_on}` : ''}{loan.note ? ` · ${loan.note}` : ''}</p>
            {settled ? (
              <p className="text-gray-600">Settled for {formatINR(settlement ?? 0)}{writtenOff > 0 ? `, ${formatINR(writtenOff)} written off` : ''}</p>
            ) : (
              <p className="text-gray-600">Repaid {formatINR(repaid)} of {formatINR(principal)}</p>
            )}
          </div>
          <p className="shrink-0 font-semibold">{settled ? 'Settled' : formatINR(left)}</p>
        </li>
      ))}
    </ul>
  );
}
