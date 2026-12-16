// api/kundli-report.ts — the Complete Kundli Report (Dec 2026, item 4).
//
//   POST { action: 'preview', y,m,d,h,min,lat,lon,tz[,tzid] }  → free preview (no sign-in)
//   POST { action: 'create',  …same…, name? }  (signed in)      → { slug } — a report row to pay for
//   GET  ?slug=kr…                                              → full report if paid (or admin), else preview
//   GET  ?sample=1                                              → the full report of a fictional sample chart
//
// Storage: a birthday_reports row (slug "kr…", report_data.kind = 'kundli_report') so payment,
// webhook, invoice, refunds and subscriber credits reuse the audited report path. Only the birth
// details are stored; the report itself is recomputed on each read (deterministic, no LLM), so a
// paid buyer always sees current "running now" markers. Locked text never leaves the server
// unless the row is paid.
import { calculateBirthChart } from '../src/lib/vedic/calculateBirthChart.js';
import { birthRangeError, resolveRequestBirthTz } from './_birthParams.js';
import { buildKundliReport, previewOf } from '../src/lib/vedic/kundliReport.js';
import { krAmount, krIsLaunch, KR_LAUNCH_ENDS_ISO, paidAmount, kindOfSlug, SLUG_PREFIX, CHAT_PACK_QUESTIONS, type PaidKind } from '../src/lib/kundliReportPrice.js';
import { buildMatchReport } from '../src/lib/vedic/matchReport.js';
import { completedYears } from '../src/lib/ageBreakdown.js';
import { serviceClient, getAuthedUser } from './_userAuth.js';
import { isAdminEmail } from '../src/lib/adminEmails.js';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

interface Birth { y: number; m: number; d: number; h: number; min: number; lat: number; lon: number; tz?: number; tzid?: string; name?: string }
const SAMPLE: Birth = { y: 1992, m: 8, d: 21, h: 6, min: 45, lat: 19.076, lon: 72.8777, tz: 5.5, name: 'Sample (fictional)' };

function readBirth(src: Record<string, unknown>): Birth | { error: string } {
  const num = (k: string) => { const v = src[k]; return v === null || v === undefined || v === '' ? NaN : Number(v); };
  const b: Birth = { y: num('y'), m: num('m'), d: num('d'), h: num('h'), min: num('min'), lat: num('lat'), lon: num('lon'), tz: num('tz') };
  if (![b.y, b.m, b.d, b.h, b.min, b.lat, b.lon].every(Number.isFinite)) return { error: 'Missing birth details' };
  if (typeof src.tzid === 'string' && src.tzid) b.tzid = src.tzid.slice(0, 64);
  if (typeof src.name === 'string') b.name = src.name.trim().slice(0, 60);
  const e = birthRangeError({ m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon, tz: Number.isFinite(b.tz!) ? b.tz! : 5.5 });
  return e ? { error: e } : b;
}

async function reportFor(b: Birth, now = new Date()) {
  const get = (k: string) => k === 'tzid' ? (b.tzid ?? null) : k === 'tz' ? (Number.isFinite(b.tz!) ? String(b.tz) : null) : null;
  const btz = resolveRequestBirthTz(get, { y: b.y, m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon });
  if ('error' in btz) throw new Error(btz.error);
  const chart = await calculateBirthChart({ year: b.y, month: b.m, day: b.d, hour: b.h, minute: b.min, latitude: b.lat, longitude: b.lon, timezoneOffset: btz.tz }, { includeShadbala: true, refDate: now });
  const birthUtc = new Date(Date.UTC(b.y, b.m - 1, b.d, b.h, b.min) - btz.tz * 3600_000);
  return buildKundliReport(chart, now, { birth: birthUtc, tzHours: btz.tz });
}

