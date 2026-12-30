/**
 * Dec 2026 — the three chart calculations, run on the visitor's own device.
 *
 * Kundli, Sade Sati and Kundli Match are pure arithmetic: no secret, no database. Running
 * them in the browser costs nothing and is not subject to the Cloudflare Worker's CPU limit
 * (which was cutting off about half of first-time charts with HTTP 503).
 *
 * Each route runs the SAME code the server runs: Sade Sati and Match call the API handler
 * itself; Kundli calls computeKundaliLocally (the API's own "computed fresh" path, minus the
 * server-side cache). So the numbers are identical by construction.
 *
 * This file is imported by the Web Worker (src/workers/astro.worker.ts) and, where Workers are
 * unavailable, directly by the page. It is loaded on demand, never in the first page bundle.
 */
export interface DeviceResult { status: number; body: string }

/** Routes that are computed on the device first. */
export const DEVICE_ROUTES = [
  '/api/kundali', '/api/sade-sati', '/api/kundali-match',
  // Dec 2026 (second batch): the remaining pure calculations. Muhurat (~60 ms of CPU) was
  // failing about 1 request in 5 on the server; the others were close to the limit.
  '/api/muhurat', '/api/varshphal', '/api/career-report', '/api/life-report', '/api/gemstones', '/api/chart-events',
] as const;
export type DeviceRoute = (typeof DEVICE_ROUTES)[number];

export function deviceRouteOf(pathname: string): DeviceRoute | null {
  const p = pathname.replace(/\/$/, '');
  return (DEVICE_ROUTES as readonly string[]).includes(p) ? (p as DeviceRoute) : null;
}

/** The report route: only its FREE answers are made here (preview, public samples). */
export const REPORT_ROUTE = '/api/kundli-report';

/** Is this request one of the free report answers? (Anything paid or signed-in goes to the server.) */
export function isFreeReportRequest(pathname: string, search: URLSearchParams, method: string, bodyText?: string | null): boolean {
  if (pathname.replace(/\/$/, '') !== REPORT_ROUTE) return false;
  if (method === 'GET') return ['1', 'match', 'year'].includes(search.get('sample') ?? '') && !search.has('slug');
  if (method !== 'POST' || !bodyText) return false;
  try { return JSON.parse(bodyText)?.action === 'preview'; } catch { return false; }
}

async function runReport(u: URL, bodyText?: string | null): Promise<DeviceResult> {
  const rb = await import('@/lib/vedic/reportBuild');
  const r = bodyText ? await rb.previewResponse(JSON.parse(bodyText)) : await rb.sampleResponse(u.searchParams.get('sample'), u.searchParams.get('lang'));
  return r ? { status: r.status, body: JSON.stringify(r.body) } : { status: 0, body: '' };
}

/** Each route's own server handler, loaded on demand. They are pure: no database, no secrets. */
type Handler = { GET: (r: Request) => Promise<Response> };
const HANDLERS: Record<Exclude<DeviceRoute, '/api/kundali'>, () => Promise<Handler>> = {
  '/api/sade-sati': () => import('../../api/sade-sati'),
  '/api/kundali-match': () => import('../../api/kundali-match'),
  '/api/muhurat': () => import('../../api/muhurat'),
  '/api/varshphal': () => import('../../api/varshphal'),
  '/api/career-report': () => import('../../api/career-report'),
  '/api/life-report': () => import('../../api/life-report'),
  '/api/gemstones': () => import('../../api/gemstones'),
  '/api/chart-events': () => import('../../api/chart-events'),
};

/** status 0 = "could not do it here — ask the server". Never throws. */
export async function runOnDevice(url: string, bodyText?: string | null): Promise<DeviceResult> {
  try {
    const u = new URL(url, 'http://localhost');
    if (isFreeReportRequest(u.pathname, u.searchParams, bodyText ? 'POST' : 'GET', bodyText)) return await runReport(u, bodyText);
    const route = deviceRouteOf(u.pathname);
    if (!route) return { status: 0, body: '' };
    if (route === '/api/kundali') {
      const q = u.searchParams;
      if (!['y', 'm', 'd'].every(k => Number.isFinite(Number(q.get(k) ?? NaN)) && q.get(k) !== '')) return { status: 0, body: '' };
      const ay = q.get('ayanamsa');
      const { computeKundaliLocally } = await import('@/services/kundaliLocal');
      const ayanamsa = (ay === 'raman' || ay === 'kp' || ay === 'tropical') ? ay : 'lahiri';
      const data = await computeKundaliLocally(q, ayanamsa, q.get('node') === 'true' ? 'true' : 'mean');
      if (!data?.lagna?.sign) return { status: 0, body: '' };
      return { status: 200, body: JSON.stringify({ ...data, _cache: 'device' }) };
    }
    const mod = await HANDLERS[route as Exclude<DeviceRoute, '/api/kundali'>]();
    const res: Response = await mod.GET(new Request(u.href, { method: 'GET' }));
    // A clean 4xx is the handler's real answer (bad input). Anything else odd → let the server try.
    if (res.status >= 500) return { status: 0, body: '' };
    return { status: res.status, body: await res.text() };
  } catch {
    return { status: 0, body: '' };
  }
}

/** Load every module the three routes need, ahead of the first calculation. Never throws. */
export async function warm(): Promise<void> {
  try {
    await Promise.all([
      import('@/services/kundaliLocal'), import('@/lib/vedic/calculateBirthChart'), import('@/lib/vedic/legacyAdapters'),
      import('@/lib/vedic/engine/vedicEngine'), import('../../api/_birthParams'),
      import('../../api/sade-sati'), import('../../api/kundali-match'), import('@/lib/vedic/reportBuild'),
    ]);
  } catch { /* the real request will fall back to the server if needed */ }
}
