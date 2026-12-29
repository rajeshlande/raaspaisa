# Feature Specification: Raas Paisa — Indian Personal Finance PWA

**Feature Branch**: `001-raaspaisa-pwa`

**Created**: 2026-12-29

**Status**: Draft

**Input**: User description: "Build an Indian Income/Expense, Networth, Credit
card tracking, and Friends/Family Lending & Borrowing PWA backed by Supabase,
deployable on Cloudflare Workers, using TypeScript, Tailwind, Vite, Drizzle ORM,
React Router v7, and TanStack Query."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Authenticate & land on a personal dashboard (Priority: P1)

A new user signs up with email + password (Supabase Auth), lands on a dashboard
showing this month's income, expense, net cash flow, current networth, and
counts of active loans and cards due soon.

**Why this priority**: Auth + a trustworthy home screen is the entry point for
every other module; nothing else is usable without it.

**Independent Test**: After signup, the dashboard renders real numbers from the
user's own data and zero from any other user (RLS enforced).

**Acceptance Scenarios**:

1. **Given** a visitor, **When** they sign up with a valid email/password,
   **Then** a profile row is created and they are taken to the dashboard.
2. **Given** a logged-in user, **When** they open the app, **Then** they see
   income/expense/flow/networth cards computed from their transactions.
3. **Given** no user, **When** they visit a protected route, **Then** they are
   redirected to `/login`.

---

### User Story 2 - Track income & expenses (Priority: P1)

A user records income and expense transactions against accounts and categories,
views a filterable list, and sees monthly totals.

**Why this priority**: Income/expense is the core ledger; networth, cards, and
lending all derive from or relate to transactions.

**Independent Test**: Add an expense of ₹500 on a bank account → it appears in
the list, the account balance updates, and the dashboard expense total rises.

**Acceptance Scenarios**:

1. **Given** the transactions page, **When** the user adds an expense with
   account + category + date + amount, **Then** it is persisted and balances
   recompute.
2. **Given** many transactions, **When** the user filters by account/category/
   month, **Then** the list and totals reflect the filter.
3. **Given** a transfer between two accounts, **When** saved, **Then** both
   account balances move and the row is marked a transfer.

---

### User Story 3 - Networth tracking (Priority: P2)

A user maintains asset and liability accounts (bank, wallet, cash, investment,
asset, loan, liability, credit card) and watches networth over time via
snapshots and a trend chart.

**Why this priority**: Networth is the headline metric for a personal-finance
product and directly motivates the accounts model.

**Independent Test**: Create an asset (₹1,00,000) and a loan (₹20,000) →
networth shows ₹80,000 and the trend chart plots it.

**Acceptance Scenarios**:

1. **Given** accounts of asset and liability types, **When** the user opens
   Networth, **Then** assets, liabilities, and networth are summed correctly.
2. **Given** a recurring open, **When** a snapshot is captured, **Then** it is
   stored and rendered as a trend line.

---

### User Story 4 - Credit card tracking (Priority: P2)

A user adds credit cards with limit, billing day, and due day, records card
spends, and sees utilization, available credit, and the next due date with
overdue highlighting.

**Why this priority**: Indian credit-card billing cycles are a common pain
point; this differentiates the app from generic trackers.

**Independent Test**: Add a card (limit ₹1,00,000) and spend ₹30,000 →
utilization 30%, available ₹70,000, and due date shown from billing/due days.

**Acceptance Scenarios**:

1. **Given** a credit card, **When** the user records spends and payments,
   **Then** the balance, utilization, and available credit update.
2. **Given** a due date in the past with an unpaid balance, **When** the user
   views cards, **Then** the card is flagged overdue with a text label (not
   color alone).

---

### User Story 5 - Friends & family lending & borrowing with settlements (Priority: P2)

A user records money lent to or borrowed from contacts, logs partial
repayments, and sees outstanding balances, overdue loans, and settlement
history.

