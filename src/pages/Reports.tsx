import { useMemo, useState, type KeyboardEvent, type ReactElement } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useAccountTotals, useAccounts, useCategories, useContacts, useInvestments, useLoanPayments, useLoans, useTransactionsSince, type Account } from '../hooks/data';
import { isInDefaultCurrency, readDefaultCurrency } from '../lib/currency';
import { useCountsInTotals } from '../hooks/totalable';
import { ACCOUNT_TYPES, accountLabel } from '../lib/accounts';
import { takesType } from '../components/AccountParts';
import { AccountMini, accountOptions } from '../components/AccountMini';
import { LogoPicker } from '../components/LogoPicker';
import { todayISO } from '../lib/dates';
import { formatINR } from '../lib/format';
import {
  ALL_ACCOUNTS, ACCOUNT_KIND_ORDER, accountRows, accountsDoc, categoryBreakdown, cashFlowDoc, dailyRows, fetchFrom, flowOf, investmentsDoc, lendingDoc, loanRows,
  monthlyDoc, monthlyRows, pickerMonths, spendingDoc, monthLabel, type AccountRowView, type BreakdownRow, type DayRow, type LoanRowView, type MonthRow,
  type ReportDoc, type ReportTable, type Kpi,
} from '../lib/reports';
import { csvText, download, pdfBlob, xlsxBytes } from '../lib/reportFiles';
import { Button, Card, Empty, ListSkeleton, Page, Segmented, Select } from '../components/ui';

type View = 'spending' | 'income' | 'monthly' | 'cashflow' | 'investments' | 'lending' | 'accounts';
type ExportKind = 'pdf' | 'xlsx' | 'csv';

const VIEWS: { value: View; label: string; period: boolean; account: boolean }[] = [
  { value: 'spending', label: 'Spending', period: true, account: true },
  { value: 'income', label: 'Income', period: true, account: true },
  { value: 'monthly', label: 'Monthly comparison', period: true, account: true },
  { value: 'cashflow', label: 'Cash flow', period: true, account: true },
  { value: 'investments', label: 'Investments', period: false, account: false },
  { value: 'lending', label: 'Lending / Borrowing', period: false, account: false },
  { value: 'accounts', label: 'Accounts', period: false, account: true },
];

// Greys for the other slices. The accent (blue) is reserved for the largest category.
const SLICE_TONES = ['#1f2937', '#4b5563', '#9ca3af', '#d1d5db', '#6b7280'];
const ACCENT = '#2563eb';
const MAX_SLICES = 6;

type Built =
  | { kind: 'breakdown'; doc: ReportDoc; rows: BreakdownRow[]; total: number }
  | { kind: 'monthly'; doc: ReportDoc; rows: MonthRow[] }
  | { kind: 'cashflow'; doc: ReportDoc; days: DayRow[] }
  | { kind: 'investments'; doc: ReportDoc; groups: { label: string; value: number; share: number }[] }
  | { kind: 'lending'; doc: ReportDoc; rows: LoanRowView[] }
  | { kind: 'accounts'; doc: ReportDoc; rows: AccountRowView[] };

