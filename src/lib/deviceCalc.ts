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
export const DEVICE_ROUTES = ['/api/kundali', '/api/sade-sati', '/api/kundali-match'] as const;
export type DeviceRoute = (typeof DEVICE_ROUTES)[number];

export function deviceRouteOf(pathname: string): DeviceRoute | null {
  const p = pathname.replace(/\/$/, '');
  return (DEVICE_ROUTES as readonly string[]).includes(p) ? (p as DeviceRoute) : null;
}

/** status 0 = "could not do it here — ask the server". Never throws. */
export async function runOnDevice(url: string): Promise<DeviceResult> {
  try {
    const u = new URL(url, 'http://localhost');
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
    const mod = route === '/api/sade-sati' ? await import('../../api/sade-sati') : await import('../../api/kundali-match');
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
      import('../../api/sade-sati'), import('../../api/kundali-match'),
    ]);
  } catch { /* the real request will fall back to the server if needed */ }
}
