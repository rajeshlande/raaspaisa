# Changelog

All notable changes to Raas Paisa are documented here. Versions follow CalVer
(`YYYY.MM.DD`, matching `package.json`); history uses Conventional Commits.

## [Unreleased]

### Added
- Dark palette, approved 2026-12-29 (`docs/dark-palette-proposal.md`), applied to the dark theme.
- Appearance options: arrow keys move the selection, with one Tab stop (WAI-ARIA radio pattern).
- "Skip to content" link as the first focus stop in the app shell. The main region is focusable for it (accessibility, WCAG 2.4.1).

### Changed
- Dashboard leads with the networth trend from saved snapshots. This month's spend is a line of text. Income and expenses for this month are one ruled list. Networth moved into the hero, so the list has two rows (a change from the spec). The six-month income and expense chart moved to Reports.
- Transactions list is paged: 50 rows at a time with Load more, and the filters run on the server. The In and Out totals now cover the whole selected month, so they no longer narrow with the type or account filter. Transfers stay out of the totals.
- Redesign signature: all numerals are tabular, so rupee amounts align in columns on every screen (`src/index.css`).
- Theme reverted to Calm Default (DESIGN.md) for light colors. Body text is Inter and headings are Nunito, self-hosted. The Dusk palette and Wix Madefor fonts are removed. The dark palette is provisional and pending approval. See `docs/design-deviations.md`.
- Constitution Principle III restored to Calm Default, with Nunito headings as a product decision.
- Schema 1.3.0 (`db/schema.sql`): RLS policies wrap `auth.uid()` as `(select auth.uid())`, indexes added on `user_id` for accounts, contacts, loans, and loan payments, and on transaction and budget foreign keys. Additive; safe over 1.0.0 to 1.2.0. Run successfully on the owner's Supabase project (2026-12-29).

### Added
- "Hide values" in Settings → Privacy: money amounts across the app show as ₹•••••• (lists, cards, charts, and tooltips). Saved on this device. CSV exports still contain the real numbers.
- Collapsible desktop sidebar: a Collapse button turns the 218 px sidebar into a 64 px icon rail with labels as tooltips and screen-reader text. The choice is remembered in this browser. Mobile is unchanged.
- Schema 1.2.0: monthly budgets per expense category (`budgets`) and one level of
  subcategories (`categories.parent_id`).
- Schema 1.1.0: configurable payment methods (UPI, Google Pay, PhonePe, Paytm,
  BHIM, cash, debit and credit cards, NEFT, IMPS, RTGS, cheque, NACH, and more)
  and a per-user hide list for built-in categories and payment methods.
- Expanded Indian default categories for income and expenses (home, utilities,
  EMIs, insurance, school fees, SIP and investments, taxes, festivals, and more).
- Transactions can record a payment method.
- Settings → Categories and payment methods (`/settings/config`): add and delete
  your own income and expense categories and payment methods; hide built-in ones
  for your own pickers.
- `docs/motion-and-gestures.md`: the Apple Design skill's rules adapted to this app, with DESIGN.md conflicts flagged. Navigation links give immediate press feedback.
- Phone dialogs can be dismissed by dragging their grab handle down. The sheet follows the finger 1:1, uses release velocity to decide, and settles back if the drag is short. Reduced motion is respected.
- Reports page (`/reports`): pick a period (this or last month, calendar year, last 12 months, or a custom range). Shows income, expenses, net, savings rate, a month-by-month table, spending and income by category (subcategories roll up), spending by payment method, and a CSV export.
- Dashboard redesign: spend hero with a six-month line chart, income and expense tiles, an account strip, recent activity, budget progress, and attention cards. Calm Default tokens only.
- Budgets page (`/budgets`): a monthly limit per expense category, with spent, left, and over-budget text. Subcategory spending counts toward its parent.
- Subcategories: add one level under any top-level category (Settings → Categories and payment methods). Transaction pickers show them as "Parent › Child".
- Dialogs with fewer than 3 input fields open full screen instead of as a popup (`Modal` counts the inputs in its content). The More menu is one of these.
- Mobile Add button opens a full-screen Add Transaction page (`/transactions/new`) instead of a sheet.
- Mobile "More" tab listing Accounts, Networth, Credit cards, Lending, and Contacts.

### Changed
- Dialogs trap focus while open and return focus to the element that opened them (WCAG 2.4.3). Escape still closes.
- Reduced motion keeps state feedback as opacity fades and removes movement, instead of switching off all animation.
- Charts read the live theme tokens, so they follow the Dusk palette in light and dark mode.
- Pages load on first visit. The charts library is no longer in the first bundle for pages that don't use it.
- Visual theme: Hallmark "Dusk" colors for light and dark mode, Wix Madefor Display and Text (self-hosted). Replaces the Calm Default colors and the Nunito and Inter fonts. Deviations and contrast checks are in `docs/design-deviations.md`. Hallmark is MIT-licensed.
- Redesign: card corner radius 10 px and desktop sidebar 218 px, per the Figma reference. Deviations from DESIGN.md are listed in `docs/design-deviations.md`.
- Headings (h1 to h3) use Nunito from the Figma reference; body text stays Inter. Recorded in `docs/design-deviations.md`.
- Database schema is now a single versioned, idempotent file: `db/schema.sql`
  (schema version 1.0.0). It replaces `supabase/migrations/0001_init.sql`.
- Removed the Drizzle migration scripts (`db:generate`, `db:push`). Drizzle is
  used for TypeScript types only.
- Added explicit `authenticated` grants so the schema does not depend on
  Supabase default privileges.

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
