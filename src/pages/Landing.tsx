import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { Link } from 'react-router';
import { ArrowRight, BarChart3, Coins, CreditCard, HandCoins, Inbox, PiggyBank, Repeat, Wallet, type LucideIcon } from 'lucide-react';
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

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Wallet, title: 'Every account in one place', body: 'Bank accounts, cash, wallets, credit cards and investments. Balances update as you add entries.' },
  { icon: PiggyBank, title: 'Budgets that warn you early', body: 'Set a monthly, yearly or custom limit per category. See when you are near it before it is spent.' },
  { icon: Inbox, title: 'Paste a bank message', body: 'Copy a bank SMS or email into the app. It reads the amount and date for you to check. Nothing is read from your phone or inbox.' },
  { icon: CreditCard, title: 'Credit cards and bills', body: 'Track what each card owes, its limit and its due date, with the card network shown on every card.' },
  { icon: HandCoins, title: 'Lending and borrowing', body: 'Record money you lent or borrowed, add repayments, settle a loan, and see what is overdue.' },
  { icon: Repeat, title: 'Subscriptions', body: 'Keep a list of recurring bills with GST split out. See renewals coming up in the next 30 days on your dashboard.' },
  { icon: Coins, title: 'Investments and emergency fund', body: 'Note the value of your investments and see how far your emergency fund covers your monthly expenses.' },
  { icon: BarChart3, title: 'Reports you can take with you', body: 'Spending, income, monthly comparison, cash flow, net worth. Export any view as PDF, XLSX or CSV.' },
];

const STEPS = [
  { title: 'Add your accounts', body: 'Name each bank account, wallet, cash pot or card, and enter its opening balance. Takes about a minute.' },
  { title: 'Record what happens', body: 'Add an expense, income or transfer in a few taps, or paste a bank message and check the details it found.' },
  { title: 'Review the month', body: 'Budgets, reports and net worth update as you go, so you can see where the money went and what is left.' },
];

const FAQ = [
  { q: 'Is my money connected to my bank?', a: 'No. Raas Paisa does not link to your bank or read your inbox or phone. You add entries yourself, or paste a message you copied and check what it found.' },
  { q: 'Is my data private?', a: 'Your entries are stored against your account and are visible only to you. Signing out clears the on-device usage data for your account.' },
  { q: 'Which currency does it use?', a: 'Indian rupees (₹), with Indian digit grouping. Amounts are shown in rupees throughout the app.' },
  { q: 'Can I use it on my phone?', a: 'Yes. The app works in a phone browser and can be added to your home screen like an app.' },
  { q: 'Can I take my data out?', a: 'Yes. Every report can be exported as PDF, XLSX or CSV from the Reports page.' },
];

const SAMPLE_STATS_STRIP = [
  { value: '6', label: 'account types, from bank accounts to credit cards' },
  { value: '3', label: 'export formats for every report' },
  { value: '0', label: 'bank links or inbox access needed' },
];

function useSampleReady(delayMs: number): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), delayMs);
    return () => window.clearTimeout(t);
  }, [delayMs]);
  return ready;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const FADE_UP = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } };
const STAGGER = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };
/** Scroll reveal: plays once, when the element is a quarter visible. */
const REVEAL = { initial: 'hidden', whileInView: 'show', viewport: { once: true, amount: 0.25 } } as const;

const CTA_PRIMARY = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-gray-900 px-6 text-base font-medium text-white hover:bg-gray-800';
const CTA_SECONDARY = 'inline-flex min-h-12 items-center justify-center rounded-lg border border-gray-300 px-6 text-base font-medium text-gray-900 hover:bg-gray-50';

