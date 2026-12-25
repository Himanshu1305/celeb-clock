/**
 * Dec 2026 — cookie-free funnel beacon (see api/funnel.ts). Sends only the step name, the
 * page path, a product label and the page language; nothing is stored on the device.
 * Skipped for automated browsers (tests, prerender) so they never pollute the numbers.
 */
export function funnelBeacon(e: string, extra: { product?: string } = {}): void {
  try {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    if ((navigator as Navigator & { webdriver?: boolean }).webdriver) return;
    if (/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) return;
    const p = window.location.pathname;
    const body = JSON.stringify({ e, p, ...(extra.product ? { product: String(extra.product) } : {}), ...(p.startsWith('/hi/') ? { lang: 'hi' } : {}) });
    const blob = new Blob([body], { type: 'application/json' });
    if (navigator.sendBeacon && navigator.sendBeacon('/api/funnel', blob)) return;
    void fetch('/api/funnel', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
  } catch { /* never block the page */ }
}
