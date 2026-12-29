import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Badge, Button, Card, EmptyState, Field, Input, LoadingBlock, Modal, Select, Textarea } from "@/components/ui";
import { useContacts, useLoanPayments, useLoans, useTableWrite } from "@/hooks/data";
import { loanStatus } from "@/lib/finance";
import { fmtDate, inr, inrPrecise, parseAmount, todayISO } from "@/lib/format";
import type { Contact, Loan, LoanPayment } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

type Dialog =
  | { kind: "new-loan" }
  | { kind: "repay"; loan: Loan }
  | null;

export function Lending() {
  const loans = useLoans();
  const payments = useLoanPayments();
  const contacts = useContacts();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [showSettled, setShowSettled] = useState(false);

  const today = useMemo(() => new Date(), []);
  const contactName = useMemo(() => new Map((contacts.data ?? []).map((c) => [c.id, c.name])), [contacts.data]);

  const rows = useMemo(() => {
    const ps = payments.data ?? [];
    return (loans.data ?? []).map((loan) => {
      const mine = ps.filter((p) => p.loan_id === loan.id);
      return { loan, payments: mine, status: loanStatus(loan, mine, today) };
    });
  }, [loans.data, payments.data, today]);

  const lent = rows.filter((r) => r.loan.direction === "lent" && r.loan.status === "active");
  const borrowed = rows.filter((r) => r.loan.direction === "borrowed" && r.loan.status === "active");
  const settled = rows.filter((r) => r.loan.status === "settled");
  const overdueCount = rows.filter((r) => r.status.overdue).length;
  const loading = loans.isLoading || payments.isLoading || contacts.isLoading;
  const error = loans.error ?? payments.error ?? contacts.error;
  const close = () => setDialog(null);

  return (
    <div className="flex flex-col gap-lg">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1>Lending &amp; borrowing</h1>
          <p className="text-[14px] text-secondary">Track what you lent, what you borrowed, and every repayment.</p>
        </div>
        <Button onClick={() => setDialog({ kind: "new-loan" })} disabled={(contacts.data ?? []).length === 0}>Add loan</Button>
      </header>

      {loading && <LoadingBlock label="Loading ledger" />}
      {error && <p role="alert" className="text-[14px]">{errorMessage(error)}</p>}

      {!loading && (contacts.data ?? []).length === 0 && (
        <EmptyState
          title="Add a contact first"
          body="Each loan belongs to a person. Add them once in Contacts, then record the loan here."
          action={<Link to="/contacts" className="text-[14px] font-medium underline">Go to contacts</Link>}
        />
      )}

      {rows.length > 0 && (
        <p role="status" className="text-[14px]">
          {overdueCount === 0 ? "Nothing overdue." : `${overdueCount} loan${overdueCount > 1 ? "s are" : " is"} overdue.`}
        </p>
      )}

      <LoanSection title="You lent (to collect)" rows={lent} contactName={contactName} onRepay={(loan) => setDialog({ kind: "repay", loan })} />
      <LoanSection title="You borrowed (to repay)" rows={borrowed} contactName={contactName} onRepay={(loan) => setDialog({ kind: "repay", loan })} />

      {settled.length > 0 && (
        <section className="flex flex-col gap-sm">
          <Button variant="ghost" size="sm" className="self-start" onClick={() => setShowSettled((v) => !v)} aria-expanded={showSettled}>
            {showSettled ? "Hide" : "Show"} settled ({settled.length})
          </Button>
          {showSettled && (
            <LoanList rows={settled} contactName={contactName} onRepay={() => undefined} />
          )}
        </section>
      )}

      <Modal open={dialog?.kind === "new-loan"} title="Add loan or borrowing" onClose={close}>
        {dialog?.kind === "new-loan" && <LoanForm contacts={contacts.data ?? []} onDone={close} />}
      </Modal>
      <Modal open={dialog?.kind === "repay"} title="Record repayment" onClose={close}>
        {dialog?.kind === "repay" && (
          <RepaymentForm
            loan={dialog.loan}
            name={contactName.get(dialog.loan.contact_id) ?? "Contact"}
            outstanding={rows.find((r) => r.loan.id === dialog.loan.id)?.status.outstanding ?? 0}
            onDone={close}
          />
        )}
      </Modal>
    </div>
  );
}

