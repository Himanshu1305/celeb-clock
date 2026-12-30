/**
 * Dec 2026 — automatic retry for our own read-only API calls.
 *
 * The astrology engine runs on a Cloudflare Worker with a hard CPU limit. A heavy request
 * (a brand-new Kundli, a match, Sade Sati) is sometimes cut off mid-way and answered with
 * HTTP 503 (Cloudflare error 1102) — measured 29 Dec 2026: about half of first-time charts.
 * The very next attempt usually succeeds, so every same-origin GET to /api/* is retried
 * quietly (up to 3 more times) before the page ever sees the failure.
 *
 * Only GET is retried: POSTs (payments, saves, chat) are never repeated.
 */
import { withDeviceFirst, installWarmOnFocus } from './deviceFirst';

export const RETRY_STATUSES = new Set([502, 503, 504]);
export const RETRY_DELAYS_MS = [350, 900, 1800];

export function isRetryable(input: RequestInfo | URL, init?: RequestInit, origin = typeof location !== 'undefined' ? location.origin : ''): boolean {
  const method = (init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase();
  if (method !== 'GET') return false;
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  try {
    const u = new URL(raw, origin || 'http://localhost');
    return (!origin || u.origin === origin) && u.pathname.startsWith('/api/');
  } catch { return false; }
}

export function withApiRetry(baseFetch: typeof fetch, delays = RETRY_DELAYS_MS, sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms))): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (!isRetryable(input, init)) return baseFetch(input, init);
    let res: Response | undefined, err: unknown;
    for (let attempt = 0; attempt <= delays.length; attempt++) {
      if (attempt > 0) await sleep(delays[attempt - 1]);
      if (init?.signal?.aborted) break;
      try {
        res = await baseFetch(input, init); err = undefined;
        if (!RETRY_STATUSES.has(res.status)) return res;
      } catch (e) { err = e; if ((e as Error)?.name === 'AbortError') throw e; }
    }
    if (res) return res;
    throw err ?? new Error('Network error');
  }) as typeof fetch;
}

let installed = false;
export function installApiRetry(): void {
  if (installed || typeof window === 'undefined' || typeof window.fetch !== 'function') return;
  installed = true;
  // Dec 2026: chart calculations are answered by the device first; the retrying server
  // fetch is only the fallback (src/lib/deviceFirst.ts).
  window.fetch = withDeviceFirst(withApiRetry(window.fetch.bind(window)));
  installWarmOnFocus();
}
