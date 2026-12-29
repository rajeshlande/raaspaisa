# Raas Paisa

[![Raas Paisa logo](public/logo.png "logo.png")](https://github.com/rajeshlande/raaspaisa/blob/arena/0a0f9bfb-raaspaisa/design/logo.png)

A personal finance app for India: accounts, transactions, budgets, credit cards, net worth, lending, and reports. It is an installable web app (PWA) that works on phones and desktops, with data stored in Supabase.

All amounts are in Indian rupees (₹) with Indian digit grouping (en-IN).

## Features

- **Dashboard:** balance, income and spending this month, recent transactions.
- **Transactions:** expense, income, and transfers between accounts. Add with a full-screen form.
- **Accounts:** bank, cash, wallet/UPI, credit card, investment, and other, with live balances.
- **Budgets:** monthly budget per expense category, with spent, remaining, and over-budget status. A main category's spend includes its subcategories.
- **Credit cards:** limit, billing and due days, utilisation, and due or overdue status.
- **Net worth:** assets (accounts and money owed to you) against liabilities (card balances and money you owe).
- **Lending / Borrowing:** contacts, loans you gave or took, repayments, settlements for less than the amount owed, due dates, and an overdue list.
- **Reports:** income and spending over six months, and spending by category for a chosen month.
- **Configuration:** income and expense categories (two levels: main and sub), and payment methods such as UPI and debit card.
- **Settings and profile:** default account, sidebar state, light, dark, or system theme, display name, and password change.

Layout: on desktop, a collapsible sidebar. On a phone, a bottom bar with Home, Transactions, a raised Add button, Settings, and More.

## Stack

- Vite 8, React 19, TypeScript 7 (type checking with `tsc`)
- Tailwind CSS 4
- React Router 8 and TanStack Query 5
- Supabase (Postgres, email and password auth, row-level security) via `@supabase/supabase-js` 2
- PWA via `vite-plugin-pwa`
- Icons: `lucide-react` (ISC)
- Target hosting: Cloudflare (not configured in this repository yet)

## Getting started

Requirements: Node.js 22 or later, and a Supabase project.

```bash
npm install
cp .env.example .env.local     # then fill in your values
npm run dev                    # http://localhost:5173
```

### Environment

`.env.local` holds two values from your Supabase project settings:

| Variable | What it is |
| --- | --- |
| `VITE_SUPABASE_URL` | The project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The publishable (anon) key |

The app refuses to start without them. Never use the service-role key in this app.

### Database

`db/schema.sql` is the single source of truth for the database. Run the whole file in the Supabase SQL editor. It is safe to run again.

After running it, check the version:

```sql
select version from schema_version order by version;
```

The current version is **0.10.0**. Versions are recorded as the schema grew:

| Version | Adds |
| --- | --- |
| 0.1.0 | Accounts, contacts, categories, transactions, row-level security, default categories |
| 0.2.0 | Loans and loan repayments |
| 0.3.0 | Loan due dates |
| 0.4.0 | Settlements, and a guard against over-paying a loan |
| 0.5.0 | Payment methods, with Indian defaults |
| 0.6.0 | Credit card limit, billing day, and due day |
| 0.7.0 | Monthly budgets |
| 0.8.0 | Transfers between accounts |
| 0.9.0 | Two-level categories |
| 0.10.0 | Hardening: no API access to seed functions, no anonymous table access, budget index |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server on port 5173 |
| `npm run typecheck` | Type checks the project |
| `npm run build` | Type checks, then builds the app and the service worker into `dist/` |
| `npm run preview` | Serves the built app on port 4173 |

## Project layout

```
db/schema.sql        Database schema (single source of truth)
src/
  components/        App shell, route guard, shared UI pieces
  hooks/             Auth, data (TanStack Query), preferences, theme
  lib/               Finance rules, lending, card due dates, formatting, Supabase client
  pages/             One file per screen
public/              Icons, favicons, manifest assets, robots.txt
design/              Source images for the app icon and logo
```

## Security

- Every table has row-level security. Each policy allows a signed-in user to read and write only their own rows, and it uses `(select auth.uid())`.
- Anonymous visitors have no table access. Default data is created by database triggers, not by the browser.
- Money is stored as `numeric(14,2)`. Dates are stored as `date` or `timestamptz`.
- Database rules back the app's checks: a transfer needs two different accounts you own, a budget is only on an expense category you own, and a loan can't be overpaid or settled twice.
- `.env.local` and other `.env` files are git-ignored.

## Status and known gaps

- Not deployed. There is no Cloudflare configuration or security-header file in the repository yet.
- No automated tests yet. Checks are the type check and the build, run by hand.
- Browser checks of the signed-in screens have not been run from this repository.
- The production bundle is over 500 kB and triggers a size warning. Code splitting is not done yet.
- Icons are PNG only, generated for this project. Review them before publishing.
- Subcategory names must be unique within each kind, so two subcategories with the same name can't exist.
- Transfers and card payments are the only way to move money between accounts. Income and spending totals exclude transfers.
- The licence has not been chosen yet. The repository has no LICENSE file at the moment.

## Contributing

Work is tracked on the branch `arena/0a0f9bfb-raaspaisa`. Use Conventional Commits for messages.
