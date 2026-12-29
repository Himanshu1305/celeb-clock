#!/usr/bin/env node
/**
 * Build-time prerender pipeline using puppeteer-core + @sparticuz/chromium.
 * Runs after vite build: for each public route, captures the rendered HTML
 * and writes it to dist/{route}/index.html so bots see content immediately.
 *
 * Usage: node scripts/prerender.mjs
 * Called from: npm run build (via "vite build && node scripts/prerender.mjs")
 *
 * Safety: if chromium cannot launch, prints a loud warning and exits 0.
 * Per-route failures are logged and skipped — build never fails.
 */

import { tidyHead } from './lib/headLength.mjs';
import { createServer } from 'http';
import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync } from 'fs';
import { resolve, dirname, join, extname } from 'path';
import { fileURLToPath } from 'url';
import { getTitleForRoute, bornOnTitle } from './prerender-titles.mjs';
import { finalizeHead, pickCanonical, hasJsonLdType } from './lib/headDedupe.mjs';
import { pageLangForPath, withHtmlLang } from '../src/lib/seo/pageLang.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DIST = join(ROOT, 'dist');
// Sharding (2026-10-23): CI splits the routes across parallel runners so the whole
// site fits inside the time budget. PRERENDER_SHARD="i/N" (0-based) renders every
// N-th route starting at i; PRERENDER_OUT sends the generated HTML + this shard's
// manifest to a separate folder that the deploy job merges onto dist/
// (scripts/prerender-merge.mjs). Unset = render everything straight into dist/.
const SHARD = (() => {
  const m = String(process.env.PRERENDER_SHARD || '').match(/^(\d+)\/(\d+)$/);
  if (!m) return null;
  const index = Number(m[1]), count = Number(m[2]);
  if (!(count >= 1 && index < count)) throw new Error(`bad PRERENDER_SHARD ${process.env.PRERENDER_SHARD}`);
  return { index, count };
})();
const OUT = process.env.PRERENDER_OUT ? resolve(process.env.PRERENDER_OUT) : DIST;
const MANIFEST_NAME = SHARD ? `prerender-manifest.shard-${SHARD.index}.json` : 'prerender-manifest.json';

import { cpus } from 'os';
// Rendering is CPU-bound: more tabs than ~2 per core only adds contention.
// PRERENDER_CONCURRENCY overrides it (the retry pass in prerender-retry.mjs uses 2).
const CONCURRENCY = Number(process.env.PRERENDER_CONCURRENCY) || Math.max(2, Math.min(8, cpus().length * 2));
// 2026-10-23: was 25 min, which skipped ~2,300 of 3,211 routes every build. With
// request blocking + a worker pool (below) a full run fits well inside this budget.
// Override with PRERENDER_TIME_LIMIT_MIN.
const TOTAL_TIME_LIMIT_MS = Number(process.env.PRERENDER_TIME_LIMIT_MIN || 45) * 60 * 1000;
// 15s: keep per-route timeouts CHEAP so a burst of slow network-heavy routes can't
// consume the total time budget and cause later routes to be skipped. Routes that
// time out fall back to SPA rendering at runtime (assets not_found_handling=SPA).
// PRERENDER_ROUTE_TIMEOUT_MS overrides it: the retry pass gives the few slow pages 90s each.
const ROUTE_TIMEOUT_MS = Number(process.env.PRERENDER_ROUTE_TIMEOUT_MS) || 15_000;
const startTime = Date.now();

