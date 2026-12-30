# Plan: Read transactions from pasted messages

**Spec**: [spec.md](spec.md)

## Steps
1. `src/lib/parseMessage.ts`: pure parser, no network. Rules only. AI fallback is a stub that returns "not configured".
2. `db/schema.sql` 0.13.0: `pending_messages` table, RLS, owner trigger on `matched_transaction_id` and `account_id`.
3. `src/hooks/data.ts`: pending list, save, update status, find matches.
4. `src/pages/Inbox.tsx` at `/inbox`: paste box, To review / Imported / Ignored tabs, draft form, matches, actions.
5. `src/pages/AddTransaction.tsx`: paste box that fills the form.
6. Menu item "Inbox" under Overview. CHANGELOG and README entries.

## Risks
- Rules cannot read every bank format. The unreadable state is explicit, so the user can fill the form by hand.
- Add transaction is two writes (insert, then mark imported). If the second fails, the item stays To review and could be added twice. The UI reports the error.
