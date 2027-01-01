/**
 * The app serves its bundled files under https://bornclock.com (capacitor.config.json), so share
 * links and e-mail links built from window.location.origin are the real site's addresses.
 * The bundle has no server, so /api/* calls are made natively to the live site. Native calls are
 * not subject to CORS, so the website needed no change.
 */
export interface NativeResponse { status: number; headers: Record<string, string>; data: unknown }
export type NativeRequest = (o: {
  url: string; method: string; headers: Record<string, string>; data?: string;
  responseType: 'blob'; connectTimeout: number; readTimeout: number;
}) => Promise<NativeResponse>;

export const SITE = 'https://bornclock.com';
const NO_BODY = new Set([204, 205, 304]);

export function apiPath(input: RequestInfo | URL): string | null {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  try {
    const u = new URL(raw, SITE);
    return u.origin === SITE && u.pathname.startsWith('/api/') ? u.pathname + u.search : null;
  } catch { return null; }
}

/** Capacitor parses JSON itself, gives base64 for other successful bodies and plain text for errors. */
export function toResponse(r: NativeResponse): Response {
  const headers = new Headers();
  for (const [k, v] of Object.entries(r.headers || {})) {
    if (/^(content-encoding|content-length|transfer-encoding|set-cookie)$/i.test(k)) continue;
    try { headers.set(k, String(v)); } catch { /* not a valid header name (e.g. the status line) */ }
  }
  if (NO_BODY.has(r.status)) return new Response(null, { status: r.status, headers });
  const isJson = /json/i.test(headers.get('content-type') || '');
  let body: BodyInit;
  if (isJson) body = typeof r.data === 'string' && r.data === '' ? '' : JSON.stringify(r.data);
  else if (typeof r.data !== 'string') body = r.data == null ? '' : JSON.stringify(r.data);
  else if (r.status >= 400) body = r.data;
  else body = Uint8Array.from(atob(r.data.replace(/\s/g, '')), c => c.charCodeAt(0));
  return new Response(body, { status: r.status, headers });
}

export function withNativeApi(webFetch: typeof fetch, request: NativeRequest): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = apiPath(input);
    if (!path) return webFetch(input, init);
    const req = typeof input === 'object' && 'method' in input ? input : null;
    const method = (init?.method ?? req?.method ?? 'GET').toUpperCase();
    const headers: Record<string, string> = {};
    new Headers(init?.headers ?? req?.headers).forEach((v, k) => { headers[k] = v; });
    headers['user-agent'] = navigator.userAgent;
    let data: string | undefined;
    if (method !== 'GET' && method !== 'HEAD') {
      const b = init?.body;
      data = typeof b === 'string' ? b : b != null ? await new Response(b).text() : req ? await req.text() : undefined;
      if (data && !headers['content-type']) headers['content-type'] = 'text/plain;charset=UTF-8';
    }
    const signal = init?.signal ?? req?.signal;
    const aborted = () => new DOMException('Aborted', 'AbortError');
    if (signal?.aborted) throw aborted();
    const call = request({ url: SITE + path, method, headers, ...(data ? { data } : {}), responseType: 'blob', connectTimeout: 20_000, readTimeout: 90_000 })
      .then(toResponse, () => { throw new TypeError('Failed to fetch'); });
    if (!signal) return call;
    return Promise.race([call, new Promise<never>((_, no) => signal.addEventListener('abort', () => no(aborted()), { once: true }))]);
  }) as typeof fetch;
}
