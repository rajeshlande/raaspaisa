# Tasks: Design audit and remediation

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Phase 1: Audit

- [x] A001 Run `npx impeccable detect src/` (source scan, 31 files, 0 findings; page-level rules not run)
- [x] A002 Score the five audit dimensions from source and record findings in spec.md
- [x] A003 Confirm the chart palette and dialog focus findings in code (`src/lib/theme.ts`, `src/components/ui/index.tsx`)

## Phase 2: Remediation

- [ ] R001 [P1] Modal focus trap and focus return (FR-001, FR-002)
- [ ] R002 [P2] Reduced motion: keep opacity fades, drop the blanket kill (FR-003)
- [ ] R003 [P2] Chart colors read the live `--ds-*` tokens (FR-004)
- [ ] R004 [P2] Lazy route modules for heavy pages (FR-005)
- [ ] R005 Constitution: amend Principle III for Dusk (FR-006)

## Phase 3: Verify and converge

- [ ] V001 `npx tsc --noEmit` and `npm run build` (SC-001, SC-003)
- [ ] V002 `npx impeccable detect src/` shows no new findings (SC-002)
- [ ] V003 CHANGELOG entries for each remediation

## Not run (no browser in this sandbox)

- Keyboard walk-through of the dialog on a device
- Reduced-motion check in an OS with the setting on
- Chart legibility in both themes
- Touch and phone layout of the bottom bar and sheets

## Decisions for the product owner (not implemented)

- D001 Tracked capitals on labels: keep DESIGN.md `label-caps`, or switch to Dusk sentence case
- D002 Networth stat-card row: keep, or use one ruled list
- D003 Warm off-white background: keep the Dusk day tone, or choose another light neutral
- D004 Small button height: keep 36 px, or raise to 44 px
