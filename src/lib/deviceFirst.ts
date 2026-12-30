/**
 * Dec 2026 — "device first" for the chart calculations.
 *
 * A same-origin GET to /api/kundali, /api/sade-sati or /api/kundali-match is answered by the
 * visitor's own device (src/lib/deviceCalc.ts, in a Web Worker). Only if that is not possible
 * does the request go to the server, where src/lib/apiRetry.ts retries it.
 *
 * Pages need no change: they still call fetch('/api/…') and get a normal Response.
 * While the device works, a small bilingual status line appears if it takes over half a second.
 */
import { deviceRouteOf, isFreeReportRequest, REPORT_ROUTE, type DeviceResult } from './deviceCalc';

/** Give up on the device and ask the server after this long (a stuck worker must not hang the page). */
export const DEVICE_TIMEOUT_MS = 20_000;
export const STATUS_DELAY_MS = 500;
export const STATUS_SECOND_MS = 2_500;

export const STATUS_TEXT = {
  en: ['Calculating planetary positions…', 'Preparing your result…'],
  hi: ['ग्रहों की स्थिति की गणना हो रही है…', 'आपका परिणाम तैयार हो रहा है…'],
} as const;
/** Shown while a report is being made — on the device (preview) or on the server (full report). */
export const REPORT_STATUS_TEXT = {
  en: ['Creating your report…', 'Reading your chart in detail — almost ready…'],
  hi: ['आपकी रिपोर्ट तैयार हो रही है…', 'आपकी कुंडली का विस्तार से अध्ययन हो रहा है — बस थोड़ा और…'],
} as const;
export type StatusKind = 'calc' | 'report';

export function statusLang(pathname: string): 'en' | 'hi' {
  return /^\/hi(\/|$)/.test(pathname) ? 'hi' : 'en';
}

