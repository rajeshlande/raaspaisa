> **Superseded in part (2026-12-29):** the Dusk theme was reverted to Calm Default, which is normative. The Dusk references below are historical. R005 (Constitution amendment for Dusk) was reversed, and Principle III is back to Calm Default. See `specs/003-full-redesign/` and `docs/design-deviations.md`.

# Feature Specification: Design audit and remediation

**Feature Branch**: `arena/0a0f9bfb-raaspaisa` (spec folder `002-design-audit`)
**Created**: 2026-12-29
**Status**: In progress
**Input**: Audit the webapp with the Impeccable skill (Apache-2.0, github.com/pbakaus/impeccable), suggest improvements, and implement them through the spec-kit flow.

## Scope

Audit: the Impeccable `audit` reference (five dimensions, scored 0-4) and the `detect` rules (63 deterministic checks), run on source. Remediation: the items below that can be verified in code and in unit-level tests here.

Out of scope for this spec: rendered checks (contrast on a live page, touch gestures, screenshots). The sandbox has no browser, so these are recorded as untested, not as passing.

## Audit result (2026-12-29, source-level)

Impeccable `detect src/` (regex rules, 31 files): 0 findings. The tool reports that page-level rules did not run, so the result is an undercount, not a clean bill.

| # | Dimension | Score | Key finding |
|---|-----------|-------|-------------|
| 1 | Accessibility | 3 | Dialogs did not trap focus, so Tab could leave the open dialog (WCAG 2.4.3). Reduced motion used a global kill (`0.01ms`) that also removed state feedback. |
| 2 | Performance | 2 | All pages load in one bundle; the bundle is over 500 kB (recharts). No route-level splitting. |
| 3 | Theming | 2 | Tokens are in place, but the chart palette still uses the old Calm Default hex values after the Dusk switch. |
| 4 | Responsive | 3 | Bottom bar, full-screen sheets, and the 56 px Add button are in place. Small buttons are 36 px tall (passes WCAG 2.5.8 at 24 px; short of the 44 px DESIGN.md target). Not rendered. |
| 5 | Implementation integrity | 2 | Chart palette drift. Tracked capitals on labels and the dashboard figure label conflict with the Dusk type rules. A grid of three stat cards on Networth conflicts with the Dusk "no grid of stat tiles" rule. |
| | **Total** | **12/20** | **Acceptable** (a P1 caps the band) |

### Findings

- **[P1] Dialog focus escapes** (Accessibility). `src/components/ui/index.tsx` Modal: focus moves in on open and Escape closes, but Tab can move to the page behind the dialog. Fix: trap Tab inside the dialog and return focus to the trigger on close.
- **[P2] Reduced motion kills state feedback** (Accessibility). `src/index.css`: a global `0.01ms` rule. Fix: keep opacity transitions and remove only transform motion for `prefers-reduced-motion`.
- **[P2] Chart palette not on Dusk** (Theming, Integrity). `src/lib/theme.ts` holds Calm Default hex values. Fix: read the live `--ds-*` values, so charts follow the theme with one source.
- **[P2] Route bundle over 500 kB** (Performance). Fix: lazy route modules for the heavy pages (Dashboard, Networth, Reports, Budgets).
- **[Decision] Tracked capitals on labels** (Integrity). DESIGN.md `label-caps` (12/500, 0.04em, uppercase) versus Dusk "never tracked capitals". Needs a product decision; not changed here.
- **[Decision] Stat-card row on Networth** (Integrity). Three cards in a row. Dusk says no grid of stat tiles. Needs a product decision.
- **[Decision] Warm off-white background** (Integrity, cream-palette risk). The Dusk day background (`oklch(94% 0.012 70)`) is a warm light neutral. Impeccable flags cream and beige surfaces by reflex. The rule is a judgment call, so the decision stays with you.
- **[Decision] Touch target height** (Responsive). Small buttons are 36 px. Passes WCAG 2.5.8; below the DESIGN.md 44 px target.

## User Stories

1. **As a keyboard or screen-reader user**, Tab stays inside an open dialog, and closing it returns me to where I was.
2. **As a user who prefers reduced motion**, I still see state changes (fades), and I lose only the movement.
3. **As a user**, the charts match the theme I chose, in light and dark mode.
4. **As a user on a slow connection**, the app's first load does not download the chart library for pages I don't open.

## Requirements

- FR-001: An open dialog keeps Tab and Shift+Tab inside it, and Escape still closes it.
- FR-002: Closing a dialog returns focus to the element that opened it.
- FR-003: Under `prefers-reduced-motion`, opacity transitions remain and transform motion is removed.
- FR-004: Chart colors come from the same `--ds-*` tokens as the rest of the UI, for both themes.
- FR-005: Heavy pages are loaded on first visit, not in the first bundle.
- FR-006: The Constitution's design principle names Dusk as the adopted theme, with Calm Default layout rules.

## Success criteria

- SC-001: `npx tsc --noEmit` and `npm run build` pass.
- SC-002: `npx impeccable detect src/` reports no new findings.
- SC-003: The main bundle is under 500 kB, or the warning is documented with the size.
- SC-004: The four decisions above are recorded for the product owner, with no change made without a decision.
