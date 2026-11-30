/**
 * Shared Playwright entry point for the main suite: every spec imports `test`/`expect` from here
 * instead of '@playwright/test'.
 *
 * When the suite runs against a local server (E2E_BASE_URL on localhost — normally
 * scripts/e2e-local-serve.mts), third-party hosts (fonts, Wikimedia photos, Supabase, analytics)
 * are not part of what is under test and are often unreachable from CI/sandboxes. Their failed
 * requests used to surface as "Failed to load resource: net::ERR_…" console errors and fail every
 * "no console errors" check. Here they are answered locally instead:
 *   - Supabase REST reads → `[]` (an empty table), other Supabase calls → `{}`;
 *   - everything else off-origin → an empty 204.
 * Same-origin requests are untouched, so a real error from the site itself still fails the test.
 * Set E2E_LIVE_EXTERNAL=1 to let external requests through (e.g. a run with full network access).
 */
import { test as base } from '@playwright/test';

export * from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || '';
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(BASE_URL);
const STUB_EXTERNAL = LOCAL && !process.env.E2E_LIVE_EXTERNAL;
/** True when the suite runs against the local server (no CDN; load-time budgets are not meaningful). */
export const LOCAL_RUN = LOCAL;

export function isExternal(url: string): boolean {
  try {
    const h = new URL(url).hostname;
    return !(h === 'localhost' || h === '127.0.0.1') && !url.startsWith('data:') && !url.startsWith('blob:');
  } catch { return false; }
}

export const test = base.extend<{ _stubExternal: void }>({
  _stubExternal: [async ({ context }, use) => {
    if (STUB_EXTERNAL) {
      await context.route(u => isExternal(u.toString()), route => {
        const url = route.request().url();
        if (/\.supabase\.co\//.test(url)) {
          return route.fulfill({
            status: 200, contentType: 'application/json',
            headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
            body: /\/rest\/v1\//.test(url) && route.request().method() === 'GET' ? '[]' : '{}',
          });
        }
        return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' });
      });
    }
    await use();
  }, { auto: true }],
});
