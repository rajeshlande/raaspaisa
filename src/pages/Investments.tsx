import { useCountsInTotals } from '../hooks/totalable';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { AccountMini, accountOptions } from '../components/AccountMini';
import { LogoPicker } from '../components/LogoPicker';
import {
  useAccountTotals, useAccounts, useCreateMutation, useDeleteMutation, useInvestments, useTransactionsSince, useUpdateMutation,
  type Investment, type InvestmentKind, type InvestmentStatus, type Account } from '../hooks/data';
import { formatINR } from '../lib/format';
import { refreshPrices, searchInstruments, type InstrumentHit } from '../lib/quotes';
import { todayISO } from '../lib/dates';
import { PREF_KEYS, usePref } from '../hooks/prefs';
import {
  EMERGENCY_MONTHS, GROUP_LABELS, INVESTMENT_KINDS, LIQUID_KINDS, averageMonthlyExpense, balancesById, daysBetween,
  emergencyFund, gainPct, groupOf, isFundKind, kindLabel, liveValueOf, priceIsStale, priceKeyOf, round2, valueOf,
  type EmergencyMonths, type InvestmentGroup,
} from '../lib/investments';
import { Button, Card, Empty, ErrorText, Field, Input, ListSkeleton, Page, Select } from '../components/ui';

export interface InvestmentValues {
  name: string;
  kind: InvestmentKind;
  symbol: string | null;
  scheme_code: string | null;
  account_id: string | null;
  invested: number;
  units: number | null;
  current_value: number | null;
  value_as_of: string | null;
  rate: number | null;
  monthly_amount: number | null;
  started_on: string;
  maturity_on: string | null;
  notes: string | null;
}

