# Implementation Plan: Security hardening from the audit

**Branch**: `arena/f3a47dd3-raaspaisa` | **Spec**: [spec.md](spec.md)

## Summary

Three independent fixes in priority order: (1) database ownership checks for four references, shipped as schema 0.12.0; (2) clear the per-user usage database on sign-out; (3) npm overrides for the build-time advisories, with a build check.

## Technical Context

- TypeScript app; PL/pgSQL schema in `db/schema.sql`.
- `@electric-sql/pglite` for the usage store (IndexedDB), `@supabase/supabase-js`, `vite` 8, `vite-plugin-pwa` 2.x, `workbox-build` 7.x.
- Testing: the full schema run twice in PGlite with stubs for `auth.users`, `auth.uid()`, and the roles; `npm run typecheck`; `npm run build`; `npm audit`.
- Constraints: `db/schema.sql` is the only schema file; re-running it must be safe.

## Design

### US1: ownership checks (schema 0.12.0)

- One trigger function per table, `set search_path = ''`, `before insert or update`.
- The check compares `user_id` on the referenced row with the row being written. The explicit comparison also holds in the SQL editor, where RLS does not apply.
- Triggers: `transactions_refs_check` (account and payment method), `loans_refs_check` (contact), `loan_payments_owner_check` (loan). The existing `check_loan_payment` is unchanged.
- Header bumped to 0.12.0; `schema_version` insert at the end.

### US2: sign-out clears usage

- `src/lib/usage.ts`: `clearUsageForUser(userId)` closes the cached PGlite handle for that user, then deletes the IndexedDB databases whose names match. `isUsageDbName` holds the matching rule so it can be tested.
- `src/hooks/auth.tsx`: `signOut` calls `clearUsageForUser` before `supabase.auth.signOut()`, with errors caught.

### US3: dependency overrides

- `package.json` `overrides`: `"glob": "^15.0.19"`. Glob 13.x is covered by a newer advisory, and 15.0.19 depends on patched `minimatch` 11.0.30.
- Verify with `npm audit` and a build; compare the service-worker precache with the baseline.

## Risks

- Existing data that crosses owners is not repaired. A read-only query is in the tasks.
- `indexedDB.databases()` is missing in some browsers; the fallback still signs out.
