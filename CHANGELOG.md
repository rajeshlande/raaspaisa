# Changelog

All notable changes to Raas Paisa are documented here. Versions follow CalVer
(`YYYY.MM.DD`, matching `package.json`); history uses Conventional Commits.

## [2026.12.29] - 2026-12-29

### Added
- Spec-driven planning docs: `CONSTITUTION.md`, `specs/001-raaspaisa-pwa/` (spec, plan, tasks).
- Email + password authentication via Supabase Auth, with a profile row created on signup.
- Income & expense transactions (income, expense, transfer) with categories and filters.
- Accounts (bank, wallet, cash, investment, asset) with balances derived from transactions.
- Networth summary, breakdown, and daily snapshots with a trend chart.
- Credit cards: limit, billing and due days, utilisation, next due date, overdue flag, spends and payments.
- Friends & family lending: contacts, loans (lent / borrowed), simple interest, partial repayments, settlement history, overdue view.
- Dashboard with monthly flow, networth, six-month chart, cards due soon, and lending summary.
- Installable PWA (manifest, service worker, icons) and a branded 404.
- Supabase SQL migration with Row Level Security on every table.
- Cloudflare Workers config (`wrangler.toml`, `worker/index.js`) serving the SPA with fallback.
- Drizzle schema (`db/schema.ts`) and `drizzle.config.ts`.
