#!/usr/bin/env node
/**
 * Dec 2026 — every page must be prerendered before a deploy (was: 98% was enough, so up to
 * ~109 pages could go live as the bare SPA shell without anyone noticing).
 *
 *   node scripts/prerender-retry.mjs
 *
 * Runs AFTER the prerender (and, on the sharded path, after prerender-merge). Reads
 * dist/prerender-manifest.json, re-renders every route that is not "ok" once more in a fresh
 * browser (PRERENDER_ONLY), merges the result back into the manifest, and exits 1 unless
 * every route in the route list is now prerendered. On failure the deploy is blocked and the
 * live site stays on the last good version.
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(__dirname, '..', 'dist');
const MANIFEST = join(DIST, 'prerender-manifest.json');
const MAX_RETRY = 300; // more than this is a broken build, not a flaky page

const fail = msg => { console.error(`\n❌ Prerender completeness check FAILED: ${msg}`); process.exit(1); };
const load = () => JSON.parse(readFileSync(MANIFEST, 'utf-8'));
/** Pure: routes of `all` that have no "ok" entry (exported for tests). */
export const missingRoutes = (all, entries) => {
  const ok = new Set(entries.filter(e => e.status === 'ok').map(e => e.route));
  return all.filter(r => !ok.has(r));
};
/** Pure: `entries` with the retried routes replaced by their retry result (exported for tests). */
export const mergeEntries = (entries, retried) => {
  const byRoute = new Map(retried.map(e => [e.route, e]));
  const kept = entries.filter(e => !byRoute.has(e.route));
  return [...kept, ...retried];
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!existsSync(MANIFEST)) fail('dist/prerender-manifest.json not found (prerender did not run?)');
  const { getAllRoutes } = await import('./prerender-routes.mjs');
  const all = await getAllRoutes();
  const before = load();
  let missing = missingRoutes(all, before.routes);
  console.log(`\n🔁 Prerender completeness: ${all.length - missing.length}/${all.length} ok before retry`);
  if (missing.length > MAX_RETRY) fail(`${missing.length} routes missing — too many to retry (limit ${MAX_RETRY})`);
  if (missing.length) {
    console.log(`   Retrying ${missing.length}: ${missing.slice(0, 20).join(', ')}${missing.length > 20 ? ', …' : ''}`);
    // Second chance with more room: a page that needs >15s under full load gets 90s and little competition.
    const env = { ...process.env, PRERENDER_ONLY: missing.join(','), PRERENDER_TIME_LIMIT_MIN: '60', PRERENDER_ROUTE_TIMEOUT_MS: '90000', PRERENDER_CONCURRENCY: '2' };
    delete env.PRERENDER_SHARD; delete env.PRERENDER_OUT;
    const r = spawnSync(process.execPath, [join(__dirname, 'prerender.mjs')], { env, stdio: 'inherit' });
    if (r.status !== 0) fail(`retry run exited with ${r.status}`);
    const retried = load().routes.filter(e => missing.includes(e.route)); // prerender.mjs rewrote the manifest with the subset
    const routes = mergeEntries(before.routes, retried);
    const counts = { ok: 0, failed: 0, skipped: 0 };
    for (const e of routes) counts[e.status] = (counts[e.status] || 0) + 1;
    writeFileSync(MANIFEST, JSON.stringify({ ...before, ...counts, totalRoutes: all.length, routes, retried: missing.length }, null, 2), 'utf-8');
    missing = missingRoutes(all, routes);
  }
  if (missing.length) fail(`${missing.length} route(s) still not prerendered after one retry: ${missing.slice(0, 30).join(', ')}`);
  if (!existsSync(join(DIST, 'index.html'))) fail('dist/index.html missing');
  console.log(`✅ All ${all.length} routes prerendered`);
}
