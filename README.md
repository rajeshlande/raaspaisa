<p align="center">
  <img src="public/icon-512.png" alt="Raas Paisa logo" width="128" height="128">
</p>

<h1 align="center">Raas Paisa</h1>

Raas Paisa is a personal finance app for India. Track bank accounts, wallets and credit cards, record income and spending, plan budgets and subscriptions, follow loans you gave or took, and see reports and net worth. It is an installable web app (PWA) for phones and desktops. Your data is stored in Supabase, and each user sees only their own rows.

All amounts default to Indian rupees (₹) with Indian digit grouping (en-IN). Other currencies are supported per account.

## Table of contents

- [Features](#features)
- [Getting started](#getting-started)
- [Usage](#usage)
- [Releasing](#releasing)
- [Project layout](#project-layout)
- [Stack](#stack)
- [Security](#security)
- [Third-party assets](#third-party-assets)
- [Status and known gaps](#status-and-known-gaps)
- [Contributing](#contributing)
- [Maintainers and licence](#maintainers-and-licence)

## Features

- **Dashboard:** balance, income and spending this month, and recent transactions.
- **Transactions:** expense, income and transfers between accounts. Add with a full-screen form that can also read a pasted bank message, and save several entries in a row.
- **Inbox:** paste a bank SMS or email. The app reads the amount, date and merchant, then you check it and add it as a transaction.
- **Accounts:** bank, cash, wallet and UPI, credit card, investment and other accounts, with a bank logo, account type, last digits and a currency for each account.
- **Account statements:** for any account, a calendar month, a card's billing cycle, or chosen dates. Shows opening and closing balance, money in and out, and a running balance. For cards, also Billed and Unbilled amounts. Export as PDF or CSV. Linked from Accounts and Credit cards.
- **Credit cards:** limit, billing and due days, Owed, Unbilled and Billed, utilisation, and due or overdue status. Cards from the same bank can share a limit. Supports co-brand partners, annual maintenance charges with GST and spend-based waivers, and a **Pay bill** action that records a transfer into the card.
- **Rewards:** reward points, cashback and refunds. A refund or cashback linked to a purchase reduces the cost of that purchase.
- **Budgets:** monthly, yearly or custom-range budgets per expense category, with spent, remaining and over-budget status. A main category's spend includes its subcategories. Suggests a limit from the last three months, and can split monthly income into needs, wants and savings.
- **Subscriptions:** recurring payments of any kind, with base price and GST, free trials with an end date, and reminders in the app.
- **Investments:** holdings with amount invested and current value. Mutual funds use the live NAV by AMFI scheme code; stocks and ETFs use a Yahoo Finance symbol. Prices are cached and refresh once a day, with a Refresh button. Holdings without a price use the value you enter.
- **Lending / Borrowing:** contacts, loans you gave or took, repayments, settlements for less than the amount owed, due dates and an overdue list.
- **Net worth:** assets (accounts, investments and money owed to you) against liabilities (card balances and money you owe).
- **Reports:** income and spending over six months, and spending by category for a chosen month. Spending can group subcategories into their main category. Export as PDF, XLSX or CSV.
- **Configuration:** income and expense categories (two levels: main and subcategory) and payment methods such as UPI, RuPay, IMPS, Digital Rupee and cash.
- **Settings:** default account, default currency, light, dark or system theme, profile, and password change.

Currency: INR, USD, EUR, GBP, AED and SGD are supported. Each account has its own currency. Totals (for example on the Dashboard and in Net worth) count only accounts in your default currency; other accounts are listed separately with a note.

Layout: on desktop, a collapsible sidebar. On a phone, a bottom bar with Home, Transactions, a raised Add button, Settings and More.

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

The app needs both values to build and to start. Never use the service-role key in this app. `.env` and `.env.local` are git-ignored and must never be committed.

### Database

Set up the database with the two SQL files in `db/`: `schema.sql`, then `categories.sql`. Full steps, the version check and the history of schema versions are in [db/README.md](db/README.md).

## Usage

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server on port 5173 |
| `npm run typecheck` | Type checks the project |
| `npm run build` | Type checks, then builds the app and the service worker into `dist/` |
| `npm run preview` | Serves the built app on port 4173 |
| `npm run deploy` | Builds, deploys to Cloudflare with `wrangler deploy` (needs `wrangler login` or a Cloudflare API token), then checks that the live site serves the new build (`scripts/deploy.mjs`). Set `SMOKE_URL` if the check cannot find the site address. |

The app shows its version on the Settings screen. The version comes from `package.json`, and the schema version from `db/schema.sql`.

## Releasing

Cloudflare Workers Builds deploys the app. Each merge to `main` runs the build and `wrangler deploy` on Cloudflare.

1. Set the new version in `package.json` and cut the changelog: rename `## [Unreleased]` to `## [X.Y.Z] - date` and add a new empty `## [Unreleased]` above it. Each release notes the schema version it needs.
2. Commit and merge to `main`.
3. Check the build in Cloudflare: Workers & Pages → raaspaisa → Deployments.

Set up once in the Cloudflare dashboard: Workers & Pages → raaspaisa → Settings → Builds → Connect to this GitHub repo, with production branch `main`, build command `npm run build`, and deploy command `npx wrangler deploy`. Add the build variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, using the publishable (anon) key only. Run `db/schema.sql` in Supabase before releasing a schema change.

`npm run deploy` still works for a manual deploy from a developer machine.

Release notes are in [CHANGELOG.md](CHANGELOG.md).

## Project layout

```
README.md            This file
CHANGELOG.md         Release notes for app and schema versions
PERF.md              Performance audit log: each change measured, then kept or reverted
db/
  README.md          Database setup, and the history of schema versions
  schema.sql         Database schema (single source of truth)
  categories.sql     Default category set for new users
design/              Source images for the app icon and logo
public/              Icons, favicons, bank logos, manifest assets, robots.txt, security headers
scripts/deploy.mjs   Build, deploy and live-site check
specs/               Feature specifications and plans, one folder per feature
src/
  components/        App shell, route guard, shared UI pieces, card visuals
  hooks/             Auth, data (TanStack Query), preferences, theme, usage
  lib/               Finance rules, statements, lending, card due dates, currency, export files, Supabase client
  pages/             One file per screen
wrangler.jsonc       Cloudflare Workers static assets config
```

## Stack

Versions are the ones pinned in `package-lock.json` at this commit. The Node.js requirement is a minimum.

| Area | Technology | Version | Role |
| --- | --- | --- | --- |
| Runtime | Node.js | 22 or later | Build and tooling |
| Build | Vite | 8.4.6 | Dev server and production build |
| Build | `@vitejs/plugin-react` | 6.4.0 | React support for Vite |
| UI | React | 19.3.1 | Screens and components |
| UI | React DOM | 19.3.1 | Rendering in the browser |
| Language | TypeScript | 7.1.2 | Type checking with `tsc` |
| Styling | Tailwind CSS | 4.3.5 | Utility styles (`@tailwindcss/vite`) |
| Styling | FlyonUI | 2.4.1 | Component styles on top of Tailwind |
| Components | Base UI (`@base-ui/react`) | 1.10.0 | Accessible UI primitives |
| Components | shadcn/ui-style pieces | copied into `src/components/shadcn` | Tables, badges, buttons (MIT) |
| Routing | React Router | 8.5.5 | Screens and navigation |
| Data | TanStack Query | 5.109.0 | Loading and caching data |
| Backend | Supabase JS (`@supabase/supabase-js`) | 2.121.0 | Database, sign-in, row-level security |
| Data | PGlite (`@electric-sql/pglite`) | 0.6.4 | Postgres in the browser, for usage counts on Add Transaction (loaded only on that screen) |
| Animation | motion | 15.0.4 | Transitions; reduced motion is respected |
| Export | jsPDF | 4.2.1 | PDF reports and statements |
| Export | jspdf-autotable | 5.0.9 | Tables in PDFs |
| PWA | vite-plugin-pwa | 2.0.0 | Installable app and update prompt |
| Icons | lucide-react | 1.96.0 | Interface icons (ISC) |
| Icons | simple-icons | 16.42.0 | Brand logos (CC0) |
| Helpers | clsx, tailwind-merge, class-variance-authority | 2.1.1, 3.7.3, 0.7.1 | Class names and component variants |
| Hosting | Wrangler (Cloudflare Workers) | 4.177.0 | Deploys static assets (`wrangler.jsonc`) |

## Security

- Every table has row-level security. Each policy lets a signed-in user read and write only their own rows, and it uses `(select auth.uid())`.
- Anonymous visitors have no table access. Default data is created by database triggers, not by the browser.
- Money is stored as `numeric(14,2)`. Dates are stored as `date` or `timestamptz`.
- Database rules back the app's checks: a transfer needs two different accounts you own, a budget is only on an expense category you own, and a loan can't be overpaid or settled twice.
- Cards store only the last digits (up to 6), never the full card number.
- Security headers are in `public/_headers`.
- `.env` and `.env.local` are git-ignored.

## Third-party assets

- Bank logos in `public/banks/`: see the status note below. Their licence is not yet confirmed.
- Brand icons from `simple-icons` (CC0). Visa and Mastercard logos come from here.
- Icons from `lucide-react` (ISC).
- Components adapted from shadcn/ui (MIT). Their source is in `src/components/shadcn`.
- A credit card visual adapted from a Uiverse.io design by vinodjangid07 (MIT). The attribution comment is at the top of the added code.

## Status and known gaps

- **Bank logos are not cleared for public release.** Their licence has not been confirmed. Resolve this before the app is published.
- **No automated tests yet.** Checks are the type check and the build, run by hand. Browser checks use a mock backend and have not covered every screen with real data.
- **Not yet checked on a phone with real data.** Dark mode contrast was checked on the main screens.
- **Investments:** live prices depend on the `quotes` Edge Function being deployed (see `db/README.md`). Mutual fund NAVs come from mfapi.in (AMFI data). Stock and ETF prices come from Yahoo Finance's unofficial chart API, which may change without notice. Prices are not checked against an exchange feed, and the function is tested only with sample responses.
- **Bundle size:** the main bundle is over 500 kB and the build warns about it. Code splitting is partly done and needs more work.
- **Performance:** final Lighthouse numbers need a deployed build. Sandbox numbers are in `PERF.md`.
- **Default categories** (`db/categories.sql`) apply only to new sign-ups. Existing users add new categories themselves.
- **Security headers** in `public/_headers` should be checked after the first deploy, because a Content Security Policy can block features that were not tested.
- **Icons** are PNG only, generated for this project. Review them before publishing.
- **Subcategory names** must be unique within each kind.
- **Transfers and card payments** are the only way to move money between accounts. Income and spending totals exclude transfers, so a card bill paid from a bank account is not counted twice.
- **Licence** has not been chosen yet, and the repository has no LICENSE file.

## Contributing

- Work on a branch for each change, and open a pull request into `main`.
- Each change adds one line under `## [Unreleased]` in `CHANGELOG.md`.
- Run `npm run typecheck` and `npm run build`, and check that both pass, before committing and pushing.
- A schema change needs the steps in [db/README.md](db/README.md): bump the header of `db/schema.sql`, add the `schema_version` row, add a row to the version table, and add a changelog entry.
- Never commit `.env` files or keys.
- Write commit messages that say what changed.

## Maintainers and licence

- Maintainer: [rajeshlande](https://github.com/rajeshlande).
- Issues and questions: open an issue on the GitHub repository.
- Licence: not yet chosen (see Status and known gaps).
