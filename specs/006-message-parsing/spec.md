# Feature Specification: Read transactions from pasted email and SMS

**Status**: Draft · **Schema**: 0.13.0 · **Branch**: `arena/a9c95b2d-raaspaisa`

## Context

Raas Paisa does not ask for access to SMS or email. The user copies a bank message and pastes it into the app. The app reads the amount, direction, date, merchant and card or account hint, shows a draft, and lets the user add it or link it to a transaction that already exists.

Decisions from the user:
- Parsing uses built-in rules first. An AI fallback is planned for messages the rules cannot read.
- Pasting is available on Add Transaction and on a new Inbox screen.
- Pending items are stored in Supabase, so they show on every device.
- Before adding, the app looks for an existing transaction with the same amount and a date within 2 days. If one is found, the user can link instead of adding.

## User Scenarios & Testing

### US1: Fill Add Transaction from a pasted message (P1)
1. Given a bank SMS or email, when the user pastes it on Add Transaction and presses Read, then amount, type, date, time-independent date and merchant note fill the form.
2. Given text the rules cannot read, when Read is pressed, then the form stays unchanged and a message says the text could not be read.

### US2: Inbox of pasted messages (P1)
1. Given pasted text, when the user saves it in the Inbox, then it appears under To review with its draft.
2. Given a draft that matches an existing transaction, when the user chooses Link, then the message is attached to that transaction and no new transaction is created.
3. Given a draft with no match, when the user chooses Add transaction, then a transaction is created and the item becomes Imported.
4. Given an item, when the user chooses Ignore, then it moves to Ignored.

### US3: Privacy and safety (P1)
1. Pending items are only visible to their owner (row-level security).
2. A pending item can only link to a transaction owned by the same user (database trigger).
3. Nothing is sent to a third party in this release. The AI fallback is off until configured.

## Requirements
- FR-001 Parser reads INR amounts written as ₹, Rs, Rs., INR or R, with commas and paise.
- FR-002 Parser detects expense or income from words such as spent, debited, paid, credited, received, refund.
- FR-003 Parser reads dates such as `28 Dec 2026`, `28-12-2026`, `28/12/2026`, and times `20:12`.
- FR-004 Parser reads merchant after `at`, `to`, `towards` or `Info:`, and the last four digits after `ending`, `card`, `A/c` or `a/c`.
- FR-005 Parser returns a result with a confidence flag. Unreadable text returns no amount and is not saved as a draft.
- FR-006 Schema 0.13.0 adds `pending_messages` with RLS and an owner check trigger.
- FR-007 Matching uses same amount, same kind, and a date within 2 days.
- FR-008 Link never changes totals.
- FR-009 Pasted text is limited to 5,000 characters.

## Success criteria
- SC-001 Parser passes the sample messages in `specs/006-message-parsing/samples.md`.
- SC-002 `npm run typecheck`, `npm run build`, and `npm audit` (0 vulnerabilities) pass.
- SC-003 Browser check of paste, link, add, ignore on desktop and mobile. Not yet done: needs a signed-in account.

## Out of scope
- Reading the user's inbox or SMS automatically.
- Sending text to an AI service (planned; needs the user's choice of provider and key).
