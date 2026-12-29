# 003 Full visual redesign (Calm Default)

Status: draft for review. Source decisions: the user's answers on 2026-12-29
(Calm Default; free resources including Aceternity, used where they pass the
DESIGN.md rules; full redesign). Owner: product owner.

## Anti-slop direction (DESIGN.md, required before each screen)

- **Product:** a personal-finance tracker for Indian households, covering income and expense, net worth, credit cards, personal lending, budgets, and reports.
- **Character:** three concrete words, to be confirmed: *ledger, plain, legible*. (Banned words: clean, modern, sleek, minimal, premium.)
- **World:** Indian rupee money (₹, en-IN digit grouping) and the household account book. This tints copy and figures, not the neutrals, because DESIGN.md fixes the neutrals.
- **Moments:** the net-worth trend and the spending chart. These are the only places allowed richer color or detail.
- **Signature:** a ₹ figure set in tabular numerals, the same way on every screen. Proposed; needs approval.

## Requirements

- **FR-001** Light colors, radii, sizes, spacing, and motion come only from DESIGN.md (Calm Default). Components use token classes, never raw hex.
- **FR-002** Body text is Inter. Headings are Nunito (product decision). Heading sizes follow DESIGN.md h1 to h3.
- **FR-003** Components are shadcn-style, copied into `src/components/ui`, and restyled to tokens. Only the licences below are used.
- **FR-004** Aceternity components are used only where they pass the DESIGN.md slop rules. No gradient text, glow, blob, or background shader on chrome. Each use is listed in the plan, with its licence.
- **FR-005** Illustrations (unDraw, free for commercial use, no attribution, no AI training) are used for empty states, sign-in, and the 404 page. They are recoloured to the Calm Default tokens. No unDraw asset is used to train or fine-tune a model.
- **FR-006** 21st.dev and magicui components are used only after their licence has been read and recorded in the plan. Otherwise they are not used.
- **FR-007** Every screen follows the three behavioural rules in DESIGN.md: surface by task depth (modal, side panel, or full page), one motion spec (220 ms enter, 140 ms exit), and calm borders (gap and shade before lines).
- **FR-008** Motion honours `prefers-reduced-motion` (fades stay, movement goes), as in the audit fixes.
- **FR-009** The dark palette stays provisional and pending approval. This redesign does not finalise it.
- **FR-010** Dialogs with fewer than three inputs open full screen on the shared Modal (unchanged).
- **FR-011** The mobile bottom bar (Dashboard, Transactions, Settings, floating Add, More) and the raised-notch Add button are kept.

## Success criteria

- **SC-001** `npx tsc --noEmit` and `npm run build` pass after each commit.
- **SC-002** `npx impeccable detect src/` reports no new findings.
- **SC-003** No new hex values in `src/` outside `src/index.css`.
- **SC-004** Every screen has loading, empty, and error states.
- **SC-005** Each added third-party component or asset has a licence row in `specs/003-full-redesign/plan.md`.

## Known gaps (flagged, not invented)

- `muted` #737373 is 4.3 to 4.4:1 on light surfaces, below AA for body text. Small text must not use it on these surfaces until DESIGN.md changes.
- DESIGN.md has no semantic positive, negative, or warning tokens. Status uses text and icons with color, never color alone.
- Figma frames were not fetched in this session, so the layout reference is DESIGN.md plus the existing audited layout. The Dashboard Figma layout was discarded earlier.
- Browser testing needs a Chromium that is not available in this sandbox. Visual checks are pending.
