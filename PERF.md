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

## Check after the credit card, account, and update work

- Entry JS: 204.8 KB gzip (686,175 bytes raw). Over the 200 KB budget again, because of the features added since the last lazy-load step. No change made yet.
- Source-map breakdown (raw): react-dom 206 KB, @supabase/auth-js 100 KB, motion-dom 77 KB, app code 66 KB, react-router 38 KB, TanStack Query 33 KB, @supabase realtime, phoenix, storage, functions, iceberg and supabase-js wrapper about 100 KB together, framer-motion 14 KB, lucide 9 KB, simple-icons 3 KB.
- The app uses only `supabase.auth.*` and `supabase.from()`. The realtime, storage, functions and iceberg code is not used.
- Measured prototype (not merged): an `AuthClient` and `PostgrestClient` in `src/lib/supabase.ts`, with the same storage key, headers, token handling and auto-refresh. Entry falls to 176.8 KB gzip (−28 KB, −14%). Build passes. Not merged: sign-in and session paths need a test on a deployed build, which this sandbox cannot reach. It still needs your approval.

## Remaining first-load breakdown (source-map, raw size)

- React DOM 201 KB, Supabase client about 210 KB across its parts (auth, realtime, storage, PostgREST), motion about 90 KB, React Router 37 KB, TanStack Query 32 KB, app pages 37 KB.
- The Supabase client includes realtime and storage code the app does not use. `createClient` imports them, so removing them needs a different client setup. Not attempted yet.

## Next candidates (not yet measured)

- Entry is at the budget line (200,613 bytes gzip, about 196 KiB). Further gains need the Supabase client or motion to change.
- Check the Landing page's size on its own. Visitors reach it first, so only lazy-load it if the LCP cost is acceptable.
- Runtime metrics (LCP, INP, CLS) were not measured. The sandbox has no browser, so these need a Lighthouse run on a deployed build.

## Supabase client slimmed (approved)

- Change: `src/lib/supabase.ts` builds only `AuthClient` (`@supabase/auth-js`) and `PostgrestClient` (`@supabase/postgrest-js`), both pinned to 2.121.0 as direct dependencies. Realtime, storage and functions are left out, because the app does not use them.
- Kept the same storage key (`sb-<ref>-auth-token`), so saved sessions still load, and the same token handling for table requests.
- Entry bundle: 204.8 KB gzip before, 177.0 KB gzip after (raw 686,175 → 585,189 bytes). Build passes.
- Checked against the mock Supabase: sign-in, session saved, Overview and table data load, no console errors. Not checked: sign-out, password reset, and a real Supabase project. Check these on the deployed build.
