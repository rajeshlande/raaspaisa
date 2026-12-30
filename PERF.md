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
| Load the "More" sheet only when first opened (it is the only user of the base UI drawer library) | entry 234.6 KB → 204.5 KB gzip (−13%) | kept | Largest remaining item found in a source-map breakdown. The sheet loads on first touch or focus of the More button. Focus returns to the More button on close. |
| Load the landing page only for signed-out visitors | entry 204.5 KB → 200.6 KB gzip (−2%); landing chunk 4.9 KB gzip | kept | Signed-in users never download the landing page. Visitors pay one extra 4.9 KB request on `/`. Entry is now at the 200 KB budget line (200,613 bytes gzip). |

## Remaining first-load breakdown (source-map, raw size)

- React DOM 201 KB, Supabase client about 210 KB across its parts (auth, realtime, storage, PostgREST), motion about 90 KB, React Router 37 KB, TanStack Query 32 KB, app pages 37 KB.
- The Supabase client includes realtime and storage code the app does not use. `createClient` imports them, so removing them needs a different client setup. Not attempted yet.

## Next candidates (not yet measured)

- Entry is at the budget line (200,613 bytes gzip, about 196 KiB). Further gains need the Supabase client or motion to change.
- Check the Landing page's size on its own. Visitors reach it first, so only lazy-load it if the LCP cost is acceptable.
- Runtime metrics (LCP, INP, CLS) were not measured. The sandbox has no browser, so these need a Lighthouse run on a deployed build.
