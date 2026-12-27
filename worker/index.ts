/**
 * academy.zephryx.in — Cloudflare Worker entrypoint.
 *
 * The site is a static Next.js export (`next build` -> ./out) served by Workers
 * Static Assets. There is no API surface: this file sends old addresses to their
 * new page and hands every other request to env.ASSETS.fetch(), which serves the
 * static build (including out/404.html for unmatched routes, and out/_headers).
 *
 * wrangler.jsonc sets run_worker_first: true, so the redirects are checked first
 * and this stays the single place to bring an endpoint back later.
 */

/** Pages that moved for good. The browser keeps the #stage-02 part of the address by itself. */
const REDIRECTS: ReadonlyMap<string, string> = new Map([
  ['/roadmap', '/guides/'],
  ['/roadmap/', '/guides/'],
]);

interface AssetsFetcher {
  fetch: (input: Request | URL | string) => Promise<Response>;
}

interface Env {
  ASSETS: AssetsFetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const moved = REDIRECTS.get(url.pathname);
    if (moved) {
      // Move the request's own URL, so a query string is kept.
      url.pathname = moved;
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