function LoanSection({
  title,
  rows,
  contactName,
  onRepay,
}: {
  title: string;
  rows: { loan: Loan; payments: LoanPayment[]; status: ReturnType<typeof loanStatus> }[];
  contactName: Map<string, string>;
  onRepay: (loan: Loan) => void;
}) {
  if (rows.length === 0) return null;
  const total = rows.reduce((s, r) => s + r.status.outstanding, 0);
  return (
    <section className="flex flex-col gap-sm" aria-label={title}>
      <div className="flex items-baseline justify-between">
        <h2>{title}</h2>
        <span className="tabular text-[14px] font-medium">{inr(total)} outstanding</span>
      </div>
      <LoanList rows={rows} contactName={contactName} onRepay={onRepay} />
    </section>
  );
}

function LoanList({
  rows,
  contactName,
  onRepay,
}: {
  rows: { loan: Loan; payments: LoanPayment[]; status: ReturnType<typeof loanStatus> }[];
  contactName: Map<string, string>;
  onRepay: (loan: Loan) => void;
}) {
  const write = useTableWrite("loans");
  return (
    <ul className="flex flex-col gap-sm">
      {rows.map(({ loan, payments, status }) => (
        <li key={loan.id}>
          <Card className="flex flex-col gap-sm">
            <div className="flex items-start justify-between gap-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{contactName.get(loan.contact_id) ?? "Contact"}</p>
                <p className="text-[12px] text-secondary">
                  Principal {inr(loan.principal)}
                  {loan.interest_rate > 0 ? ` · ${loan.interest_rate}% simple` : ""}
                  {loan.due_date ? ` · Due ${fmtDate(loan.due_date)}` : " · No due date"}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-xs">
                {loan.status === "settled" ? <Badge>Settled</Badge> : status.overdue ? <Badge strong>Overdue {status.daysOverdue}d</Badge> : <Badge>Active</Badge>}
              </div>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-[12px] uppercase tracking-caps text-secondary">Outstanding</span>
              <span className="tabular text-[20px] font-medium">{inrPrecise(status.outstanding)}</span>
            </div>
            {status.accruedInterest > 0 && (
              <p className="text-[12px] text-secondary">Includes {inrPrecise(status.accruedInterest)} interest to date · repaid {inrPrecise(status.repaid)}</p>
            )}
            {status.accruedInterest === 0 && status.repaid > 0 && (
              <p className="text-[12px] text-secondary">Repaid so far {inrPrecise(status.repaid)}</p>
            )}

            {payments.length > 0 && (
              <details className="text-[14px]">
                <summary className="min-h-[44px] cursor-pointer py-sm font-medium">Settlement history ({payments.length})</summary>
                <ul className="flex flex-col divide-y divide-border-subtle">
                  {payments.map((p) => (
                    <li key={p.id} className="flex justify-between py-xs">
                      <span className="text-secondary">{fmtDate(p.paid_on)}{p.note ? ` · ${p.note}` : ""}</span>
                      <span className="tabular">{inrPrecise(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {loan.status === "active" && (
              <div className="flex flex-wrap gap-sm pt-xs">
                <Button size="sm" onClick={() => onRepay(loan)}>Record repayment</Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={write.isPending || status.outstanding > 0}
                  title={status.outstanding > 0 ? "Record repayments until the balance is zero first" : undefined}
                  onClick={() => write.mutate({ id: loan.id, values: { status: "settled" } })}
                >
                  Mark settled
                </Button>
              </div>
            )}
            {write.error && <p role="alert" className="text-[14px]">{errorMessage(write.error)}</p>}
          </Card>
        </li>
      ))}
    </ul>
  );
}

function LoanForm({ contacts, onDone }: { contacts: Contact[]; onDone: () => void }) {
  const write = useTableWrite("loans");
  const [direction, setDirection] = useState<"lent" | "borrowed">("lent");
  const [contactId, setContactId] = useState(contacts[0]?.id ?? "");
  const [principal, setPrincipal] = useState("");
  const [rate, setRate] = useState("0");
  const [start, setStart] = useState(todayISO());
  const [due, setDue] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const p = parseAmount(principal);
    const r = parseAmount(rate || "0");
    if (!contactId) return setError("Choose a contact.");
    if (Number.isNaN(p) || p <= 0) return setError("Enter the principal amount, greater than zero.");
    if (Number.isNaN(r) || r < 0) return setError("Interest rate must be zero or more.");
    if (due && due < start) return setError("Due date can't be before the start date.");
    try {
      await write.mutateAsync({
        values: {
          contact_id: contactId,
          direction,
          principal: p,
          interest_rate: r,
          start_date: start,
          due_date: due || null,
          note: note.trim() || null,
          status: "active",
        },
      });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-md">
      <Field label="Direction">
        {(id) => (
          <Select id={id} value={direction} onChange={(e) => setDirection(e.target.value as "lent" | "borrowed")}>
            <option value="lent">I lent money</option>
            <option value="borrowed">I borrowed money</option>
          </Select>
        )}
      </Field>
      <Field label="Person">
        {(id) => (
          <Select id={id} value={contactId} onChange={(e) => setContactId(e.target.value)}>
            {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        )}
      </Field>
      <div className="grid grid-cols-2 gap-sm">
        <Field label="Principal (₹)">{(id) => <Input id={id} inputMode="decimal" value={principal} onChange={(e) => setPrincipal(e.target.value)} />}</Field>
        <Field label="Interest % / year" hint="0 for interest-free">{(id) => <Input id={id} inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />}</Field>
      </div>
      <div className="grid grid-cols-2 gap-sm">
        <Field label="Start date">{(id) => <Input id={id} type="date" value={start} onChange={(e) => setStart(e.target.value)} />}</Field>
        <Field label="Due date (optional)">{(id) => <Input id={id} type="date" value={due} onChange={(e) => setDue(e.target.value)} />}</Field>
      </div>
      <Field label="Note (optional)">{(id) => <Textarea id={id} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
      {error && <p role="alert" className="text-[14px]">{error}</p>}
      <div className="flex justify-end pt-sm">
        <Button type="submit" disabled={write.isPending}>{write.isPending ? "Saving…" : "Save loan"}</Button>
      </div>
    </form>
  );
}

function RepaymentForm({ loan, name, outstanding, onDone }: { loan: Loan; name: string; outstanding: number; onDone: () => void }) {
  const write = useTableWrite("loan_payments");
  const loanWrite = useTableWrite("loans");
  const [amount, setAmount] = useState("");
  const [paidOn, setPaidOn] = useState(todayISO());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const amt = parseAmount(amount);
    if (Number.isNaN(amt) || amt <= 0) return setError("Enter an amount greater than zero.");
    if (amt > outstanding + 0.005) {
      return setError(`That's more than the ${inrPrecise(outstanding)} outstanding. Enter a smaller amount.`);
    }
    try {
      await write.mutateAsync({
        values: { loan_id: loan.id, amount: amt, paid_on: paidOn, note: note.trim() || null },
      });
      // A repayment that clears the balance settles the loan automatically.
      if (Math.abs(outstanding - amt) < 0.005) {
        await loanWrite.mutateAsync({ id: loan.id, values: { status: "settled" } });
      }
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-md">
      <p className="text-[14px] text-secondary">
        {loan.direction === "lent" ? `${name} owes you` : `You owe ${name}`} {inrPrecise(outstanding)} right now. Partial repayments are fine.
      </p>
      <div className="grid grid-cols-2 gap-sm">
        <Field label="Amount (₹)">{(id) => <Input id={id} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />}</Field>
        <Field label="Date">{(id) => <Input id={id} type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />}</Field>
      </div>
      <Field label="Note (optional)">{(id) => <Textarea id={id} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
      {error && <p role="alert" className="text-[14px]">{error}</p>}
      <div className="flex justify-end pt-sm">
        <Button type="submit" disabled={write.isPending}>{write.isPending ? "Saving…" : "Save repayment"}</Button>
      </div>
    </form>
  );
}