// ── Static file server with SPA fallback ─────────────────────────────────────
async function startStaticServer(port) {
  const indexHtml = readFileSync(join(DIST, 'index.html'), 'utf-8');

  const mimeTypes = {
    '.html': 'text/html',
    '.js':   'application/javascript',
    '.mjs':  'application/javascript',
    '.css':  'text/css',
    '.json': 'application/json',
    '.png':  'image/png',
    '.jpg':  'image/jpeg',
    '.svg':  'image/svg+xml',
    '.ico':  'image/x-icon',
    '.woff': 'font/woff',
    '.woff2':'font/woff2',
    '.ttf':  'font/ttf',
    '.webp': 'image/webp',
  };

  const fileCache = new Map();
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      let urlPath = req.url.split('?')[0];
      if (urlPath === '/') urlPath = '/index.html';

      // Try exact file first
      const filePath = join(DIST, urlPath);
      if (existsSync(filePath) && !filePath.endsWith('/')) {
        try {
          const data = fileCache.get(filePath) ?? readFileSync(filePath);
          fileCache.set(filePath, data);
          const ext = urlPath.slice(urlPath.lastIndexOf('.'));
          const ct = mimeTypes[ext] || 'application/octet-stream';
          // Hashed /assets/ files never change within a build: let Chrome cache them
          // (and reuse its compiled-code cache) across routes instead of re-downloading
          // and re-compiling ~2 MB of JS for every one of ~3,200 pages.
          const headers = { 'Content-Type': ct };
          if (urlPath.startsWith('/assets/')) headers['Cache-Control'] = 'public, max-age=31536000, immutable';
          res.writeHead(200, headers);
          res.end(data);
          return;
        } catch {}
      }

      // SPA fallback
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(indexHtml);
    });

    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

// ── Per-route OG share card resolver ──────────────────────────────────────────
// scripts/generate-og-cards.mts writes branded 1200x630 WebP cards into dist/og/
// (one per page type) BEFORE this prerender runs. Map a route to its card by
// building candidate paths and returning the first that exists on disk; anything
// without a bespoke card falls back to the refreshed default. Absolute https URLs.
function ogImageForRoute(route) {
  const base = 'https://bornclock.com/og/';
  const candidates = [];
  let m;
  if ((m = route.match(/^\/born-on\/([a-z]+-\d+)(?:\/india)?$/))) candidates.push(`born-on/${m[1]}.webp`);
  // B24: celebrity share cards, and the date card for /birthday/:m/:d.
  if ((m = route.match(/^\/celebrity\/([^/]+)$/))) candidates.push(`celebrity/${m[1]}.webp`);
  if ((m = route.match(/^\/born-in-([a-z]+)$/)))       candidates.push(`month/${m[1]}.webp`);
  if ((m = route.match(/^\/zodiac\/([a-z]+)$/)))        candidates.push(`zodiac/${m[1]}.webp`);
  if ((m = route.match(/^\/blog\/([a-z0-9-]+)$/)))      candidates.push(`blog/${m[1]}.webp`);
  // Country longevity pages (multi-segment)
  if (route.match(/^\/life-expectancy-(india|usa|japan|uk|australia|canada|germany|china|singapore|brazil)$/))
    candidates.push('fitness/country-longevity.webp');
  // Hindi pages (multi-segment)
  if (route.match(/^\/(meri-umar-kitni-hai|jivan-kal-calculator|rashifal-by-date-of-birth|biological-age-hindi)$/))
    candidates.push('fitness/hindi.webp');
  // Life expectancy India vs USA comparison page
  if (route === '/life-expectancy-india-vs-usa')
    candidates.push('fitness/country-longevity.webp');
  // Biological age vs chronological (multi-segment)
  if (route === '/biological-age-vs-chronological-age')
    candidates.push('fitness/biological-age-vs-chronological-age.webp');
  // Sun vs moon sign (multi-segment)
  if (route === '/sun-vs-moon-sign')
    candidates.push('fitness/sun-vs-moon-sign.webp');
  // Best X calculator pages
  if (route.match(/^\/(best-age-calculator|best-life-expectancy-calculator|best-birthday-calculator|best-biological-age-calculator|best-numerology-calculator)$/))
    candidates.push('fitness/answers.webp');
  // Single-segment fitness/rhythm pages (e.g. /energy-forecast) — cards keyed by slug.
  if ((m = route.match(/^\/([a-z0-9-]+)$/)))            candidates.push(`fitness/${m[1]}.webp`);
  for (const c of candidates) {
    if (existsSync(join(DIST, 'og', c))) return base + c;
  }
  return base + 'default.webp';
}

