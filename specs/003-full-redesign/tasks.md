# Tasks: 003 Full visual redesign

- [x] T000 Revert light colours and body type to Calm Default (commit cf47260)
- [x] T001 Foundation: shadcn-style primitives restyled to tokens (FR-001, FR-003). Primitives already exist in `src/components/ui/index.tsx` and use token classes. They are hand-built to the shadcn API, not copied from shadcn.
- [x] T002 Review magicui and shadcn licences (both MIT, via GitHub API). 21st.dev not reviewed: site unreachable (FR-006)
- [~] T003 DISCARDED by user: sign-in and 404 illustrations (unDraw not reachable)
- [~] T004 DISCARDED by user: empty-state illustrations (depends on T003)
- [x] T005 Shell and navigation reviewed. Keep the project-built raised-notch Add button, the bottom bar, and More. The Aceternity Notch source is unreachable, so it is not adopted. The floating Add button keeps DESIGN.md `0 8px 24px rgba(0,0,0,0.06)` shadow (DESIGN.md allows it for floating elements), with no border on the same edge (FR-011)
- [x] T006 Dashboard and Networth audited (FR-007): token classes only, no gradient, glow, or decorative eyebrow. Open: D002 (three stat cards on Networth) still needs your answer, and the card row is unchanged
- [x] T007 Transactions, Accounts, Credit cards, Lending audited (FR-007): tracked labels use DESIGN.md label-caps; no slop tells found
- [x] T008 Budgets, Reports, Settings audited (FR-007): same result as T007; Reports table header uses label-caps
- [x] T009 Signature applied: tabular numerals on the body, so every ₹ figure aligns (direction chosen by the user). D002 keep: three cards on Networth.
- [x] T009b Character reviewed against every heading and empty state: copy is already plain and direct. No banned words in UI text. No copy changes needed
- [x] T009a Skip to content link added to the app shell (keyboard focus order)
- [x] T009b Static focus and label audit across all pages: no unlabelled inputs, no positive tabindex, no clickable non-buttons, one h1 per page, tables use scope. Appearance radios gained arrow-key navigation (roving tabindex)
- [ ] T009c Browser check of focus order on signed-in pages (user testing)
- [x] T012 Dark palette approved 2026-12-29 and applied to :root.dark. Checked headlessly on the login page: background #0f141c and text #f3f4f6, as specified. DESIGN.md is not in the repo, so the approval is recorded in docs/design-deviations.md
- [x] T009 Motion and accessibility pass (FR-008, SC-003): reduced motion keeps fades (existing); modal focus trap and return (existing); skip link (new)
- [~] T010 Browser check (partial). User confirmed on 2026-12-29 that sign-in with email and password works against their Supabase project, so the login check is complete. Still open: sidebar, dialogs, and hide-values toggle on signed-in screens. Headless Chromium now runs from the @sparticuz/chromium npm package, with its bundled libraries (kept in /tmp, outside the repo). Verified on a 390 px viewport: /login renders in Calm Default, a protected route redirects to /login, and the 404 page renders with no page errors. NOT verified: signed-in screens, the sidebar, the dialogs, and the hide-values toggle. These need a Supabase project with a test user
- [ ] T011 CHANGELOG line per step; design-deviations.md updated
