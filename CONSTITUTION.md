# Raas Paisa Constitution

> Project principles for the Raas Paisa personal-finance PWA. This constitution
> supersedes ad-hoc decisions; amendments require a documented reason and a
> migration note in the spec that introduced the change.

## Core Principles

### I. Indian-first, privacy-respecting finance
The product is built for Indian households: INR is the default currency
(`Intl.NumberFormat('en-IN')`, lakhs/crores grouping), dates follow `en-IN`,
and terminology uses Indian concepts (credit-card billing/due cycles, friends &
family lending). All personal financial data is isolated per-user with
Supabase Row Level Security — the app never reads another user's rows. No
personal data leaves Supabase except through first-party queries.

### II. Single source of truth for data
`db/schema.sql` is the single source of truth for the database. It is versioned
(semver, changelog at the top) and idempotent, so it both creates a new database
and upgrades an existing one. There are no migration folders. Client data access
goes through `@supabase/supabase-js` with RLS. Drizzle (`db/schema.ts`) provides
TypeScript types only, and must mirror `db/schema.sql` in the same commit.

### III. Calm Default layout, Dusk theme (hybrid)
UI uses shadcn-style component structure and astryx component patterns. The
layout, spacing, radii, and motion rules come from the repository `DESIGN.md`
(Calm Default). Colors and type come from the Hallmark "Dusk" theme, adopted
for the whole app on 2026-12-29 by product decision. Each deviation from
`DESIGN.md` is recorded in `docs/design-deviations.md`. No hex values in
components; all colors, spacing, radii, and motion reference the Tailwind theme
in `src/index.css`. One filled primary action per screen, calm borders (gap and
shade before lines), 220ms enter / 140ms exit motion on
`cubic-bezier(0.2,0.8,0.2,1)`. `prefers-reduced-motion` keeps state feedback as
fades and removes movement. Status is never conveyed by color alone.

### IV. PWA, offline-capable, mobile-first
The app is an installable PWA (manifest + service worker via `vite-plugin-pwa`),
works on slow 4G, and is usable on a phone in one hand. Navigation is a sidebar
on desktop and a bottom tab bar on mobile. Every list and dynamic widget defines
a loading skeleton and a per-feature empty state (never "No data").

### V. Test-after, converge (Spec-Driven Development)
Follow the spec-kit flow: constitution → spec → plan → tasks → implement →
converge. Each user story is independently testable and delivers value alone.
Build the broad MVP (all five modules) but keep each module's core journey
shippable on its own.

### VI. Security & secrets discipline
Secrets (Supabase URL/keys) live only in `.env` (gitignored) and Cloudflare
environment variables — never committed. The anon key is safe in the browser
because RLS enforces isolation; the service-role key is never shipped to the
client. Security headers and a custom 404 are part of the deploy config.

### VII. Versioning & changelog
This is a continuously-deployed web app. Use CalVer
(`YYYY.0M.0D` + short git hash) for releases per the workspace versioning
guide, Conventional Commits for history, and a root `CHANGELOG.md`. Branching
follows GitHub Flow on `main`.

## Technical Constraints

- Stack: TypeScript, Vite, React 19, React Router v8 (library/data mode),
  TanStack Query v5, Tailwind CSS v4, Drizzle ORM, `@supabase/supabase-js`.
- Deploy target: Cloudflare Workers serving the static SPA build from `dist/`
  (`wrangler.toml` + `worker/index.js` SPA fallback). No server runtime in v1.
- Charts: a single primary chart per dashboard view; recharts for trends.

## Development Workflow

- `npm run dev` (Vite), `npm run build` (typecheck + bundle), `npm run preview`.
- Schema changes: edit `db/schema.sql` (idempotent, versioned, changelogged),
  then mirror the change in `db/schema.ts`. Apply by running the file in the
  Supabase SQL Editor.
- `npm run lint` runs `tsc --noEmit`; keep it clean.
- Every PR documents its spec/plan impact and updates the changelog.

**Version**: 1.0.0 | **Ratified**: 2026-12-29 | **Last Amended**: 2026-12-29