// ── Per-route WhatsApp-optimised social descriptions ──────────────────────────
// react-helmet-async does NOT flush per-route og:description before the outerHTML
// capture, so the base index.html default leaks onto every route (the same leak the
// canonical/og:image injection already fixes). For these high-value share pages we
// inject a punchy, curiosity-driven og/twitter:description here. The keyword-rich
// SEO <meta name="description"> (from prerender-titles) is deliberately left intact.
const OG_DESCRIPTIONS = {
  '/life-expectancy': 'Harvard tracked 123,000 people for 30 years. 5 habits add 14 years to life. Find out where you stand — free.',
  '/biological-age': 'How does your body compare with your age? A free 15-question lifestyle and fitness estimate — not a lab test.',
  '/gift': "A 9-section personalised birthday report built from their date of birth. The most thoughtful gift they'll get this year.",
  '/coach': 'Your personalised longevity plan — built from your birthday and your habits. Start adding years today. Free.',
  '/celebrity-birthday': '50,000+ celebrities in our database. Find out which famous actor, athlete, or scientist shares your exact birthday.',
  '/generation': 'Gen Z, Millennial, Gen X, Boomer — find out which generation you belong to and what shaped the way you see the world.',
  '/age-calculator': "You're not just 30 years old. You've lived 10,957 days. 946 million seconds. Find your exact age — live, free.",
};

// ── Prerender a single route ──────────────────────────────────────────────────
// Only content-bearing requests are allowed during prerender. Images, fonts and
// media never change the HTML we capture, and third-party scripts (analytics,
// consent, ads, Google Fonts) only delay networkidle0. Supabase and the Wikimedia
// APIs ARE allowed because some pages render data from them (celebrity lists,
// on-this-day events).
const BLOCKED_TYPES = new Set(['image', 'media', 'font']);
function isAllowedRequest(req, baseUrl) {
  if (BLOCKED_TYPES.has(req.resourceType())) return false;
  const u = req.url();
  if (u.startsWith(baseUrl) || u.startsWith('data:') || u.startsWith('blob:')) return true;
  try {
    const host = new URL(u).hostname;
    return host.endsWith('.supabase.co') || host === 'api.wikimedia.org' || host.endsWith('.wikipedia.org');
  } catch { return false; }
}

