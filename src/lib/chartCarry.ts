/**
 * Dec 2026 (first-customer release) — the chart a visitor just made is remembered on the
 * device, not in the page address. Before this, the Kundli page wrote date, time, place
 * and coordinates into its own URL (so a reload or the EN/हि switch kept the chart); an
 * address ends up in browser history, screenshots and copied links.
 *
 *  - sessionStorage `bc_chart`: this tab only; gives reload and language switch the chart.
 *  - localStorage `bc_chart_return` (2 hours): written only when a signed-out visitor
 *    presses buy, so the chart survives sign-up — including an email-confirmation link
 *    opened in another tab. Read once, then removed.
 *
 * Old links that carry the details in the address still work; the page reads them, then
 * cleans its address.
 */
export const CHART_KEY = 'bc_chart';
export const RETURN_CHART_KEY = 'bc_chart_return';
export const BIRTH_PARAMS = ['dob', 'time', 'place', 'lat', 'lon', 'tz', 'tzid', 'name', 'tu'] as const;
const RETURN_TTL_MS = 2 * 3600_000;

const okQuery = (q: unknown): q is string => typeof q === 'string' && q.length > 0 && q.length < 600 && /(^|&)dob=\d{4}-\d{2}-\d{2}(&|$)/.test(q);

export function saveChart(query: string): void {
  try { if (okQuery(query)) sessionStorage.setItem(CHART_KEY, query); } catch { /* private mode */ }
}
export function readChart(): string | null {
  try { const q = sessionStorage.getItem(CHART_KEY); return okQuery(q) ? q : null; } catch { return null; }
}
/** Call when a signed-out visitor starts a purchase: keeps this tab's chart for the trip through sign-up. */
export function keepChartForReturn(now: number = Date.now()): void {
  try { const q = readChart(); if (q) localStorage.setItem(RETURN_CHART_KEY, JSON.stringify({ q, at: now })); } catch { /* ignore */ }
}
/** The chart kept for a purchase return, once (and only if it is still fresh). */
export function takeReturnChart(now: number = Date.now()): string | null {
  try {
    const raw = localStorage.getItem(RETURN_CHART_KEY);
    if (!raw) return null;
    localStorage.removeItem(RETURN_CHART_KEY);
    const v = JSON.parse(raw) as { q?: unknown; at?: unknown };
    return okQuery(v.q) && typeof v.at === 'number' && now - v.at >= 0 && now - v.at < RETURN_TTL_MS ? v.q : null;
  } catch { return null; }
}
/** A query string without any birth detail (other parameters are kept, in order). */
export function stripBirth(search: string): string {
  const sp = new URLSearchParams(search);
  for (const k of BIRTH_PARAMS) sp.delete(k);
  const out = sp.toString();
  return out ? `?${out}` : '';
}
export const hasBirth = (search: string): boolean => { const sp = new URLSearchParams(search); return BIRTH_PARAMS.some(k => sp.has(k)); };

/**
 * Dec 2026 — did this visitor come to a page from a Kundli tool or report? True when the
 * link says so (?from=kundli), the previous page on this site was a Kundli / report / Rashifal
 * page, or this tab holds a chart. Used by Pricing to show the one-time reports first.
 */
export function cameFromKundli(search: string, referrer: string, host: string): boolean {
  if (/[?&]from=kundli\b/.test(search)) return true;
  try {
    const u = new URL(referrer);
    if (u.hostname === host && /kundali|kundli|year-ahead|varshphal|rashifal|2027/.test(u.pathname)) return true;
  } catch { /* no referrer */ }
  return readChart() !== null;
}

/**
 * Dec 2026 — links between tools no longer put the birth details in the address. A link
 * says `?use=chart`; the page it opens reads this tab's chart from the device. An old link
 * that still carries the details keeps working. Other parameters (year, …) pass through.
 */
export function carriedParams(search: string): URLSearchParams {
  const sp = new URLSearchParams(search);
  if (sp.has('dob') || sp.get('use') !== 'chart') return sp;
  const kept = typeof window === 'undefined' ? null : readChart();
  if (!kept) return sp;
  const out = new URLSearchParams(kept);
  sp.forEach((v, k) => { if (k !== 'use') out.set(k, v); });
  return out;
}
