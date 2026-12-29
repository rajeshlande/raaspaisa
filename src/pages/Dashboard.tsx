import { useMemo } from "react";
import { Link } from "react-router";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAccounts, useContacts, useLoanPayments, useLoans, useTransactions } from "@/hooks/data";
import { cardStatus, loanStatus, monthlySeries, monthTotals, networth } from "@/lib/finance";
import { inr, monthKey, signedInr } from "@/lib/format";
import { useChartColors } from "@/lib/theme";
import { Badge, Card, EmptyState, LoadingBlock, StatCard } from "@/components/ui";
import { errorMessage } from "@/lib/utils";
import { format, addMonths, startOfDay } from "date-fns";

export function Dashboard() {
  const chartColors = useChartColors();
  const accounts = useAccounts();
  const txs = useTransactions();
  const loans = useLoans();
  const payments = useLoanPayments();
  const contacts = useContacts();

  const loading = accounts.isLoading || txs.isLoading || loans.isLoading || payments.isLoading;
  const error = accounts.error ?? txs.error ?? loans.error ?? payments.error;

  const today = useMemo(() => startOfDay(new Date()), []);
  const thisMonth = monthKey(today);

  const data = useMemo(() => {
    const accs = accounts.data ?? [];
    const t = txs.data ?? [];
    const flow = monthTotals(t, thisMonth);
    const nw = networth(accs, t);

    const months = Array.from({ length: 6 }, (_, i) => monthKey(addMonths(today, i - 5)));
    const series = monthlySeries(t, months).map((m) => ({
      name: format(new Date(`${m.month}-01`), "MMM"),
      Income: m.income,
      Expense: m.expense,
    }));

    const cards = accs
      .filter((a) => a.type === "credit_card")
      .map((a) => ({ account: a, status: cardStatus(a, t, today) }))
      .filter(({ status }) => status.overdue || (status.daysToDue !== null && status.daysToDue <= 7));

    const loanRows = (loans.data ?? []).map((l) => {
      const ps = (payments.data ?? []).filter((p) => p.loan_id === l.id);
      return { loan: l, status: loanStatus(l, ps, today) };
    });
    const active = loanRows.filter((r) => r.loan.status === "active");
    const lent = active.filter((r) => r.loan.direction === "lent").reduce((s, r) => s + r.status.outstanding, 0);
    const borrowed = active.filter((r) => r.loan.direction === "borrowed").reduce((s, r) => s + r.status.outstanding, 0);
    const overdue = active.filter((r) => r.status.overdue);

    return { flow, nw, series, cards, lent, borrowed, overdue, hasAccounts: accs.length > 0 };
  }, [accounts.data, txs.data, loans.data, payments.data, thisMonth, today]);

  const contactName = new Map((contacts.data ?? []).map((c) => [c.id, c.name]));

  return (
    <div className="flex flex-col gap-lg">
      <header>
        <h1>Dashboard</h1>
        <p className="text-[14px] text-secondary">{format(today, "MMMM yyyy")} at a glance.</p>
      </header>

      {loading && <LoadingBlock label="Loading your dashboard" />}
      {error && <p role="alert" className="text-[14px]">{errorMessage(error)}</p>}

      {!loading && !error && !data.hasAccounts && (
        <EmptyState
          title="Start with an account"
          body="Add a bank account, wallet, or cash to begin. Your income, expenses, and networth will appear here."
          action={<Link to="/accounts" className="text-[14px] font-medium underline">Add an account</Link>}
        />
      )}

      {!loading && !error && data.hasAccounts && (
        <>
          <section aria-label="Key numbers" className="grid grid-cols-2 gap-sm md:grid-cols-4">
            <StatCard label="Income" value={inr(data.flow.income)} hint="This month" />
            <StatCard label="Expenses" value={inr(data.flow.expense)} hint="This month" />
            <StatCard label="Net flow" value={signedInr(data.flow.net)} hint="This month" />
            <StatCard label="Networth" value={inr(data.nw.networth)} hint={`${inr(data.nw.assets)} assets − ${inr(data.nw.liabilities)} owed`} />
          </section>

          <Card className="flex flex-col gap-md">
            <div>
              <h2>Income vs expenses</h2>
              <p className="text-[14px] text-secondary">Last six months</p>
            </div>
            <div className="h-[240px] w-full" role="img" aria-label="Bar chart of monthly income and expenses for the last six months">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={chartColors.grid} />
                  <XAxis dataKey="name" tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={64} tickFormatter={(v: number) => inr(v)} />
                  <Tooltip formatter={(v) => inr(Number(v))} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Income" fill={chartColors.primary} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Expense" fill={chartColors.muted} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-sm md:grid-cols-2">
            <Card className="flex flex-col gap-sm">
              <h2>Credit cards due soon</h2>
              {data.cards.length === 0 && <p className="text-[14px] text-secondary">No card payments due in the next 7 days.</p>}
              {data.cards.map(({ account, status }) => (
                <div key={account.id} className="flex items-center justify-between gap-sm">
                  <span className="truncate text-[14px]">{account.name}</span>
                  <span className="flex items-center gap-sm text-[14px]">
                    {status.overdue ? <Badge strong>Overdue</Badge> : <Badge>Due in {status.daysToDue} days</Badge>}
                    <span className="tabular font-medium">{inr(status.owed)}</span>
                  </span>
                </div>
              ))}
              <Link to="/cards" className="text-[14px] font-medium underline">Manage cards</Link>
            </Card>

            <Card className="flex flex-col gap-sm">
              <h2>Friends &amp; family</h2>
              <div className="flex justify-between text-[14px]"><span className="text-secondary">Owed to you</span><span className="tabular font-medium">{inr(data.lent)}</span></div>
              <div className="flex justify-between text-[14px]"><span className="text-secondary">You owe</span><span className="tabular font-medium">{inr(data.borrowed)}</span></div>
              {data.overdue.length > 0 ? (
                <ul className="mt-xs flex flex-col gap-xs">
                  {data.overdue.slice(0, 3).map(({ loan, status }) => (
                    <li key={loan.id} className="flex items-center justify-between text-[14px]">
                      <span className="truncate">{contactName.get(loan.contact_id) ?? "Contact"} · {loan.direction === "lent" ? "to collect" : "to repay"}</span>
                      <Badge strong>Overdue {status.daysOverdue}d</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-secondary">Nothing overdue.</p>
              )}
              <Link to="/lending" className="text-[14px] font-medium underline">Open lending ledger</Link>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