async function prerenderRoute(page, baseUrl, route) {
  const url = `${baseUrl}${route}`;
  try {
    await page.setRequestInterception(true);
    page.on('request', req => {
      if (req.isInterceptResolutionHandled()) return;
      if (isAllowedRequest(req, baseUrl)) req.continue(); else req.abort();
    });
    // Suppress client-only personalisation sections (e.g. CountryExtrasSection)
    // from appearing in the prerendered HTML snapshot.
    await page.evaluateOnNewDocument(() => { window.__PRERENDER__ = true; });
    await page.goto(url, { waitUntil: 'networkidle0', timeout: ROUTE_TIMEOUT_MS });
    // 500ms settle — let React finish any pending microtask/rAF work after network idle
    await page.evaluate(() => new Promise(r => setTimeout(r, 500)));

    // For born-on routes: extract first 3 celebrity names from the live DOM
    // (Supabase fetch has completed by networkidle0; names are in .glass-card h3)
    let celebNames = [];
    if (route.startsWith('/born-on/') && route !== '/born-on') {
      celebNames = await page.evaluate(() =>
        Array.from(document.querySelectorAll('.glass-card h3')).slice(0, 3).map(el => el.textContent.trim())
      ).catch(() => []);
    }

    // Capture full serialized HTML
    const rawHtml = await page.evaluate(() => document.documentElement.outerHTML);

    // ── Title + description injection (bypasses react-helmet-async rAF timing) ──
    const meta = getTitleForRoute(route);
    let html = rawHtml;

    if (meta) {
      // B23: global born-on pages lead with the top celebrity once the DOM has the names.
      // Inject title — replace whatever <title> the SPA default left in the HTML
      const escapedTitle = meta.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapedTitle}</title>`);

      // Build description — for born-on pages, prepend real celebrity names if available
      let desc = meta.description;
      if (meta._month && celebNames.length > 0) {
        desc = `Famous people born on ${meta._month} ${meta._day} (${meta._zodiac}) include ${celebNames.join(', ')}. Zodiac, birthstone, day-of-year facts, and birthday insights at BornClock.`;
      }
      const escapedDesc = desc.replace(/"/g, '&quot;');

      // Replace meta description content attribute (handles either attribute order)
      html = html.replace(
        /(<meta\s+[^>]*name="description"[^>]*content=")[^"]*(")/i,
        `$1${escapedDesc}$2`
      );
      html = html.replace(
        /(<meta\s+[^>]*content=")[^"]*("\s+name="description"[^>]*)/i,
        `$1${escapedDesc}$2`
      );

      // Keep og/twitter titles in sync with the per-route <title>.
      html = html.replace(/(<meta property="og:title" content=")[^"]*(")/i, `$1${escapedTitle}$2`);
      html = html.replace(/(<meta name="twitter:title" content=")[^"]*(")/i, `$1${escapedTitle}$2`);

      // Keep og/twitter descriptions in sync with the per-route SEO description.
      // Without this the base index.html default og:description leaks onto every
      // prerendered page (react-helmet-async does not flush per-route og:description
      // before the outerHTML capture). Routes with a share-optimised entry in
      // OG_DESCRIPTIONS override this below, so this only fills the gap for the rest.
      html = html.replace(/(<meta property="og:description" content=")[^"]*(")/i, `$1${escapedDesc}$2`);
      html = html.replace(/(<meta name="twitter:description" content=")[^"]*(")/i, `$1${escapedDesc}$2`);
    }

    // Dec 2026: titles ≤ 65 / descriptions ≤ ~160 characters (scripts/lib/headLength.mjs).
    html = tidyHead(html);

    // ── Form controls wait for the app ──────────────────────────────────────────
    // The prerendered page is static until the app's code loads (createRoot then replaces it),
    // so anything typed or clicked in that window was silently lost. Disable the form controls
    // in the served HTML; the live page renders its own, enabled ones. Text and links unaffected.
    {
      const r0 = html.indexOf('<div id="root">');
      if (r0 >= 0) {
        const head = html.slice(0, r0), body = html.slice(r0);
        html = head + body.replace(/<(input|select|textarea|button)\b(?![^>]*\sdisabled)([^>]*)>/gi, '<$1 disabled data-bc-wait=""$2>');
      }
    }

    // ── Served-head marker ──────────────────────────────────────────────────────
    // src/components/SEO.tsx keeps this page's served <title>/description (the tuned values
    // above, or the Worker's daily injection) on the first render of THIS route instead of
    // letting the page component overwrite them. Drop any marker inherited from the shell
    // (the SPA fallback is the prerendered home page).
    html = html.replace(/<meta name="bc-head"[^>]*>\s*/gi, '');
    html = html.replace('</head>', `<meta name="bc-head" content="${route}" /></head>`);

    // ── Canonical + og/twitter URL (Batch 7) ──────────────────────────────────
    // The base index.html's home canonical/og:url/twitter:url sit next to the
    // page's own react-helmet (data-rh) tags. Pick ONE canonical — the page's own
    // <SEO canonicalUrl> when it rendered one (some pages deliberately point
    // elsewhere), else the route's trailing-slash self URL — and finalizeHead()
    // below collapses all three tags to that single value.
    const canonicalUrl = pickCanonical(html, route);

    // ── Per-page-type OG share card (og:image + twitter:image) ─────────────────
    // The page ends up with TWO image tags — the static one from index.html and a
    // react-helmet-async duplicate (data-rh, attribute order varies) — so a single
    // ordered regex can't catch both. Strip every og:image / twitter:image tag
    // (the quote after :image spares og:image:width/:height and twitter:image:alt)
    // then inject exactly one branded, page-specific card. Absolute https URL.
    // B20: a page that asks for its own card (<SEO ogImage>) keeps it when the route has
    // no bespoke card — e.g. the vedic pages' /og/vedic.png — as long as the file exists.
    let ogImage = ogImageForRoute(route);
    if (ogImage.endsWith('/og/default.webp')) {
      for (const tag of html.match(/<meta\b[^>]*property="og:image"[^>]*>/gi) || []) {
        const own = (tag.match(/content="https:\/\/bornclock\.com\/og\/([^"]+)"/) || [])[1];
        if (own && !own.startsWith('default.') && !own.includes('..') && existsSync(join(DIST, 'og', own))) { ogImage = `https://bornclock.com/og/${own}`; break; }
      }
    }
    html = html.replace(/<meta\b[^>]*\b(?:property="og:image(?::width|:height)?"|name="twitter:image(?::alt)?")[^>]*>\s*/gi, '');
    const cardMeta =
      `<meta property="og:image" content="${ogImage}" />` +
      `<meta property="og:image:width" content="1200" />` +
      `<meta property="og:image:height" content="630" />` +
      `<meta name="twitter:image" content="${ogImage}" />` +
      `<meta name="twitter:image:alt" content="BornClock" />`;
    html = html.replace('</head>', `${cardMeta}</head>`);

    // ── Per-route WhatsApp-optimised social description (og/twitter:description) ──
    const socialDesc = OG_DESCRIPTIONS[route];
    if (socialDesc) {
      const escSocial = socialDesc
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      html = html.replace(/<meta\b[^>]*\bproperty="og:description"[^>]*>\s*/gi, '');
      html = html.replace(/<meta\b[^>]*\bname="twitter:description"[^>]*>\s*/gi, '');
      html = html.replace('</head>',
        `<meta property="og:description" content="${escSocial}" />` +
        `<meta name="twitter:description" content="${escSocial}" /></head>`);
    }

    // ── Homepage social title/description (brand tagline) ──────────────────────
    // getTitleForRoute('/') is null, so the block above never rewrites the home meta,
    // and the page ends up with TWO og:title tags (static index.html + react-helmet).
    // Strip both og/twitter title+description and inject one clean branded set. The
    // <title> (SEO) is deliberately left untouched.
    if (route === '/') {
      const ogT = 'BornClock — Know Your Time. Live It Well.';
      const ogD = 'Celebrity birthday twins, biological age, life expectancy, zodiac &amp; numerology — all from your birth date. Free.';
      html = html.replace(/<meta\b[^>]*\bproperty="og:title"[^>]*>\s*/gi, '');
      html = html.replace(/<meta\b[^>]*\bname="twitter:title"[^>]*>\s*/gi, '');
      html = html.replace(/<meta\b[^>]*\bproperty="og:description"[^>]*>\s*/gi, '');
      html = html.replace(/<meta\b[^>]*\bname="twitter:description"[^>]*>\s*/gi, '');
      const brand =
        `<meta property="og:title" content="${ogT}" />` +
        `<meta name="twitter:title" content="${ogT}" />` +
        `<meta property="og:description" content="${ogD}" />` +
        `<meta name="twitter:description" content="${ogD}" />`;
      html = html.replace('</head>', `${brand}</head>`);
    }

    // ── Per-route BreadcrumbList JSON-LD (truthful, derived from the URL path) ──
    // Only when the page did not already render one (SEO.tsx emits a BreadcrumbList
    // via Helmet) — two trails for one page is a duplicate (Batch 7).
    if (route !== '/' && !hasJsonLdType(html, 'BreadcrumbList')) {
      const parts = route.split('/').filter(Boolean);
      const items = [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://bornclock.com/' }];
      const ZODIAC = new Set(['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces']);
      if (parts.length === 3 && parts[0] === 'compatibility' && ZODIAC.has(parts[1]) && ZODIAC.has(parts[2])) {
        // Compatibility pair: the middle single-sign segment (/compatibility/aquarius) is NOT a
        // real page, so collapse to Home > Compatibility > "Sign1 & Sign2" — no breadcrumb 404s.
        const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
        items.push({ '@type': 'ListItem', position: 2, name: 'Compatibility', item: 'https://bornclock.com/compatibility/' });
        items.push({ '@type': 'ListItem', position: 3, name: `${cap(parts[1])} & ${cap(parts[2])}`, item: `https://bornclock.com/${parts.join('/')}/` });
      } else {
        let acc = '';
        parts.forEach((p, i) => {
          acc += `/${p}`;
          items.push({
            '@type': 'ListItem',
            position: i + 2,
            name: p.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
            item: `https://bornclock.com${acc}/`,
          });
        });
      }
      const bc = JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items });
      html = html.replace('</head>', `<script type="application/ld+json">${bc}</script></head>`);
    }

    // ── Per-route WebPage JSON-LD (Part AM) ────────────────────────────────────
    // react-helmet-async's WebPage schema does not reliably survive the outerHTML
    // capture (same race as the BreadcrumbList above), so it was missing from the
    // live output on most pages. Inject it here from the real per-route title/
    // description/canonical — but only when the page doesn't already carry one
    // (e.g. a page that rendered its own via body-level JsonLd), to avoid duplicates.
    if (meta && !/"@type"\s*:\s*"WebPage"/.test(html)) {
      const wp = JSON.stringify({
        '@context': 'https://schema.org', '@type': 'WebPage',
        name: meta.title, description: meta.description, url: canonicalUrl,
        isPartOf: { '@type': 'WebSite', name: 'BornClock', url: 'https://bornclock.com/' },
      });
      html = html.replace('</head>', `<script type="application/ld+json">${wp}</script></head>`);
    }

    // ── Batch 10: <html lang> by route ("hi" for /hi/* and *-hindi) ───────────
    html = withHtmlLang(html, pageLangForPath(route));

    // ── One canonical / og:url / twitter:url; identical JSON-LD blocks once ─────
    // Batch 11: also puts every internal <a href> in its trailing-slash form (safety net).
    const fin = finalizeHead(html, route);
    html = fin.html;
    const linksRewritten = fin.linksRewritten;

    // Sanity: flag a GENUINELY generic title — missing, too short, or identical to
    // the site's default/home title (i.e. no per-route title was injected). The old
    // check warned whenever the title lacked the word "BornClock", which is a false
    // positive: many strong SEO titles (e.g. "Best Age Calculator Online — Exact Age
    // in Seconds") and every blog post title deliberately lead with keywords and omit
    // the brand to stay within the ~60-char limit. Brand-absence is not generic-ness.
    const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
    const title = titleMatch ? titleMatch[1] : '';
    const DEFAULT_TITLE_FRAGMENT = 'Age & Birthday Calculator'; // the base index.html title tail
    if (!title || title.trim().length < 12 || (route !== '/' && title.includes(DEFAULT_TITLE_FRAGMENT))) {
      console.warn(`  [WARN] ${route}: title may be missing or generic: "${title}"`);
    }

    // Write to dist
    let outPath;
    if (route === '/') {
      mkdirSync(OUT, { recursive: true });
      outPath = join(OUT, 'index.html');
    } else {
      const dir = join(OUT, route);
      mkdirSync(dir, { recursive: true });
      outPath = join(dir, 'index.html');
    }
    writeFileSync(outPath, html, 'utf-8');
    return { route, ok: true, title, linksRewritten };
  } catch (err) {
    console.error(`  [ERROR] ${route}: ${err.message}`);
    return { route, ok: false, error: err.message };
  }
}

