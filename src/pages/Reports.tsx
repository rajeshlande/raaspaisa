import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format, parseISO } from "date-fns";
import { useAccounts, useCategories, usePaymentMethods, useTransactions } from "@/hooks/data";
import { buildReport, periodFor, reportCsv, type CategoryLine, type MethodLine, type Period, type PeriodPreset } from "@/lib/reports";
import { inr, signedInr } from "@/lib/format";
import { Button, Card, Field, Input, LoadingBlock, Select, StatCard } from "@/components/ui";
import { useChartColors } from "@/lib/theme";
import { errorMessage } from "@/lib/utils";

const PRESETS: { value: PeriodPreset; label: string }[] = [
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "this-year", label: "This calendar year" },
  { value: "last-12-months", label: "Last 12 months" },
  { value: "custom", label: "Custom range" },
];

const pct = (x: number) => `${Math.round(x * 100)}%`;

/**
 * Reports for a chosen period: totals, a month-by-month table, spending and
 * income by category (subcategories roll up), spending by payment method, and
 * a CSV export of the period's transactions. Flows use a text sign, not color.
 */
export function Reports() {
  const today = useMemo(() => new Date(), []);
  const [preset, setPreset] = useState<PeriodPreset>("this-month");
  const [customFrom, setCustomFrom] = useState(() => periodFor("this-month", today)!.from);
  const [customTo, setCustomTo] = useState(() => periodFor("this-month", today)!.to);

  const txs = useTransactions();
  const cats = useCategories();
  const methods = usePaymentMethods();
  const accounts = useAccounts();

  const period: Period | null = preset === "custom" ? { from: customFrom, to: customTo } : periodFor(preset, today);
  const invalid = !period || !period.from || !period.to || period.from > period.to;

  const loading = txs.isLoading || cats.isLoading || methods.isLoading || accounts.isLoading;
  const error = txs.error ?? cats.error ?? methods.error ?? accounts.error;

  const from = period?.from ?? "";
  const to = period?.to ?? "";
  const report = useMemo(() => {
    if (!from || !to || from > to) return null;
    return buildReport(
      { transactions: txs.data ?? [], categories: cats.data ?? [], paymentMethods: methods.data ?? [] },
      { from, to },
    );
  }, [txs.data, cats.data, methods.data, from, to]);

  function exportCsv() {
    if (!report) return;
    const csv = reportCsv(report, {
      transactions: txs.data ?? [],
      categories: cats.data ?? [],
      paymentMethods: methods.data ?? [],
      accounts: accounts.data ?? [],
    });
    // BOM so spreadsheet apps read ₹ and accented names correctly.
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `raaspaisa-${report.period.from}-to-${report.period.to}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-lg">
      <header className="flex flex-wrap items-end justify-between gap-md">
        <div>
          <h1>Reports</h1>
          <p className="text-[14px] text-secondary">Income, spending, and trends for a period. Transfers are not counted.</p>
        </div>
        <Button variant="secondary" onClick={exportCsv} disabled={!report || report.totals.count === 0}>
          <Download size={18} aria-hidden="true" /> Export CSV
        </Button>
      </header>

      <Card className="grid grid-cols-1 gap-md sm:grid-cols-[220px_1fr_1fr] sm:items-end">
        <Field label="Period">
          {(id) => (
            <Select id={id} value={preset} onChange={(e) => setPreset(e.target.value as PeriodPreset)}>
              {PRESETS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </Select>
          )}
        </Field>
        {preset === "custom" && (
          <>
            <Field label="From">{(id) => <Input id={id} type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />}</Field>
            <Field label="To">{(id) => <Input id={id} type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />}</Field>
          </>
        )}
        {period && !invalid && (
          <p className="text-[14px] text-secondary sm:col-span-3">
            {period.from} to {period.to}
          </p>
        )}
      </Card>

      {invalid && <p role="alert" className="text-[14px]">Choose a start date that is on or before the end date.</p>}
      {loading && <LoadingBlock label="Preparing report" />}
      {error && <p role="alert" className="text-[14px]">{errorMessage(error)}</p>}

      {!loading && !error && report && (
        <>
          <section aria-label="Summary" className="grid grid-cols-2 gap-sm md:grid-cols-4">
            <StatCard label="Income" value={inr(report.totals.income)} hint={`${report.totals.count} transactions`} />
            <StatCard label="Expenses" value={inr(report.totals.expense)} />
            <StatCard label="Net" value={signedInr(report.totals.net)} />
            <StatCard
              label="Savings rate"
              value={report.totals.savingsRate === null ? "—" : pct(Math.max(0, report.totals.savingsRate))}
              hint={report.totals.savingsRate === null ? "No income in this period" : report.totals.savingsRate < 0 ? "Spent more than earned" : "Net ÷ income"}
            />
          </section>

          {report.totals.count === 0 ? (
            <Card>
              <p className="text-[14px] text-secondary">No transactions in this period.</p>
            </Card>
          ) : (
            <>
              <MonthlyChart monthly={report.monthly} />
              <Card className="flex flex-col gap-sm">
                <h2>By month</h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[420px] border-collapse text-[14px]">
                    <thead>
                      <tr className="text-left text-[12px] font-medium uppercase tracking-caps text-secondary">
                        <th scope="col" className="py-sm font-medium">Month</th>
                        <th scope="col" className="py-sm text-right font-medium">Income</th>
                        <th scope="col" className="py-sm text-right font-medium">Expenses</th>
                        <th scope="col" className="py-sm text-right font-medium">Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.monthly.map((m) => (
                        <tr key={m.month} className="border-t border-border-subtle">
                          <td className="py-sm">{new Date(`${m.month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</td>
                          <td className="tabular py-sm text-right">{inr(m.income)}</td>
                          <td className="tabular py-sm text-right">{inr(m.expense)}</td>
                          <td className="tabular py-sm text-right font-medium">{signedInr(m.net)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              <div className="grid grid-cols-1 gap-md lg:grid-cols-2">
                <BreakdownCard title="Spending by category" lines={report.expenseByCategory} total={report.totals.expense} empty="No expenses in this period." />
                <BreakdownCard title="Income by category" lines={report.incomeByCategory} total={report.totals.income} empty="No income in this period." />
              </div>

              <MethodCard lines={report.expenseByMethod} total={report.totals.expense} />
            </>
          )}
        </>
      )}
    </div>
  );
}

