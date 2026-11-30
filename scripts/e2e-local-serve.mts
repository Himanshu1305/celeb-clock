/**
 * Local production-like server for the main Playwright suite (e2e/): runs the REAL Cloudflare
 * Worker (functions/_worker.ts — redirects, real 404s, daily injection, API routes) in Node, with
 * an ASSETS binding that serves dist/ the way Cloudflare's asset layer does for this project
 * (wrangler.toml: html_handling auto-trailing-slash, not_found_handling single-page-application).
 *
 *   npm run build:app && npx tsx scripts/e2e-local-serve.mts [port]      (default 4400)
 *
 * Why: the suite used to target staging.bornclock.com, which this build environment cannot
 * reach, and which may lag the branch under test — so failures could not be told apart from
 * stale expectations. Against this server the suite sees exactly the DOM the branch produces.
 * Things that need the live backend (Supabase auth/data, Razorpay, email) are not available
 * here; those tests skip themselves unless E2E_BACKEND=1 (see e2e/helpers/backend.ts).
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import worker from '../functions/_worker';

const PORT = Number(process.argv[2] ?? 4400);
const SERVE_ORIGIN = process.env.E2E_SERVE_HOST ?? 'https://bornclock.com';
const DIST = 'dist';
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf',
};
const file = (p: string) => existsSync(p) && statSync(p).isFile();

/** Cloudflare asset layer: auto-trailing-slash + SPA fallback. */
async function assetsFetch(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = decodeURIComponent(url.pathname);
  const send = (p: string, status = 200) => new Response(readFileSync(p), { status, headers: { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' } });
  if (path.endsWith('/')) {
    const idx = join(DIST, path, 'index.html');
    if (file(idx)) return send(idx);
  } else {
    const exact = join(DIST, path);
    if (file(exact)) return send(exact);
    if (file(join(DIST, path, 'index.html'))) return new Response(null, { status: 307, headers: { location: `${path}/${url.search}` } });
    if (file(exact + '.html')) return send(exact + '.html');
  }
  // single-page-application fallback (navigation requests only; assets 404)
  if (extname(path) && extname(path) !== '.html') return new Response('Not found', { status: 404 });
  return send(join(DIST, 'index.html'));
}

/**
 * Minimal stand-in for Cloudflare's HTMLRewriter — the worker only uses it on non-production hosts
 * to strip analytics/ad <script> tags; here we do the same removal with a regex.
 */
(globalThis as Record<string, unknown>).HTMLRewriter = class {
  on() { return this; }
  async transform(r: Response) {
    const html = (await r.text()).replace(/<script\b[^>]*(data-cf-beacon|cloudflareinsights\.com|googlesyndication\.com|googletagmanager\.com|google-analytics\.com|adsbygoogle)[^>]*>[\s\S]*?<\/script>/gi, '');
    return new Response(html, { status: r.status, statusText: r.statusText, headers: r.headers });
  }
};

const env = { ASSETS: { fetch: (r: Request | string) => assetsFetch(typeof r === 'string' ? new Request(r) : r) } };

createServer(async (req, res) => {
  try {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    // The worker sees the PRODUCTION host, so the suite tests what bornclock.com serves (real
    // robots.txt, indexable X-Robots-Tag, production-only redirects) rather than the
    // staging/preview behaviour (Disallow-all robots, noindex everywhere). E2E_SERVE_HOST overrides.
    const url = `${SERVE_ORIGIN}${req.url ?? '/'}`;
    const body = chunks.length && req.method !== 'GET' && req.method !== 'HEAD' ? Buffer.concat(chunks) : undefined;
    const r: Response = await worker.fetch(
      new Request(url, { method: req.method, headers: { ...(req.headers as Record<string, string>), host: new URL(SERVE_ORIGIN).host }, body, redirect: 'manual' }),
      env as never,
      { waitUntil() {}, passThroughOnException() {} } as never,
    );
    const headers: Record<string, string> = {};
    r.headers.forEach((v, k) => { if (k !== 'content-encoding' && k !== 'content-length') headers[k] = v; });
    // Absolute redirects to the production host stay on this server.
    if (headers.location) headers.location = headers.location.replace(/^https?:\/\/(www\.)?(staging\.)?bornclock\.com/, `http://localhost:${PORT}`);
    // Send a real Content-Length like Cloudflare does: with chunked framing Chrome leaves an
    // unread error body (e.g. a 404 the app checks with res.ok and never reads) "in flight",
    // so the page never reaches network idle.
    const buf = Buffer.from(await r.arrayBuffer());
    headers['content-length'] = String(buf.length);
    res.writeHead(r.status, headers);
    res.end(buf);
  } catch (e) {
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end(String((e as Error)?.stack ?? e));
  }
}).listen(PORT, () => console.log(`[e2e-serve] http://localhost:${PORT} (real worker + dist/)`));
