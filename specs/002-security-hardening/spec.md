# Feature Specification: Security hardening from the audit

**Feature Branch**: `arena/f3a47dd3-raaspaisa`
**Created**: 2026-12-29
**Status**: Implemented on this branch
**Input**: The guidance-mode security review of this app: cross-user references in the database, usage data kept after sign-out, and four moderate dependency advisories.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Records can only point at my own accounts, contacts, loans, and payment methods (Priority: P1)

A signed-in user can save a transaction, loan payment, or loan only with references to rows they own. The database checks ownership for categories, budgets, and transfer destinations, but not for the main account of a transaction, its payment method, a loan's contact, or a loan payment's loan. Deleting the referenced record can then cascade into another owner's rows.

**Independent Test**: Run the schema in a test database with two users. Each insert or update that references the other user's account, payment method, contact, or loan is rejected. The same statements with the user's own references succeed.

**Acceptance Scenarios**:

1. Given user A owns account X, when user B inserts a transaction with `account_id = X`, then the insert fails with "account must belong to you".
2. Given user A owns payment method M, when user B inserts a transaction with `payment_method_id = M`, then the insert fails.
3. Given user A owns contact C, when user B inserts a loan with `contact_id = C`, then the insert fails.
4. Given user A owns loan L, when user B inserts a loan payment with `loan_id = L`, then the insert fails.
5. Given user A inserts a transaction with their own account and payment method, then the insert succeeds.
6. Given a stored transaction, when its account is changed to another user's account, then the update fails.

### User Story 2 - Usage data is removed on sign-out (Priority: P2)

Add Transaction usage counts are kept in the browser. After sign-out, that user's counts must not remain on the device.

**Acceptance Scenarios**:

1. Given a signed-in user with recorded usage, when they sign out, then their usage database is deleted from the browser.
2. Given two users on one device, when one signs out, then the other user's usage database is unchanged.
3. Given the browser cannot list databases, when the user signs out, then sign-out still completes.

### User Story 3 - No known vulnerable build dependencies (Priority: P3)

`npm audit` reports four moderate advisories, all in build tooling (`glob`, `minimatch`, `workbox-build`, `vite-plugin-pwa`). None ship to the browser. The fix must not downgrade `vite-plugin-pwa`.

**Acceptance Scenarios**:

1. Given the lockfile, when `npm audit` runs, then it reports no advisories.
2. Given the overrides, when `npm run build` runs, then the build succeeds and `dist/sw.js` precaches the same app shell.
3. Given the overrides, then `vite-plugin-pwa` is still 2.x.

### Edge Cases

- Existing rows that already cross owners are not changed. The triggers run on insert and update only. A read-only audit query finds them.
- A null payment method is allowed.
- The SQL editor bypasses RLS, so the check compares the row's own `user_id`, not the session user.
- A browser without `indexedDB.databases()` cannot list databases; sign-out must still work.

## Requirements *(mandatory)*

- **FR-001**: The database MUST reject a transaction whose `account_id` is not an account owned by the same user.
- **FR-002**: The database MUST reject a transaction whose `payment_method_id` is set and is not owned by the same user.
- **FR-003**: The database MUST reject a loan whose `contact_id` is not a contact owned by the same user.
- **FR-004**: The database MUST reject a loan payment whose `loan_id` is not a loan owned by the same user.
- **FR-005**: The schema version MUST be 0.12.0 in the header of `db/schema.sql` and in `schema_version`.
- **FR-006**: Signing out MUST delete that user's usage database and MUST NOT touch other users' databases.
- **FR-007**: `npm audit` MUST report zero advisories, without downgrading `vite-plugin-pwa`.
- **FR-008**: The build MUST succeed, and the service worker MUST still precache the app shell.

## Success Criteria *(mandatory)*

- **SC-001**: All six acceptance scenarios of User Story 1 pass in a test database with two users.
- **SC-002**: After sign-out, no usage database for that user exists in the browser.
- **SC-003**: `npm audit` reports 0 vulnerabilities; `npm run build` and `npm run typecheck` pass.
- **SC-004**: CHANGELOG and README describe the schema version and sign-out behaviour.

## Assumptions

- Only the four references in FR-001 to FR-004 lack an owner check. Category, budget category, and transfer destination are already checked by triggers.
- The owner runs `db/schema.sql` in Supabase after this change. The app warns until they do.
