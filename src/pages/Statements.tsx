import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Download } from 'lucide-react';
import { useAccounts, useAccountTransactions, useCategories, type Account } from '../hooks/data';
import { accountLabel, accountTypeLabel } from '../lib/accounts';
import { buildStatement, cardCycle, monthRange, unbilledSince, type StatementTx } from '../lib/statement';
import { dueDates } from '../lib/cards';
import { formatDay, todayISO } from '../lib/dates';
import { formatMoney, readDefaultCurrency } from '../lib/currency';
import { csvText, download, pdfBlob } from '../lib/reportFiles';
import type { ReportDoc } from '../lib/reports';
import { Button, Card, Empty, ErrorText, Field, Input, Page, ListSkeleton, Segmented, Select } from '../components/ui';

type PeriodKind = 'month' | 'cycle' | 'range';
type CycleWhich = 'last' | 'current';

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'account';
}

export function Statements() {
  const [params, setParams] = useSearchParams();
  const accounts = useAccounts();
  const categories = useCategories();
  const list = useMemo<Account[]>(() => accounts.data ?? [], [accounts.data]);
  const requested = params.get('account');
  const accountId = list.some((a) => a.id === requested) ? requested! : list[0]?.id ?? null;
  const account = list.find((a) => a.id === accountId) ?? null;
  const isCard = account?.kind === 'credit_card';
  const txs = useAccountTransactions(accountId);

  const today = todayISO();
  const [periodKind, setPeriodKind] = useState<PeriodKind>('month');
  const [month, setMonth] = useState<string>(today.slice(0, 7));
  const [cycle, setCycle] = useState<CycleWhich>('last');
  const [rangeFrom, setRangeFrom] = useState<string>(`${today.slice(0, 7)}-01`);
  const [rangeTo, setRangeTo] = useState<string>(today);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const kindOptions = useMemo(() => {
    const base: { value: PeriodKind; label: string }[] = [
      { value: 'month', label: 'Month' },
      { value: 'range', label: 'Dates' },
    ];
    return isCard ? [{ value: 'cycle' as PeriodKind, label: 'Billing cycle' }, ...base] : base;
  }, [isCard]);
  // A card can only use the cycle view when it has a billing day.
  const period: { from: string; to: string; label: string } | null = (() => {
    if (!account) return null;
    if (periodKind === 'cycle' && isCard) {
      const c = account.billing_day ? cardCycle(account.billing_day, today, cycle) : null;
      return c ? { ...c, label: cycle === 'last' ? 'Last statement' : 'Current cycle so far' } : null;
    }
    if (periodKind === 'range') {
      if (!rangeFrom || !rangeTo || rangeFrom > rangeTo) return null;
      return { from: rangeFrom, to: rangeTo, label: `${formatDay(rangeFrom)} to ${formatDay(rangeTo)}` };
    }
    if (!month) return null;
    const r = monthRange(month);
    return { ...r, label: `${formatDay(r.from)} to ${formatDay(r.to)}` };
  })();

  const categoryName = (id: string | null) => categories.data?.find((c) => c.id === id)?.name ?? null;
  const nameOf = (id: string | null | undefined) => list.find((a) => a.id === id)?.name ?? 'another account';

  const statement = useMemo(() => {
    if (!account || !period || !txs.data) return null;
    // Cards show the amount owed as a positive number, so their balance is flipped.
    const sign: 1 | -1 = account.kind === 'credit_card' ? -1 : 1;
    return buildStatement(
      account,
      txs.data as StatementTx[],
      period.from,
      period.to,
      sign,
      (t, accId) => {
        if (t.kind === 'transfer') {
          return t.account_id === accId ? `Transfer to ${nameOf(t.to_account_id)}` : `Transfer from ${nameOf(t.account_id)}`;
        }
        return t.note || categoryName(t.category_id) || (t.kind === 'income' ? 'Income' : 'Expense');
      },
    );
  }, [account, period?.from, period?.to, txs.data, categories.data, list]);

  // Billed is what the card owed on its last statement date. Unbilled is the card purchases since then.
  const cardBill = useMemo(() => {
    if (!account || account.kind !== 'credit_card' || !account.billing_day || !txs.data) return null;
    const lastStatement = dueDates(account.billing_day, today).lastDue;
    if (!lastStatement) return null;
    const rows = txs.data as StatementTx[];
    const billed = buildStatement(account, rows, '0001-01-01', lastStatement, -1, () => '').closing;
    return { lastStatement, billed, unbilled: unbilledSince(rows, account.id, lastStatement) };
  }, [account, txs.data, today]);

  const currency = account?.currency ?? readDefaultCurrency();
  const defaultCurrency = readDefaultCurrency();
  const money = (v: number) => formatMoney(v, currency);

  function pick(id: string) {
    setParams(id ? { account: id } : {}, { replace: true });
  }

  async function exportAs(kind: 'pdf' | 'csv') {
    if (!account || !statement || !period) return;
    setExporting(true);
    setExportError(null);
    try {
      const base = `statement-${slug(account.name)}-${period.from}-${period.to}`;
      const doc: ReportDoc = {
        title: `${account.name} statement`,
        subtitle: `${period.label} · ${isCard ? 'Amounts owed shown as positive' : 'Bank account balance'}`,
        kpis: [
          { label: isCard ? 'Owed at start' : 'Opening balance', value: statement.opening, kind: 'money' },
          { label: 'Money in', value: statement.moneyIn, kind: 'money' },
          { label: 'Money out', value: statement.moneyOut, kind: 'money' },
          { label: isCard ? 'Owed at end' : 'Closing balance', value: statement.closing, kind: 'money' },
          ...(cardBill
            ? [
                { label: `Billed on ${formatDay(cardBill.lastStatement)}`, value: cardBill.billed, kind: 'money' as const },
                { label: `Unbilled since ${formatDay(cardBill.lastStatement)}`, value: cardBill.unbilled, kind: 'money' as const },
              ]
            : []),
        ],
        tables: [
          {
            name: 'Transactions',
            headers: ['Date', 'Description', 'Money in', 'Money out', 'Balance'],
            kinds: ['text', 'text', 'money', 'money', 'money'],
            rows: [
              ['', 'Opening balance', '', '', statement.opening],
              ...statement.lines.map((l) => [l.date, l.description, l.money_in, l.money_out, l.balance]),
              ['', 'Totals', statement.moneyIn, statement.moneyOut, statement.closing],
            ],
            totalRow: true,
          },
        ],
      };
      if (kind === 'csv') {
        download(new Blob([csvText(doc)], { type: 'text/csv;charset=utf-8' }), `${base}.csv`);
      } else {
        download(await pdfBlob(doc), `${base}.pdf`);
      }
    } catch {
      setExportError('The file could not be created. Try again.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <Page title="Account statement">
      {accounts.isLoading && <ListSkeleton rows={2} label="Loading accounts" />}
      {accounts.data && list.length === 0 && <Empty>Add an account first, on the Accounts page.</Empty>}

      {account && (
        <>
          <Card className="space-y-4">
            <Field label="Account">
              <Select value={account.id} onChange={(e) => pick(e.target.value)}>
                {list.map((a) => (
                  <option key={a.id} value={a.id}>
                    {accountLabel(a)}{a.kind === 'credit_card' ? ' (credit card)' : accountTypeLabel(a.account_type) ? ` (${accountTypeLabel(a.account_type)})` : ''}
                  </option>
                ))}
              </Select>
            </Field>

            <Segmented<PeriodKind> label="Period" options={kindOptions} value={periodKind} onChange={setPeriodKind} />

            {periodKind === 'cycle' && isCard && (
              account.billing_day ? (
                <Segmented<CycleWhich>
                  label="Cycle"
                  options={[{ value: 'last', label: 'Last statement' }, { value: 'current', label: 'Current cycle' }]}
                  value={cycle}
                  onChange={setCycle}
                />
              ) : (
                <p className="text-sm text-gray-900">This card has no billing day. Set one on the Credit cards page, or use Month or Dates.</p>
              )
            )}
            {periodKind === 'month' && (
              <Field label="Month">
                <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
              </Field>
            )}
            {periodKind === 'range' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="From">
                  <Input type="date" value={rangeFrom} onChange={(e) => setRangeFrom(e.target.value)} />
                </Field>
                <Field label="To">
                  <Input type="date" value={rangeTo} onChange={(e) => setRangeTo(e.target.value)} />
                </Field>
              </div>
            )}
            {periodKind === 'range' && rangeFrom && rangeTo && rangeFrom > rangeTo && (
              <p className="text-sm text-red-700">The start date is after the end date.</p>
            )}
          </Card>

          {txs.isLoading && <ListSkeleton rows={3} label="Loading transactions" />}
          <ErrorText error={txs.error} />

          {statement && period && (
            <>
              <p className="text-sm text-gray-600">{period.label}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Card><p className="text-sm text-gray-600">{isCard ? 'Owed at start' : 'Opening'}</p><p className="font-medium tabular-nums">{money(statement.opening)}</p></Card>
                <Card><p className="text-sm text-gray-600">Money in</p><p className="font-medium tabular-nums">{money(statement.moneyIn)}</p></Card>
                <Card><p className="text-sm text-gray-600">Money out</p><p className="font-medium tabular-nums">{money(statement.moneyOut)}</p></Card>
                <Card><p className="text-sm text-gray-600">{isCard ? 'Owed at end' : 'Closing'}</p><p className="font-semibold tabular-nums">{money(statement.closing)}</p></Card>
              </div>

              {cardBill && (
                <div className="grid grid-cols-2 gap-3">
                  <Card><p className="text-sm text-gray-600">Billed on {formatDay(cardBill.lastStatement)}</p><p className="font-medium tabular-nums">{money(cardBill.billed)}</p></Card>
                  <Card><p className="text-sm text-gray-600">Unbilled since {formatDay(cardBill.lastStatement)}</p><p className="font-medium tabular-nums">{money(cardBill.unbilled)}</p></Card>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="ghost" className="min-h-11 px-3" disabled={exporting} onClick={() => exportAs('pdf')}>
                  <Download size={16} aria-hidden="true" />PDF
                </Button>
                <Button variant="ghost" className="min-h-11 px-3" disabled={exporting} onClick={() => exportAs('csv')}>
                  <Download size={16} aria-hidden="true" />CSV
                </Button>
              </div>
              {currency !== defaultCurrency && (
                <p className="text-xs text-gray-600">This account is in {currency}. The PDF and CSV show amounts in your Settings currency, {defaultCurrency}.</p>
              )}
              <ErrorText error={exportError ? new Error(exportError) : null} />

              {statement.lines.length === 0 ? (
                <Empty>No transactions in this period.</Empty>
              ) : (
                <Card className="p-0">
                  <ul className="divide-y divide-gray-200" aria-label="Statement lines">
                    {statement.lines.map((l, i) => (
                      <li key={`${l.date}-${i}`} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 px-4 py-3 text-sm">
                        <p className="min-w-0 break-words font-medium">{l.description}</p>
                        <p className={`text-right tabular-nums ${l.money_in > 0 ? 'text-green-700' : 'text-red-700'}`}>
                          {l.money_in > 0 ? `+${money(l.money_in)}` : `−${money(l.money_out)}`}
                        </p>
                        <p className="text-xs text-gray-600">{formatDay(l.date)}</p>
                        <p className="text-right text-xs tabular-nums text-gray-600">Balance {money(l.balance)}</p>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </>
          )}
        </>
      )}
    </Page>
  );
}
