> **Superseded in part (2026-12-29):** the Dusk theme was reverted to Calm Default, which is normative. The Dusk references below are historical. R005 (Constitution amendment for Dusk) was reversed, and Principle III is back to Calm Default. See `specs/003-full-redesign/` and `docs/design-deviations.md`.

# Tasks: Design audit and remediation

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Phase 1: Audit

- [x] A001 Run `npx impeccable detect src/` (source scan, 31 files, 0 findings; page-level rules not run)
- [x] A002 Score the five audit dimensions from source and record findings in spec.md
- [x] A003 Confirm the chart palette and dialog focus findings in code (`src/lib/theme.ts`, `src/components/ui/index.tsx`)

## Phase 2: Remediation

- [x] R001 [P1] Modal focus trap and focus return (FR-001, FR-002)
- [x] R002 [P2] Reduced motion: keep opacity fades, drop the blanket kill (FR-003)
- [x] R003 [P2] Chart colors read the live `--ds-*` tokens (FR-004)
- [x] R004 [P2] Lazy route modules for heavy pages (FR-005)
- [x] R005 Constitution: amend Principle III for Dusk (FR-006)

## Phase 3: Verify and converge

- [x] V001 `npx tsc --noEmit` and `npm run build` (SC-001, SC-003)
- [x] V002 `npx impeccable detect src/` shows no new findings (SC-002)
- [x] V003 CHANGELOG entries for each remediation

## Not run (no browser in this sandbox)

- Keyboard walk-through of the dialog on a device
- Reduced-motion check in an OS with the setting on
- Chart legibility in both themes
- Touch and phone layout of the bottom bar and sheets

## Results

- Main bundle `index` is 640 kB minified (188 kB gzip). Most of it is the Supabase client, which sign-in needs at startup. The build still warns at 500 kB, so SC-003 is met by documentation, not by a size under the limit. Recharts is now a 407 kB chunk, loaded only by Dashboard and Networth.
- `npx impeccable detect src/` returns `[]`, with the page-level rules not run.

## Decisions for the product owner (not implemented)

- D001 Tracked capitals on labels: keep DESIGN.md `label-caps`, or switch to Dusk sentence case
- D002 Networth stat-card row: keep, or use one ruled list
- D003 Warm off-white background: keep the Dusk day tone, or choose another light neutral
- D004 Small button height: keep 36 px, or raise to 44 px
