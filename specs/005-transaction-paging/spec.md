# 005 Transaction list paging

Status: draft for review. Source: user answer "add paging" (2026-12-29).

## Current state (from code)
- `useTransactions` loads every row, ordered by date, with no limit.
- The Transactions page filters month, type, and account in memory, and computes In and Out totals from the filtered list.

## Requirements
- **FR-001** The list loads 50 rows at a time, newest first, with a "Load more" button and a total row count.
- **FR-002** Month, type, and account filters run on the server (Supabase `.eq` and date range), so each page is filtered correctly.
- **FR-003** The In and Out totals for the selected month come from their own query over `amount` and `kind` only, not from the visible page. The totals therefore cover the whole month.
- **FR-004** Totals exclude transfers (as in Reports).
- **FR-005** Changing a filter resets to the first page.
- **FR-006** Loading and empty states follow the existing components (skeleton, "Nothing matches these filters").
- **FR-007** The dashboard and Reports still read full data they need through their own hooks. Only the Transactions list changes.

## Success criteria
- **SC-001** tsc and build pass.
- **SC-002** Totals for a month equal the sum over all of that month's rows, checked against the Reports page for the same month (signed-in check pending).
- **SC-003** The schema is unchanged. Indexes from 1.3.0 cover the `occurred_on` filter.
