# Raas Paisa

An Indian-first personal-finance PWA: track **income & expense**, **networth**,
**credit cards**, and **friends/family lending & borrowing** with settlements.
Built with TypeScript, Vite, React Router v8, TanStack Query, Tailwind CSS,
Drizzle ORM, and Supabase, deployable on **Cloudflare Workers** as a PWA.

> Design follows the repository `DESIGN.md` (Calm Default) tokens via shadcn-
> style components. All personal data is isolated per-user with Supabase Row
> Level Security.

## Tech stack

| Concern        | Choice |
|----------------|--------|
| Language       | TypeScript 7 |
| Build          | Vite 8 |
| UI             | React 19 + Tailwind CSS 4 (Calm Default `@theme` tokens) |
| Routing        | React Router v8 (data routers) |
| Data fetching  | TanStack Query v5 |
| Backend / DB   | Supabase (Postgres + Auth) |
| Schema / types | Drizzle ORM (`db/schema.ts` → SQL migration) |
| Charts         | Recharts |
| PWA            | vite-plugin-pwa |
| Deploy         | Cloudflare Workers (static SPA from `dist/`) |

## Prerequisites

- Node.js ≥ 20
- A Supabase project (free tier is fine)

## Setup

```bash
npm install
cp .env.example .env.local    # then fill in your Supabase values
```

`.env.local` (git-ignored, read automatically by Vite):

```bash
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Restart `npm run dev` after editing it, because Vite reads env files at startup.
Use `.env.local` rather than `.env` for personal values. Both are git-ignored,
but `.env.local` is Vite's convention for local-only settings. Never put the
service-role key in any of these files.

### 1. Create the database

The database schema is defined in one file, `db/schema.sql` (version
1.0.0 at the top). In the Supabase dashboard, open **SQL Editor**, paste that
file, and run it. It is safe to run again: it creates what is missing and
updates the policies and triggers. It never drops user data.

### 2. Run locally

```bash
npm run dev        # http://localhost:5173
```

### 3. Build & preview

```bash
npm run build      # typecheck + bundle to dist/
npm run preview
```

## Database workflow

`db/schema.sql` is the **single source of truth** for the database. It is
versioned with semver and has a changelog at the top.

- To change the schema, edit `db/schema.sql` only. Keep it idempotent (`if not
  exists`, `drop policy if exists`, and so on). Bump the version and add a
  changelog line.
- Mirror table changes in `db/schema.ts`, which holds Drizzle types only, in the
  same commit.
- Apply it by pasting the file into the Supabase SQL Editor.
- Do not add migration folders or `drizzle-kit generate` output. Those would
  create a second history.

The app talks to Supabase with the anon key under RLS, so no service-role key is
needed in the browser.

## Deploy to Cloudflare Workers

```bash
npm run build
npx wrangler login            # one-time
npx wrangler deploy           # serves dist/ via worker/index.js SPA fallback
```

Set the same two `VITE_SUPABASE_*` values as build environment variables in
your Cloudflare project. Vite inlines them at build time, so they must be set
before `npm run build`. `wrangler.toml`
already points the Worker's `assets` at `./dist`.

## Project layout

```
src/
  lib/         supabase client, query client, currency/date utils, types
  hooks/       auth + per-module TanStack Query hooks
  components/  ui/ (shadcn-style, Calm Default) + layout/
  pages/       dashboard, transactions, accounts, networth,
               credit-cards, lending, contacts, settings, auth, not-found
db/            schema.sql (single source of truth) + schema.ts (types)
worker/        Cloudflare Worker (SPA fallback)
specs/         spec-kit planning docs (spec / plan / tasks)
```

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Vite dev server |
| `npm run build` | `tsc --noEmit` + `vite build` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Typecheck only |

## Known design gaps (flagged, not invented)

Per `DESIGN.md` → Known gaps, these are not defined in the design system and
are intentionally not added as tokens:

- **Semantic positive/negative colors.** Flows use a `+` / `−` sign and text
  labels instead of green/red. Add tokens to DESIGN.md before introducing them.
- **Chart palette.** Charts reuse `primary` and `muted` from `src/lib/theme.ts`.
- **Form error component.** Errors render as `role="alert"` text below the field.
- **Dark mode.** Not defined; the app is light-only (`color-scheme: light`).

## Notes / scope

- Specs: `CONSTITUTION.md` and `specs/001-raaspaisa-pwa/` (spec-kit flow).
- v1 is email/password auth, single-user (lending tracks named contacts, not
  other app accounts), INR-only, and a static SPA on Cloudflare Workers (no
  server runtime). Framework-mode SSR on Workers is a future enhancement.
