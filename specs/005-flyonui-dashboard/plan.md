# Implementation Plan: FlyonUI dashboard and shell

**Branch**: `arena/f3a47dd3-raaspaisa` | **Spec**: [spec.md](spec.md)

## Summary

Install `flyonui` 2.4.1, enable it in Tailwind v4, and define the app's light and dark themes in its colour variables. Restyle the Dashboard cards, stats, and spending bars with FlyonUI classes, and the sidebar with FlyonUI `menu`. Logic, data, and empty and loading states stay the same.

## Technical Context

- React 19, Tailwind CSS 4 (`@import "tailwindcss"` in `src/index.css`), Vite 8.
- FlyonUI 2.4.1: MIT. Peer `@floating-ui/dom` is for its JavaScript components, which are not used. CSS only.
- FlyonUI's theme variables (from its `theme/light.css`, `theme/dark.css`): `--color-base-100/200/300`, `--color-base-content`, `--color-primary`, `--color-primary-content`, `--color-secondary(-content)`, `--color-accent(-content)`, `--color-neutral(-content)`, `--color-info`, `--color-success`, `--color-warning`, `--color-error` and their `-content` pairs. Shape variables: `--radius-selector`, `--radius-field`, `--radius-box`, `--size-selector`, `--size-field`, `--border`, `--depth`, `--noise`.

## Theme

The app's palette in those variables:

| Variable | Light | Dark |
| --- | --- | --- |
| `--color-base-100` (surface) | `#ffffff` | `#171d27` |
| `--color-base-200` (page) | `#f9fafb` | `#0f141c` |
| `--color-base-300` (muted, borders) | `#e5e7eb` | `#1f2734` |
| `--color-base-content` (text) | `#111827` | `#f3f4f6` |
| `--color-primary` (accent) | `#2563eb` | `#60a5fa` |
| `--color-primary-content` | `#ffffff` | `#0f141c` |
| `--color-secondary`, `--color-neutral` | greys | greys |
| `--color-success`, `--color-error` | `#15803d`, `#b91c1c` | `#4ade80`, `#fca5a5` |

Other variables (`info`, `warning`, `accent`) reuse the accent or a grey, so no second hue appears. Shape: `--radius-box: 0.75rem`, `--radius-field: 0.5rem`, `--radius-selector: 0.5rem`, `--border: 1px`, `--depth: 0`, `--noise: 0`.

The theme is placed in `index.css` after `@plugin "flyonui"`, under `:root, [data-theme=light]` and `.dark, [data-theme=dark]`, so it overrides FlyonUI's own themes.

## Changes

| Story | File | Change |
| --- | --- | --- |
| US1 | `package.json`, lockfile | Add `flyonui@^2.4.1` |
| US1 | `src/index.css` | `@plugin "flyonui";` and the theme blocks |
| US2 | `src/pages/Dashboard.tsx` | Balance and figures as `stats`; sections as `card`; spending bars as `progress progress-primary`. Data, periods, skeletons, empty states unchanged. |
| US3 | `src/components/AppShell.tsx` | Sidebar `<ul>` gets `menu`; active link gets `menu-active`. Collapse and footer unchanged. |
| Docs | `CHANGELOG.md` | Entry under Unreleased |

## Decisions

- **CSS only.** FlyonUI's JavaScript components are not imported, so no new script runs under the Content Security Policy.
- **Dashboard logic unchanged.** Only the markup and class names change. The calculations are untouched, so the figures match the previous build for the same data.
- **Bottom bar and More sheet unchanged.** The user chose the Dashboard and the shell; the mobile bar is part of the shell but was already redesigned in the motion work.
- **Template data not used.** The template's sales, profit, invoice, and avatar data is sample content and is not added.

## Risks

- FlyonUI's base styles could change spacing on existing screens. The build check and a browser check are needed.
- Dark mode depends on the `.dark` class, which the app already sets. FlyonUI's `[data-theme=dark]` selector is overridden by the same variables.