// ── Launch chromium (sparticuz on CI/Linux, local Chrome on macOS/dev) ─────────
// Returns a browser or null. Extracted so the main loop can RELAUNCH after a browser
// crash / OOM without aborting the whole run (a single fatal error over 1000+ heavy
// pages used to skip every remaining route).
async function launchBrowser() {
  const puppeteer = await import('puppeteer-core');
  const puppeteerCore = puppeteer.default || puppeteer;

  const LOCAL_CHROME_PATHS = [
    ...(process.env.PW_CHROMIUM ? [process.env.PW_CHROMIUM] : []),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
  ];

  // Try sparticuz first (a Linux binary: skipped on Windows, where PW_CHROMIUM names the browser —
  // Dec 2026, deploy-laptop.yml)
  try {
    if (process.platform === 'win32') throw new Error('sparticuz is Linux-only');
    const chromiumMod = await import('@sparticuz/chromium');
    const chromium = chromiumMod.default || chromiumMod;
    const executablePath = await chromium.executablePath();
    return await puppeteerCore.launch({
      executablePath,
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      headless: true,
    });
  } catch { /* fall through to local Chrome */ }

  for (const executablePath of LOCAL_CHROME_PATHS) {
    if (!existsSync(executablePath)) continue;
    try {
      const b = await puppeteerCore.launch({
        executablePath,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
        headless: true,
      });
      console.log(`   Using local Chrome: ${executablePath}`);
      return b;
    } catch { /* try next path */ }
  }
  return null;
}

