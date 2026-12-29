# Tasks: 003 Full visual redesign

- [x] T000 Revert light colours and body type to Calm Default (commit cf47260)
- [x] T001 Foundation: shadcn-style primitives restyled to tokens (FR-001, FR-003). Primitives already exist in `src/components/ui/index.tsx` and use token classes. They are hand-built to the shadcn API, not copied from shadcn.
- [x] T002 Review magicui and shadcn licences (both MIT, via GitHub API). 21st.dev not reviewed: site unreachable (FR-006)
- [~] T003 DISCARDED by user: sign-in and 404 illustrations (unDraw not reachable)
- [~] T004 DISCARDED by user: empty-state illustrations (depends on T003)
- [x] T005 Shell and navigation reviewed. Keep the project-built raised-notch Add button, the bottom bar, and More. The Aceternity Notch source is unreachable, so it is not adopted. The floating Add button keeps DESIGN.md `0 8px 24px rgba(0,0,0,0.06)` shadow (DESIGN.md allows it for floating elements), with no border on the same edge (FR-011)
- [ ] T006 Dashboard and Networth screens (FR-007)
- [ ] T007 Transactions, Accounts, Credit cards, Lending screens (FR-007)
- [ ] T008 Budgets, Reports, Settings, Configuration screens (FR-007)
- [ ] T009 Motion and accessibility pass (FR-008, SC-003)
- [ ] T010 Browser check when Chromium is available (SC-001 to SC-004 on the rendered app)
- [ ] T011 CHANGELOG line per step; design-deviations.md updated
