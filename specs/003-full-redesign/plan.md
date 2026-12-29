# Plan: 003 Full visual redesign

## Resource licence register

| Resource | Use | Licence | Status |
| --- | --- | --- | --- |
| shadcn/ui | Repository licence checked via GitHub API: MIT (shadcn-ui/ui). Component structure (Button, Card, Input, Dialog, Tabs, Table, Badge, Tooltip) copied into `src/components/ui` | MIT | Allowed |
| unDraw | Illustrations for empty states, sign-in, 404 | Free for commercial use, no attribution; bans AI training and redistribution as a pack | Allowed (FR-005) |
| Aceternity UI (free tier) | Components that pass the DESIGN.md rules (for example Notch for the mobile tab bar, if it has no glow) | Aceternity licence: commercial use, no source redistribution, third-party parts keep their own licence | Allowed per component, after review |
| 21st.dev | Not reviewed; site not reachable from this sandbox | Unknown | Blocked until licence is read |
| magicui | Repository licence checked via GitHub API: MIT (magicuidesign/magicui). Per-component files not yet reviewed | MIT | Allowed; review each component before copying |
| getdesign.md, awesome-design-md | Reference only; no code copied | n/a | Reference |

## Blockers in this sandbox

- Only github.com, api.github.com, registry.npmjs.org, pypi.org, and files.pythonhosted.org are reachable. undraw.co, ui.aceternity.com, 21st.dev, and ui.shadcn.com were not reachable, so unDraw SVGs cannot be downloaded here.
- Options: (a) the user downloads the needed unDraw SVGs and adds them to `public/illustrations/`, (b) the user allows the host, or (c) phase 2 illustrations wait.

## Phases (one commit per step, each with tsc, build, and detect)

1. **Foundation.** Add the shadcn-style primitives and restyle them to tokens (FR-001, FR-003). Keep the existing API so screens do not change at once.
2. **Auth, 404, empty states.** Sign-in and 404 pages, with unDraw illustrations recoloured to tokens (FR-005). Empty states on each list.
3. **Shell and navigation.** Sidebar, mobile bar, More sheet, and the notch Add button (FR-011). Evaluate Aceternity Notch against FR-004 first.
4. **Dashboard and Networth.** Chart colours from tokens (already live). Apply the Signature ₹ figure style.
5. **Transactions, Accounts, Credit cards, Lending, Budgets, Reports, Settings.** Each screen gets the three rules (FR-007).
6. **Motion and accessibility pass.** Reduced motion (FR-008), focus order, and contrast. Known gaps stay listed.
7. **Browser check** when Chromium is available: sidebar, dialog, hide-values toggle, and the mobile bar.

## Open items

- Confirm the Character words and Signature detail (above).
- Review 21st.dev and magicui licences before using any component from them.
- Decide whether unDraw recolouring happens in SVG files (`public/`) or at render time.
