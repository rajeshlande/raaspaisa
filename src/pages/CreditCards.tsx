import { useState } from "react";
import { Badge, Button, Card, EmptyState, LoadingBlock, Modal } from "@/components/ui";
import { useAccounts, useTransactions } from "@/hooks/data";
import { cardStatus } from "@/lib/finance";
import { fmtDate, inr, monthKey } from "@/lib/format";
import type { Account } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { AccountForm } from "./Accounts";
import { TransactionForm } from "./Transactions";

type Dialog =
  | { kind: "new-card" }
  | { kind: "edit-card"; card: Account }
  | { kind: "spend"; card: Account }
  | { kind: "pay"; card: Account }
  | null;

export function CreditCards() {
  const accounts = useAccounts();
  const txs = useTransactions();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [, setTick] = useState(0); // re-render on demand if the day changes

  const cards = (accounts.data ?? []).filter((a) => a.type === "credit_card");
  const all = txs.data ?? [];
  const today = new Date();
  const loading = accounts.isLoading || txs.isLoading;
  const error = accounts.error ?? txs.error;
  const thisMonth = monthKey(today);

  const close = () => {
    setDialog(null);
    setTick((n) => n + 1);
  };

  return (
    <div className="flex flex-col gap-lg">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1>Credit cards</h1>
          <p className="text-[14px] text-secondary">Utilisation, available credit, and your next payment date.</p>
        </div>
        <Button onClick={() => setDialog({ kind: "new-card" })}>Add card</Button>
      </header>

      {loading && <LoadingBlock label="Loading cards" />}
      {error && <p role="alert" className="text-[14px]">{errorMessage(error)}</p>}
      {!loading && cards.length === 0 && (
        <EmptyState
          title="No cards added"
          body="Add a card with its limit, billing day, and due day. We'll track spends, utilisation, and the due date for you."
          action={<Button onClick={() => setDialog({ kind: "new-card" })}>Add your first card</Button>}
        />
      )}

      <ul className="grid grid-cols-1 gap-sm md:grid-cols-2">
        {cards.map((card) => {
          const s = cardStatus(card, all, today);
          const pct = s.utilization === null ? 0 : Math.min(100, Math.round(s.utilization * 100));
          const spentThisMonth = all
            .filter((t) => t.type === "expense" && t.account_id === card.id && t.occurred_on.startsWith(thisMonth))
            .reduce((sum, t) => sum + t.amount, 0);
          return (
            <li key={card.id}>
              <Card className="flex flex-col gap-md">
                <div className="flex items-start justify-between gap-sm">
                  <div className="min-w-0">
                    <h2 className="truncate">{card.name}</h2>
                    <p className="text-[12px] text-secondary">Limit {inr(card.credit_limit ?? 0)} · Billing {card.billing_day ?? "—"} · Due {card.due_day ?? "—"}</p>
                  </div>
                  {s.overdue ? <Badge strong>Overdue</Badge> : s.daysToDue !== null && s.daysToDue <= 7 ? <Badge>Due soon</Badge> : null}
                </div>

                <div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[12px] uppercase tracking-caps text-secondary">Owed</span>
                    <span className="tabular text-[24px] font-medium">{inr(s.owed)}</span>
                  </div>
                  <div
                    role="meter"
                    aria-label={`Utilisation of ${card.name}`}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-sm h-[8px] w-full overflow-hidden rounded-full bg-surface-muted"
                  >
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-xs text-[12px] text-secondary">
                    {s.utilization === null ? "Set a limit to see utilisation" : `${pct}% used · ${inr(s.available)} available`}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-sm text-[14px]">
                  <div><dt className="text-secondary">Next due</dt><dd className="font-medium">{s.nextDue ? fmtDate(toISO(s.nextDue)) : "Not set"}</dd></div>
                  <div><dt className="text-secondary">Spent this month</dt><dd className="tabular font-medium">{inr(spentThisMonth)}</dd></div>
                  <div><dt className="text-secondary">Last payment</dt><dd className="font-medium">{s.lastPayment ? fmtDate(s.lastPayment) : "None recorded"}</dd></div>
                </dl>

                <div className="flex flex-wrap gap-sm">
                  <Button size="sm" variant="secondary" onClick={() => setDialog({ kind: "spend", card })}>Record spend</Button>
                  <Button size="sm" onClick={() => setDialog({ kind: "pay", card })}>Record payment</Button>
                  <Button size="sm" variant="ghost" onClick={() => setDialog({ kind: "edit-card", card })}>Edit</Button>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>

      <Modal open={dialog?.kind === "new-card" || dialog?.kind === "edit-card"} title={dialog?.kind === "edit-card" ? "Edit card" : "Add credit card"} onClose={close}>
        {(dialog?.kind === "new-card" || dialog?.kind === "edit-card") && (
          <AccountForm
            key={dialog.kind === "edit-card" ? dialog.card.id : "new-card"}
            initial={dialog.kind === "edit-card" ? dialog.card : null}
            fixedType="credit_card"
            onDone={close}
          />
        )}
      </Modal>

      <Modal open={dialog?.kind === "spend"} title="Record card spend" onClose={close}>
        {dialog?.kind === "spend" && (
          <TransactionForm
            initial={null}
            accounts={accounts.data ?? []}
            defaults={{ type: "expense", account_id: dialog.card.id }}
            onDone={close}
          />
        )}
      </Modal>

      <Modal open={dialog?.kind === "pay"} title="Record card payment" onClose={close}>
        {dialog?.kind === "pay" && (
          <TransactionForm
            initial={null}
            accounts={accounts.data ?? []}
            defaults={{ type: "transfer", account_id: (accounts.data ?? []).find((a) => a.type === "bank" || a.type === "wallet")?.id ?? "", to_account_id: dialog.card.id }}
            onDone={close}
          />
        )}
      </Modal>
    </div>
  );
}

const toISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
