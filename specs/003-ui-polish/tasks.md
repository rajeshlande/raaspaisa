# Tasks: UI polish

**Input**: [plan.md](plan.md), [spec.md](spec.md)

## Phase 1: Setup

- [x] T001 Audit with the unslop skill; polish mode chosen by the user

## Phase 2: US1, calm neutral chrome (P1)

- [x] T010 [US1] Remove `uppercase tracking-wide` from sidebar section titles in `src/components/AppShell.tsx`
- [x] T011 [US1] Replace `font-semibold` with `font-medium` in `src/**/*.tsx` (verify: 0 matches)
- [x] T012 [US1] Map grey 700 and 800 to 900, and grey 400 to 500 (verify: only 500, 600, 900 remain)

## Phase 3: US2, still loading (P2)

- [x] T020 [US2] Remove `animate-pulse` from the skeleton in `src/components/ui.tsx`

## Phase 4: US3, controls (P3)

- [x] T030 [US3] Chip in `src/components/ui.tsx`: `rounded-full` to `rounded-lg`
- [x] T031 [US3] Theme toggle in `src/components/AppShell.tsx`: `rounded-full` to `rounded-lg`
- [x] T032 [US3] Keep the avatar, add button, and progress bars round (intended)

## Phase 5: Polish and verification

- [x] T040 CHANGELOG entry under Unreleased
- [x] T041 `npm run typecheck` passes
- [x] T042 `npm run build` passes
- [ ] T043 Visual check at 390px and 1280px, both themes. Needs a person and a browser.
