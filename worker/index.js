/**
 * Cloudflare Worker: static SPA server with client-side routing fallback.
 * Serves files from the Workers Assets binding (./dist). Any unknown,
 * non-file route falls back to index.html so React Router v7 handles it.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Don't fallback for what look like real files (have an extension).
    const hasExtension = /\.[a-zA-Z0-9]+$/.test(url.pathname);

    if (!hasExtension) {
      // Try the exact path first (e.g. /dashboard).
      const page = await env.ASSETS.fetch(
        new Request(`${url.origin}${url.pathname}`, request)
      );
      if (page && page.status !== 404) return page;

      // SPA fallback.
      return env.ASSETS.fetch(new Request(`${url.origin}/index.html`, request));
    }

    const res = await env.ASSETS.fetch(request);
    if (res && res.status !== 404) return res;

    // Missing asset → 404 page shell.
    return env.ASSETS.fetch(new Request(`${url.origin}/index.html`, request));
  },
};
