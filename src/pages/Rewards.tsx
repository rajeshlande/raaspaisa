import { useMemo, useState, type FormEvent } from 'react';
import { useAccounts, useAddPointsEarned, useCategories, useRedeemPoints, useRewardPoints, useTransactions, type Account } from '../hooks/data';
import { accountLabel } from '../lib/accounts';
import { AccountMini, accountOptions } from '../components/AccountMini';
import { LogoPicker } from '../components/LogoPicker';
import { formatINR } from '../lib/format';
import { todayISO } from '../lib/dates';
import { Button, Card, Empty, ErrorText, Field, Input, ListSkeleton, Page, Select } from '../components/ui';

export function Rewards() {
  const accounts = useAccounts();
  const points = useRewardPoints();
  const txs = useTransactions();
  const categories = useCategories();

  // Balance per account: points earned minus points redeemed.
  const balances = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of points.data ?? []) {
      const sign = r.kind === 'earn' ? 1 : -1;
      map.set(r.account_id, (map.get(r.account_id) ?? 0) + sign * r.points);
    }
    return map;
  }, [points.data]);
  const total = [...balances.values()].reduce((s, v) => s + v, 0);
  const accountName = (id: string) => { const a = (accounts.data ?? []).find((x) => x.id === id); return a ? <AccountMini account={a} /> : 'Account'; };

  return (
    <Page title="Rewards">
      <Card className="p-0">
        <div className="grid divide-y divide-gray-200 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <p className="text-sm text-gray-600">Points balance</p>
            <p className="mt-1 text-3xl font-medium tabular-nums">{total.toLocaleString('en-IN')}</p>
            <p className="mt-1 text-xs text-gray-600">Earned minus redeemed, all cards</p>
          </div>
          <ul className="divide-y divide-gray-200">
            {(accounts.data ?? []).filter((a) => (balances.get(a.id) ?? 0) !== 0).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <AccountMini account={a} />
                <span className="tabular-nums font-medium">{(balances.get(a.id) ?? 0).toLocaleString('en-IN')} pts</span>
              </li>
            ))}
            {(accounts.data ?? []).every((a) => (balances.get(a.id) ?? 0) === 0) && (
              <li className="px-5 py-3 text-sm text-gray-600">No points yet. Add points earned below.</li>
            )}
          </ul>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <EarnForm accounts={accounts.data ?? []} />
        <RedeemForm
          accounts={accounts.data ?? []}
          balances={balances}
          purchases={(txs.data ?? []).filter((t) => t.kind === 'expense').slice(0, 100)}
          categoryId={categories.data?.find((c) => c.kind === 'income' && c.name === 'Reward points')?.id ?? null}
          catName={(id) => categories.data?.find((c) => c.id === id)?.name ?? ''}
        />
      </div>

      <section aria-labelledby="ledger-heading" className="space-y-3">
        <h2 id="ledger-heading" className="font-medium">Recent activity</h2>
        {points.isLoading && <ListSkeleton rows={3} label="Loading points" />}
        <ErrorText error={points.error} />
        {points.data?.length === 0 && <Empty>No reward points recorded yet.</Empty>}
        {(points.data?.length ?? 0) > 0 && (
          <Card className="p-0">
            <ul className="divide-y divide-gray-200">
              {points.data?.slice(0, 50).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{r.kind === 'earn' ? 'Points earned' : 'Points redeemed'} · {accountName(r.account_id)}</p>
                    <p className="truncate text-gray-600">{r.occurred_on}{r.note ? ` · ${r.note}` : ''}</p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className={r.kind === 'earn' ? 'font-medium text-green-700' : 'font-medium text-red-700'}>{r.kind === 'earn' ? '+' : '−'}{r.points.toLocaleString('en-IN')} pts</p>
                    {r.rupee_value !== null && <p className="text-xs text-gray-600">worth {formatINR(Number(r.rupee_value))}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>
    </Page>
  );
}

function EarnForm({ accounts }: { accounts: Account[] }) {
  const add = useAddPointsEarned();
  const [accountId, setAccountId] = useState('');
  const [pts, setPts] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = Math.round(Number(pts));
    if (!accountId) return setError('Choose the card or account.');
    if (!Number.isFinite(value) || value <= 0) return setError('Enter the points earned.');
    setError(null);
    add.mutate(
      { account_id: accountId, points: value, occurred_on: date, note: note.trim() || null },
      { onSuccess: () => { setPts(''); setNote(''); } },
    );
  }

  return (
    <Card>
      <form onSubmit={onSubmit} className="grid gap-4">
        <h2 className="font-medium">Add points earned</h2>
        <Field label="Card or account">
          <LogoPicker label="Card or account" value={accountId} placeholder="Choose one" onChange={setAccountId} options={[{ id: '', text: 'Choose one', content: <span>Choose one</span> }, ...accountOptions(accounts)]} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Points"><Input type="number" min="1" step="1" inputMode="numeric" value={pts} onChange={(e) => setPts(e.target.value)} /></Field>
          <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
        <Field label="Note (optional)"><Input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="Statement, card reward" /></Field>
        <ErrorText error={error ? new Error(error) : null} />
        <ErrorText error={add.error} />
        <div><Button type="submit" disabled={add.isPending}>{add.isPending ? 'Saving…' : 'Add points'}</Button></div>
      </form>
    </Card>
  );
}

function RedeemForm({ accounts, balances, purchases, categoryId, catName }: {
  accounts: Account[];
  balances: Map<string, number>;
  purchases: { id: string; occurred_on: string; note: string | null; amount: number; category_id: string | null }[];
  categoryId: string | null;
  catName: (id: string) => string;
}) {
  const redeem = useRedeemPoints();
  const [accountId, setAccountId] = useState('');
  const [pts, setPts] = useState('');
  const [value, setValue] = useState('');
  const [purchaseId, setPurchaseId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);
  const available = accountId ? balances.get(accountId) ?? 0 : 0;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const points = Math.round(Number(pts));
    const rupees = Math.round(Number(value) * 100) / 100;
    if (!accountId) return setError('Choose the card or account.');
    if (!Number.isFinite(points) || points <= 0) return setError('Enter the points redeemed.');
    if (points > available) return setError(`Only ${available.toLocaleString('en-IN')} points are available on this card.`);
    if (!Number.isFinite(rupees) || rupees <= 0) return setError('Enter the rupee value you received.');
    setError(null);
    redeem.mutate(
      {
        account_id: accountId,
        points,
        rupee_value: rupees,
        occurred_on: date,
        note: null,
        refund_of_id: purchaseId || null,
        category_id: categoryId,
      },
      { onSuccess: () => { setPts(''); setValue(''); setPurchaseId(''); } },
    );
  }

  return (
    <Card>
      <form onSubmit={onSubmit} className="grid gap-4">
        <h2 className="font-medium">Redeem points</h2>
        <p className="text-sm text-gray-600">Points turned into a statement credit or a discount. The rupee value is recorded as a credit, so the purchase it reduces shows its net cost.</p>
        <Field label="Card or account">
          <LogoPicker label="Card or account" value={accountId} placeholder="Choose one" onChange={setAccountId} options={[{ id: '', text: 'Choose one', content: <span>Choose one</span> }, ...accounts.map((a) => ({ id: a.id, text: accountLabel(a), content: <span className="flex min-w-0 items-center gap-2"><AccountMini account={a} /><span className="shrink-0 text-gray-600">({(balances.get(a.id) ?? 0).toLocaleString('en-IN')} pts)</span></span> }))]} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Points redeemed"><Input type="number" min="1" step="1" inputMode="numeric" value={pts} onChange={(e) => setPts(e.target.value)} /></Field>
          <Field label="Rupees received (₹)"><Input type="number" min="0.01" step="0.01" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} /></Field>
        </div>
        <Field label="Reduces the cost of a purchase (optional)">
          <Select value={purchaseId} onChange={(e) => setPurchaseId(e.target.value)}>
            <option value="">Not linked, counts as income</option>
            {purchases.map((t) => (
              <option key={t.id} value={t.id}>{`${t.occurred_on} · ${t.note || catName(t.category_id ?? '') || 'Expense'} · ${formatINR(Number(t.amount))}`}</option>
            ))}
          </Select>
        </Field>
        <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <ErrorText error={error ? new Error(error) : null} />
        <ErrorText error={redeem.error} />
        <div><Button type="submit" disabled={redeem.isPending}>{redeem.isPending ? 'Saving…' : 'Redeem points'}</Button></div>
      </form>
    </Card>
  );
}
