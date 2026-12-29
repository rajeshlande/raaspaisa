import { useMemo } from "react";
import { Link } from "react-router";
import { ChevronRight, Plus } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { addMonths, format, parseISO, startOfDay } from "date-fns";
import {
  useAccounts,
  useBudgets,
  useCategories,
  useContacts,
  useLoanPayments,
  useLoans,
  useNetworthSnapshots,
  useTransactions,
} from "@/hooks/data";
import {
  accountBalance,
  cardStatus,
  isLiability,
  loanStatus,
  monthlySeries,
  monthTotals,
  networth,
  spendByCategoryTree,
} from "@/lib/finance";
import { inr, monthKey } from "@/lib/format";
import { useChartColors } from "@/lib/theme";
import { Badge, Card, EmptyState, LoadingBlock } from "@/components/ui";
import { errorMessage } from "@/lib/utils";

/**
 * Calm dashboard: networth trend hero, this month's income and expenses,
 * an account strip, recent activity, budget progress, and what needs attention.
 * Colors come from Calm Default tokens only. Flows use a text sign (+ or −).
 */
export function Dashboard() {
  const chartColors = useChartColors();
  const accounts = useAccounts();
  const txs = useTransactions();
  const loans = useLoans();
  const payments = useLoanPayments();
  const contacts = useContacts();
  const categories = useCategories();
  const budgets = useBudgets(monthKey());
  const snapshots = useNetworthSnapshots();

  const loading =
    accounts.isLoading || txs.isLoading || loans.isLoading || payments.isLoading || categories.isLoading || budgets.isLoading || snapshots.isLoading;
  const error = accounts.error ?? txs.error ?? loans.error ?? payments.error ?? categories.error ?? budgets.error ?? snapshots.error;

  // Networth trend from saved snapshots (the hero chart).
  const nwSeries = useMemo(
    () =>
      (snapshots.data ?? []).map((s) => ({
        name: format(parseISO(s.snapshot_date), "d MMM"),
        Networth: s.networth,
      })),
    [snapshots.data],
  );

  const today = useMemo(() => startOfDay(new Date()), []);
  const thisMonth = monthKey(today);

  const data = useMemo(() => {
    const accs = accounts.data ?? [];
    const t = txs.data ?? [];
    const cats = categories.data ?? [];
    const flow = monthTotals(t, thisMonth);
    const nw = networth(accs, t);

    const months = Array.from({ length: 6 }, (_, i) => monthKey(addMonths(today, i - 5)));
    const series = monthlySeries(t, months).map((m) => ({
      name: format(new Date(`${m.month}-01`), "MMM"),
      Income: m.income,
      Expense: m.expense,
    }));

    const balances = new Map(accs.map((a) => [a.id, accountBalance(a, t)]));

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

    const spentFor = spendByCategoryTree(cats, t, thisMonth);
    const budgetRows = (budgets.data ?? [])
      .map((b) => ({ ...b, name: cats.find((c) => c.id === b.category_id)?.name ?? "Category", spent: spentFor(b.category_id) }))
      .sort((a, b) => b.spent / b.amount - a.spent / a.amount);

    return { flow, nw, series, balances, cards, lent, borrowed, overdue, budgetRows, hasAccounts: accs.length > 0 };
  }, [accounts.data, txs.data, categories.data, loans.data, payments.data, budgets.data, thisMonth, today]);

  const contactName = new Map((contacts.data ?? []).map((c) => [c.id, c.name]));
  const catName = new Map((categories.data ?? []).map((c) => [c.id, c.name]));
  const accountName = new Map((accounts.data ?? []).map((a) => [a.id, a.name]));
  const recent = (txs.data ?? []).slice(0, 5);

  return (
    <div className="flex flex-col gap-lg">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1>Dashboard</h1>
          <p className="text-[14px] text-secondary">{format(today, "MMMM yyyy")} at a glance</p>
        </div>
        <Link
          to="/transactions/new"
          className="inline-flex min-h-[44px] items-center gap-xs rounded-md bg-primary px-md text-[14px] font-medium text-on-primary hover:bg-tertiary hover:text-on-tertiary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tertiary"
        >
          <Plus size={18} aria-hidden="true" /> Add transaction
        </Link>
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
          {/* Hero: networth trend from saved snapshots; this month's spend as text */}
          <Card className="flex flex-col gap-md">
            <div className="flex flex-wrap items-end justify-between gap-md">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-caps text-secondary">Networth</p>
                <p className="tabular text-[32px] font-medium tracking-[-0.01em]">{inr(data.nw.networth)}</p>
                <p className="tabular text-[12px] text-secondary">
                  {inr(data.nw.assets)} assets · {inr(data.nw.liabilities)} owed
                </p>
              </div>
              <p className="text-[14px] text-secondary">
                Spent this month <span className="tabular font-medium text-on-surface">{inr(data.flow.expense)}</span>
              </p>
            </div>
            {nwSeries.length === 0 && (
              <p className="text-[14px] text-secondary">
                Save a snapshot on the{" "}
                <Link to="/networth" className="font-medium text-on-surface underline">Networth page</Link> to start the trend.
              </p>
            )}
            {nwSeries.length === 1 && (
              <p className="text-[14px] text-secondary">Save snapshots on different days to see a trend line.</p>
            )}
            {nwSeries.length >= 2 && (
              <div className="h-[200px] w-full" role="img" aria-label="Line chart of networth over saved snapshots">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={nwSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={chartColors.grid} />
                    <XAxis dataKey="name" tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Tooltip formatter={(v) => inr(Number(v))} />
                    <Line type="monotone" dataKey="Networth" stroke={chartColors.primary} strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Income and expense for this month, as one ruled list */}
          <section aria-label="This month" className="rounded-md bg-surface">
            <ul className="divide-y divide-border-subtle">
              <li className="flex items-center justify-between gap-md px-md py-sm">
                <span className="text-[14px] text-secondary">Income this month</span>
                <span className="tabular text-[16px] font-medium">+{inr(data.flow.income)}</span>
              </li>
              <li className="flex items-center justify-between gap-md px-md py-sm">
                <span className="text-[14px] text-secondary">Expenses this month</span>
                <span className="tabular text-[16px] font-medium">−{inr(data.flow.expense)}</span>
              </li>
            </ul>
          </section>

          {/* Accounts strip */}
          <section aria-label="Accounts" className="flex flex-col gap-sm">
            <SectionHead title="Accounts" to="/accounts" />
            <ul className="-mx-md flex snap-x gap-sm overflow-x-auto px-md pb-xs">
              {(accounts.data ?? []).map((a) => (
                <li key={a.id} className="snap-start">
                  <Link to="/accounts" className="flex min-w-[200px] flex-col gap-sm rounded-md bg-surface p-md hover:bg-surface-muted">
                    <span className="flex items-center justify-between gap-sm">
                      <span className="truncate text-[14px] font-medium">{a.name}</span>
                      <Badge>{isLiability(a) ? "Owed" : "Asset"}</Badge>
                    </span>
                    <span className="tabular text-[20px] font-medium">{inr(data.balances.get(a.id) ?? 0)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid grid-cols-1 gap-md lg:grid-cols-2">
            {/* Recent transactions */}
            <Card className="flex flex-col gap-sm">
              <SectionHead title="Recent" to="/transactions" />
              {recent.length === 0 && <p className="text-[14px] text-secondary">No transactions yet.</p>}
              <ul className="flex flex-col">
                {recent.map((t) => {
                  const sign = t.type === "income" ? "+" : t.type === "expense" ? "−" : "";
                  return (
                    <li key={t.id} className="flex items-center justify-between gap-sm border-b border-border-subtle py-sm last:border-b-0">
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[14px] font-medium">
                          {t.category_id ? catName.get(t.category_id) : t.type === "transfer" ? "Transfer" : "Uncategorised"}
                        </span>
                        <span className="truncate text-[12px] text-secondary">
                          {format(new Date(`${t.occurred_on}T00:00:00`), "d MMM")} · {accountName.get(t.account_id) ?? "Account"}
                        </span>
                      </span>
                      <span className="tabular shrink-0 text-[14px] font-medium">{sign}{inr(t.amount)}</span>
                    </li>
                  );
                })}
              </ul>
            </Card>

            {/* Budgets this month */}
            <Card className="flex flex-col gap-sm">
              <SectionHead title="Budgets this month" to="/budgets" />
              {data.budgetRows.length === 0 && (
                <p className="text-[14px] text-secondary">
                  No budgets yet. <Link to="/budgets" className="font-medium underline">Set one</Link>.
                </p>
              )}
              {data.budgetRows.slice(0, 4).map((b) => {
                const pct = b.amount > 0 ? Math.min(100, Math.round((b.spent / b.amount) * 100)) : 0;
                const left = b.amount - b.spent;
                return (
                  <div key={b.id} className="flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-sm text-[14px]">
                      <span className="truncate font-medium">{b.name}</span>
                      <span className="tabular shrink-0 text-secondary">{left < 0 ? `Over by ${inr(-left)}` : `${inr(left)} left`}</span>
                    </div>
                    <div role="progressbar" aria-label={`${b.name} spent`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-[6px] w-full overflow-hidden rounded-full bg-surface-muted">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </Card>

            {/* Credit cards due soon */}
            <Card className="flex flex-col gap-sm">
              <SectionHead title="Credit cards due soon" to="/cards" />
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
            </Card>

            {/* Friends & family */}
            <Card className="flex flex-col gap-sm">
              <SectionHead title="Friends & family" to="/lending" />
              <div className="grid grid-cols-2 gap-sm">
                <div className="flex flex-col gap-xs rounded-md bg-surface-muted p-sm">
                  <span className="text-[12px] text-secondary">Owed to you</span>
                  <span className="tabular text-[16px] font-medium">{inr(data.lent)}</span>
                </div>
                <div className="flex flex-col gap-xs rounded-md bg-surface-muted p-sm">
                  <span className="text-[12px] text-secondary">You owe</span>
                  <span className="tabular text-[16px] font-medium">{inr(data.borrowed)}</span>
                </div>
              </div>
              {data.overdue.length > 0 ? (
                <ul className="flex flex-col gap-xs">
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
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function SectionHead({ title, to }: { title: string; to: string }) {
  return (
    <div className="flex items-center justify-between gap-sm">
      <h2 className="text-[16px]">{title}</h2>
      <Link to={to} className="inline-flex min-h-[44px] items-center gap-xs text-[14px] font-medium text-secondary hover:text-on-surface">
        See all <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

