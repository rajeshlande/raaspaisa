import { useMemo } from 'react';
import { Link } from 'react-router';
import { accountLabel } from '../lib/accounts';
import { useAccountTotals, useAccounts, useContacts, useLoanPayments, useLoans, type Account } from '../hooks/data';
import { loanState } from '../lib/lending';
import { balanceDelta } from '../lib/finance';
import { formatINR } from '../lib/format';
import { Card, Empty, Page, ListSkeleton } from '../components/ui';

interface Line { id: string; label: string; sub: string; amount: number }

export function Networth() {
  const accounts = useAccounts();
  const totals = useAccountTotals();
  const loans = useLoans();
  const payments = useLoanPayments();
  const contacts = useContacts();

  const balanceByAccount = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of totals.data ?? []) {
      for (const id of [r.account_id, r.to_account_id]) {
        if (!id) continue;
        map.set(id, (map.get(id) ?? 0) + balanceDelta(r, id));
      }
    }
    return map;
  }, [totals.data]);

  const { assetLines, liabilityLines, assets, liabilities, net } = useMemo(() => {
    const aLines: Line[] = [];
    const lLines: Line[] = [];
    for (const a of accounts.data ?? []) {
      const balance = Number(a.opening_balance) + (balanceByAccount.get(a.id) ?? 0);
      if (a.kind === 'credit_card') {
        // A card balance below zero is money owed on the card.
        if (balance < 0) lLines.push({ id: a.id, label: accountLabel(a), sub: 'Card balance owed', amount: -balance });
      } else if (balance !== 0) {
        aLines.push({ id: a.id, label: accountLabel(a), sub: kindLabel(a), amount: balance });
      }
    }
    const nameOf = (id: string) => contacts.data?.find((c) => c.id === id)?.name ?? 'Contact';
    for (const l of loans.data ?? []) {
      const st = loanState(l, payments.data ?? []);
      if (st.left <= 0) continue;
      if (l.direction === 'lent') aLines.push({ id: l.id, label: `Owed by ${nameOf(l.contact_id)}`, sub: 'Loan outstanding', amount: st.left });
      else lLines.push({ id: l.id, label: `You owe ${nameOf(l.contact_id)}`, sub: 'Loan outstanding', amount: st.left });
    }
    const assets = aLines.reduce((s, x) => s + x.amount, 0);
    const liabilities = lLines.reduce((s, x) => s + x.amount, 0);
    return {
      assetLines: aLines.sort((x, y) => y.amount - x.amount),
      liabilityLines: lLines.sort((x, y) => y.amount - x.amount),
      assets,
      liabilities,
      net: assets - liabilities,
    };
  }, [accounts.data, balanceByAccount, loans.data, payments.data, contacts.data]);

  const isLoading = accounts.isLoading || totals.isLoading || loans.isLoading || payments.isLoading;
  const hasAnything = (accounts.data?.length ?? 0) > 0 || (loans.data?.length ?? 0) > 0;
  return (
    <Page title="Net worth">
      {isLoading && <ListSkeleton rows={4} label="Loading net worth" />}

      {!isLoading && !hasAnything && (
        <Empty>
          Add accounts on the <Link className="underline" to="/accounts">Accounts</Link> page to see your net worth.
        </Empty>
      )}

      {hasAnything && (
        <>
          <Card>
            <p className="text-sm text-gray-600">Net worth</p>
            <p className={`text-3xl font-medium ${net < 0 ? 'text-red-700' : ''}`}>{formatINR(net)}</p>
            <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-gray-600">Assets</p><p className="font-medium">{formatINR(assets)}</p></div>
              <div><p className="text-gray-600">Liabilities</p><p className="font-medium">{formatINR(liabilities)}</p></div>
            </div>
          </Card>

          <Breakdown title="Assets" lines={assetLines} total={assets} />
          <Breakdown title="Liabilities" lines={liabilityLines} total={liabilities} />
          <p className="text-xs text-gray-600">Assets include account balances (opening balance plus income minus spending) and loans owed to you. Liabilities include credit card balances owed and loans you owe. Trend over time is coming next.</p>
        </>
      )}
    </Page>
  );
}

function Breakdown({ title, lines, total }: { title: string; lines: Line[]; total: number }) {
  return (
    <Card className="space-y-3">
      <div className="flex justify-between"><h2 className="font-medium">{title}</h2><span className="text-sm text-gray-600">{formatINR(total)}</span></div>
      {lines.length === 0 ? <p className="text-sm text-gray-600">Nothing here yet.</p> : (
        <ul className="space-y-3">
          {lines.map((l) => {
            const share = total ? (l.amount / total) * 100 : 0;
            return (
              <li key={`${title}-${l.id}`} className="space-y-1">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="min-w-0"><span className="block truncate font-medium">{l.label}</span><span className="text-gray-600">{l.sub}</span></span>
                  <span className="shrink-0">{formatINR(l.amount)}</span>
                </div>
                <div className="h-2 w-full rounded bg-gray-100" aria-hidden="true"><div className="h-2 rounded bg-gray-900" style={{ width: `${share}%` }} /></div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function kindLabel(a: Account): string {
  const map: Record<Account['kind'], string> = { bank: 'Bank', cash: 'Cash', wallet: 'Wallet / UPI', credit_card: 'Credit card', investment: 'Investment', other: 'Other' };
  return map[a.kind];
}
