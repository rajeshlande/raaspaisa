# Implementation Plan: Motion and the More sheet

**Branch**: `arena/f3a47dd3-raaspaisa` | **Spec**: [spec.md](spec.md)

## Summary

Replace the hand-built More sheet with Base UI's Drawer, give it emil-design-eng motion (ease-out, 250/200ms, transform and opacity), add press feedback to buttons and chips, and respect reduced motion. Keep frequent actions instant.

## Skill decisions

| Skill | Rule | Decision here |
| --- | --- | --- |
| pick-ui-library | Drawers and bottom sheets → Base UI Drawer | **Applied.** The More sheet is a hand-built dialog. |
| pick-ui-library | Toasts → Sonner | Not applied. Status messages are inline. |
| pick-ui-library | Charts → recharts; live → Liveline | Not applied. Dashboard bars are simple. |
| pick-ui-library | Command menu, OTP, virtualization, drag and drop | Not applied. No screen needs them. |
| pick-ui-library | State → zustand; clsx; cva | Not applied. Context and React Query cover state. |
| emil-design-eng | Frequent actions get no animation | **Applied.** Tabs and sidebar links stay instant. |
| emil-design-eng | Cheapest tool: CSS before a library | **Applied.** CSS transitions and `data-starting-style`. No `motion` package. |
| emil-design-eng | `ease-out` for entering and exiting; strong curve | **Applied.** `cubic-bezier(0.23, 1, 0.32, 1)` as a theme token. |
| emil-design-eng | Scale from 0.9 to 0.97, never 0 | **Applied.** Press uses 0.97. |
| emil-design-eng | Duration under 300ms, except sheets | **Applied.** Sheet 250/200ms; press 160ms. |
| emil-design-eng | Named transition properties | **Applied.** No `transition-all`. |
| emil-design-eng | Reduced motion ships with the animation | **Applied.** |
| apple-design | Interruptible, grab-and-reverse | **Applied** through Base UI's Drawer. |
| apple-design | Drag to dismiss | **Applied** through `swipeDirection="down"`. |
| apple-design | Momentum projection, custom springs | Not applied by hand. Base UI's swipe dismissal covers the case. |

## Changes

| Story | File | Change |
| --- | --- | --- |
| US1, US2 | `package.json`, lockfile | Add `@base-ui/react@^1.10.0` |
| US1, US2, US4 | `src/components/AppShell.tsx` | `Drawer.Root` wraps the shell; `Drawer.Trigger` on the More tab; `Drawer.Portal` with Backdrop, Viewport, Popup, Content, Title, and Close. `swipeDirection="down"`. Escape handler removed. |
| US2 | `src/index.css` | `@theme` token `--ease-out-strong`. |
| US3, US4 | `src/components/ui.tsx` | `Button` and `Chip`: `active:scale-[0.97]`, named transitions, `duration-[160ms] ease-out-strong`, `motion-reduce:active:scale-100`. |
| US5 | none | `BottomTab` and `sideLinkClass` unchanged. |
| Docs | `CHANGELOG.md` | Entry under Unreleased |

Notes:
- The drawer's swipe offset uses `transform: translateY(var(--drawer-swipe-movement-y))`. Enter and exit slides use the separate `translate` property, so they compose.
- Reduced motion uses Tailwind `motion-reduce:` variants: `translate-none` on the popup, including its starting and ending states.

## Documented exception

The sidebar's `transition-[width]` and the main column's `transition-[padding]` stay. The skill says never to animate width or padding. Here the width is the layout itself: the main column resizes with it, and a transform cannot do that. This is a separate decision for the owner.

## Risks

- Browser behaviour (focus trap, swipe, reduced motion) needs a browser check.
- A new dependency. `npm audit` must stay clean.
