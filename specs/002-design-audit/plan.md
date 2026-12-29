> **Superseded in part (2026-12-29):** the Dusk theme was reverted to Calm Default, which is normative. The Dusk references below are historical. R005 (Constitution amendment for Dusk) was reversed, and Principle III is back to Calm Default. See `specs/003-full-redesign/` and `docs/design-deviations.md`.

# Implementation Plan: Design audit and remediation

**Spec**: [spec.md](./spec.md)

## Approach

Fix the code-verifiable findings in dependency order: the shared dialog and styles first, then charts, then routes. Each fix is its own commit. Decisions stay with the product owner.

## Technical context

- React 19, React Router 8 (data router, route `lazy`), Tailwind 4 with `@theme` tokens, recharts 3, Vite 8.
- Tokens: `src/index.css` (`--ds-*` in `:root` and `:root.dark`, Dusk values).
- Dialog: `src/components/ui/index.tsx` (`Modal`, `useSheetGesture`).
- Charts: `src/lib/theme.ts` (`useChartColors`), used by Dashboard, Networth, Reports, Budgets.
- Routes: `src/App.tsx`.

## Changes

1. **Dialog focus** (FR-001, FR-002): `Modal` records the trigger element, traps Tab within the dialog, and restores focus on close.
2. **Reduced motion** (FR-003): drop the blanket rule; add an opacity-only fade for `.motion-enter` under reduced motion.
3. **Chart palette** (FR-004): `useChartColors` reads the computed `--ds-*` values for the resolved theme, so no hex is repeated in code.
4. **Lazy routes** (FR-005): heavy pages are loaded with route `lazy`, and the shell stays eager.
5. **Constitution** (FR-006): amend Principle III to name Dusk as the theme and Calm Default as the layout rules.

## Verification

- Typecheck and build (SC-001, SC-003).
- Impeccable `detect src/` after each change (SC-002).
- Browser checks are not run here. They are listed in tasks.md as untested.
