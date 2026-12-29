# Implementation Plan: UI polish

**Branch**: `arena/f3a47dd3-raaspaisa` | **Spec**: [spec.md](spec.md)

## Summary

Class-level changes across 14 files, with no structural or logic change. Each change is a search-and-replace on Tailwind classes, easy to review and revert.

## Changes

| Story | File(s) | Change |
| --- | --- | --- |
| US1 | `src/components/AppShell.tsx` | Section titles: drop `uppercase tracking-wide` |
| US1 | `src/**/*.tsx` | `font-semibold` to `font-medium` |
| US1 | `src/**/*.tsx` | `text-gray-700`, `text-gray-800` to `text-gray-900`; `text-gray-400` to `text-gray-500` |
| US2 | `src/components/ui.tsx` | Skeleton: drop `animate-pulse` and `motion-reduce:animate-none` |
| US3 | `src/components/ui.tsx`, `src/components/AppShell.tsx` | Chip and theme toggle: `rounded-full` to `rounded-lg` |
| Docs | `CHANGELOG.md` | Entry under Unreleased |

## Design decisions

- **Three text tones.** Grey 900 is primary, grey 600 secondary, grey 500 muted. Greys 700 and 800 were almost the same as 900; grey 400 matched the placeholder tone and became 500.
- **Weight 500 as the top weight.** Hierarchy comes from size. Negative balances use colour.
- **Pulse removed, not replaced.** The skeleton is already a clear loading state, and the `sr-only` label keeps it announced.

## Risks

- A visual check is still needed across mobile and desktop, both themes.
