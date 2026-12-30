import { Link } from 'react-router';

const FEATURES = [
  { title: 'Every account in one place', body: 'Bank accounts, cash and credit cards, with a balance that updates as you add entries.' },
  { title: 'Know where money goes', body: 'Categories with subcategories, monthly budgets, and reports for any period you choose.' },
  { title: 'Track money you lend', body: 'Keep contacts, due dates and an overdue view for loans, with settlements as they are repaid.' },
  { title: 'Transfers that stay honest', body: 'Moving money between accounts does not count as income or spending.' },
];

export function Landing() {
  return (
    <main className="min-h-dvh bg-white text-gray-900">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
        <span className="flex items-center gap-2 font-medium">
          <img src="/logo.png" alt="" aria-hidden="true" className="h-8 w-auto dark:invert" />
          Raas Paisa
        </span>
        <nav aria-label="Account" className="flex items-center gap-2">
          <Link to="/login" className="inline-flex min-h-11 items-center px-3 text-sm font-medium text-gray-900 hover:underline">Sign in</Link>
          <Link to="/register" className="inline-flex min-h-11 items-center rounded-lg bg-gray-900 px-4 text-sm font-medium text-white hover:bg-gray-800">Create account</Link>
        </nav>
      </header>

      <section className="mx-auto max-w-3xl px-4 pb-12 pt-12 text-center md:pt-20">
        <h1 className="text-4xl font-medium tracking-tight md:text-5xl">Track every rupee, without the clutter.</h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-gray-600">
          Raas Paisa is a simple expense tracker for your accounts, budgets, cards and loans. Add an entry in a few taps.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/register" className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-gray-900 px-6 text-sm font-medium text-white hover:bg-gray-800 sm:w-auto">Create account</Link>
          <Link to="/login" className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-gray-300 px-6 text-sm font-medium text-gray-900 hover:bg-gray-50 sm:w-auto">Sign in</Link>
        </div>
      </section>

      <section aria-labelledby="features-heading" className="border-t border-gray-200 bg-gray-50">
        <div className="mx-auto max-w-5xl px-4 py-12">
          <h2 id="features-heading" className="text-sm font-medium text-gray-600">What you can do</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f.title} className="rounded-xl border border-gray-200 bg-white p-5">
                <h3 className="font-medium">{f.title}</h3>
                <p className="mt-1 text-sm text-gray-600">{f.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="mx-auto max-w-5xl px-4 py-8 text-xs text-gray-600">
        Your data is stored in your own account. Sign in to start.
      </footer>
    </main>
  );
}
