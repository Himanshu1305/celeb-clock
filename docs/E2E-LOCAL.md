# Running the browser test suite (Playwright, `e2e/`)

The suite runs against a **local copy of the production site**: the real Cloudflare Worker
(`functions/_worker.ts` — redirects, robots.txt, headers, API routes) serving this branch's `dist/`.
It no longer depends on staging being reachable or up to date.

## Run it

```bash
npm run build:app                                   # dist/ for this branch
node scripts/prerender.mjs                          # prerendered pages (or a subset — see below)
node scripts/generate-sitemap.mjs                   # sitemap.xml for the SEO checks
npx tsx scripts/e2e-local-serve.mts 4400            # leave running (second terminal)
E2E_BASE_URL=http://localhost:4400 npx playwright test
```

- `PW_CHROMIUM=/path/to/chrome` — use a specific Chromium when Playwright's own is not installed
  (also picked up by `scripts/prerender.mjs`).
- The full prerender takes a long time; for the suite it is enough to prerender the routes the specs
  visit (a few minutes). The specs in `e2e/prelaunch/batch-5/6/7` read `dist/<route>/index.html`
  and need those pages prerendered:

  ```bash
  R=$(grep -rhoE "['\`\"]/[a-z0-9][a-z0-9/_-]*['\`\"/]" e2e --include=*.spec.ts | sed -E "s/^['\`\"]//; s/['\`\"]$//; s#/+\$##" | sort -u | tr '\n' ',')
  PRERENDER_ONLY="/,$R" node scripts/prerender.mjs
  ```
- `git checkout -- scripts/celebrity-meta.json` after a build, as usual.

## What the local run does differently

| | Local run | Why |
|---|---|---|
| Host the Worker sees | `bornclock.com` | So robots.txt, `X-Robots-Tag` and production-only redirects are the real ones. Override with `E2E_SERVE_HOST`. |
| Third-party requests (fonts, Wikimedia photos, Supabase, analytics) | Answered locally by `e2e/fixtures.ts` (Supabase reads → `[]`, the rest → empty 204) | They are not under test and are often unreachable; their network errors used to fail every "no console errors" check. Same-origin errors still fail tests. `E2E_LIVE_EXTERNAL=1` lets them through. |
| Tests that need the live backend (real reports, Supabase data, Razorpay, email) | Skipped with a reason | `e2e/helpers/backend.ts`. Run them with `E2E_BACKEND=1` (plus `.env.local` secrets), or against staging. |
| Load-time budgets ("under 3 seconds") | Skipped | Only meaningful against the CDN. |
| Cookie banner | Pre-dismissed for whichever origin is under test | `playwright.config.ts` builds the consent storage for `E2E_BASE_URL`. |

Without `E2E_BASE_URL` the suite targets `https://staging.bornclock.com` as before, with everything
enabled.

## Conventions for new specs

- Import `test`/`expect` from `e2e/fixtures` (not `@playwright/test`).
- Use relative paths (`page.goto('/born-on/')`), never a hard-coded host.
- Links carry a trailing slash (CanonicalLink): match `:is(a[href="/x"],a[href="/x/"])`, or compare
  hrefs through `norm()` from `e2e/helpers/nav.ts`. `navHrefs(page)` returns every link in the header
  menus.
- The app boots with `createRoot`, so the prerendered DOM is briefly replaced while the route chunk
  loads. Wait for the client render (`networkidle` + an `h1`) before counting elements.
- Gate anything that needs real data with `requireBackend()`.