const priceInfo = () => ({ launch: krIsLaunch(), launchEnds: KR_LAUNCH_ENDS_ISO, INR: krAmount('INR'), USD: krAmount('USD') });
const priceOf = (kind: PaidKind) => kind === 'kundli_report' ? priceInfo() : { launch: false, launchEnds: null, INR: paidAmount(kind, 'INR'), USD: paidAmount(kind, 'USD') };
const newSlug = (kind: PaidKind) => SLUG_PREFIX[kind] + Array.from(crypto.getRandomValues(new Uint8Array(14)), x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join('');
const birthKey = (b: Birth) => [b.y, b.m, b.d, b.h, b.min, b.lat.toFixed(3), b.lon.toFixed(3), b.tzid ?? b.tz ?? ''].join('|');

// ── Matching report (Dec 2026) ──────────────────────────────────────────────
interface MatchBirth { a: Birth; b: Birth; groom: 'A' | 'B' }
const SAMPLE_MATCH: MatchBirth = {
  a: { y: 1993, m: 2, d: 11, h: 8, min: 20, lat: 28.6139, lon: 77.209, tz: 5.5, name: 'Aarav (fictional)' },
  b: { y: 1995, m: 10, d: 3, h: 17, min: 5, lat: 18.5204, lon: 73.8567, tz: 5.5, name: 'Meera (fictional)' },
  groom: 'A',
};
async function chartOf(b: Birth, now: Date) {
  const get = (k: string) => k === 'tzid' ? (b.tzid ?? null) : k === 'tz' ? (Number.isFinite(b.tz!) ? String(b.tz) : null) : null;
  const btz = resolveRequestBirthTz(get, { y: b.y, m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon });
  if ('error' in btz) throw new Error(btz.error);
  const chart = await calculateBirthChart({ year: b.y, month: b.m, day: b.d, hour: b.h, minute: b.min, latitude: b.lat, longitude: b.lon, timezoneOffset: btz.tz }, { includeShadbala: true, refDate: now });
  return { chart, age: completedYears(new Date(b.y, b.m - 1, b.d), new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) };
}
async function matchReportFor(m: MatchBirth, now = new Date()) {
  const [A, B] = await Promise.all([chartOf(m.a, now), chartOf(m.b, now)]);
  if (A.age < 18 || B.age < 18) throw new Error('The matching report is for adults (both 18 or older).');
  return buildMatchReport(A.chart, B.chart, now, { nameA: m.a.name || 'Person A', nameB: m.b.name || 'Person B', groom: m.groom });
}
function readMatch(src: any): MatchBirth | { error: string } {
  const a = readBirth(src?.a ?? {}), b = readBirth(src?.b ?? {});
  if ('error' in a) return a;
  if ('error' in b) return b;
  return { a, b, groom: src?.groom === 'B' ? 'B' : 'A' };
}
const matchKey = (m: MatchBirth) => `${birthKey(m.a)}#${birthKey(m.b)}#${m.groom}`;

async function get(request: Request): Promise<Response> {
  const sp = new URL(request.url, 'http://localhost').searchParams;
  try {
    if (sp.get('sample') === '1') return json({ report: await reportFor(SAMPLE), sample: true, kind: 'kundli_report', birth: SAMPLE, price: priceInfo() });
    if (sp.get('sample') === 'match') return json({ report: await matchReportFor(SAMPLE_MATCH), sample: true, kind: 'match_report', price: priceOf('match_report') });
    const slug = sp.get('slug') ?? '';
    const kind = kindOfSlug(slug);
    if (kind !== 'kundli_report' && kind !== 'match_report') return json({ error: 'Not found' }, 404);
    const db = serviceClient();
    const { data: row } = await db.from('birthday_reports').select('slug, user_id, report_data, is_paid, created_at').eq('slug', slug).maybeSingle();
    const r = row as any;
    if (!r || r.report_data?.kind !== kind) return json({ error: 'Not found' }, 404);
    const viewer = await getAuthedUser(request, db);
    const isOwner = !!viewer && viewer.id === r.user_id;
    const admin = !!viewer?.email && isAdminEmail(viewer.email);
    const full = kind === 'kundli_report' ? await reportFor(r.report_data.birth as Birth) : await matchReportFor(r.report_data.match as MatchBirth);
    const unlocked = !!r.is_paid || admin;
    const name = kind === 'kundli_report' ? (r.report_data.birth?.name ?? '') : `${r.report_data.match?.a?.name || 'Person A'} & ${r.report_data.match?.b?.name || 'Person B'}`;
    // Birth details are returned only to the owner (or admin); a shared paid link shows the report, not the raw data.
    return json({
      slug, kind, is_paid: !!r.is_paid, is_owner: isOwner, unlocked,
      name: isOwner || admin ? name : '',
      birth: (isOwner || admin) && kind === 'kundli_report' ? r.report_data.birth : null,
      report: unlocked ? full : previewOf(full),
      price: priceOf(kind),
    });
  } catch (e: any) {
    return json({ error: 'report-failed', detail: String(e?.message || e) }, 500);
  }
}

async function insertRow(db: any, userId: string, kind: PaidKind, fields: { recipient_name: string; recipient_dob: string; report_data: Record<string, unknown> }) {
  const slug = newSlug(kind);
  const { error } = await db.from('birthday_reports').insert({
    slug, user_id: userId, ...fields, report_data: { kind, ...fields.report_data }, is_paid: false,
    expires_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
  });
  if (error) { console.error('[kundli-report] insert', error); return null; }
  return slug;
}
const iso = (b: Birth) => `${b.y}-${String(b.m).padStart(2, '0')}-${String(b.d).padStart(2, '0')}`;

async function post(request: Request): Promise<Response> {
  let body: any;
  try { body = await request.json(); } catch { return json({ error: 'Invalid JSON body' }, 400); }
  const product: PaidKind = body?.product === 'match_report' ? 'match_report' : body?.product === 'chat_pack' ? 'chat_pack' : 'kundli_report';
  try {
    if (product === 'chat_pack') {
      if (body.action !== 'create') return json({ error: 'Unknown action' }, 400);
      const db = serviceClient();
      const caller = await getAuthedUser(request, db);
      if (!caller) return json({ error: 'Please sign in to continue' }, 401);
      // Reuse an unpaid pack row of this user (a cancelled checkout), else start one.
      const { data: open } = await db.from('birthday_reports').select('slug').eq('user_id', caller.id).eq('is_paid', false)
        .eq('report_data->>kind', 'chat_pack').order('created_at', { ascending: false }).limit(1);
      if (open && open[0]) return json({ slug: open[0].slug, is_paid: false });
      const slug = await insertRow(db, caller.id, 'chat_pack', { recipient_name: 'AI chat pack', recipient_dob: new Date().toISOString().slice(0, 10), report_data: { questions: CHAT_PACK_QUESTIONS, used: 0 } });
      return slug ? json({ slug, is_paid: false }) : json({ error: 'Could not start the purchase' }, 500);
    }

    if (product === 'match_report') {
      const m = readMatch(body);
      if ('error' in m) return json({ error: m.error }, 400);
      if (body.action === 'preview') return json({ report: previewOf(await matchReportFor(m)), price: priceOf('match_report') });
      if (body.action !== 'create') return json({ error: 'Unknown action' }, 400);
      const db = serviceClient();
      const caller = await getAuthedUser(request, db);
      if (!caller) return json({ error: 'Please sign in to continue' }, 401);
      await matchReportFor(m); // validates (adults, ranges) before a row is made
      const key = matchKey(m);
      const { data: existing } = await db.from('birthday_reports').select('slug, is_paid').eq('user_id', caller.id)
        .eq('report_data->>kind', 'match_report').eq('report_data->>key', key).order('created_at', { ascending: false }).limit(1);
      if (existing && existing[0]) return json({ slug: existing[0].slug, is_paid: !!existing[0].is_paid });
      const slug = await insertRow(db, caller.id, 'match_report', { recipient_name: `${m.a.name || 'Person A'} & ${m.b.name || 'Person B'}`.slice(0, 120), recipient_dob: iso(m.a), report_data: { key, match: m } });
      return slug ? json({ slug, is_paid: false }) : json({ error: 'Could not start the report' }, 500);
    }

    const b = readBirth(body ?? {});
    if ('error' in b) return json({ error: b.error }, 400);
    if (body.action === 'preview') return json({ report: previewOf(await reportFor(b)), price: priceInfo() });
    if (body.action !== 'create') return json({ error: 'Unknown action' }, 400);

    const db = serviceClient();
    const caller = await getAuthedUser(request, db);
    if (!caller) return json({ error: 'Please sign in to continue' }, 401);
    await reportFor(b); // validates the details before a row is made
    const key = birthKey(b);
    // One row per person per chart: reuse an existing one (paid or not).
    const { data: existing } = await db.from('birthday_reports')
      .select('slug, is_paid').eq('user_id', caller.id).eq('report_data->>kind', 'kundli_report').eq('report_data->>key', key)
      .order('created_at', { ascending: false }).limit(1);
    if (existing && existing[0]) return json({ slug: existing[0].slug, is_paid: !!existing[0].is_paid });
    const slug = await insertRow(db, caller.id, 'kundli_report', { recipient_name: b.name || 'Kundli report', recipient_dob: iso(b), report_data: { key, birth: b } });
    return slug ? json({ slug, is_paid: false }) : json({ error: 'Could not start the report' }, 500);
  } catch (e: any) {
    const msg = String(e?.message || e);
    return json({ error: /adults/.test(msg) ? msg : 'report-failed', detail: msg }, /adults/.test(msg) ? 400 : 500);
  }
}

export const GET = get;
export const POST = post;
/** Worker entry: one handler for both methods. */
export async function handler(request: Request): Promise<Response> {
  if (request.method === 'GET') return get(request);
  if (request.method === 'POST') return post(request);
  return json({ error: 'Method not allowed' }, 405);
}