const GROUPS: InvestmentGroup[] = ['market', 'fixed', 'government', 'gold', 'other'];

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function Investments() {
  const invs = useInvestments();
  const accounts = useAccounts();
  const totals = useAccountTotals();
  const txs = useTransactionsSince('1970-01-01');
  const countsInTotals = useCountsInTotals();
  const create = useCreateMutation<Record<string, unknown>>('investments', ['investments']);
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<'all' | InvestmentGroup>('all');
  const [showClosed, setShowClosed] = useState(false);
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshNote, setRefreshNote] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);
  const autoTried = useRef(false);
  const today = todayISO();
  const list = useMemo(() => invs.data ?? [], [invs.data]);
  const priced = list.filter((i) => i.status === 'active' && priceKeyOf(i));
  const lastFetch = priced.reduce<string | null>((latest, i) => (i.last_price_at && (!latest || i.last_price_at > latest) ? i.last_price_at : latest), null);

  async function runRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    setRefreshNote(null);
    try {
      const r = await refreshPrices(list);
      if (r.failed.length === 0) {
        setRefreshNote({ tone: 'ok', text: `Prices updated for ${r.updated} holding${r.updated === 1 ? '' : 's'}.` });
      } else {
        const first = r.failed[0];
        setRefreshNote({ tone: 'err', text: `${r.updated} updated. ${r.failed.length} could not be priced, for example ${first.name}: ${first.error}.` });
      }
    } catch (e) {
      setRefreshNote({ tone: 'err', text: e instanceof Error ? e.message : 'Prices could not be updated.' });
    } finally {
      setRefreshing(false);
      qc.invalidateQueries({ queryKey: ['investments'] });
    }
  }

  // Once a day (Indian time): when the page opens and any cached price is from an earlier day.
  useEffect(() => {
    if (autoTried.current || !invs.data) return;
    if (!invs.data.some((i) => priceIsStale(i))) return;
    autoTried.current = true;
    void runRefresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invs.data]);
  const active = list.filter((i) => i.status === 'active');
  const invested = round2(active.reduce((s, i) => s + Number(i.invested), 0));
  const value = round2(active.reduce((s, i) => s + valueOf(i), 0));
  const gain = round2(value - invested);
  const maturing = active.filter((i) => i.maturity_on && daysBetween(today, i.maturity_on) >= 0 && daysBetween(today, i.maturity_on) <= 90).length;
  const counts = (g: 'all' | InvestmentGroup) => active.filter((i) => g === 'all' || groupOf(i.kind) === g).length;
  const shown = list.filter((i) => (showClosed || i.status === 'active') && (group === 'all' || groupOf(i.kind) === group));
  const accountName = (id: string | null) => { const a = (accounts.data ?? []).find((x) => x.id === id); return a ? <AccountMini account={a} /> : null; };

  return (
    <Page
      title="Investments"
      action={
        <Button onClick={() => setOpen((o) => !o)}>
          {open ? <X size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
          {open ? 'Cancel' : 'Add investment'}
        </Button>
      }
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-600">
          Stocks, ETFs and mutual funds use the cached live price when one exists; otherwise the value you enter is used. Prices refresh once a day.
        </p>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-xs text-gray-600">{priced.length === 0 ? 'No live holdings' : lastFetch ? `Prices as of ${new Date(lastFetch).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}` : 'Not yet updated'}</span>
          <Button variant="ghost" className="min-h-11 px-3" onClick={() => void runRefresh()} disabled={refreshing || priced.length === 0} aria-label="Refresh live prices">
            <RefreshCw size={16} aria-hidden="true" className={refreshing ? 'animate-spin' : ''} />{refreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
        </div>
      </div>
      {refreshNote && (
        <p role="status" className={`text-sm ${refreshNote.tone === 'ok' ? 'text-green-700' : 'text-red-800'}`}>{refreshNote.text}</p>
      )}

      <EmergencyFundCard
        accounts={accounts.data ?? []}
        totals={totals.data ?? []}
        txs={(txs.data ?? []).filter((t) => countsInTotals(t.account_id))}
        today={today}
        loading={accounts.isLoading || totals.isLoading || txs.isLoading}
      />

      <div className="grid grid-cols-2 divide-x divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white lg:grid-cols-4 lg:divide-y-0">
        <Stat label="Invested" value={formatINR(invested)} sub={`${active.length} active`} />
        <Stat label="Current value" value={formatINR(value)} sub="Live prices, entered values, or invested if none" />
        <Stat label="Gain or loss" value={`${gain >= 0 ? '+' : '−'}${formatINR(Math.abs(gain))}`} sub={invested > 0 ? `${((gain / invested) * 100).toFixed(1)}% on invested` : 'Nothing invested yet'} tone={gain >= 0 ? 'text-green-700' : 'text-red-700'} />
        <Stat label="Maturing in 90 days" value={String(maturing)} sub="FDs, RDs, bonds and schemes" />
      </div>

      {open && (
        <Card>
          <InvestmentForm accounts={accounts.data ?? []} busy={create.isPending} error={create.error} submitLabel="Save investment"
            onSubmit={(v) => create.mutate({ ...v, status: 'active' }, { onSuccess: () => setOpen(false) })} />
        </Card>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Filter by type" className="flex gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1">
          {(['all', ...GROUPS] as const).map((g) => {
            const selected = group === g;
            return (
              <button key={g} type="button" role="tab" aria-selected={selected} onClick={() => setGroup(g)}
                className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium ${selected ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>
                {g === 'all' ? 'All' : GROUP_LABELS[g]}
                <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-xs tabular-nums text-gray-600">{counts(g)}</span>
              </button>
            );
          })}
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" className="size-4 accent-gray-900" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />
          Show matured and sold
        </label>
      </div>

      {invs.isLoading && <ListSkeleton rows={4} label="Loading investments" />}
      {list.length === 0 && !open && !invs.isLoading && <Empty>No investments yet. Add a stock, fund, FD, PPF, gold or any other holding.</Empty>}
      {list.length > 0 && shown.length === 0 && <Empty>No investments to show in this filter.</Empty>}

      {shown.length > 0 && (
        <Card className="p-0">
          <ul>
            {shown.map((i) => <InvestmentRow key={i.id} inv={i} accounts={accounts.data ?? []} accountName={accountName(i.account_id)} today={today} />)}
          </ul>
        </Card>
      )}
    </Page>
  );
}

function Stat({ label, value, sub, tone = '' }: { label: string; value: string; sub: string; tone?: string }) {
  return (
    <div className="p-4 md:p-5">
      <p className="text-sm text-gray-600">{label}</p>
      <p className={`mt-1 text-xl font-medium tabular-nums md:text-2xl ${tone}`}>{value}</p>
      <p className="mt-1 text-xs text-gray-600">{sub}</p>
    </div>
  );
}

function EmergencyFundCard({ accounts, totals, txs, today, loading }: {
  accounts: Parameters<typeof balancesById>[0];
  totals: Parameters<typeof balancesById>[1];
  txs: Parameters<typeof averageMonthlyExpense>[0];
  today: string;
  loading: boolean;
}) {
  const [monthsPref, setMonthsPref] = usePref(PREF_KEYS.emergencyMonths);
  const parsed = Number(monthsPref);
  const months: EmergencyMonths = parsed === 3 || parsed === 12 ? parsed : 6;
  const balances = useMemo(() => balancesById(accounts, totals), [accounts, totals]);
  const liquidAccounts = accounts.filter((a) => LIQUID_KINDS.includes(a.kind));
  const liquid = liquidAccounts.reduce((s, a) => s + (balances.get(a.id) ?? 0), 0);
  const monthlyExpense = useMemo(() => averageMonthlyExpense(txs, today), [txs, today]);
  const fund = emergencyFund(liquid, monthlyExpense, months);
  const pct = Math.round(fund.progress * 100);

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-medium">Emergency fund</h2>
          <p className="text-sm text-gray-600">Target: {months} months of expenses. Counts bank, cash and wallet balances.</p>
        </div>
        <div role="radiogroup" aria-label="Months of expenses" className="inline-flex gap-1 rounded-lg bg-gray-100 p-1">
          {EMERGENCY_MONTHS.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={months === m} onClick={() => setMonthsPref(String(m))}
              className={`min-h-9 rounded-md px-3 text-sm font-medium ${months === m ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}>
              {m} months
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <ListSkeleton rows={2} label="Loading emergency fund" />
      ) : !fund.hasData ? (
        <p className="text-sm text-gray-600">Add a few months of transactions and the target is worked out for you. Your balance today is {formatINR(fund.liquid)}.</p>
      ) : (
        <>
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <div><p className="text-gray-600">Saved</p><p className="text-lg font-medium tabular-nums">{formatINR(fund.liquid)}</p></div>
            <div><p className="text-gray-600">Target</p><p className="text-lg font-medium tabular-nums">{formatINR(fund.target)}</p></div>
            <div><p className="text-gray-600">Still needed</p><p className="text-lg font-medium tabular-nums">{fund.gap > 0 ? formatINR(fund.gap) : 'Target reached'}</p></div>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-gray-600"><span>{pct}% of target</span><span>Average expenses {formatINR(fund.monthlyExpense)} a month</span></div>
            <div className="h-2 w-full rounded bg-gray-100" role="meter" aria-label="Emergency fund progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <div className={`h-2 rounded ${pct >= 100 ? 'bg-green-700' : 'bg-gray-900'}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        </>
      )}
      <p className="text-xs text-gray-600">Expenses are the average of the last 3 full months, after refunds and cashback. Investments are not counted, because they may be hard to reach quickly.</p>
    </Card>
  );
}

function InvestmentRow({ inv, accounts, accountName, today }: {
  inv: Investment; accounts: Account[]; accountName: ReactNode; today: string;
}) {
  const [panel, setPanel] = useState<null | 'value' | 'edit'>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const update = useUpdateMutation<Record<string, unknown>>('investments', ['investments']);
  const del = useDeleteMutation('investments', ['investments']);
  const pct = gainPct(inv);
  const current = valueOf(inv);
  const maturityDays = inv.maturity_on ? daysBetween(today, inv.maturity_on) : null;

  function setStatus(status: InvestmentStatus) {
    update.mutate({ id: inv.id, values: { status } });
  }

  return (
    <li className="border-t border-gray-200 first:border-t-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 px-4 py-4 sm:px-5">
        <div className="min-w-0">
          <p className="truncate font-medium">{inv.name}{inv.symbol ? <span className="font-normal text-gray-600"> · {inv.symbol}</span> : null}</p>
          <p className="truncate text-sm text-gray-600">
            {kindLabel(inv.kind)}{accountName ? <> · {accountName}</> : null}{inv.rate !== null ? ` · ${Number(inv.rate)}% a year` : ''}
          </p>
          {inv.status === 'active' && maturityDays !== null && (
            <p className={`text-sm ${maturityDays < 0 ? 'font-medium text-red-700' : maturityDays <= 90 ? 'text-amber-800' : 'text-gray-600'}`}>
              {maturityDays < 0 ? `Matured on ${fmtDate(inv.maturity_on!)}` : `Matures ${fmtDate(inv.maturity_on!)} (in ${maturityDays} day${maturityDays === 1 ? '' : 's'})`}
            </p>
          )}
          {inv.status !== 'active' && <p className="text-sm text-gray-600">{inv.status === 'matured' ? 'Matured' : 'Sold'}</p>}
        </div>
        <div className="text-right">
          <p className="font-medium tabular-nums">{formatINR(current)}</p>
          <p className="text-xs text-gray-600 tabular-nums">
            Invested {formatINR(Number(inv.invested))}
            {pct !== null && <span className={pct >= 0 ? ' text-green-700' : ' text-red-700'}> · {pct >= 0 ? '+' : ''}{pct.toFixed(1)}%</span>}
          </p>
          {liveValueOf(inv) !== null && inv.price_date && (
            <p className="text-xs text-gray-600">Live {formatINR(Number(inv.last_price))} a unit, {fmtDate(inv.price_date)}</p>
          )}
          {liveValueOf(inv) === null && priceKeyOf(inv) && inv.status === 'active' && (
            <p className="text-xs text-gray-600">{inv.units ? 'No live price yet' : 'Add units to use the live price'}</p>
          )}
          {inv.value_as_of && liveValueOf(inv) === null && <p className="text-xs text-gray-600">Value as of {fmtDate(inv.value_as_of)}</p>}
        </div>

        <div className="col-span-2 flex flex-wrap gap-2">
          {inv.status === 'active' && <Button variant="ghost" className="min-h-11 px-3" onClick={() => setPanel(panel === 'value' ? null : 'value')}>Update value</Button>}
          <Button variant="ghost" className="min-h-11 px-3" onClick={() => setPanel(panel === 'edit' ? null : 'edit')}>Edit</Button>
          {inv.status === 'active' && <Button variant="ghost" className="min-h-11 px-3" onClick={() => setStatus('matured')}>Mark matured</Button>}
          {inv.status === 'active' && <Button variant="ghost" className="min-h-11 px-3" onClick={() => setStatus('sold')}>Mark sold</Button>}
          {inv.status !== 'active' && <Button variant="ghost" className="min-h-11 px-3" onClick={() => setStatus('active')}>Reopen</Button>}
          {!confirmDelete ? (
            <Button variant="danger" className="min-h-11 px-3" onClick={() => setConfirmDelete(true)} aria-label={`Delete ${inv.name}`}><Trash2 size={16} aria-hidden="true" />Delete</Button>
          ) : (
            <span role="alert" className="flex flex-wrap items-center gap-2 text-sm text-red-800">
              Delete {inv.name}? This cannot be undone.
              <Button variant="danger" className="bg-red-700 text-white hover:bg-red-800" onClick={() => del.mutate(inv.id)} disabled={del.isPending}>Delete</Button>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>Keep</Button>
            </span>
          )}
        </div>
        <div className="col-span-2"><ErrorText error={update.error ?? del.error} /></div>

        {panel === 'value' && (
          <div className="col-span-2">
            <ValueForm inv={inv} onDone={() => setPanel(null)} />
          </div>
        )}
        {panel === 'edit' && (
          <div className="col-span-2 rounded-lg bg-gray-50 p-4">
            <InvestmentForm initial={inv} accounts={accounts} busy={update.isPending} error={update.error} submitLabel="Save changes" onCancel={() => setPanel(null)}
              onSubmit={(v) => update.mutate({ id: inv.id, values: { ...v } }, { onSuccess: () => setPanel(null) })} />
          </div>
        )}
      </div>
    </li>
  );
}

function ValueForm({ inv, onDone }: { inv: Investment; onDone: () => void }) {
  const update = useUpdateMutation<Record<string, unknown>>('investments', ['investments']);
  const [value, setValue] = useState(inv.current_value !== null ? String(Number(inv.current_value)) : '');
  const [asOf, setAsOf] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const n = Number(value);
    if (!(n >= 0) || value === '') return setError('Enter the current value.');
    setError(null);
    update.mutate({ id: inv.id, values: { current_value: round2(n), value_as_of: asOf } }, { onSuccess: onDone });
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-lg bg-gray-50 p-4 sm:grid-cols-3">
      <Field label="Current value (₹)"><Input type="number" step="0.01" min="0" value={value} onChange={(e) => setValue(e.target.value)} required /></Field>
      <Field label="As of"><Input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} required /></Field>
      <div className="flex items-end gap-2">
        <Button type="submit" disabled={update.isPending}>Save value</Button>
        <Button variant="ghost" type="button" onClick={onDone}>Cancel</Button>
      </div>
      <div className="sm:col-span-3"><ErrorText error={error ? new Error(error) : update.error} /></div>
    </form>
  );
}

function InvestmentForm({ initial, accounts, onSubmit, busy, error, submitLabel, onCancel }: {
  initial?: Investment;
  accounts: Account[];
  onSubmit: (v: InvestmentValues) => void;
  busy: boolean;
  error: unknown;
  submitLabel: string;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [kind, setKind] = useState<InvestmentKind>(initial?.kind ?? 'mutual_fund');
  const [symbol, setSymbol] = useState(initial?.symbol ?? '');
  const [schemeCode, setSchemeCode] = useState(initial?.scheme_code ?? '');
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<InstrumentHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchWarning, setSearchWarning] = useState<string | null>(null);

  async function runSearch() {
    const q = query.trim();
    if (q.length < 2 || searching) return;
    setSearching(true); setSearchError(null); setSearchWarning(null);
    try {
      const r = await searchInstruments(q);
      setHits(r.hits);
      setSearchWarning(r.warning);
    } catch (e) {
      setSearchError(e instanceof Error ? e.message : 'Search failed');
      setHits(null);
    } finally {
      setSearching(false);
    }
  }

  /** Fills the form from a search result. The amount, dates and other details you entered stay as they are. */
  function pick(h: InstrumentHit) {
    setName(h.name.slice(0, 80));
    if (h.source === 'listed') {
      setSymbol(h.symbol ?? '');
      setSchemeCode('');
      // A REIT or InvIT you chose stays as it is; otherwise the type follows the result.
      if (kind !== 'reit' && kind !== 'invit') setKind(h.listedKind === 'etf' ? 'etf' : 'stock');
    } else {
      setSchemeCode(h.code ?? '');
      setSymbol('');
      if (!isFundKind(kind)) setKind('mutual_fund');
    }
    setHits(null);
    setQuery('');
    setSearchWarning(null);
  }
  const [accountId, setAccountId] = useState(initial?.account_id ?? '');
  const [invested, setInvested] = useState(initial ? String(Number(initial.invested)) : '');
  const [units, setUnits] = useState(initial?.units !== null && initial?.units !== undefined ? String(Number(initial.units)) : '');
  const [currentValue, setCurrentValue] = useState(initial?.current_value !== null && initial?.current_value !== undefined ? String(Number(initial.current_value)) : '');
  const [valueAsOf, setValueAsOf] = useState(initial?.value_as_of ?? '');
  const [rate, setRate] = useState(initial?.rate !== null && initial?.rate !== undefined ? String(Number(initial.rate)) : '');
  const [monthly, setMonthly] = useState(initial?.monthly_amount !== null && initial?.monthly_amount !== undefined ? String(Number(initial.monthly_amount)) : '');
  const [startedOn, setStartedOn] = useState(initial?.started_on ?? todayISO());
  const [maturityOn, setMaturityOn] = useState(initial?.maturity_on ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [localError, setLocalError] = useState<string | null>(null);

  function opt(s: string): number | null {
    return s.trim() === '' ? null : Number(s);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const inv = Number(invested);
    if (!(inv >= 0) || invested === '') return setLocalError('Enter the amount invested.');
    const cv = opt(currentValue);
    if (cv !== null && !(cv >= 0)) return setLocalError('The current value cannot be negative.');
    const code = schemeCode.trim();
    if (code && !/^[0-9]{1,10}$/.test(code)) return setLocalError('The scheme code is a number of up to 10 digits.');
    const r = opt(rate);
    if (r !== null && (r < 0 || r > 100)) return setLocalError('The rate must be between 0 and 100.');
    const m = opt(monthly);
    if (m !== null && !(m > 0)) return setLocalError('The monthly amount must be more than zero.');
    if (maturityOn && maturityOn < startedOn) return setLocalError('The maturity date is before the start date.');
    setLocalError(null);
    onSubmit({
      name: name.trim(),
      kind,
      symbol: symbol.trim() ? symbol.trim().toUpperCase() : null,
      scheme_code: isFundKind(kind) ? (code || null) : null,
      account_id: accountId || null,
      invested: round2(inv),
      units: opt(units),
      current_value: cv === null ? null : round2(cv),
      value_as_of: cv === null ? null : (valueAsOf || todayISO()),
      rate: r,
      monthly_amount: m === null ? null : round2(m),
      started_on: startedOn,
      maturity_on: maturityOn || null,
      notes: notes.trim() || null,
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder="Nifty 50 index fund, SBI FD, PPF 2026" /></Field>
      <div className="sm:col-span-2 rounded-lg bg-gray-50 p-4">
        <Field label="Search stocks, ETFs and mutual funds">
          <div className="flex gap-2">
            <Input value={query} maxLength={100} placeholder="e.g. Reliance, Nifty BeES, 125497, HDFC Top 100"
              aria-label="Search stocks, ETFs and mutual funds"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void runSearch(); } }} />
            <Button variant="ghost" type="button" className="min-h-11 shrink-0" disabled={searching || query.trim().length < 2} onClick={() => void runSearch()}>
              <Search size={16} aria-hidden="true" />{searching ? 'Searching…' : 'Search'}
            </Button>
          </div>
        </Field>
        {searchError && <p role="alert" className="mt-2 text-sm text-red-800">{searchError}</p>}
        {searchWarning && <p className="mt-2 text-sm text-amber-800">{searchWarning}</p>}
        {hits && (
          <ul aria-label="Search results" className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-gray-200 bg-white">
            {hits.length === 0 && <li className="px-3 py-2 text-sm text-gray-600">No stocks, ETFs or mutual funds found.</li>}
            {hits.map((h) => (
              <li key={`${h.source}:${h.symbol ?? h.code}`} className="border-t border-gray-200 first:border-t-0">
                <button type="button" onClick={() => pick(h)} className="flex w-full min-h-11 flex-col items-start gap-0.5 px-3 py-2 text-left hover:bg-gray-50">
                  <span className="text-sm font-medium">{h.name}</span>
                  <span className="text-xs text-gray-600">{h.detail}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Field label="Type">
        <Select value={kind} onChange={(e) => setKind(e.target.value as InvestmentKind)}>
          {GROUPS.map((g) => (
            <optgroup key={g} label={GROUP_LABELS[g]}>
              {INVESTMENT_KINDS.filter((k) => k.group === g).map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
            </optgroup>
          ))}
        </Select>
      </Field>
      <Field label="Symbol (optional, for stocks and ETFs)"><Input value={symbol} onChange={(e) => setSymbol(e.target.value)} maxLength={20} placeholder="e.g. RELIANCE.NS or NIFTYBEES.NS" /></Field>
      {isFundKind(kind) && (
        <Field label="AMFI scheme code (for the live NAV)">
          <Input inputMode="numeric" value={schemeCode} onChange={(e) => setSchemeCode(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="e.g. 125497" />
        </Field>
      )}
      <Field label="Held in (optional)">
        <LogoPicker label="Held in" value={accountId} placeholder="Not set" onChange={setAccountId} options={[{ id: '', text: 'Not set', content: <span>Not set</span> }, ...accountOptions(accounts)]} />
      </Field>
      <Field label="Amount invested (₹)"><Input type="number" step="0.01" min="0" value={invested} onChange={(e) => setInvested(e.target.value)} required /></Field>
      <Field label="Units (shares, units or grams)"><Input type="number" step="0.0001" min="0" value={units} onChange={(e) => setUnits(e.target.value)} /></Field>
      <Field label="Current value (₹, optional)"><Input type="number" step="0.01" min="0" value={currentValue} onChange={(e) => setCurrentValue(e.target.value)} /></Field>
      <Field label="Value as of"><Input type="date" value={valueAsOf} onChange={(e) => setValueAsOf(e.target.value)} /></Field>
      <Field label="Interest rate % a year (optional)"><Input type="number" step="0.001" min="0" max="100" value={rate} onChange={(e) => setRate(e.target.value)} /></Field>
      <Field label="Monthly amount (₹, for RD or SIP)"><Input type="number" step="0.01" min="0.01" value={monthly} onChange={(e) => setMonthly(e.target.value)} /></Field>
      <Field label="Started on"><Input type="date" value={startedOn} onChange={(e) => setStartedOn(e.target.value)} required /></Field>
      <Field label="Maturity date (optional)"><Input type="date" value={maturityOn} onChange={(e) => setMaturityOn(e.target.value)} /></Field>
      <div className="sm:col-span-2"><Field label="Notes (optional)"><Input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} /></Field></div>
      <div className="flex flex-wrap items-end gap-2 sm:col-span-2">
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : submitLabel}</Button>
        {onCancel && <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>}
      </div>
      <div className="sm:col-span-2"><ErrorText error={localError ? new Error(localError) : error} /></div>
    </form>
  );
}