export function Reports() {
  const today = todayISO();
  const nowKey = today.slice(0, 7);
  const [view, setView] = useState<View>('spending');
  const [month, setMonth] = useState(nowKey);
  const [accountId, setAccountId] = useState(ALL_ACCOUNTS);
  // Spending totals are grouped by main category unless the user picks subcategories.
  const [spendBy, setSpendBy] = useState<'main' | 'sub'>('main');
  const [exporting, setExporting] = useState<ExportKind | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const txQuery = useTransactionsSince(fetchFrom(nowKey));
  const categories = useCategories();
  const accounts = useAccounts();
  const totals = useAccountTotals();
  const investments = useInvestments();
  const loans = useLoans();
  const payments = useLoanPayments();
  const contacts = useContacts();

  // Reports count only accounts in the default currency, unless one account is chosen on purpose.
  const countsInTotals = useCountsInTotals();
  const txs = useMemo(() => (txQuery.data ?? []).filter((t) => accountId !== ALL_ACCOUNTS || countsInTotals(t.account_id)), [txQuery.data, accountId, countsInTotals]);
  const meta = VIEWS.find((v) => v.value === view) ?? VIEWS[0];
  const currency = readDefaultCurrency();
  // Lines that explain what the numbers include. Shown on screen and written into every export.
  const notes: string[] = [];
  if (view === 'investments') notes.push('Investment values have no currency of their own and are added as plain amounts.');
  if (view === 'spending' && spendBy === 'main') notes.push('Grouped by main category. Subcategories are added into their main category.');
  if (meta.account && accountId === ALL_ACCOUNTS && (accounts.data ?? []).some((a) => !isInDefaultCurrency(a))) {
    notes.push(`Amounts are in ${currency}. Accounts in other currencies are left out.`);
  }
  const noteLine = notes.join(' ');
  const accountName = accountId === ALL_ACCOUNTS
    ? 'All accounts'
    : (accounts.data?.find((a) => a.id === accountId) ? accountLabel(accounts.data.find((a) => a.id === accountId)!) : 'Account');

  const built: Built | null = useMemo(() => {
    switch (view) {
      case 'spending':
      case 'income': {
        const kind = view === 'spending' ? 'expense' : 'income';
        // Income keeps its per-category rows.
        const bd = categoryBreakdown(txs, kind, month, accountId, categories.data ?? [], kind === 'expense' ? spendBy : 'sub');
        const title = view === 'spending' ? 'Spending' : 'Income';
        return { kind: 'breakdown', doc: spendingDoc(bd, title, month, accountName), rows: bd.rows, total: bd.total };
      }
      case 'monthly': {
        const rows = monthlyRows(txs, month, accountId);
        return { kind: 'monthly', doc: monthlyDoc(rows, accountName), rows };
      }
      case 'cashflow': {
        const days = dailyRows(txs, month, accountId, today);
        const flow = flowOf(txs.filter((t) => t.occurred_on.startsWith(month)), accountId);
        return { kind: 'cashflow', doc: cashFlowDoc(days, flow, month, accountName), days };
      }
      case 'investments': {
        if (!investments.data) return null;
        const { doc, groups } = investmentsDoc(investments.data, today);
        return { kind: 'investments', doc, groups };
      }
      case 'lending': {
        if (!loans.data || !payments.data || !contacts.data) return null;
        const rows = loanRows(loans.data, payments.data, contacts.data, today);
        return { kind: 'lending', doc: lendingDoc(rows, today), rows };
      }
      case 'accounts': {
        if (!accounts.data || !totals.data) return null;
        // Totals count only default-currency accounts, unless one account is chosen on purpose.
        const rows = accountRows(accountId === ALL_ACCOUNTS ? accounts.data.filter(isInDefaultCurrency) : accounts.data, totals.data, accountId);
        return { kind: 'accounts', doc: accountsDoc(rows, today), rows };
      }
    }
  }, [view, txs, month, accountId, accountName, spendBy, categories.data, investments.data, loans.data, payments.data, contacts.data, accounts.data, totals.data, today]);

  const queries = [txQuery, categories, accounts, totals, investments, loans, payments, contacts];
  const isLoading = queries.some((q) => q.isLoading);
  const error = queries.find((q) => q.error)?.error as Error | undefined;
  const noTransactions = !isLoading && txs.length === 0 && meta.period;

  // Arrow keys, Home and End move between report tabs, as in the WAI-ARIA tabs pattern.
  function onTabKey(e: KeyboardEvent<HTMLButtonElement>, current: View) {
    const keys = VIEWS.map((v) => v.value);
    const i = keys.indexOf(current);
    const next = e.key === 'ArrowRight' ? keys[(i + 1) % keys.length]
      : e.key === 'ArrowLeft' ? keys[(i - 1 + keys.length) % keys.length]
      : e.key === 'Home' ? keys[0]
      : e.key === 'End' ? keys[keys.length - 1]
      : null;
    if (!next) return;
    e.preventDefault();
    setView(next);
    document.getElementById(`report-tab-${next}`)?.focus();
  }

  async function exportAs(kind: ExportKind) {
    if (!built) return;
    setExporting(kind);
    setExportError(null);
    try {
      const base = `raaspaisa-${view}-${meta.period ? month : today}`;
      const doc = { ...built.doc, subtitle: [built.doc.subtitle, `Amounts in ${currency}`, noteLine].filter(Boolean).join(' · ') };
      if (kind === 'csv') {
        download(new Blob([csvText(doc)], { type: 'text/csv;charset=utf-8' }), `${base}.csv`);
      } else if (kind === 'xlsx') {
        const bytes = xlsxBytes(doc);
        download(new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${base}.xlsx`);
      } else {
        download(await pdfBlob(doc), `${base}.pdf`);
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Could not create the file.');
    } finally {
      setExporting(null);
    }
  }

  return (
    <Page title="Reports">
      <div className="space-y-4">
        <div role="tablist" aria-label="Report" className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1 md:inline-flex md:max-w-full md:flex-wrap md:overflow-visible">
          {VIEWS.map((v) => (
            <button
              key={v.value}
              id={`report-tab-${v.value}`}
              type="button"
              role="tab"
              aria-selected={view === v.value}
              aria-controls="report-panel"
              tabIndex={view === v.value ? 0 : -1}
              onKeyDown={(e) => onTabKey(e, v.value)}
              onClick={() => setView(v.value)}
              className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium transition-colors ${view === v.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {meta.period && (
            <Select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month">
              {pickerMonths(nowKey).map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </Select>
          )}
          {view === 'spending' && (
            <div className="w-full sm:w-80">
              <Segmented label="Group spending by" value={spendBy} onChange={setSpendBy} options={[{ value: 'main', label: 'Main categories' }, { value: 'sub', label: 'Subcategories' }]} />
            </div>
          )}
          {meta.account && (
            <LogoPicker label="Account" value={accountId} placeholder="All accounts" onChange={setAccountId} options={[{ id: ALL_ACCOUNTS, text: 'All accounts', content: <span>All accounts</span> }, ...accountOptions(accounts.data ?? [])]} />
          )}
          {!meta.period && !meta.account && <p className="text-sm text-gray-600">Shows the position today.</p>}
          <div className="ml-auto flex flex-wrap gap-2">
            {([
              { kind: 'pdf', label: 'PDF', icon: FileText },
              { kind: 'xlsx', label: 'XLSX', icon: FileSpreadsheet },
              { kind: 'csv', label: 'CSV', icon: Download },
            ] as const).map((e) => (
              <Button
                key={e.kind}
                variant="ghost"
                className="min-h-11 px-3"
                disabled={!built || exporting !== null}
                onClick={() => exportAs(e.kind)}
                aria-label={`Export ${view} as ${e.label}`}
              >
                <e.icon size={16} aria-hidden="true" />
                {exporting === e.kind ? 'Exporting…' : e.label}
              </Button>
            ))}
          </div>
        </div>
        {exportError && <p role="alert" className="text-sm text-red-700">{exportError}</p>}
      </div>

      <div role="tabpanel" id="report-panel" aria-labelledby={`report-tab-${view}`} tabIndex={0} className="space-y-4 focus-visible:outline-none">
      {error && <p role="alert" className="text-sm text-red-700">{error.message}</p>}
      {isLoading && <ListSkeleton rows={4} label="Loading reports" />}

      {built && (
        <>
          {noteLine && <p className="text-sm text-gray-600">{noteLine}</p>}
          <KpiGrid kpis={built.doc.kpis} />
          {built.kind === 'breakdown' && (
            <BreakdownBody rows={built.rows} total={built.total} label={built.doc.title === 'Income' ? 'Total income' : 'Total spending'} empty={built.doc.title === 'Income' ? 'No income' : 'No spending'} period={monthLabel(month)} />
          )}
          {built.kind === 'monthly' && (
            noTransactions ? <Empty>No transactions in the last six months yet.</Empty> : <MonthlyBody rows={built.rows} />
          )}
          {built.kind === 'cashflow' && <CashFlowBody days={built.days} empty={noTransactions} />}
          {built.kind === 'investments' && (
            <>
              <Card className="space-y-3">
                <h2 className="font-medium">Allocation</h2>
                {built.groups.length === 0 ? <p className="text-sm text-gray-600">No active investments yet.</p> : <AllocationBars groups={built.groups} />}
              </Card>
              <Card className="p-0">
                <ReportTableView table={built.doc.tables[0]} emptyText="No active investments yet." />
              </Card>
            </>
          )}
          {built.kind === 'lending' && (
            <Card className="p-0">
              {built.rows.length === 0 ? <Empty>No loans recorded yet.</Empty> : <ReportTableView table={built.doc.tables[0]} />}
            </Card>
          )}
          {built.kind === 'accounts' && (
            <Card className="p-0">
              <AccountsSections rows={built.rows} accounts={accounts.data ?? []} />
            </Card>
          )}
        </>
      )}
      </div>
    </Page>
  );
}

// ---- Parts -----------------------------------------------------------------------------------

/** Accounts on screen: one section per kind (in ACCOUNT_KIND_ORDER) with a subtotal. Bank accounts are split again by account type. */
function AccountsSections({ rows, accounts }: { rows: AccountRowView[]; accounts: Account[] }) {
  if (rows.length === 0) return <Empty>No accounts yet.</Empty>;
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const kindLabels: Record<Account['kind'], string> = { bank: 'Bank', cash: 'Cash', wallet: 'Wallet / UPI', credit_card: 'Credit card', investment: 'Investment', other: 'Other' };
  const line = (r: AccountRowView) => {
    const acc = byId.get(r.id);
    if (!acc) return null;
    return (
      <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
        <span className="min-w-0"><AccountMini account={acc} /></span>
        <span className="flex shrink-0 items-center gap-4 tabular-nums">
          <span className="hidden text-gray-600 sm:inline">{r.digits}</span>
          <span className="w-28 text-right font-medium">{formatINR(r.balance)}</span>
        </span>
      </li>
    );
  };
  return (
    <div className="divide-y divide-gray-200">
      {ACCOUNT_KIND_ORDER.map((kind) => {
        const list = rows.filter((r) => r.kind === kind);
        if (list.length === 0) return null;
        const total = list.reduce((s, r) => s + r.balance, 0);
        const groups = takesType(kind)
          ? [
              ...ACCOUNT_TYPES.map((t) => ({ key: t.value, label: t.label, list: list.filter((r) => byId.get(r.id)?.account_type === t.value) })),
              { key: 'none', label: 'No type set', list: list.filter((r) => { const t = byId.get(r.id)?.account_type; return !t || !ACCOUNT_TYPES.some((x) => x.value === t); }) },
            ].filter((g) => g.list.length > 0)
          : [{ key: 'all', label: null as string | null, list }];
        return (
          <section key={kind} aria-label={kindLabels[kind]}>
            <div className="flex items-center justify-between gap-3 bg-gray-50 px-4 py-3 sm:px-5">
              <h3 className="font-medium">{kindLabels[kind]} <span className="text-sm font-normal text-gray-600">({list.length})</span></h3>
              <p className="font-medium tabular-nums">{formatINR(total)}</p>
            </div>
            {groups.map((g) => (
              <div key={g.key}>
                {g.label && <p className="px-4 pt-3 text-xs font-medium text-gray-600 sm:px-5">{g.label} ({g.list.length})</p>}
                <ul className="divide-y divide-gray-200">{g.list.map(line)}</ul>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function kpiDisplay(k: Kpi): string {
  if (k.kind === 'money') return formatINR(k.value);
  if (k.kind === 'pct') return `${(k.value * 100).toFixed(1)}%`;
  return String(k.value);
}

function KpiGrid({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className={`grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 ${kpis.length > 3 ? 'md:grid-cols-4' : 'md:grid-cols-3'}`}>
      {kpis.map((k) => (
        <div key={k.label} className="min-w-0 bg-white p-4">
          <p className="truncate text-xs text-gray-600 md:text-sm">{k.label}</p>
          <p className={`mt-1 truncate text-lg font-medium tabular-nums md:text-2xl ${k.kind === 'money' && k.value < 0 ? 'text-red-700' : 'text-gray-900'}`}>{kpiDisplay(k)}</p>
        </div>
      ))}
    </div>
  );
}

function cellDisplay(kind: ReportTable['kinds'][number], value: string | number): string {
  if (typeof value === 'string') return value;
  if (kind === 'money') return formatINR(value);
  if (kind === 'pct') return `${(value * 100).toFixed(1)}%`;
  return String(value);
}

/** A table on desktop and a stacked list on phones, from the same rows. */
function ReportTableView({ table, emptyText }: { table: ReportTable; emptyText?: string }) {
  const last = table.totalRow ? table.rows.length - 1 : -1;
  if (table.rows.length === 0) return <Empty>{emptyText ?? 'Nothing to show.'}</Empty>;
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left text-gray-600">
              {table.headers.map((h, i) => (
                <th key={h} scope="col" className={`px-5 py-2.5 font-normal ${table.kinds[i] !== 'text' ? 'text-right' : ''}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, r) => (
              <tr key={r} className={`border-b border-gray-100 last:border-0 ${r === last ? 'font-medium' : ''}`}>
                {row.map((cell, c) => (
                  <td key={c} className={`px-5 py-3 tabular-nums ${table.kinds[c] !== 'text' ? 'text-right' : ''}`}>{cellDisplay(table.kinds[c], cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-gray-200 md:hidden">
        {table.rows.map((row, r) => (
          <li key={r} className={`space-y-2 px-4 py-3 text-sm ${r === last ? 'font-medium' : ''}`}>
            <p className="truncate font-medium text-gray-900">{cellDisplay(table.kinds[0], row[0])}</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              {table.headers.slice(1).map((h, i) => (
                <div key={h} className="flex min-w-0 justify-between gap-2">
                  <dt className="text-gray-600">{h}</dt>
                  <dd className="truncate text-right tabular-nums text-gray-900">{cellDisplay(table.kinds[i + 1], row[i + 1])}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

function BreakdownBody({ rows, total, label, empty, period }: { rows: BreakdownRow[]; total: number; label: string; empty: string; period: string }) {
  // The largest categories get their own slice; the rest are grouped as "Other".
  const slices = useMemo(() => {
    const top = rows.slice(0, MAX_SLICES);
    const rest = rows.slice(MAX_SLICES).reduce((s, r) => s + r.amount, 0);
    const list = top.map((r, i) => ({ name: r.name, amount: r.amount, share: r.share, color: i === 0 ? ACCENT : SLICE_TONES[i - 1] ?? '#9ca3af' }));
    if (rest > 0) list.push({ name: 'Other', amount: rest, share: total ? rest / total : 0, color: '#e5e7eb' });
    return list;
  }, [rows, total]);

  if (rows.length === 0) return <Card><Empty>{empty} in {period}.</Empty></Card>;
  return (
    <Card className="space-y-6">
      <div className="grid items-center gap-8 md:grid-cols-2">
        <Donut slices={slices} total={total} label={label} />
        <ul className="divide-y divide-gray-200 text-sm">
          {slices.map((s) => (
            <li key={s.name} className="flex items-center justify-between gap-3 py-2.5">
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ background: s.color }} />
                <span className="truncate">{s.name}</span>
              </span>
              <span className="flex shrink-0 items-center gap-3 tabular-nums">
                <span className="w-10 text-right text-gray-600">{Math.round(s.share * 100)}%</span>
                <span className="w-28 text-right font-medium">{formatINR(s.amount)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function Donut({ slices, total, label }: { slices: { name: string; share: number; color: string }[]; total: number; label: string }) {
  const R = 56;
  const C = 2 * Math.PI * R;
  return (
    <div className="mx-auto w-full max-w-64">
      <svg viewBox="0 0 160 160" role="img" aria-label={`${label}, ${formatINR(total)}`} className="w-full">
        <g transform="rotate(-90 80 80)">
          {slices.reduce<{ nodes: ReactElement[]; offset: number }>((acc, s, i) => {
            const len = s.share * C;
            acc.nodes.push(
              <circle key={`${s.name}-${i}`} cx="80" cy="80" r={R} fill="none" stroke={s.color} strokeWidth="20" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc.offset} />,
            );
            acc.offset += len;
            return acc;
          }, { nodes: [], offset: 0 }).nodes}
        </g>
        <text x="80" y="74" textAnchor="middle" className="fill-gray-600" style={{ fontSize: 9 }}>{label}</text>
        <text x="80" y="90" textAnchor="middle" className="fill-gray-900" style={{ fontSize: 13, fontWeight: 500 }}>{formatINR(total)}</text>
      </svg>
    </div>
  );
}

const SERIES = [
  { key: 'income', label: 'Income', color: '#059669' },
  { key: 'expense', label: 'Expenses', color: '#4b5563' },
  { key: 'transfer', label: 'Transfers', color: '#d1d5db' },
] as const;

function MonthlyBody({ rows }: { rows: MonthRow[] }) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.income, r.expense, r.transfer]));
  return (
    <Card className="space-y-4">
      <div className="flex items-end gap-3 md:gap-8" style={{ height: 200 }}>
        {rows.map((r) => (
          <div key={r.key} role="img" aria-label={`${r.label}: income ${formatINR(r.income)}, expenses ${formatINR(r.expense)}, transfers ${formatINR(r.transfer)}`} className="flex h-full min-w-0 flex-1 flex-col justify-end">
            <div className="flex h-[85%] items-end justify-center gap-1">
              {SERIES.map((s) => (
                <div key={s.key} className="w-full max-w-7 rounded-t" style={{ height: `${(r[s.key] / max) * 100}%`, background: s.color }} />
              ))}
            </div>
            <p className="mt-2 truncate text-center text-xs text-gray-600">{r.label}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-gray-600">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-sm" style={{ background: s.color }} />{s.label}</span>
        ))}
      </div>
      <ReportTableView
        table={{
          name: 'Months',
          headers: ['Month', 'Income', 'Expenses', 'Transfers', 'Net cash flow'],
          kinds: ['text', 'money', 'money', 'money', 'money'],
          rows: [...rows].reverse().map((r) => [r.label, r.income, r.expense, r.transfer, r.net]),
        }}
      />
    </Card>
  );
}

function shortDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short' })}`;
}

function compact(v: number): string {
  const sign = v < 0 ? '-' : '';
  const a = Math.abs(v);
  if (a >= 100000) return `${sign}₹${(a / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (a >= 1000) return `${sign}₹${(a / 1000).toFixed(0)}k`;
  return `${sign}₹${Math.round(a)}`;
}

function CashFlowBody({ days, empty }: { days: DayRow[]; empty: boolean }) {
  if (empty) return <Empty>No transactions in this month yet.</Empty>;
  return (
    <Card className="space-y-4">
      <CumulativeChart days={days} />
      <ReportTableView
        table={{
          name: 'Daily',
          headers: ['Date', 'Income', 'Expenses', 'Transfers', 'Net cash flow'],
          kinds: ['text', 'money', 'money', 'money', 'money'],
          rows: [...days].reverse().map((d) => [d.label, d.income, d.expense, d.transfer, d.net]),
        }}
      />
    </Card>
  );
}

function CumulativeChart({ days }: { days: DayRow[] }) {
  const W = 600;
  const H = 200;
  const P = { l: 52, r: 12, t: 10, b: 22 };
  const values = [0, ...days.map((d) => d.cumulative)];
  const min = Math.min(...values);
  const max = Math.max(...values) === min ? min + 1 : Math.max(...values);
  const x = (i: number) => P.l + (days.length <= 1 ? 0 : (i / (days.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - (v - min) / (max - min)) * (H - P.t - P.b);
  const line = days.map((d, i) => `${x(i)},${y(d.cumulative)}`).join(' ');
  const zero = y(0);
  const last = days.length - 1;
  const ticks = Array.from(new Set([max, 0, min]));
  const midIndex = Math.floor(last / 2);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Cumulative cash flow, ending at ${formatINR(days[last]?.cumulative ?? 0)}`} className="h-auto w-full">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke={v === 0 ? '#9ca3af' : '#e5e7eb'} strokeDasharray={v === 0 ? undefined : '4 4'} />
          <text x={P.l - 6} y={y(v) + 3} textAnchor="end" className="fill-gray-600" style={{ fontSize: 10 }}>{compact(v)}</text>
        </g>
      ))}
      {days.length > 1 && (
        <>
          <polygon points={`${x(0)},${zero} ${line} ${x(last)},${zero}`} fill="#059669" fillOpacity="0.08" />
          <polyline points={line} fill="none" stroke="#047857" strokeWidth="2" strokeLinejoin="round" />
        </>
      )}
      {[0, midIndex, last].filter((v, i, a) => a.indexOf(v) === i).map((i) => (
        <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'} className="fill-gray-600" style={{ fontSize: 10 }}>{days[i] ? shortDay(days[i].date) : ''}</text>
      ))}
    </svg>
  );
}

function AllocationBars({ groups }: { groups: { label: string; value: number; share: number }[] }) {
  return (
    <ul className="space-y-3">
      {groups.map((g) => (
        <li key={g.label} className="space-y-1">
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate">{g.label}</span>
            <span className="shrink-0 tabular-nums">{Math.round(g.share * 100)}% · {formatINR(g.value)}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
            <div className="h-2 rounded-full bg-gray-900" style={{ width: `${g.share * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