export function Landing() {
  const previewReady = useSampleReady(1000);
  return (
    <MotionConfig reducedMotion="user">
    <main className="min-h-dvh bg-white text-gray-900">
      <Header />

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-12 pt-12 sm:px-6 md:pb-16 md:pt-20 lg:grid-cols-2 lg:gap-12">
        <motion.div variants={STAGGER} initial="hidden" animate="show" className="text-center lg:text-left">
          <motion.p variants={FADE_UP} className="mb-4 inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700">Personal finance, kept simple</motion.p>
          <motion.h1 variants={FADE_UP} className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">Know where every rupee goes.</motion.h1>
          <motion.p variants={FADE_UP} className="mx-auto mt-5 max-w-xl text-base text-gray-600 sm:text-lg lg:mx-0">
            Raas Paisa tracks your accounts, budgets, cards and loans in one quiet place. Add an entry in a few taps and see the month at a glance.
          </motion.p>
          <motion.div variants={FADE_UP} className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row lg:justify-start">
            <Link to="/register" className={CTA_PRIMARY}>
              Create account <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/login" className={CTA_SECONDARY}>Sign in</Link>
          </motion.div>
          <motion.p variants={FADE_UP} className="mt-4 text-sm text-gray-600">Your entries stay in your account.</motion.p>
        </motion.div>

        <div className="relative">
          {previewReady ? (
            <motion.div initial={{ opacity: 0, x: 40, scale: 0.97 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.3, ease: EASE }}><DashboardPreview /></motion.div>
          ) : (
            <DashboardSkeleton />
          )}
        </div>
      </section>

      <section aria-label="Product facts" className="border-y border-gray-200">
        <motion.dl {...REVEAL} variants={STAGGER} className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-center sm:grid-cols-3 sm:px-6">
          {SAMPLE_STATS_STRIP.map((item) => (
            <motion.div key={item.label} variants={FADE_UP}>
              <dt className="sr-only">{item.label}</dt>
              <dd className="text-3xl font-semibold tabular-nums">{item.value}</dd>
              <dd className="mt-1 text-sm text-gray-600">{item.label}</dd>
            </motion.div>
          ))}
        </motion.dl>
      </section>

      <section id="how" aria-labelledby="how-heading" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <p className="text-sm font-medium text-gray-600">How it works</p>
        <motion.h2 {...REVEAL} variants={FADE_UP} id="how-heading" className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Three steps to a clear month.</motion.h2>
        <motion.ol {...REVEAL} variants={STAGGER} className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <motion.li key={step.title} variants={FADE_UP} className="rounded-2xl border border-gray-200 p-6">
              <span className="text-sm font-medium tabular-nums text-gray-600">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-gray-600">{step.body}</p>
            </motion.li>
          ))}
        </motion.ol>
      </section>

      <section id="features" aria-labelledby="features-heading" className="border-t border-gray-200 bg-gray-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
          <motion.h2 {...REVEAL} variants={FADE_UP} id="features-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">Everything you need, nothing you do not.</motion.h2>
          <motion.ul {...REVEAL} variants={STAGGER} className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <motion.li key={title} variants={FADE_UP} whileHover={{ y: -4 }} transition={{ duration: 0.2 }} className="rounded-2xl border border-gray-200 bg-white p-6">
                <span className="grid size-10 place-items-center rounded-lg bg-gray-900 text-white"><Icon size={20} aria-hidden="true" /></span>
                <h3 className="mt-5 font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-gray-600">{body}</p>
              </motion.li>
            ))}
          </motion.ul>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-heading" className="mx-auto max-w-3xl px-4 py-16 sm:px-6 md:py-24">
        <motion.h2 {...REVEAL} variants={FADE_UP} id="faq-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">Questions</motion.h2>
        <motion.div {...REVEAL} variants={STAGGER} className="mt-8 divide-y divide-gray-200 border-y border-gray-200">
          {FAQ.map((item) => (
            <motion.div key={item.q} variants={FADE_UP}>
            <details className="group py-4">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-left font-medium">
                {item.q}
                <span aria-hidden="true" className="text-xl text-gray-600 transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm text-gray-600">{item.a}</p>
            </details>
            </motion.div>
          ))}
        </motion.div>
      </section>

      <section aria-labelledby="cta-heading" className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 md:py-24">
        <motion.h2 {...REVEAL} variants={FADE_UP} id="cta-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">Start with your first account.</motion.h2>
        <p className="mx-auto mt-4 max-w-xl text-gray-600">It takes a minute to set up. Add an account, then your first entry.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/register" className={CTA_PRIMARY}>Create account</Link>
          <Link to="/login" className={CTA_SECONDARY}>Sign in</Link>
        </div>
      </section>

      <footer className="border-t border-gray-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-gray-600 sm:flex-row sm:px-6">
          <span className="font-medium text-gray-900">Raas Paisa</span>
          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <a href="#features" className="hover:text-gray-900">Features</a>
            <a href="#faq" className="hover:text-gray-900">Questions</a>
            <Link to="/login" className="hover:text-gray-900">Sign in</Link>
            <Link to="/register" className="hover:text-gray-900">Create account</Link>
          </nav>
          <span className="text-xs">Preview figures are sample data.</span>
        </div>
      </footer>
    </main>
    </MotionConfig>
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
        <nav aria-label="Sections" className="hidden items-center gap-1 md:flex">
          <a href="#how" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900">How it works</a>
          <a href="#features" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900">Features</a>
          <a href="#faq" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900">Questions</a>
        </nav>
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
