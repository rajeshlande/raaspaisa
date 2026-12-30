# Performance log

Measured with the production build (`npm run build`). Sizes are gzipped JavaScript for the entry file that loads on the first page view. Targets come from the performance-optimization skill: entry JS under 200 KB gzipped.

## Baseline (before lazy routes)

- Entry JS: `index-*.js`, 964 KB raw, **285.6 KB gzip**. Over the 200 KB budget.
- All 41 JS chunks load eagerly except PGlite, the PDF libraries and the font subsets, which were already loaded on demand.
- Every signed-in screen was imported at startup.

## Attempts

| Idea | Baseline → Result | Verdict | Why |
|---|---|---|---|
| Lazy-load signed-in screens except the dashboard (`React.lazy`, one `Suspense` in the shell) | entry 285.6 KB → 234.6 KB gzip (−18%) | kept | Largest single saving found. The dashboard stays eager so the first signed-in screen is not delayed. |

## Next candidates (not yet measured)

- Find which libraries make up the remaining 235 KB (React DOM, Supabase client, TanStack Query, motion, base UI drawer). Candidates are the Landing page and the Supabase client, which are needed on the first page view.
- Check the Landing page's size on its own. Visitors reach it first, so only lazy-load it if the LCP cost is acceptable.
- Runtime metrics (LCP, INP, CLS) were not measured. The sandbox has no browser, so these need a Lighthouse run on a deployed build.
