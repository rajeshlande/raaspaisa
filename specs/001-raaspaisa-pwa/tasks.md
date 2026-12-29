# Tasks: Raas Paisa — Indian Personal Finance PWA

**Input**: [Design documents](./)

**Prerequisites**: plan.md (required), spec.md (required)

**Organization**: Tasks are grouped by user story so each can be implemented and
tested independently. Format: `[ID] [P?] [Story] Description`.

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Create project structure per implementation plan (dirs, meta files)
- [x] T002 Write `package.json` with pinned deps + scripts (dev/build/preview/
      lint/db:generate)
- [x] T003 [P] Add `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`
- [x] T004 [P] Add `src/index.css` @theme block (Calm Default tokens), `postcss.config.js`,
      `src/index.css`
- [x] T005 [P] Add `index.html`, `public/manifest.webmanifest`, `public/robots.txt`,
      `public/favicon.svg`, `public/icon-192.svg`, `public/icon-512.svg`
- [x] T006 [P] Add `wrangler.toml` + `worker/index.js` (SPA fallback to dist/)
- [x] T007 [P] Add `.env.example`, `.gitignore`, `README.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T008 [P] `db/schema.ts` — Drizzle schema for all entities
- [x] T009 [P] `db/schema.sql` (now the single source; formerly 0001_init.sql) — tables + RLS + signup
      trigger + loan/card views; `db/drizzle.config.ts`
- [x] T010 [P] `src/lib/supabase.ts` — env-driven browser client + config error
- [x] T011 [P] `src/lib/queryClient.ts`, `src/lib/utils.ts` (cn), `src/lib/currency.ts`
      (INR), `src/lib/date.ts`, `src/lib/types.ts`
- [x] T012 [P] `src/components/ui/*` — button, card, input, select, dialog, sheet,
      table, badge, tabs, toast (+provider), skeleton, empty-state, stat-card, nav
- [x] T013 [P] `src/hooks/auth.tsx` — AuthProvider, useAuth, RequireAuth,
      profile bootstrap + default categories seed
- [x] T014 [P] `src/components/layout/*` — app-shell, sidebar, bottom-nav,
      page-header
- [x] T015 `src/App.tsx` — router (lazy routes) + protected layout; `src/main.tsx`
      providers

**Checkpoint**: Foundation ready — user stories can now be built and tested.

---

## Phase 3: User Story 1 — Auth + Dashboard (Priority: P1) 🎯 MVP

- [x] T016 [US1] `src/pages/auth/login.tsx` + `src/pages/auth/register.tsx`
- [x] T017 [US1] `src/pages/dashboard.tsx` — income/expense/flow/networth/loans/
      cards-due stat cards + charts
- [x] T018 [US1] `src/hooks/useNetworth.ts` — snapshot capture + trend query

**Checkpoint**: A user can sign up and see a real dashboard.

---

## Phase 4: User Story 2 — Income & Expense (Priority: P1)

- [x] T019 [US2] `src/hooks/useCategories.ts` — list/create/update/delete (+system)
- [x] T020 [US2] `src/hooks/useAccounts.ts` — CRUD + balance recompute
- [x] T021 [US2] `src/hooks/useTransactions.ts` — CRUD, filters, transfer handling
- [x] T022 [US2] `src/pages/transactions.tsx` — list w/ filters + add/edit modal
- [x] T023 [US2] `src/pages/accounts.tsx` — account CRUD + balances

**Checkpoint**: Income/expense + accounts functional and reflected in dashboard.

---

## Phase 5: User Story 3 — Networth (Priority: P2)

- [x] T024 [US3] `src/pages/networth.tsx` — assets/liabilities breakdown +
      trend chart + snapshot capture

**Checkpoint**: Networth computed and charted.

---

## Phase 6: User Story 4 — Credit Cards (Priority: P2)

- [x] T025 [US4] `src/hooks/useCreditCards.ts` — card CRUD + utilization + due
- [x] T026 [US4] `src/pages/credit-cards.tsx` — cards grid, utilization, due,
      recent spends

**Checkpoint**: Credit-card tracking with utilization and overdue flags.

---

## Phase 7: User Story 5 — Lending & Borrowing (Priority: P2)

- [x] T027 [US5] `src/hooks/useContacts.ts` — contact CRUD
- [x] T028 [US5] `src/hooks/useLoans.ts` — loan CRUD + repayments + outstanding
- [x] T029 [US5] `src/pages/contacts.tsx` — contact list + add/edit
- [x] T030 [US5] `src/pages/lending.tsx` — loans (lent/borrowed), repayment
      sheet, overdue view, settlement history

**Checkpoint**: Lending/borrowing with settlements and overdue reporting.

---

## Phase 8: Cross-Cutting & Polish

- [x] T031 [P] `src/pages/settings.tsx` — profile (name, default currency),
      sign out, data note
- [x] T032 [P] `src/pages/not-found.tsx` — branded 404 in app shell
- [x] T033 [P] Verify `prefers-reduced-motion`, focus states, INR formatting,
      empty states, skeletons across pages
- [x] T034 Run `npm install`, `npm run lint` (tsc --noEmit), `npm run build`;
      fix all errors
- [x] T035 Write `CHANGELOG.md`; finalize `README.md` run/deploy steps

---

## Dependencies & Execution Order

- **Setup (T001–T007)**: no dependencies — can start immediately.
- **Foundational (T008–T015)**: depends on setup; **blocks all user stories**.
- **User Stories (T016+)**: depend on foundational; independent of each other,
  can proceed in priority order (US1 → US5).
- **Polish (T031–T035)**: depends on all stories.

## Implementation Strategy

MVP first: complete Setup → Foundational → US1 (auth + dashboard) to get a
running, authenticated app, then layer US2–US5, then polish and verify the
build.

## Implementation notes (converge)

Recorded deviations from the original task list, made during implementation:

- **T012** The UI primitives live in one file (`src/components/ui/index.tsx`), not one file each. No toast provider was built; feedback is inline `role="alert"` / `role="status"` text.
- **T013–T015** `auth.tsx` is in `src/hooks/`. Default categories are seeded by SQL as shared system rows (`user_id` null), so no per-user seeding runs at signup.
- **T018–T028** Per-module hooks are consolidated into `src/hooks/data.ts`.
- **T025–T026** Card status is derived in `src/lib/finance.ts` (`cardStatus`). Its overdue rule is a v1 simplification, documented there.
- **T033** Verified by build and code review only. Visual and PWA install checks against a running app are still open.
- **T034** `npm run build` passes (typecheck plus `vite build`). The main chunk is over 500 kB, mostly recharts; route-level code splitting is a follow-up.
