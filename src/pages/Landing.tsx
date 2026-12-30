import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight, BarChart3, Inbox, PiggyBank, Wallet } from 'lucide-react';
import { formatINR } from '../lib/format';

// Sample figures only. Nothing on this page reads your data.
const SAMPLE_CASH_FLOW = [0, -4, 6, 2, -3, 4, 9, 5, 12, 18, 15, 22, 19, 27, 31, 28, 36, 41];
const SAMPLE_STATS = [
  { label: 'Total balance', value: 184250, sub: 'Across 3 accounts' },
  { label: 'Net cash flow', value: 83529, sub: '248 transactions', tone: 'text-green-700' },
  { label: 'Income', value: 246579, sub: '32 transactions', tone: 'text-green-700' },
  { label: 'Expenses', value: 111350, sub: '192 transactions' },
];
const SAMPLE_BUDGETS = [
  { name: 'Groceries', spent: 15200, limit: 18000 },
  { name: 'Fuel', spent: 15220, limit: 16000 },
  { name: 'Dining', spent: 4819, limit: 6500 },
];
const SAMPLE_RECENT = [
  { merchant: 'Market Lane', category: 'Groceries', date: '29 Dec', amount: -684.32 },
  { merchant: 'Studio North', category: 'Client payment', date: '29 Dec', amount: 14850 },
  { merchant: 'Waveform', category: 'Subscriptions', date: '28 Dec', amount: -79.99 },
  { merchant: 'Fresh Cart', category: 'Groceries', date: '26 Dec', amount: -472.4 },
];

const FEATURES = [
  { icon: Wallet, title: 'Every account in one place', body: 'Bank accounts, cash and credit cards, with balances that update as you add entries.' },
  { icon: PiggyBank, title: 'Budgets that warn you early', body: 'Set a monthly limit per category. See when you are close to it before it is spent.' },
  { icon: BarChart3, title: 'Clear reports', body: 'Cash flow, spending by category and month-by-month comparisons for any period you choose.' },
  { icon: Inbox, title: 'Paste a bank message', body: 'Copy a bank SMS or email into the app. It reads the amount and date for you to check. Nothing is read from your phone or inbox.' },
];

function useSampleReady(delayMs: number): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), delayMs);
    return () => window.clearTimeout(t);
  }, [delayMs]);
  return ready;
}

export function Landing() {
  const previewReady = useSampleReady(1000);
  return (
    <main className="min-h-dvh bg-white text-gray-900">
      <Header />

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 md:pb-24 md:pt-20 lg:grid-cols-2 lg:gap-12">
        <div className="text-center lg:text-left">
          <p className="mb-4 inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700">Personal finance, kept simple</p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">Know where every rupee goes.</h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-gray-600 sm:text-lg lg:mx-0">
            Raas Paisa tracks your accounts, budgets, cards and loans in one quiet place. Add an entry in a few taps and see the month at a glance.
          </p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row lg:justify-start">
            <Link to="/register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-gray-900 px-6 text-base font-medium text-white hover:bg-gray-800">
              Create account <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/login" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-gray-300 px-6 text-base font-medium text-gray-900 hover:bg-gray-50">
              Sign in
            </Link>
          </div>
        </div>

        <div className="relative">
          {previewReady ? (
            <div className="landing-fade-in"><DashboardPreview /></div>
          ) : (
            <DashboardSkeleton />
          )}
        </div>
      </section>

      <section aria-labelledby="features-heading" className="border-t border-gray-200 bg-gray-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
          <h2 id="features-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">Everything you need, nothing you do not.</h2>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <li key={title} className="rounded-2xl border border-gray-200 bg-white p-6">
                <span className="grid size-10 place-items-center rounded-lg bg-gray-900 text-white"><Icon size={20} aria-hidden="true" /></span>
                <h3 className="mt-5 font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-gray-600">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="cta-heading" className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 md:py-24">
        <h2 id="cta-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">Start with your first account.</h2>
        <p className="mx-auto mt-4 max-w-xl text-gray-600">It takes a minute to set up. Add an account, then your first entry.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/register" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-gray-900 px-6 text-base font-medium text-white hover:bg-gray-800">Create account</Link>
          <Link to="/login" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-gray-300 px-6 text-base font-medium text-gray-900 hover:bg-gray-50">Sign in</Link>
        </div>
      </section>

      <footer className="border-t border-gray-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-gray-600 sm:flex-row sm:px-6">
          <span>Raas Paisa</span>
          <span>Preview figures are sample data.</span>
        </div>
      </footer>
    </main>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <img src="/logo.png" alt="" aria-hidden="true" className="h-8 w-auto dark:invert" />
          Raas Paisa
        </Link>
        <nav aria-label="Account" className="flex items-center gap-1 sm:gap-2">
          <Link to="/login" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-gray-900 hover:bg-gray-100">Sign in</Link>
          <Link to="/register" className="inline-flex min-h-11 items-center rounded-lg bg-gray-900 px-4 text-sm font-medium text-white hover:bg-gray-800">Create account</Link>
        </nav>
      </div>
    </header>
  );
}

