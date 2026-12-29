# Tasks: Motion and the More sheet

**Input**: [plan.md](plan.md), [spec.md](spec.md)

## Phase 1: Setup

- [x] T001 Read emil-design-eng, apple-design, and pick-ui-library from emilkowalski/skills (read from a clone in `/tmp`, not installed in the repo)
- [x] T002 Check Base UI 1.10.0's Drawer API in a scratch install

## Phase 2: US1, real dialog (P1)

- [x] T010 [US1] Add `@base-ui/react@^1.10.0`; `npm install`
- [x] T011 [US1] Replace the hand-built More sheet with Drawer parts; keep menu links and close on navigation
- [x] T012 [US1] Remove the manual Escape handler; the Drawer owns open state
- [x] T013 [US1] `Drawer.Title` ("More") for the accessible name

## Phase 3: US2, sheet motion (P1)

- [x] T020 [US2] `--ease-out-strong` in an `@theme` block in `src/index.css`
- [x] T021 [US2] Popup: `duration-[250ms]` on enter, `duration-[200ms]` on exit, via `data-starting-style` and `data-ending-style`
- [x] T022 [US2] Backdrop: `transition-opacity` on the same timing
- [x] T023 [US2] `swipeDirection="down"` on the Drawer root

## Phase 4: US3, press feedback (P2)

- [x] T030 [US3] `Button`: `active:scale-[0.97]`, named transitions, `duration-[160ms] ease-out-strong`
- [x] T031 [US3] `Chip`: same press feedback

## Phase 5: US4, reduced motion (P2)

- [x] T040 [US4] Popup: `motion-reduce:translate-none` (and for starting and ending states); opacity kept
- [x] T041 [US4] `motion-reduce:active:scale-100` on `Button` and `Chip`

## Phase 6: US5, frequent actions (P3)

- [x] T050 [US5] Verify by diff: `BottomTab` and `sideLinkClass` unchanged

## Phase 7: Polish and verification

- [x] T060 `npm run typecheck` passes
- [x] T061 `npm run build` passes; drawer and tokens are in the output CSS
- [x] T062 `npm audit` reports 0 vulnerabilities
- [x] T063 CHANGELOG entry under Unreleased
- [ ] T064 Browser check: focus trap, Escape focus return, swipe dismiss, reduced motion. Needs a browser.
