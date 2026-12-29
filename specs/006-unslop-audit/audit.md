# 006 Unslop audit (no code changes yet)

Method: the unslop skill by Damir Sokolovsky (heydamir/unslop, CC BY 4.0, see `references/signs.md`). Automated search across `src/` plus a rendered check of the login page (light and dark). Signed-in screens could not be rendered from the sandbox, so their findings come from code.

Keep the credit "unslop by Damir Sokolovsky, CC BY 4.0" in any copy or adaptation of the skill's text.

## Verdict

**Light slop.** The screens are mostly designed, with a few signs left. Polish mode applies: fix only what the audit found, keep the palette, type, and layout, and take the direction from the existing brand (DESIGN.md, Calm Default).

## Signs found

| # | Sign (skill reference) | Where | Status |
| --- | --- | --- | --- |
| 1 | Uppercase tracked labels (Type) | `label-caps` on stat labels, section labels, table headers: Dashboard, Networth, CreditCards, Lending, Reports, NotFound, `ui/index.tsx` Badge and StatCard | **Conflict.** DESIGN.md defines `label-caps` (12/500, 0.04em, uppercase) as normative. Decision D001 is still open. Keep per DESIGN.md unless you choose sentence case. |
| 2 | Pulsing loader (Motion) | `ui/index.tsx` Skeleton uses `animate-pulse` | Minor. A loading placeholder is arguably a live state. Option: a static surface block with no pulse. |
| 3 | Equal cards side by side (Components) | Networth: three equal stat cards | **Decided.** You chose to keep them (D002). Recorded, not changed. |
| 4 | Brand tile above a heading (anti-slop in DESIGN.md) | AuthFrame: a `₹` tile above "Log in" and "Create your account"; the sidebar has the same tile | Minor. The mark is flat and matches the product name. Option: wordmark only on auth screens. |
| 5 | Mixed icon sizes (Icons) | Sizes 18 and 20 in nav and rows, 24 in the Add button | Minor. Suggest one size for rows (18) and one for the mobile bar (20). |
| 6 | Button and row heights (Components, skill suggests 32 to 36 for nav rows) | Nav rows and buttons at 44 px | **Conflict.** DESIGN.md sets the 44 px target. DESIGN.md wins. Recorded in `docs/design-deviations.md` as open item D004. |

## Checked and clean

- No gradients on backgrounds, buttons, cards, or text.
- No coloured glows or coloured shadows. The one floating shadow (Add button) is DESIGN.md's floating-element shadow.
- No emoji, no sparkle, no `New ✨` or `PRO` badges.
- No italics, no `transition-all`, no `hover:scale`.
- No hype words, no exclamation marks, no greeting headline. Page titles are the page names.
- No trailing periods on buttons or labels.
- Numbers use one format (en-IN, tabular figures). Loading and saving labels use an ellipsis, which is correct.
- Motion is one curve and two durations from the tokens.

## Moments and direction

The skill asks for one bright element and a clear direction. The app has one natural moment: the **net-worth trend** on the dashboard, now the hero. The **₹ figures** in tabular numerals are the signature.

Draft five lines, for your approval (the skill says the direction is confirmed before any edit):

- **Product:** a personal finance tracker for Indian households: income and expense, net worth, credit cards, personal lending, budgets, reports.
- **Character:** `ledger, plain, legible` (from specs/003).
- **World:** the household account book, with Indian rupee figures and en-IN grouping.
- **Moments:** the net-worth trend chart on the dashboard, and the monthly chart on Reports.
- **Signature:** tabular ₹ figures on every screen.

## Suggested improvements (small, no redesign)

1. Decide D001 (uppercase labels). If you keep DESIGN.md's label-caps, no change. If you want sentence case, it is a one-line token change plus the list of affected labels above.
2. Replace the Skeleton pulse with a static block. Loading is shown by the skeleton shape and the loading label, not motion.
3. Use one icon size per context (18 in rows, 20 in the bottom bar).
4. On the auth screens, show the wordmark alone, with no tile above the heading.
5. Add an empty-state moment on Dashboard once there is data, or on Networth before the first snapshot. The skill allows a generated image only for empty states and onboarding (`generate_image`), or a product preview built in code. Ask before generating (it costs money).

## Applied (approved 2026-12-29)

- Direction approved (Product, Character, World, Moments, Signature as drafted above).
- Skeleton: `animate-pulse` removed. Loading shows as a static block plus the loading label.
- Icon sizes: inline chevrons 16 (Settings link), back arrows 20 (Configuration page, matching Add Transaction and the dialog back control).
- Auth screens (Login and Register, shared AuthFrame): the wordmark shows alone, with no tile above the heading.
- Rendered check after the change: `/login` on a 390 px viewport, light. Wordmark alone, no tile.
- Not changed: uppercase label-caps (D001, DESIGN.md is normative), Networth three cards (D002 keep), 44 px targets (DESIGN.md).

## Blocked or not done

- Signed-in screens were not rendered from the sandbox. Check the list above on a signed-in session before applying changes.
- No image generation was run. The skill requires asking first.
