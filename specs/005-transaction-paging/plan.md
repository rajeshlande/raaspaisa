# Plan: 005 Transaction paging

1. New hook `useTransactionPage(filters, cursor)` with `.range(0, 49)` and `.order(occurred_on desc, created_at desc)`. Use `count: 'exact'` for the row count.
2. New hook `useMonthTotals(month)` selecting `amount, kind, category_id` for transfers excluded, with the month range.
3. Filters move into the query key so changing them resets the page.
4. "Load more" appends the next `.range`.
5. Keep the existing Transaction row UI.
6. Verify totals against Reports logic in `src/lib/reports.ts`.

Risk: totals must not use the page. Covered by FR-003 and SC-002.
