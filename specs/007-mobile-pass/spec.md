# Feature: Mobile pass

**Goal**: Phone screens show all their data at normal size, with no sideways scrolling.

## Checked at 360, 390 and 768 px (sample data, test copy)

- Signed-in: Overview, Transactions, Transactions add, Accounts, Credit cards, Reports, Budgets, Subscriptions, Lending, Settings. All fit the width.
- Forms: Add transaction, credit card add, account add, subscription add. All fit.
- Signed-out: landing, sign in, sign up. All fit.

## Fixed

- Transactions rows: note and amount on one line; date, account and category wrap instead of being cut off.
- Credit cards: list no longer scrolls sideways.
- Add transaction: note suggestions wrap instead of widening the page.
- Landing header: brand name, Sign in and Create account stay on one line; below 400 px the name is hidden and the logo kept.

## Not covered

- Real account data.
- Dark mode.
- Tab strips on Reports and Lending scroll inside themselves by design.
