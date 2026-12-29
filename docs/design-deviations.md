# Design deviations from DESIGN.md (Calm Default)

DESIGN.md is the reference for sizes, spacing, radii, motion, and behaviour. The
product owner has made the following decisions against it. Each one is recorded here
with the date it was decided.

| Area | DESIGN.md | Applied | Decided |
| --- | --- | --- | --- |
| Colors (light and dark) | Calm Default palette; dark palette pending | Hallmark "Dusk" theme for the whole app: day tones for light, paper tones for dark. Dark muted is lifted to OKLCH 80% so it passes AA. | 2026-12-29 |
| Font family | Inter | Display: Wix Madefor Display (headings). Text: Wix Madefor Text (body). Self-hosted with @fontsource. Sizes and weights unchanged. | 2026-12-29 |
| Card corner radius | `lg` 16 px on cards | `md` 10 px on cards and surfaces (Figma card radius). Dusk's 18 px and pill buttons are not adopted. | 2026-12-29 |
| Desktop sidebar | not specified | 218 px (Figma), was 248 px | 2026-12-29 |

## Not adopted from Hallmark or Dusk

- Photographs, the hero scrim, glass panes, and their shadows. This is a dashboard, not a landing page.
- Dusk's pill buttons and 18 px card radius. The app keeps DESIGN.md's button radius and the 10 px card radius above.
- Dusk's tracked type scale. Sizes and tracking stay as DESIGN.md defines them.

## Contrast checks (WCAG AA)

Checked by OKLCH to sRGB conversion. Text pairs need 4.5:1.

- Dark: ink on paper 16.0, ink on surface 15.9, muted (80%) on paper 5.5, accent ink on accent (button) 4.8, focus accent-hi on paper 7.3.
- Light: day ink on card 20.0, day ink on background 13.9, muted on surface-muted 12.9, white on accent-deep (button) 17.3, accent-deep (focus) on card 16.7.

## Colors and signals

Colors come from the Dusk theme. Periwinkle is the accent (done, focus, primary action). Apricot is the open or waiting signal. The app has no semantic positive, negative, or warning tokens yet, so those remain an open item.

## Third-party components

Preline UI was tried and removed on 2026-12-29 (see the git history). Its paid templates
and the Pro blocks aren't licensed for this repo.