// Recycle the browser every N routes so memory can't accumulate across 1000+ heavy
// pages and OOM/hang the process near the tail.
const RESTART_EVERY = 300;

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  // 1. Load routes
  const { getAllRoutes } = await import('./prerender-routes.mjs');
  let routes = await getAllRoutes();
  // Targeted re-run: PRERENDER_ONLY=/,/kundali renders just those routes onto the
  // EXISTING dist/ (used to backfill a page the full run skipped when the 25-min budget
  // was exhausted under machine load — the homepage is ordered last, so it is the first
  // casualty). No-op when unset.
  const ONLY = (process.env.PRERENDER_ONLY || '').split(',').map(s => s.trim()).filter(Boolean);
  if (ONLY.length) {
    const set = new Set(ONLY);
    routes = routes.filter(r => set.has(r));
    console.log(`\n🎯 PRERENDER_ONLY: ${routes.length} of requested ${ONLY.length} route(s): ${routes.join(', ')}`);
  }
  console.log(`\n🚀 Prerender: ${routes.length} routes`);

  // 2. Launch chromium
  let browser = await launchBrowser();
  if (!browser) {
    console.error('\n⚠️  PRERENDER SKIPPED — chromium could not launch.');
    console.error('   Build succeeded; bots will see client-rendered HTML until next prerender run.\n');
    process.exit(0);
  }

  // 3. Start static server
  // PRERENDER_PORT lets two local prerender runs (separate worktrees) coexist.
  const PORT = Number(process.env.PRERENDER_PORT || 14321);
  let server;
  try {
    server = await startStaticServer(PORT);
    console.log(`   Static server: http://127.0.0.1:${PORT}`);
  } catch (err) {
    console.error('Failed to start static server:', err.message);
    await browser.close();
    process.exit(0);
  }

  const baseUrl = `http://127.0.0.1:${PORT}`;
  const results = { ok: 0, failed: 0, skipped: 0 };
  const failedRoutes = [];
  const manifestEntries = [];

  // 4. Prerender in batches of CONCURRENCY
  // Homepage goes FIRST (2026-10-23). It used to go last "so it overwrites
  // dist/index.html after all others", which made it the first route dropped when
  // the time budget ran out — the live homepage then served Google the bare SPA
  // shell. Rendering it first is safe: the static server above keeps the original
  // shell in memory for its SPA fallback, so writing dist/index.html early only
  // changes what a request for "/" itself returns.
  const nonRoot = routes.filter(r => r !== '/');
  let ordered = routes.includes('/') ? ['/', ...nonRoot] : nonRoot;
  if (SHARD) {
    // Interleave so every shard gets a similar mix of heavy and light pages.
    ordered = ordered.filter((_, i) => i % SHARD.count === SHARD.index);
    console.log(`   Shard ${SHARD.index + 1}/${SHARD.count}: ${ordered.length} routes → ${OUT}`);
  }

  // Worker pool (2026-10-23): previously routes ran in fixed batches of CONCURRENCY
  // and each batch waited for its SLOWEST route (up to the 15s timeout), idling the
  // other workers. Now CONCURRENCY workers each pull the next route as soon as they
  // finish. The browser is still recycled every RESTART_EVERY routes (between chunks)
  // to bound memory, and a dead browser is relaunched and the route retried once.
  const record = (r) => {
    if (r.ok) {
      results.ok++;
      manifestEntries.push({ route: r.route, status: 'ok', title: r.title, ...(r.linksRewritten ? { linksRewritten: r.linksRewritten } : {}) });
      if (results.ok % 50 === 0) console.log(`   Progress: ${results.ok}/${ordered.length} routes done`);
    } else {
      results.failed++;
      failedRoutes.push(r.route);
      manifestEntries.push({ route: r.route, status: 'failed', error: r.error });
    }
  };

  let timeUp = false;
  for (let chunkStart = 0; chunkStart < ordered.length && !timeUp; chunkStart += RESTART_EVERY) {
    if (chunkStart > 0) {
      await browser.close().catch(() => {});
      browser = (await launchBrowser()) || (await launchBrowser());
      if (!browser) { console.error('   could not relaunch browser'); break; }
      console.log(`   ↻ recycled browser at ${chunkStart}/${ordered.length}`);
    }
    const chunk = ordered.slice(chunkStart, chunkStart + RESTART_EVERY);
    let next = 0;
    const worker = async () => {
      while (true) {
        if (Date.now() - startTime > TOTAL_TIME_LIMIT_MS) { timeUp = true; return; }
        const idx = next++;
        if (idx >= chunk.length) return;
        const route = chunk[idx];
        let r;
        for (let attempt = 0; attempt < 2; attempt++) {
          let page;
          try {
            page = await browser.newPage();
            r = await prerenderRoute(page, baseUrl, route);
            break;
          } catch (err) {
            // newPage() threw → the browser itself is gone. Relaunch once and retry.
            r = { route, ok: false, error: err.message };
            if (attempt === 0) {
              console.warn(`   ⚠️  browser error on ${route} (${err.message}); relaunching`);
              try { await browser.close(); } catch { /* already dead */ }
              browser = (await launchBrowser()) || browser;
            }
          } finally {
            if (page) await page.close().catch(() => {});
          }
        }
        record(r);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  }

  const done = results.ok + results.failed;
  if (done < ordered.length) {
    const seen = new Set(manifestEntries.map(m => m.route));
    const remaining = ordered.filter(rt => !seen.has(rt));
    console.warn(`\n⚠️  Time limit reached after ${Math.round((Date.now()-startTime)/1000)}s. Skipping ${remaining.length} remaining routes.`);
    for (const route of remaining) manifestEntries.push({ route, status: 'skipped' });
    results.skipped += remaining.length;
  }

  if (browser) await browser.close().catch(() => {});
  if (server) server.close();

  // 5. Write manifest
  const manifest = {
    generatedAt: new Date().toISOString(),
    totalRoutes: ordered.length,
    ok: results.ok,
    failed: results.failed,
    skipped: results.skipped,
    elapsedSeconds: Math.round((Date.now() - startTime) / 1000),
    routes: manifestEntries,
  };
  if (SHARD) manifest.shard = SHARD;
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, MANIFEST_NAME), JSON.stringify(manifest, null, 2), 'utf-8');

  const elapsed = Math.round((Date.now() - startTime) / 1000);
  console.log(`\n✅ Prerender complete: ${results.ok} ok, ${results.failed} failed, ${results.skipped} skipped (${elapsed}s)`);
  console.log(`   Manifest written: ${join(OUT, MANIFEST_NAME)}`);
  const fixedLinks = manifestEntries.reduce((n, e) => n + (e.linksRewritten || 0), 0);
  if (fixedLinks) console.log(`   Internal links the source left without a trailing slash (fixed in the HTML): ${fixedLinks}`);

  if (failedRoutes.length > 0) {
    console.log('   Failed routes:', failedRoutes.slice(0, 20).join(', '));
  }

  // Assert a few sample routes contain their titles
  const samples = ['/zodiac/aries', '/numerology/7', '/chinese-zodiac/dragon'].filter(r => ordered.includes(r));
  for (const route of samples) {
    const filePath = join(OUT, route, 'index.html');
    if (existsSync(filePath)) {
      const content = readFileSync(filePath, 'utf-8');
      const titleMatch = content.match(/<title>([^<]*)<\/title>/i);
      console.log(`   Sample ${route}: title="${titleMatch?.[1] ?? 'MISSING'}"`);
    }
  }
}

main().then(() => {
  // Explicit exit: a lingering keep-alive handle (static server / puppeteer pipe) can keep
  // the event loop alive after all work is done, hanging the `&&` build chain before
  // generate-sitemap. The manifest is already flushed above, so exiting here is safe.
  process.exit(0);
}).catch(err => {
  console.error('Prerender fatal:', err);
  process.exit(0); // exit 0 — never fail the build
});
