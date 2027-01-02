# Database

The database is Supabase (Postgres). Two SQL files set it up. Both are safe to run again.

| File | What it does |
| --- | --- |
| `schema.sql` | Tables, row-level security, triggers, and the `schema_version` table. The single source of truth for the schema. |
| `categories.sql` | The default category set for **new** users: main categories and subcategories. Existing users are not changed. |

## Setup on a new project

1. In the Supabase SQL editor, run the whole of `db/schema.sql`.
2. Then run the whole of `db/categories.sql`.
3. Check the version:

   ```sql
   select version from schema_version order by version;
   ```

   The latest row should match the `Schema version X.Y.Z.` line in the header of `schema.sql`.

Running `schema.sql` again resets the default categories to the short list. Run `categories.sql` again after it.

## Updating an existing project

Run `schema.sql` in the SQL editor when the schema version changes. Check the Settings screen after the run: it compares the app's schema version with the database and shows a warning when they differ.

`categories.sql` does not change existing users' categories. Add new categories on the Configuration page, or run the file again to reset the defaults for new sign-ups.

## Schema versions

The current version is **0.31.0**.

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
| 0.21.0 | Needs, wants and savings: a main expense category can be a Need, a Want or Savings / investment |
| 0.22.0 | Credit card co-brand partner and a wider colour palette |
| 0.23.0 | Shared bank credit limit: cards from the same bank share one limit by default; a card can keep its own |
| 0.24.0 | Annual maintenance charge (AMC) for credit cards |
| 0.25.0 | AMC entered before GST, with a GST percentage (the total is the fee times 1 + GST / 100) |
| 0.26.0 | Free trials for subscriptions: a trial has an end date and may have no price yet |
| 0.27.0 | Needs / Wants / Savings & Investment split: one row per user, each value a percent of income |
| 0.28.0 | Currency per account (INR, USD, EUR, GBP, AED, SGD); amounts are stored as numbers, and the currency changes only how they are shown |
| 0.29.0 | Live prices for investments: scheme code for mutual funds, and a cached price, price date and time of the last fetch on each holding |
| 0.30.0 | Demat and trading accounts: investment accounts take a type (demat or trading), a depository (NSDL or CDSL) and the client ID's last digits |
| 0.31.0 | Broker name for investment accounts (for example Zerodha or Upstox), up to 60 characters |

When you change the schema: bump the header of `schema.sql`, add an `insert into public.schema_version` row at its end, add a row to the table above, and add an entry to `CHANGELOG.md`.

## Live price function

Live prices come from a Supabase Edge Function in `supabase/functions/quotes/`. It needs no API keys. Deploy it once, and again after each change to the function:

```sh
supabase functions deploy quotes
```

It keeps JWT verification on, so only signed-in users can call it. It reads mfapi.in (AMFI NAVs) for mutual funds and the Yahoo Finance chart API for stocks and ETFs. Both sources are public and unofficial, so they can change or stop working without notice. `parse.ts` holds the response parsing and has no Deno imports.