**Why this priority**: The relational ledger is the product's signature feature
and was explicitly requested with settlement/partial-repayment/overdue
behavior.

**Independent Test**: Lend ₹5,000 to a contact, record a ₹2,000 repayment →
outstanding shows ₹3,000 and the repayment appears in settlement history.

**Acceptance Scenarios**:

1. **Given** a loan (lent), **When** the user logs a partial repayment,
   **Then** outstanding decreases and the settlement is listed with date.
2. **Given** a loan past its due date and not settled, **When** the user views
   it, **Then** it is marked Overdue with a textual status.
3. **Given** a fully repaid loan, **When** marked settled, **Then** it leaves
   the active outstanding total.

---

### Edge Cases

- What happens when a user deletes the last category of a type? Default system
  categories are protected from deletion.
- How does the system handle a credit-card balance that goes negative (over-
  payment)? It is shown as a credit balance, not an error.
- What if a loan has no due date? Overdue logic treats it as not overdue; the
  UI shows "No due date".
- How are per-user rows isolated? Supabase RLS on every table
  (`auth.uid() = user_id`); cross-user reads return nothing.
- What if Supabase env vars are missing in dev? The app shows a clear config
  error screen, not a blank crash.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST let users sign up and log in with email + password
  via Supabase Auth.
- **FR-002**: System MUST create a `profiles` row for each new user (trigger).
- **FR-003**: Users MUST be able to create, edit, and delete transactions
  (income/expense/transfer) linked to an account and category.
- **FR-004**: System MUST maintain account balances derived from transactions.
- **FR-005**: Users MUST be able to manage accounts across asset/liability
  types (bank, wallet, cash, credit_card, investment, asset, loan, liability).
- **FR-006**: System MUST compute networth = total assets − total liabilities.
- **FR-007**: System MUST capture and chart networth snapshots over time.
- **FR-008**: Users MUST be able to track credit cards (limit, billing/due
  cycle) with utilization and due-date views.
- **FR-009**: Users MUST be able to record lent/borrowed loans with contacts.
- **FR-010**: System MUST support partial repayments and compute outstanding
  balances and overdue status.
- **FR-011**: App MUST be an installable PWA with offline shell and a
  responsive mobile-first layout.
- **FR-012**: All data MUST be isolated per user via RLS.
- **FR-013**: App MUST format currency as INR (₹, Indian digit grouping).

### Key Entities

- **Profile**: user identity extension (`id` = auth user, default currency).
- **Account**: a money holder; type drives whether it is an asset or liability;
  credit cards carry `credit_limit`, `billing_day`, `due_day`.
- **Category**: income/expense classification (user + protected system defaults).
- **Transaction**: a dated money movement tied to an account (and optional
  related account for transfers) and a category.
- **Contact**: a person the user lends to or borrows from.
- **Loan**: a lent/borrowed agreement with principal, optional simple interest,
  start/due dates, status.
- **LoanRepayment**: a partial or full repayment against a loan.
- **NetworthSnapshot**: a point-in-time assets/liabilities/networth record.

## Success Criteria *(mandatory)*

- **SC-001**: A new user can sign up and record their first transaction in
  under 3 minutes.
- **SC-002**: Dashboard income/expense/networth numbers match the sum of the
  underlying transactions (verified manually on first run).
- **SC-003**: 100% of rows returned by any query belong to the authenticated
  user (RLS).
- **SC-004**: App installs as a PWA and loads its shell offline.
- **SC-005**: Build passes `tsc --noEmit` and `vite build` with zero errors.

## Assumptions

- User has or will create a Supabase project; we provide the SQL migration and
  env wiring (no secrets committed).
- Single-user scope: lending tracks contacts by name, not by inviting other app
  accounts (per chosen "settlements" scope).
- Email/password auth only in v1; magic-link/OTP is a future extension.
- Deploys to Cloudflare Workers serving the static SPA; no server runtime in v1
  (framework-mode SSR is a documented future enhancement).
- INR is the default currency; multi-currency is out of scope for v1.
