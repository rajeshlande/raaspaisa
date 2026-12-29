# Implementation Plan: Raas Paisa — Indian Personal Finance PWA

**Branch**: `001-raaspaisa-pwa` | **Date**: 2026-12-29 | **Spec**: [spec.md](./spec.md)

## Summary

A privacy-respecting, Indian-first personal-finance PWA covering income/expense,
networth, credit-card tracking, and friends/family lending/borrowing. Data lives
in Supabase Postgres with per-user Row Level Security; the UI is a Vite + React
SPA styled with shadcn-style components themed to the repo's Calm Default
design tokens, deployed as a static build on Cloudflare Workers.

## Technical Context

**Language/Version**: TypeScript 7, React 19

**Primary Dependencies**: Vite 8, React Router v8 (data routers), TanStack Query
v5, Tailwind CSS 4, Drizzle ORM 0.45 (+ drizzle-kit), `@supabase/supabase-js`
v2, `recharts` (charts), `lucide-react` (icons), `class-variance-authority` +
`tailwind-merge` (shadcn-style variants), `date-fns` (dates), `vite-plugin-pwa`.

**Storage**: Supabase Postgres (hosted). Auth via Supabase Auth. All access
from the browser client, guarded by RLS.

**Testing**: `tsc --noEmit` (typecheck) and `vite build` as the build gate;
manual verification of dashboard math on first run.

**Target Platform**: Cloudflare Workers serving a static SPA (`dist/`) with SPA
fallback; installable PWA on mobile/desktop.

**Project Type**: web-app (SPA) + PWA

**Performance Goals**: LCP < 2.5s on mid-tier 4G; usable offline shell.

**Constraints**: No secrets in repo; anon key only in browser; RLS-enforced
isolation; INR formatting; reduced-motion respected; WCAG AA contrast.

**Scale/Scope**: Single-user personal finance; 5 modules; ~12 routes.

## Constitution Check

- I (Indian-first/INR/RLS): satisfied — INR formatting, RLS on every table.
- II (single source of truth): satisfied — `db/schema.ts` drives the SQL
  migration.
- III (Calm Default hybrid): satisfied — Tailwind theme from DESIGN.md tokens;
  shadcn structure; reduced-motion honored.
- IV (PWA/mobile-first): satisfied — vite-plugin-pwa, bottom-tab nav on mobile.
- V (SDD): satisfied — constitution/spec/plan/tasks/implement.
- VI (secrets): satisfied — `.env` gitignored; anon key only; no service role
  in client.
- VII (versioning): satisfied — CalVer + Conventional Commits + CHANGELOG.

No constitution violations.

## Project Structure

### Documentation (this feature)

```text
specs/001-raaspaisa-pwa/
├── spec.md              # Feature specification
├── plan.md              # This file
├── tasks.md             # Implementation task list
└── research.md          # Decisions & tradeoffs (this plan's notes)
```

### Source Code (repository root)

```text
src/
├── main.tsx                 # Entry, providers (QueryClient, Auth, Toast, Router)
├── App.tsx                  # createBrowserRouter + protected routes
├── index.css                # Tailwind + Calm Default base + motion + reduced-motion
├── lib/
│   ├── supabase.ts          # Browser supabase client (env-driven)
│   ├── queryClient.ts       # TanStack Query client
│   ├── utils.ts             # cn(), id helpers
│   ├── currency.ts          # INR format / parse
│   ├── date.ts              # date helpers (en-IN)
│   └── types.ts             # Shared TS types
├── hooks/
│   ├── auth.tsx             # AuthProvider + useAuth + RequireAuth
│   ├── useAccounts.ts
│   ├── useCategories.ts
│   ├── useTransactions.ts
│   ├── useContacts.ts
│   ├── useLoans.ts          # loans + repayments + outstanding
│   ├── useNetworth.ts       # snapshots + computed
│   └── useCreditCards.ts    # cards + utilization + due
├── components/
│   ├── ui/                  # button, card, input, select, dialog, sheet,
│   │                        #   table, badge, tabs, toast, skeleton,
│   │                        #   empty-state, nav, stat-card
│   └── layout/              # app-shell, sidebar, bottom-nav, page-header
└── pages/
    ├── dashboard.tsx
    ├── transactions.tsx
    ├── accounts.tsx
    ├── networth.tsx
    ├── credit-cards.tsx
    ├── lending.tsx          # loans (lent + borrowed) + repayments
    ├── contacts.tsx
    ├── settings.tsx
    ├── auth/login.tsx
    ├── auth/register.tsx
    └── not-found.tsx

db/
├── schema.ts                # Drizzle schema (source of truth)
└── drizzle.config.ts

db/schema.sql               # SINGLE SOURCE OF TRUTH: tables, RLS, trigger, seeds (versioned)

public/
├── manifest.webmanifest
├── robots.txt
├── favicon.svg
└── icon-192.svg / icon-512.svg

worker/index.js             # Cloudflare Worker: SPA fallback to dist/
wrangler.toml               # Cloudflare Workers config (assets = dist)
index.html
vite.config.ts
src/index.css          # Tailwind v4 @theme (Calm Default tokens)
postcss.config.js
tsconfig.json / tsconfig.node.json
package.json
.env.example
```

**Structure Decision**: Single SPA project at repo root (Vite). The Cloudflare
Worker is a thin static-file server with SPA fallback; no server runtime logic
in v1, so `db/schema.sql` is the schema source of truth, Drizzle provides types, and Supabase JS handles
runtime CRUD under RLS.

## Complexity Tracking

No constitution violations; no justified complexity additions. The SPA-on-
Workers decision avoids a server runtime and keeps RLS as the sole security
boundary, which is simpler and more secure than a Worker API holding a
service-role key.

## Key Decisions / Tradeoffs (research.md summary)

1. **SPA (not RR7 framework mode / TanStack Start SSR)** — Chosen for runnability
   and security: client-only access under RLS means no server secret handling.
   RR7 is still used (data routers, `createBrowserRouter`). SSR-on-Workers is a
   documented future enhancement.
2. **Supabase JS client + RLS** over a Drizzle server client — avoids shipping a
   service-role key; RLS enforces isolation. Drizzle remains the schema/migration
   authority.
3. **Hand-built shadcn-style components** themed to Calm Default tokens — avoids
   Radix version drift and guarantees the build, while matching shadcn structure
   and astryx patterns.
4. **Credit-card balance model** — `accounts.balance` holds amount owed
   (positive) for credit cards; spends add, payments subtract; utilization =
   balance / credit_limit.
5. **Loan interest** — v1 supports `none` and `simple` (rate %) with outstanding
   = principal (+ simple interest to date) − repayments; full amortization is
   future work.
