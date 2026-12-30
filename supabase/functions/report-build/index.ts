// Supabase Edge Function "report-build" — Dec 2026.
//
// Builds a BornClock report (Kundli, Year-Ahead, Matching) for the Cloudflare Worker, because
// a report needs ~450 ms of CPU and the Worker's free plan allows 10 ms. This runtime allows 2 s.
//
// It holds no report code of its own. The caller names a build by its SHA-256; this function
// downloads https://bornclock.com/edge/report-build.<sha256>.js, refuses it unless its SHA-256
// matches, and runs it. So it is always in step with the live site and never needs redeploying
// when the report changes.
//
// Who may call: only a holder of this project's service key (the Worker). Not the public —
// the full paid report is returned here, and the Worker decides who may see it.
//
// Deployed with verify_jwt = false because the check is done here (the key may be a new-style
// secret key, which is not a JWT).
const SITE = 'https://bornclock.com';
const MAX_CODE_BYTES = 4_000_000;

type Builder = { buildReport: (job: unknown) => Promise<unknown> };
const builders = new Map<string, Builder>();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function allowedKeys(): string[] {
  const keys: string[] = [];
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (legacy) keys.push(legacy);
  try {
    const more = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    for (const v of Object.values(more)) if (typeof v === 'string' && v) keys.push(v);
  } catch { /* none */ }
  return keys;
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
}

async function builderFor(hash: string): Promise<Builder> {
  const hit = builders.get(hash);
  if (hit) return hit;
  const res = await fetch(`${SITE}/edge/report-build.${hash}.js`);
  if (!res.ok) throw new Error(`code-fetch-${res.status}`);
  const code = await res.text();
  if (code.length > MAX_CODE_BYTES) throw new Error('code-too-large');
  if (!same(await sha256Hex(code), hash)) throw new Error('code-hash-mismatch');
  // The file is an IIFE that leaves its exports in __ReportBuild.
  const mod = new Function(`${code}\n;return __ReportBuild;`)() as Builder;
  if (typeof mod?.buildReport !== 'function') throw new Error('code-has-no-builder');
  if (builders.size > 3) builders.clear();
  builders.set(hash, mod);
  return mod;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'method-not-allowed' }, 405);
  const key = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!key || !allowedKeys().some(k => same(k, key))) return json({ error: 'forbidden' }, 403);

  let body: { hash?: unknown; job?: unknown };
  try { body = await req.json(); } catch { return json({ error: 'bad-json' }, 400); }
  const hash = typeof body.hash === 'string' ? body.hash : '';
  if (!/^[a-f0-9]{64}$/.test(hash)) return json({ error: 'bad-hash' }, 400);
  if (!body.job || typeof body.job !== 'object') return json({ error: 'bad-job' }, 400);

  let builder: Builder;
  try { builder = await builderFor(hash); } catch (e) { return json({ error: String((e as Error).message || e).slice(0, 80) }, 502); }
  try {
    const t0 = performance.now();
    const report = await builder.buildReport(body.job);
    return json({ report, ms: Math.round(performance.now() - t0) });
  } catch (e) {
    // The builders throw plain messages meant for the buyer (bad date, "for adults", …).
    return json({ userError: String((e as Error).message || e).slice(0, 300) }, 422);
  }
});
