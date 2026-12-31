/**
 * Dec 2026 — cookie-free funnel beacon (see api/funnel.ts). Sends only the step name, the
 * page path, a product label and the page language; nothing is stored on the device.
 * Skipped for automated browsers (tests, prerender) so they never pollute the numbers.
 */
import { effectiveLang, readPref } from '@/lib/lang/pref';

export const INTERNAL_KEY = 'bc_internal';
export interface BeaconExtra { product?: string; placement?: string; currency?: string }

/** Where a visit came from, from the referrer HOST only (never the full address). */
export function visitSource(referrer: string, search: string, host: string): 'share' | 'search' | 'direct' | 'other' {
  if (/[?&]ref=share\b/.test(search)) return 'share';
  if (!referrer) return 'direct';
  let h = '';
  try { h = new URL(referrer).hostname; } catch { return 'other'; }
  if (h === host) return 'direct';
  return /(^|\.)(google|bing|duckduckgo|yahoo|yandex|brave|ecosia)\./.test(h) ? 'search' : 'other';
}

/** The body one beacon sends. Pure, so a test can prove no birth detail can ride along. */
export function beaconBody(e: string, loc: { pathname: string; search: string; hostname: string }, extra: BeaconExtra, env: { pref: string | null; referrer: string; internal: boolean }): Record<string, unknown> {
  const lang = effectiveLang(loc.pathname, env.pref as never);
  return {
    e, p: loc.pathname,
    ...(extra.product ? { product: String(extra.product) } : {}),
    ...(extra.placement ? { placement: String(extra.placement) } : {}),
    ...(extra.currency ? { currency: String(extra.currency) } : {}),
    ...(lang && lang !== 'en' ? { lang } : {}),
    ...(e === 'visit' ? { src: visitSource(env.referrer, loc.search, loc.hostname) } : {}),
    ...(env.internal ? { internal: true } : {}),
  };
}

export function funnelBeacon(e: string, extra: BeaconExtra = {}): void {
  try {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    if ((navigator as Navigator & { webdriver?: boolean }).webdriver) return;
    if (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) return;
    let internal = false;
    try { internal = localStorage.getItem(INTERNAL_KEY) === '1'; } catch { /* ignore */ }
    const body = JSON.stringify(beaconBody(e, window.location, extra, { pref: readPref(), referrer: document.referrer || '', internal }));
    const blob = new Blob([body], { type: 'application/json' });
    if (navigator.sendBeacon && navigator.sendBeacon('/api/funnel', blob)) return;
    void fetch('/api/funnel', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
  } catch { /* never block the page */ }
}
