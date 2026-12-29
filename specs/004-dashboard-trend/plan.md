# Plan: 004 Dashboard trend

1. Add a `useNetworthSnapshots` read on the dashboard (already exists in `src/hooks/data.ts`). Compute the series with the Networth page's logic, reusing `src/lib/finance.ts`.
2. Replace the hero in `src/pages/Dashboard.tsx` with the networth trend. Keep the spend line as text.
3. Replace the three `Tile`s with one ruled list.
4. Move the six-month flow chart to `src/pages/Reports.tsx` (default view).
5. Empty state for no snapshots (FR-005).
6. CHANGELOG line and tasks update.
