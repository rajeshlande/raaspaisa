# Design deviations from DESIGN.md (Calm Default)

DESIGN.md is the reference. Each deviation below was chosen by the product owner
against the Figma reference ("Finance Management App (Community)") and is recorded here.

| Area | DESIGN.md | Applied | Decided |
| --- | --- | --- | --- |
| Heading font | Inter (h1 to h3) | Nunito for h1 to h3 (`--font-heading`). Body and labels stay Inter. Self-hosted via `@fontsource-variable/nunito`. | 2026-12-29 |
| Card corner radius | `lg` 16 px on cards | `md` 10 px on cards and surfaces (Figma card radius) | 2026-12-29 |
| Desktop sidebar | not specified | 218 px (Figma), was 248 px | 2026-12-29 |

Colors are not changed. Colors come from DESIGN.md (Calm Default), not from the Figma palette.
Gradients, blurred glass, and colored or soft drop shadows from Figma are not adopted.

## Third-party UI

Preline UI (free, npm `preline` 5.1.0) is used for its Tailwind variants (`variants.css`) and
build scanning. Its theme and colors are not used. The repo is GPL-3.0; Preline's MIT and
Fair Use terms apply to the Preline code. Attribution is in `NOTICE` and `licenses/PRELINE-LICENSE.txt`.
