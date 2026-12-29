# Tasks: Security hardening from the audit

**Input**: [plan.md](plan.md), [spec.md](spec.md)

## Phase 1: Setup

- [x] T001 Write `specs/002-security-hardening/spec.md`, `plan.md`, and `tasks.md`

## Phase 2: US1, ownership checks (P1)

- [x] T010 [US1] `check_transaction_refs` trigger on `transactions` (account and payment method) in `db/schema.sql`
- [x] T011 [US1] `loans_refs_check` trigger on `loans` (contact) in `db/schema.sql`
- [x] T012 [US1] `loan_payments_owner_check` trigger on `loan_payments` (loan) in `db/schema.sql`
- [x] T013 [US1] Header 0.12.0 and the `schema_version` insert at the end of `db/schema.sql`
- [x] T014 [US1] Test: full schema run twice in PGlite with stubs; acceptance scenarios 1 to 6
- [ ] T015 [US1] Owner check in the Supabase SQL editor. Read-only; expect zero rows:

  ```sql
  select 'transactions.account_id' as ref, t.id from public.transactions t join public.accounts a on a.id = t.account_id where a.user_id <> t.user_id
  union all select 'transactions.payment_method_id', t.id from public.transactions t join public.payment_methods p on p.id = t.payment_method_id where p.user_id <> t.user_id
  union all select 'loans.contact_id', l.id from public.loans l join public.contacts c on c.id = l.contact_id where c.user_id <> l.user_id
  union all select 'loan_payments.loan_id', lp.id from public.loan_payments lp join public.loans l on l.id = lp.loan_id where l.user_id <> lp.user_id;
  ```

## Phase 3: US2, sign-out clears usage (P2)

- [x] T020 [US2] `clearUsageForUser` and `isUsageDbName` in `src/lib/usage.ts`
- [x] T021 [US2] `signOut` in `src/hooks/auth.tsx` calls it, errors caught
- [x] T022 [US2] Test the name matching: own id matches, other users' ids and unrelated names do not

## Phase 4: US3, dependency advisories (P3)

- [x] T030 [US3] `"overrides": {"glob": "^15.0.19"}` in `package.json`; `npm install`
- [x] T031 [US3] `npm audit` clean; `vite-plugin-pwa` still 2.x; build passes; precache revisions unchanged

## Phase 5: Polish

- [x] T040 CHANGELOG and README schema table row for 0.12.0
- [x] T041 `npm run typecheck` and `npm run build` pass
