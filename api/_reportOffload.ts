// api/_reportOffload.ts — Dec 2026.
//
// Hands the heavy part of a report (≈450 ms of CPU) to the Supabase Edge Function
// "report-build". The Worker stays the only door: it checks sign-in and payment, then asks
// Supabase to build, and decides what the visitor may see.
//
// How the two stay in step, with nothing to redeploy by hand:
//   • every site build writes the report code as one file, public/edge/report-build.<sha256>.js
//     (scripts/build-edge-report.mjs), and records that hash in src/data/edgeReport.json;
//   • the Worker sends the hash; the function downloads that exact file from bornclock.com,
//     checks its SHA-256 equals the hash, and runs it. A tampered or stale file is refused.
//   • only a caller holding this project's service key is served.
//
// Any failure (function down, timeout, mismatch) → { ok: false } and the Worker builds the
// report itself, exactly as before this change.
import EDGE from '../src/data/edgeReport.json';
import type { ReportJob } from '../src/lib/vedic/reportBuild.js';

export const OFFLOAD_TIMEOUT_MS = 20_000;

export type OffloadResult =
  | { ok: true; report: unknown }
  | { ok: false; userError?: string; reason: string };

type Env = { SUPABASE_URL?: string; SUPABASE_SERVICE_ROLE_KEY?: string; REPORT_OFFLOAD?: string; VITEST?: string };
const env = (): Env => (typeof process !== 'undefined' && process.env ? process.env as Env : {});

export async function buildElsewhere(job: ReportJob, fetchImpl: typeof fetch = fetch, e: Env = env()): Promise<OffloadResult> {
  const hash = (EDGE as { hash?: string }).hash ?? '';
  if (!e.SUPABASE_URL || !e.SUPABASE_SERVICE_ROLE_KEY) return { ok: false, reason: 'not-configured' };
  if (e.REPORT_OFFLOAD === 'off') return { ok: false, reason: 'switched-off' };
  if (e.VITEST && fetchImpl === fetch) return { ok: false, reason: 'test-run' };
  if (!/^[a-f0-9]{64}$/.test(hash)) return { ok: false, reason: 'no-build-hash' };
  try {
    const res = await fetchImpl(`${e.SUPABASE_URL.replace(/\/$/, '')}/functions/v1/report-build`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${e.SUPABASE_SERVICE_ROLE_KEY}`, apikey: e.SUPABASE_SERVICE_ROLE_KEY },
      body: JSON.stringify({ hash, job }),
      signal: AbortSignal.timeout(OFFLOAD_TIMEOUT_MS),
    });
    const data = await res.json().catch(() => null) as { report?: unknown; userError?: string; error?: string } | null;
    if (res.ok && data && data.report && typeof data.report === 'object') return { ok: true, report: data.report };
    // A builder's own message for the buyer (e.g. "…for adults (both 18 or older)").
    if (res.status === 422 && data?.userError) return { ok: false, userError: String(data.userError).slice(0, 300), reason: 'user-error' };
    return { ok: false, reason: `http-${res.status}${data?.error ? `:${String(data.error).slice(0, 80)}` : ''}` };
  } catch (err) {
    return { ok: false, reason: `fetch:${String((err as Error)?.name || err).slice(0, 40)}` };
  }
}
