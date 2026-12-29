import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button, Card, EmptyState, LoadingBlock } from "@/components/ui";
import { useAccounts, useCaptureSnapshot, useNetworthSnapshots, useTransactions } from "@/hooks/data";
import { accountBalance, isAsset, isLiability, networth } from "@/lib/finance";
import { fmtDate, inr, inrPrecise } from "@/lib/format";
import { useChartColors } from "@/lib/theme";
import { ACCOUNT_TYPE_LABEL } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

export function Networth() {
  const chartColors = useChartColors();
  const accounts = useAccounts();
  const txs = useTransactions();
  const snapshots = useNetworthSnapshots();
  const capture = useCaptureSnapshot();

  const accs = accounts.data ?? [];
  const t = txs.data ?? [];
  const summary = useMemo(() => networth(accs, t), [accs, t]);
  const rows = useMemo(
    () => accs.map((a) => ({ a, bal: accountBalance(a, t) })),
    [accs, t],
  );
  const loading = accounts.isLoading || txs.isLoading || snapshots.isLoading;
  const error = accounts.error ?? txs.error ?? snapshots.error ?? capture.error;

  return (
    <div className="flex flex-col gap-lg">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1>Networth</h1>
          <p className="text-[14px] text-secondary">Assets minus everything you owe, from your accounts.</p>
        </div>
        <Button variant="secondary" onClick={() => capture.mutate(summary)} disabled={capture.isPending || accs.length === 0}>
          {capture.isPending ? "Saving…" : "Save today's snapshot"}
        </Button>
      </header>

      {loading && <LoadingBlock label="Loading networth" />}
      {error && <p role="alert" className="text-[14px]">{errorMessage(error)}</p>}
      {capture.isSuccess && <p role="status" className="text-[14px]">Snapshot saved for today.</p>}

      {!loading && accs.length === 0 && (
        <EmptyState title="Nothing to total yet" body="Add accounts to see your networth. Save a snapshot each month to track the trend." />
      )}

      {accs.length > 0 && (
        <>
          <section aria-label="Networth summary" className="grid grid-cols-1 gap-sm sm:grid-cols-3">
            <Card><p className="text-[12px] uppercase tracking-caps text-secondary">Assets</p><p className="tabular text-[24px] font-medium">{inr(summary.assets)}</p></Card>
            <Card><p className="text-[12px] uppercase tracking-caps text-secondary">Liabilities</p><p className="tabular text-[24px] font-medium">{inr(summary.liabilities)}</p></Card>
            <Card><p className="text-[12px] uppercase tracking-caps text-secondary">Networth</p><p className="tabular text-[24px] font-medium">{summary.networth < 0 ? "−" : ""}{inr(Math.abs(summary.networth))}</p></Card>
          </section>

          <Card className="flex flex-col gap-sm">
            <h2>Breakdown</h2>
            <ul className="flex flex-col divide-y divide-border-subtle">
              {rows.map(({ a, bal }) => (
                <li key={a.id} className="flex items-center justify-between gap-md py-sm text-[14px]">
                  <span className="min-w-0 truncate">
                    {a.name} <span className="text-secondary">· {ACCOUNT_TYPE_LABEL[a.type]}</span>
                    <span className="sr-only"> ({isLiability(a) ? "liability" : isAsset(a) ? "asset" : ""})</span>
                  </span>
                  <span className="tabular shrink-0 font-medium">
                    {isLiability(a) ? "− " : ""}{inrPrecise(bal)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex flex-col gap-md">
            <div>
              <h2>Trend</h2>
              <p className="text-[14px] text-secondary">From your saved snapshots</p>
            </div>
            {(snapshots.data ?? []).length < 2 ? (
              <p className="text-[14px] text-secondary">Save snapshots on different days to see a trend line.</p>
            ) : (
              <div className="h-[220px] w-full" role="img" aria-label="Line chart of networth over saved snapshots">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={(snapshots.data ?? []).map((s) => ({ date: fmtDate(s.snapshot_date), networth: s.networth }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={chartColors.grid} />
                    <XAxis dataKey="date" tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: chartColors.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={80} tickFormatter={(v: number) => inr(v)} />
                    <Tooltip formatter={(v) => inr(Number(v))} />
                    <Line type="monotone" dataKey="networth" stroke={chartColors.primary} strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