function BreakdownCard({ title, lines, total, empty }: { title: string; lines: CategoryLine[]; total: number; empty: string }) {
  return (
    <Card className="flex flex-col gap-md">
      <h2>{title}</h2>
      {lines.length === 0 && <p className="text-[14px] text-secondary">{empty}</p>}
      <ul className="flex flex-col gap-md">
        {lines.map((l) => (
          <li key={l.id ?? "none"} className="flex flex-col gap-xs">
            <div className="flex items-center justify-between gap-sm text-[14px]">
              <span className="truncate font-medium">{l.name}</span>
              <span className="tabular shrink-0">
                {inr(l.amount)} <span className="text-secondary">· {pct(total > 0 ? l.amount / total : 0)}</span>
              </span>
            </div>
            <Bar share={total > 0 ? l.amount / total : 0} label={`${l.name} share`} />
            {l.children.length > 0 && (
              <ul className="ml-sm flex flex-col gap-xs border-l border-border-subtle pl-sm text-[12px] text-secondary">
                {l.children.map((c) => (
                  <li key={c.name} className="flex justify-between gap-sm">
                    <span className="truncate">↳ {c.name}</span>
                    <span className="tabular shrink-0">{inr(c.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function MethodCard({ lines, total }: { lines: MethodLine[]; total: number }) {
  return (
    <Card className="flex flex-col gap-md">
      <div>
        <h2>Spending by payment method</h2>
        <p className="text-[14px] text-secondary">Expenses only. “Not recorded” means no method was chosen.</p>
      </div>
      {lines.length === 0 && <p className="text-[14px] text-secondary">No expenses in this period.</p>}
      <ul className="flex flex-col gap-md">
        {lines.map((m) => (
          <li key={m.id ?? "none"} className="flex flex-col gap-xs">
            <div className="flex items-center justify-between gap-sm text-[14px]">
              <span className="truncate font-medium">{m.name} <span className="text-secondary">· {m.count} {m.count === 1 ? "payment" : "payments"}</span></span>
              <span className="tabular shrink-0">{inr(m.amount)} <span className="text-secondary">· {pct(total > 0 ? m.amount / total : 0)}</span></span>
            </div>
            <Bar share={total > 0 ? m.amount / total : 0} label={`${m.name} share`} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Bar({ share, label }: { share: number; label: string }) {
  const width = Math.max(0, Math.min(100, Math.round(share * 100)));
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={width} className="h-[6px] w-full overflow-hidden rounded-full bg-surface-muted">
      <div className="h-full rounded-full bg-primary" style={{ width: `${width}%` }} />
    </div>
  );
}

/** Monthly income and expense lines for the period (the dashboard's former six-month chart). */
function MonthlyChart({ monthly }: { monthly: { month: string; income: number; expense: number }[] }) {
  const chartColors = useChartColors();
  const data = monthly.map((m) => ({
    name: format(parseISO(`${m.month}-01`), "MMM yy"),
    Income: m.income,
    Expense: m.expense,
  }));
  return (
    <Card className="flex flex-col gap-sm">
      <h2>Income and expenses by month</h2>
      <div className="h-[200px] w-full" role="img" aria-label="Line chart of income and expenses by month in this period">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={chartColors.grid} />
            <XAxis dataKey="name" tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis hide />
            <Tooltip formatter={(v) => inr(Number(v))} />
            <Line type="monotone" dataKey="Income" stroke={chartColors.muted} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="Expense" stroke={chartColors.primary} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