const methodOf = (input: RequestInfo | URL, init?: RequestInit) =>
  (init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase();
function sameOriginUrl(input: RequestInfo | URL, origin: string): URL | null {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  try {
    const u = new URL(raw, origin || 'http://localhost');
    return origin && u.origin !== origin ? null : u;
  } catch { return null; }
}
const here = () => (typeof location !== 'undefined' ? location.origin : '');

/** Is this a same-origin request we answer on the device? Returns the absolute URL, else null. */
export function deviceTarget(input: RequestInfo | URL, init?: RequestInit, origin = here()): string | null {
  const u = sameOriginUrl(input, origin);
  if (!u || u.searchParams.has('_server')) return null; // _server: escape hatch, force the server (used by checks)
  const method = methodOf(input, init);
  if (method === 'GET' && deviceRouteOf(u.pathname)) return u.href;
  // The report route: only its free answers (preview, public samples). Paid reports stay on the server.
  const body = typeof init?.body === 'string' ? init.body : null;
  return isFreeReportRequest(u.pathname, u.searchParams, method, body) ? u.href : null;
}

/** Any request to the report route — used to show the "creating your report" message. */
export function isReportRequest(input: RequestInfo | URL, origin = here()): boolean {
  const u = sameOriginUrl(input, origin);
  return !!u && u.pathname.replace(/\/$/, '') === REPORT_ROUTE;
}

// ── status line ──────────────────────────────────────────────────────────────
let active = 0;
let kind: StatusKind = 'calc';
let el: HTMLElement | null = null;
let timers: Array<ReturnType<typeof setTimeout>> = [];

function showStatus(i: 0 | 1): void {
  if (typeof document === 'undefined' || !document.body) return;
  if (!el) {
    el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.setAttribute('data-testid', 'calc-status');
    el.className = 'fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-foreground text-background px-4 py-2 text-sm shadow-lg max-w-[90vw]';
    const dot = document.createElement('span');
    dot.className = 'inline-block h-3 w-3 shrink-0 rounded-full border-2 border-background border-t-transparent animate-spin';
    dot.setAttribute('aria-hidden', 'true');
    const txt = document.createElement('span');
    el.append(dot, txt);
    document.body.appendChild(el);
  }
  (el.lastChild as HTMLElement).textContent = (kind === 'report' ? REPORT_STATUS_TEXT : STATUS_TEXT)[statusLang(location.pathname)][i];
}

export function beginStatus(k: StatusKind = 'calc'): void {
  if (active++ > 0) return;
  kind = k;
  timers = [setTimeout(() => showStatus(0), STATUS_DELAY_MS), setTimeout(() => showStatus(1), STATUS_SECOND_MS)];
}

export function endStatus(): void {
  if (active === 0 || --active > 0) return;
  timers.forEach(clearTimeout); timers = [];
  el?.remove(); el = null;
}

// ── worker plumbing ──────────────────────────────────────────────────────────
type Runner = (url: string, body?: string | null) => Promise<DeviceResult>;
let worker: Worker | null = null;
let workerBroken = false;
let seq = 0;
const waiting = new Map<number, (r: DeviceResult) => void>();
const NONE: DeviceResult = { status: 0, body: '' };

function failAll(): void {
  workerBroken = true;
  try { worker?.terminate(); } catch { /* ignore */ }
  worker = null;
  waiting.forEach(done => done(NONE)); waiting.clear();
}

const viaWorker: Runner = (url, body) => new Promise(resolve => {
  try {
    worker ??= startWorker();
    const id = ++seq;
    const timer = setTimeout(() => { if (waiting.delete(id)) resolve(NONE); }, DEVICE_TIMEOUT_MS);
    waiting.set(id, r => { clearTimeout(timer); resolve(r); });
    worker.postMessage({ id, url, body: body ?? null });
  } catch { failAll(); resolve(NONE); }
});

function startWorker(): Worker {
  const w = new Worker(new URL('../workers/astro.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = (e: MessageEvent<{ id: number } & DeviceResult>) => {
    const done = waiting.get(e.data.id);
    if (done) { waiting.delete(e.data.id); done({ status: e.data.status, body: e.data.body }); }
  };
  w.onerror = failAll;
  return w;
}

/** Pages where a visitor is about to ask for a calculation. */
export const WARM_PATHS = /(kundali|kundli|sade-sati|milan|match|manglik|dosha|dasha|lal-kitab|porutham|jathag|report|muhurat|varshphal|gemstone)/;

/**
 * Download the calculation code as soon as the visitor touches the form, so it is ready by
 * the time they press the button. Does nothing twice, and nothing where Workers are missing.
 */
let warmed = false;
export function warmDevice(): void {
  if (warmed || workerBroken || typeof Worker === 'undefined') return;
  warmed = true;
  try { worker ??= startWorker(); worker.postMessage({ id: 0, warm: true }); } catch { failAll(); }
}

export function installWarmOnFocus(): void {
  if (typeof document === 'undefined') return;
  const onFocus = (e: Event) => {
    const t = e.target as HTMLElement | null;
    if (!t || !/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || !WARM_PATHS.test(location.pathname)) return;
    document.removeEventListener('focusin', onFocus);
    warmDevice();
  };
  document.addEventListener('focusin', onFocus);
}

/** No Worker support (very old browser): compute on the page itself. */
const inPage: Runner = async (url, body) => (await import('./deviceCalc')).runOnDevice(url, body);

export const defaultRunner: Runner = async (url, body) => {
  if (typeof Worker !== 'undefined' && !workerBroken) {
    const r = await viaWorker(url, body);
    if (r.status !== 0 || !workerBroken) return r;
  }
  return inPage(url, body);
};

export function withDeviceFirst(serverFetch: typeof fetch, run: Runner = defaultRunner): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = deviceTarget(input, init);
    const report = isReportRequest(input);
    if (!url) {
      // A full or paid report is made on the server: same waiting message, no device work.
      if (!report) return serverFetch(input, init);
      beginStatus('report');
      try { return await serverFetch(input, init); } finally { endStatus(); }
    }
    beginStatus(report ? 'report' : 'calc');
    try {
      const r = await run(url, typeof init?.body === 'string' && methodOf(input, init) === 'POST' ? init.body : null).catch(() => NONE);
      if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      if (r.status !== 0) {
        return new Response(r.body, { status: r.status, headers: { 'Content-Type': 'application/json', 'X-Computed-On': 'device' } });
      }
      return await serverFetch(input, init);
    } finally { endStatus(); }
  }) as typeof fetch;
}
