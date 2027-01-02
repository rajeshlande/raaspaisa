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
- PGlite (Postgres in the browser) for on-device usage counts on Add Transaction; loaded only when that screen opens
- PWA via `vite-plugin-pwa`
- Icons: `lucide-react` (ISC)
- Hosting: Cloudflare Workers with static assets (`wrangler.jsonc`)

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

`db/categories.sql` is the default category set for new users (main categories and subcategories). On a fresh project, run it after `db/schema.sql`. It is safe to run again. Running `db/schema.sql` again resets the defaults to the short list, so run `db/categories.sql` after it.

After running it, check the version:

```sql
select version from schema_version order by version;
```

The current version is **0.20.0**. Versions are recorded as the schema grew:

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
| 0.11.0 | Versioning: `schema_version` readable by signed-in users only (row-level security) |
| 0.12.0 | Ownership checks: transactions, loans, and loan payments can only reference records the same user owns |
| 0.13.0 | Pasted bank messages: a `pending_messages` table, owner-only, linked only to the same user's transactions |
| 0.14.0 | Refunds, cashback and bonuses: income linked to a purchase reduces its cost; new income categories for India; reward points ledger |
| 0.15.0 | Bank and card network on accounts, for the logo tile on the Accounts screen |
| 0.16.0 | Subscriptions and recurring payments: base price and GST, billing cycle, renewals linked to expense transactions |
| 0.17.0 | Investment tracker: stocks, ETFs, REITs, InvITs, mutual funds, SIPs, bonds, FDs, RDs, gold, government schemes (manual values) |
| 0.18.0 | Account type (savings, current, salary, NRE, NRO) and last digits (up to 6) on bank and card accounts |
| 0.19.0 | Budgets for a year or a custom range, with a start and end date on every budget (monthly budgets are backfilled) |
| 0.20.0 | Credit cards: last statement amount and date (the bill), and a card colour |

## Versioning

- **App version:** `version` in `package.json`. The Settings screen shows it.
- **Schema version:** the `Schema version X.Y.Z.` line in the header of `db/schema.sql`. The build reads it, so the schema file is the only place to change it. The Settings screen compares it with the database and shows a warning when they differ, for example after you change the schema and have not run it yet.
- **Category set version:** the `Category set version X.Y.Z.` line in the header of `db/categories.sql`. It is also stored as the comment on the `seed_default_categories` function in the database.
- **Changes:** see [CHANGELOG.md](CHANGELOG.md). Each release notes the schema version it needs.

When you change the schema: bump the header and add an `insert into public.schema_version` row at the end of `db/schema.sql`, then add a row to the table above and an entry to the changelog.

## Releasing

Cloudflare Workers Builds deploys the app. Each merge to `main` runs the build and `wrangler deploy` on Cloudflare.

1. Set the new version in `package.json` and cut the changelog: rename `## [Unreleased]` to `## [X.Y.Z] - date` and add a new empty `## [Unreleased]` above it.
2. Commit and merge to `main`.
3. Check the build in Cloudflare: Workers & Pages → raaspaisa → Deployments.

Set up once in the Cloudflare dashboard: Workers & Pages → raaspaisa → Settings → Builds → Connect to this GitHub repo, with production branch `main`, build command `npm run build`, and deploy command `npx wrangler deploy`. Add the build variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, using the publishable (anon) key only. Run `db/schema.sql` in Supabase before releasing a schema change.

`npm run deploy` still works for a manual deploy from a developer machine.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server on port 5173 |
| `npm run typecheck` | Type checks the project |
| `npm run build` | Type checks, then builds the app and the service worker into `dist/` |
| `npm run preview` | Serves the built app on port 4173 |
| `npm run deploy` | Builds, deploys to Cloudflare with `wrangler deploy` (needs `wrangler login` or a Cloudflare API token), then checks that the live site serves the new build (`scripts/deploy.mjs`). Set `SMOKE_URL` if the check cannot find the site address. |

## Project layout

```
CHANGELOG.md        Release notes for app and schema versions
db/schema.sql        Database schema (single source of truth)
db/categories.sql    Default category set for new users (run after schema.sql)
wrangler.jsonc       Cloudflare Workers static assets config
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

- Security headers are in `public/_headers`. Check them after the first deploy, because the Content Security Policy can block features that were not tested.
- No automated tests yet. Checks are the type check and the build, run by hand.
- Browser checks of the signed-in screens have not been run from this repository.
- The production bundle is over 500 kB and triggers a size warning. Code splitting is not done yet.
- Icons are PNG only, generated for this project. Review them before publishing.
- Subcategory names must be unique within each kind, so two subcategories with the same name can't exist.
- Transfers and card payments are the only way to move money between accounts. Income and spending totals exclude transfers.
- The licence has not been chosen yet. The repository has no LICENSE file at the moment.

## Contributing

Work is tracked on the branch `arena/0a0f9bfb-raaspaisa`. Use Conventional Commits for messages.
