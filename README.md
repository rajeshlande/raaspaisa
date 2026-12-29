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
- **Dark mode.** Proposed palette only; see the Dark mode section below. It needs approval.

## Dark mode

Settings → Appearance offers **System**, **Light**, or **Dark**. The choice is
saved on the device. A small script in `index.html` applies it before the first
paint, so there is no flash.

**Status: the dark palette is proposed, not yet approved.** DESIGN.md says dark
mode needs paired dark tokens, reviewed against the same contrast pairs, and
not a mechanical inversion. The light palette is the normative DESIGN.md set.
The dark set in `src/index.css` (`:root.dark`) is a proposal, and it must be
approved and copied into DESIGN.md before it counts as official.

Contrast checks for the proposed dark pairs (WCAG 2.x):

| Pair | Ratio | Needs |
|---|---|---|
| on-surface on surface | 15.7:1 | 4.5:1 |
| on-surface on background | 17.2:1 | 4.5:1 |
| secondary on surface | 8.2:1 | 4.5:1 |
| muted on surface | 6.8:1 | 4.5:1 |
| on-primary on primary (button) | 16.1:1 | 4.5:1 |
| on-tertiary on tertiary (hover) | 7.4:1 | 4.5:1 |
| secondary button text | 9.0:1 | 4.5:1 |
| field border on surface | 5.7:1 | 3:1 |
| focus ring on surface | 6.8:1 | 3:1 |

Charts use a matching palette from `src/lib/theme.ts`.

## Notes / scope

- Specs: `CONSTITUTION.md` and `specs/001-raaspaisa-pwa/` (spec-kit flow).
- v1 is email/password auth, single-user (lending tracks named contacts, not
  other app accounts), INR-only, and a static SPA on Cloudflare Workers (no
  server runtime). Framework-mode SSR on Workers is a future enhancement.
