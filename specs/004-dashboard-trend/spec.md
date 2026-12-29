# 004 Dashboard: net-worth trend first

Status: draft for review. Source: user answer "trend-first layout" (2026-12-29).

## Current state (from code)
- Hero card: "Spent this month" with a six-month income and expense line chart.
- Three tiles: Income, Expenses, Networth.
- Accounts strip, recent transactions, budgets, cards due soon, and friends and family.

## Requirements
- **FR-001** The hero becomes the net-worth trend, drawn from `networth_snapshots` (the same data as the Networth page). Its figure is the current networth.
- **FR-002** The hero keeps the current month's spend as a secondary line of text, not a second chart.
- **FR-003** Income, Expenses, and Networth tiles collapse into one ruled list with hairlines (not three cards). Networth D002 keeps its three cards on the Networth page only.
- **FR-004** The six-month income and expense chart moves to the Reports page as the default view. It is not deleted.
- **FR-005** With no snapshots yet, the hero shows a short empty state that says to save a snapshot on the Networth page. It does not show a flat zero line.
- **FR-006** The chart uses the live `--ds-*` tokens (already done for charts) and tabular figures for the tooltip values.
- **FR-007** Motion and layout follow DESIGN.md (220 ms enter, card radius 10 px).

## Success criteria
- **SC-001** tsc and build pass. detect shows no new findings.
- **SC-002** Signed-in browser check of the hero with and without snapshots (pending: needs a test user).
