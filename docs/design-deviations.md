# Design deviations from DESIGN.md (Calm Default)

DESIGN.md is the normative reference for colors, type, sizes, spacing, radii, motion, and behaviour. The product owner has made the following decisions against it. Each one is recorded here with the date it was decided.

| Area | DESIGN.md | Applied | Decided |
| --- | --- | --- | --- |
| Heading font | Inter | Nunito Variable for headings (self-hosted with @fontsource-variable). Body text uses Inter Variable. | 2026-12-29 |
| Card corner radius | `lg` 16 px on cards | `md` 10 px on cards and surfaces (Figma card radius). | 2026-12-29 |
| Desktop sidebar | not specified | 218 px (Figma), was 248 px | 2026-12-29 |

## Dark palette

Approved by the product owner on 2026-12-29, as proposed in `docs/dark-palette-proposal.md`. DESIGN.md defines light values only, so the dark values are a documented deviation and are not part of Calm Default. Contrast was checked (all pairs pass WCAG AA).

## Known gaps against DESIGN.md

- `muted` (#737373) is 4.42:1 on `background` and 4.30:1 on `surface-muted`, below the WCAG AA 4.5:1 for body text. In the app, `muted` is used only for input placeholders on white fields (4.74:1, which passes). No text sits on a grey surface in `muted`. Keep it that way until DESIGN.md is revised. This is not fixed by inventing a token.
- The `label-caps` tracked uppercase style is used on labels (DESIGN.md defines it).

## Contrast checks (WCAG AA, Calm Default light)

Computed from the DESIGN.md hex values. Text pairs need 4.5:1.

- on-surface #111827 on surface #ffffff: 17.7
- on-surface on background #f7f7f5: 16.5
- on-primary #ffffff on primary #111827: 17.7 (primary button)
- on-tertiary #ffffff on tertiary #2563eb: 5.2 (hover and accent button)
- secondary #475569 on surface: 7.6
- tertiary #2563eb on surface (focus ring and links): 5.2
- field-border #6b7280 on surface: 4.8 (above 3:1 for non-text UI)
- muted #737373: see Known gaps

## Colors and signals

Colors come from DESIGN.md (Calm Default). The primary action is ink (#111827) and the tertiary blue (#2563eb) is the hover and focus accent. DESIGN.md has no semantic positive, negative, or warning tokens, so status is shown with text and icons, never color alone. Adding those tokens is an open item for the product owner.

## Third-party components

Preline UI was tried and removed on 2026-12-29 (see the git history). Its paid templates
and the Pro blocks aren't licensed for this repo.
