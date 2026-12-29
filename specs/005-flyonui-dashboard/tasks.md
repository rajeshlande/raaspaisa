# Tasks: FlyonUI dashboard and shell

**Input**: [plan.md](plan.md), [spec.md](spec.md)

## Phase 1: Setup

- [x] T001 Read the template and FlyonUI 2.4.1's docs and theme files
- [x] T002 Check the class names used in the plan exist in FlyonUI 2.4.1

## Phase 2: US1, install and theme (P1)

- [x] T010 [US1] `npm install flyonui@^2.4.1`
- [x] T011 [US1] `@plugin "flyonui";` in `src/index.css`
- [x] T012 [US1] Light and dark theme blocks after the plugin, using the palette in the plan
- [x] T013 [US1] Shape variables in the theme blocks

## Phase 3: US2, Dashboard (P1)

- [x] T020 [US2] Balance, income, spent, and net as `stats` in `src/pages/Dashboard.tsx`
- [x] T021 [US2] Sections as `card`; keep the period controls and the skeleton and empty states
- [x] T022 [US2] Spending bars as `progress progress-primary`
- [x] T023 [US2] Verify the calculation code is unchanged (diff)

## Phase 4: US3, sidebar (P2)

- [x] T030 [US3] Sidebar list gets `menu`; the active link gets `menu-active`
- [x] T031 [US3] Collapse, footer, and routes unchanged (diff check)

## Phase 5: Polish and verification

- [x] T040 `npm run typecheck` passes
- [x] T041 `npm run build` passes; FlyonUI classes and theme colours are in the output CSS
- [x] T042 `npm audit` reports 0 vulnerabilities
- [x] T043 CHANGELOG entry under Unreleased
- [ ] T044 Visual check at 390px and 1280px, both themes. Needs a browser and a signed-in account.