/** Dashboard preview with sample data. Layout matches the app's Overview. */
function DashboardPreview() {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-medium">Overview</p>
        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">Sample data</span>
      </div>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200">
        {SAMPLE_STATS.map((s) => (
          <div key={s.label} className="bg-white p-3">
            <p className="text-xs text-gray-600">{s.label}</p>
            <p className={`mt-1 text-base font-medium tabular-nums sm:text-lg ${s.tone ?? ''}`}>{formatINR(s.value)}</p>
            <p className="mt-0.5 text-[11px] text-gray-600">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-xl border border-gray-200 p-3">
        <p className="mb-2 text-xs font-medium text-gray-600">Cash flow, cumulative</p>
        <CashFlowSample />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          <p className="text-xs font-medium text-gray-600">Budgets this month</p>
          {SAMPLE_BUDGETS.map((b) => {
            const share = Math.min(100, (b.spent / b.limit) * 100);
            return (
              <div key={b.name}>
                <div className="mb-1 flex justify-between text-xs"><span>{b.name}</span><span className="tabular-nums text-gray-600">{Math.round(share)}%</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-gray-100"><div className={`h-1.5 rounded-full ${share >= 90 ? 'bg-amber-600' : 'bg-blue-600'}`} style={{ width: `${share}%` }} /></div>
              </div>
            );
          })}
        </div>
        <ul className="divide-y divide-gray-200 text-sm">
          {SAMPLE_RECENT.map((t) => (
            <li key={t.merchant} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="truncate font-medium">{t.merchant}</p>
                <p className="truncate text-xs text-gray-600">{t.date} · {t.category}</p>
              </div>
              <span className={`shrink-0 tabular-nums ${t.amount > 0 ? 'text-green-700' : ''}`}>{t.amount > 0 ? '+' : '−'}{formatINR(Math.abs(t.amount))}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CashFlowSample(): ReactNode {
  const W = 600;
  const H = 120;
  const { line, area } = useMemo(() => {
    const min = Math.min(0, ...SAMPLE_CASH_FLOW);
    const max = Math.max(0, ...SAMPLE_CASH_FLOW);
    const span = max - min || 1;
    const x = (i: number) => (i / (SAMPLE_CASH_FLOW.length - 1)) * W;
    const y = (v: number) => 8 + (1 - (v - min) / span) * (H - 16);
    const pts = SAMPLE_CASH_FLOW.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    return { line: pts, area: `${pts} L${W},${y(0)} L0,${y(0)} Z` };
  }, []);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sample cumulative cash flow chart" className="h-28 w-full sm:h-32">
      <path d={area} className="fill-blue-600/10" />
      <path d={line} fill="none" className="stroke-blue-600" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Skeleton with the same shape as the preview, shown for about a second on first load. */
function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <span className="sr-only">Loading preview…</span>
      <div className="mb-4 flex items-center justify-between">
        <div className="landing-skeleton h-4 w-24 rounded" />
        <div className="landing-skeleton h-6 w-20 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2 bg-white p-3">
            <div className="landing-skeleton h-3 w-16 rounded" />
            <div className="landing-skeleton h-5 w-24 rounded" />
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl border border-gray-200 p-3">
        <div className="landing-skeleton mb-3 h-3 w-32 rounded" />
        <div className="landing-skeleton h-28 w-full rounded-lg sm:h-32" />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="space-y-3">
          {[0, 1, 2].map((i) => <div key={i} className="landing-skeleton h-3 w-full rounded" />)}
        </div>
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => <div key={i} className="landing-skeleton h-8 w-full rounded" />)}
        </div>
      </div>
    </div>
  );
}
