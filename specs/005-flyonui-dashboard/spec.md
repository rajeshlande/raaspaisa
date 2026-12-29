# Feature Specification: FlyonUI dashboard and shell

**Feature Branch**: `arena/f3a47dd3-raaspaisa`
**Created**: 2026-12-29
**Status**: Draft
**Input**: The user asked to adapt the FlyonUI "Default" dashboard template (https://demos.flyonui.com/templates/html/dashboard-default/index.html) and chose: install FlyonUI and restyle the Dashboard and the shell with its components.

## Context

The template is a generic admin demo: sales and profit cards, invoice and order tables, and placeholder logos and avatars. Its sample data does not describe Raas Paisa, so only its component system and layout patterns are adapted. The app's data, features, and content stay the same.

FlyonUI (MIT, `flyonui` 2.4.1) is a Tailwind CSS component library built on daisyUI. Its components read colours from variables such as `--color-base-100` and `--color-primary`. The app defines its own neutral light and dark themes with a single accent in those variables, so FlyonUI components match the design brief.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - FlyonUI is part of the build with the app's theme (Priority: P1)

FlyonUI is installed, enabled in the Tailwind entry, and given the app's light and dark palette. Existing screens keep their look.

**Independent Test**: `npm run build` passes, and the output CSS contains FlyonUI's component classes and the app's theme colours.

**Acceptance Scenarios**:

1. Given the build, when it runs, then FlyonUI is included as a Tailwind plugin.
2. Given light mode, when a FlyonUI card is rendered, then its background uses the app's neutral base colour.
3. Given dark mode, when a FlyonUI card is rendered, then its colours follow the dark palette.
4. Given the accent, when a FlyonUI progress bar is shown, then it uses the one accent colour.

### User Story 2 - Dashboard uses FlyonUI stats and cards (Priority: P1)

The Dashboard keeps its data, period controls, loading placeholders, and empty states. The total balance, income, spent, and net figures use FlyonUI `stats`. Each section sits in a FlyonUI `card`. The spending bars use FlyonUI `progress`.

**Independent Test**: With the same transactions, the Dashboard shows the same figures as before. Skeletons still show while loading.

**Acceptance Scenarios**:

1. Given loaded data, when the Dashboard shows, then the balance, income, spent, and net match the values before this change.
2. Given data is loading, when the Dashboard shows, then the skeleton placeholders still appear.
3. Given a period with no transactions, when the Dashboard shows, then the empty message still appears.
4. Given spending by category, when it shows, then each bar is a FlyonUI progress bar in the accent colour.

### User Story 3 - Shell sidebar uses FlyonUI menu (Priority: P2)

The desktop sidebar uses FlyonUI's `menu` styles. The active item uses `menu-active`. Collapse, the account footer, and the route links keep working.

**Independent Test**: Navigation between routes works, the active item is highlighted, and collapse and expand still work.

**Acceptance Scenarios**:

1. Given a route, when the sidebar shows, then that route's link has `menu-active`.
2. Given the collapse button, when pressed, then the sidebar collapses and expands as before.

### Edge Cases

- The bottom tab bar and the More sheet are not restyled in this change.
- FlyonUI's own light and dark theme selectors are overridden by the app's theme blocks, placed after the plugin.
- FlyonUI's JavaScript components are not used. CSS-only components keep the CSP and bundle size unchanged.

## Requirements *(mandatory)*

- **FR-001**: `flyonui` MUST be installed at `^2.4.1` and enabled with `@plugin "flyonui"` in `src/index.css`.
- **FR-002**: The app MUST define its light and dark FlyonUI theme variables with the neutral palette and one accent. The variables MUST be declared after the plugin.
- **FR-003**: FlyonUI JavaScript components MUST NOT be imported.
- **FR-004**: The Dashboard MUST show the same figures, periods, empty states, and skeletons as before.
- **FR-005**: Balance, income, spent, and net MUST use FlyonUI `stats`.
- **FR-006**: The spending breakdown MUST use FlyonUI `progress` in the accent colour.
- **FR-007**: The desktop sidebar MUST use FlyonUI `menu` and `menu-active`. Collapse and account footer MUST keep working.
- **FR-008**: No sample data from the template MUST be added.
- **FR-009**: The CHANGELOG MUST record the change under Unreleased.

## Success Criteria *(mandatory)*

- **SC-001**: `npm run typecheck`, `npm run build`, and `npm audit` (0 vulnerabilities) pass.
- **SC-002**: The Dashboard's figures match the previous code for the same data. Checked by unit-style comparison of the calculations, which are unchanged.
- **SC-003**: Visual check at 390px and 1280px in both themes. **Not yet done**: needs a browser and a signed-in account.

## Assumptions

- The Dashboard's calculation logic stays unchanged; only markup and classes change.
- The palette uses the existing app colours: neutral greys, and the blue accent that already marks progress bars.
