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
import { krAmount, krIsLaunch, KR_LAUNCH_ENDS_ISO, paidAmount, kindOfSlug, SLUG_PREFIX, CHAT_PACK_QUESTIONS, reportYear, type PaidKind, questionsOf } from '../src/lib/kundliReportPrice.js';
import { buildYearReport } from '../src/lib/vedic/yearReport.js';
import type { ReportLang } from '../src/lib/vedic/reportHi.js';
import { computeVarshphal } from '../src/lib/vedic/varshphal.js';
import { buildOutlook } from '../src/lib/vedic/varshphalOutlook.js';
import { buildMatchReport } from '../src/lib/vedic/matchReport.js';
import { completedYears } from '../src/lib/ageBreakdown.js';
import { serviceClient, getAuthedUser, PERMANENT_EXPIRY } from './_userAuth.js';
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

async function reportFor(b: Birth, now = new Date(), lang: ReportLang = 'en') {
  const get = (k: string) => k === 'tzid' ? (b.tzid ?? null) : k === 'tz' ? (Number.isFinite(b.tz!) ? String(b.tz) : null) : null;
  const btz = resolveRequestBirthTz(get, { y: b.y, m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon });
  if ('error' in btz) throw new Error(btz.error);
  const chart = await calculateBirthChart({ year: b.y, month: b.m, day: b.d, hour: b.h, minute: b.min, latitude: b.lat, longitude: b.lon, timezoneOffset: btz.tz }, { includeShadbala: true, refDate: now });
  const birthUtc = new Date(Date.UTC(b.y, b.m - 1, b.d, b.h, b.min) - btz.tz * 3600_000);
  return buildKundliReport(chart, now, { birth: birthUtc, tzHours: btz.tz, lang });
}

/** Dec 2026: the Year-Ahead Report for one calendar year (Varshphal of the birthday in that year included). */
async function yearReportFor(b: Birth, year: number, now = new Date(), lang: ReportLang = 'en') {
  const get = (k: string) => k === 'tzid' ? (b.tzid ?? null) : k === 'tz' ? (Number.isFinite(b.tz!) ? String(b.tz) : null) : null;
  const btz = resolveRequestBirthTz(get, { y: b.y, m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon });
  if ('error' in btz) throw new Error(btz.error);
  const chart = await calculateBirthChart({ year: b.y, month: b.m, day: b.d, hour: b.h, minute: b.min, latitude: b.lat, longitude: b.lon, timezoneOffset: btz.tz }, { includeShadbala: true, refDate: now });
  const birthUtc = new Date(Date.UTC(b.y, b.m - 1, b.d, b.h, b.min) - btz.tz * 3600_000);
  let varshphal: { outlook: ReturnType<typeof buildOutlook>; pravesh: string } | null = null;
  try {
    if (year > b.y) {
      const v = computeVarshphal({ birthUTC: birthUtc, birthLat: b.lat, birthLon: b.lon, lat: b.lat, lon: b.lon, timezone: btz.birthTimezone.timezone, year });
      varshphal = { outlook: buildOutlook(v, lang), pravesh: v.varshaPravesh.localDate };
    }
  } catch { /* the Varshphal chapter is optional */ }
  return buildYearReport(chart, year, now, { birth: birthUtc, tzHours: btz.tz, varshphal, lang });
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
async function matchReportFor(m: MatchBirth, now = new Date(), lang: ReportLang = 'en') {
  const [A, B] = await Promise.all([chartOf(m.a, now), chartOf(m.b, now)]);
  if (A.age < 18 || B.age < 18) throw new Error('The matching report is for adults (both 18 or older).');
  return buildMatchReport(A.chart, B.chart, now, { nameA: m.a.name || (lang === 'hi' ? '' : 'Person A'), nameB: m.b.name || (lang === 'hi' ? '' : 'Person B'), groom: m.groom, lang });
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
    const lang: ReportLang | null = sp.get('lang') === 'hi' ? 'hi' : sp.get('lang') === 'en' ? 'en' : null;
    const L = lang ?? 'en';
    if (sp.get('sample') === '1') return json({ report: await reportFor(SAMPLE, new Date(), L), sample: true, kind: 'kundli_report', birth: SAMPLE, price: priceInfo() });
    if (sp.get('sample') === 'match') return json({ report: await matchReportFor(L === 'hi' ? { ...SAMPLE_MATCH, a: { ...SAMPLE_MATCH.a, name: 'आरव (काल्पनिक)' }, b: { ...SAMPLE_MATCH.b, name: 'मीरा (काल्पनिक)' } } : SAMPLE_MATCH, new Date(), L), sample: true, kind: 'match_report', price: priceOf('match_report') });
    if (sp.get('sample') === 'year') return json({ report: await yearReportFor(SAMPLE, reportYear(), new Date(), L), sample: true, kind: 'year_report', year: reportYear(), price: priceOf('year_report') });
    const slug = sp.get('slug') ?? '';
    const kind = kindOfSlug(slug);
    if (kind === 'bundle') return bundleGet(request, slug, lang);
    if (kind !== 'kundli_report' && kind !== 'match_report' && kind !== 'year_report') return json({ error: 'Not found' }, 404);
    const db = serviceClient();
    const { data: row } = await db.from('birthday_reports').select('slug, user_id, report_data, is_paid, created_at').eq('slug', slug).maybeSingle();
    const r = row as any;
    if (!r || r.report_data?.kind !== kind) return json({ error: 'Not found' }, 404);
    const viewer = await getAuthedUser(request, db);
    const isOwner = !!viewer && viewer.id === r.user_id;
    const admin = !!viewer?.email && isAdminEmail(viewer.email);
    // The page's language wins; otherwise the language the report was bought in.
    const rl: ReportLang = lang ?? (r.report_data.lang === 'hi' ? 'hi' : 'en');
    const full = kind === 'kundli_report' ? await reportFor(r.report_data.birth as Birth, new Date(), rl)
      : kind === 'year_report' ? await yearReportFor(r.report_data.birth as Birth, Number(r.report_data.year) || reportYear(), new Date(), rl)
      : await matchReportFor(r.report_data.match as MatchBirth, new Date(), rl);
    const unlocked = !!r.is_paid || admin;
    const name = kind === 'match_report' ? `${r.report_data.match?.a?.name || 'Person A'} & ${r.report_data.match?.b?.name || 'Person B'}` : (r.report_data.birth?.name ?? '');
    const gift = r.report_data.gift ? { from: String(r.report_data.gift.from ?? ''), note: String(r.report_data.gift.note ?? '') } : null;
    // Birth details are returned only to the owner (or admin); a shared paid link shows the report, not the raw data.
    // A paid gift shows its recipient's first name and the giver's note to whoever opens the link.
    return json({
      slug, kind, is_paid: !!r.is_paid, is_owner: isOwner, unlocked,
      year: kind === 'year_report' ? Number(r.report_data.year) || reportYear() : undefined,
      name: isOwner || admin || (gift && r.is_paid) ? name : '',
      gift: gift && (isOwner || admin || r.is_paid) ? gift : null,
      birth: (isOwner || admin) && kind !== 'match_report' ? r.report_data.birth : null,
      report: unlocked ? full : previewOf(full),
      price: priceOf(kind),
    });
  } catch (e: any) {
    return json({ error: 'report-failed', detail: String(e?.message || e) }, 500);
  }
}

// ── Bundle (Dec 2026): Complete Kundli + Year-Ahead for one person + one Matching Report.
// The bundle row (slug "bd…") is what is paid for. Once it is paid, opening it makes (or reuses)
// the person's Kundli and Year-Ahead rows marked paid "via_bundle", and the first Matching
// Report this account starts afterwards is opened by the bundle's matching credit.
async function bundleGet(request: Request, slug: string, lang: ReportLang | null = null): Promise<Response> {
  const db = serviceClient();
  const { data: row } = await db.from('birthday_reports').select('slug, user_id, report_data, is_paid').eq('slug', slug).maybeSingle();
  const r = row as any;
  if (!r || r.report_data?.kind !== 'bundle') return json({ error: 'Not found' }, 404);
  const viewer = await getAuthedUser(request, db);
  const isOwner = !!viewer && viewer.id === r.user_id;
  const admin = !!viewer?.email && isAdminEmail(viewer.email);
  if (!isOwner && !admin) return json({ error: 'Not found' }, 404);
  const b = r.report_data.birth as Birth;
  const year = Number(r.report_data.year) || reportYear();
  let parts: { kundli: string | null; year: string | null; match: string | null } = { kundli: null, year: null, match: r.report_data.match_used ?? null };
  if (r.is_paid) {
    parts.kundli = await ensurePaidPart(db, r.user_id, 'kundli_report', b, slug, { key: birthKey(b) });
    parts.year = await ensurePaidPart(db, r.user_id, 'year_report', b, slug, { key: `${birthKey(b)}#${year}`, year });
  }
  const preview = previewOf(await reportFor(b, new Date(), lang ?? (r.report_data.lang === 'hi' ? 'hi' : 'en')));
  return json({ slug, kind: 'bundle', is_paid: !!r.is_paid, is_owner: isOwner, unlocked: !!r.is_paid, name: b.name ?? '', year, parts, report: preview, price: priceOf('bundle') });
}
async function ensurePaidPart(db: any, userId: string, kind: 'kundli_report' | 'year_report', b: Birth, bundleSlug: string, extra: { key: string; year?: number }): Promise<string | null> {
  const { data: existing } = await db.from('birthday_reports').select('slug, is_paid').eq('user_id', userId)
    .eq('report_data->>kind', kind).eq('report_data->>key', extra.key).order('created_at', { ascending: false }).limit(1);
  const ex = existing?.[0];
  if (ex) {
    if (!ex.is_paid) await db.from('birthday_reports').update({ is_paid: true, expires_at: PERMANENT }).eq('slug', ex.slug).eq('is_paid', false);
    return ex.slug;
  }
  const s = await insertRow(db, userId, kind, { recipient_name: b.name || (kind === 'year_report' ? 'Year-Ahead report' : 'Kundli report'), recipient_dob: iso(b), report_data: { ...extra, birth: b, via_bundle: bundleSlug } }, true);
  return s;
}
/** A paid, unused bundle of this account whose matching credit is still open. */
async function openBundleMatch(db: any, userId: string): Promise<string | null> {
  const { data } = await db.from('birthday_reports').select('slug, report_data').eq('user_id', userId).eq('is_paid', true)
    .eq('report_data->>kind', 'bundle').order('created_at', { ascending: true }).limit(20);
  const hit = (data ?? []).find((x: any) => !x.report_data?.match_used);
  return hit?.slug ?? null;
}
/** A paid bundle of this account that covers this person (and year), if any. */
async function bundleCovering(db: any, userId: string, key: string, year?: number): Promise<string | null> {
  const { data } = await db.from('birthday_reports').select('slug, report_data').eq('user_id', userId).eq('is_paid', true)
    .eq('report_data->>kind', 'bundle').eq('report_data->>key', key).limit(5);
  const hit = (data ?? []).find((x: any) => year === undefined || (Number(x.report_data?.year) || 0) === year);
  return hit?.slug ?? null;
}
const PERMANENT = PERMANENT_EXPIRY;
/** Mark the bundle's matching credit used by `matchSlug` — only if it is still open (no double use). */
async function claimBundleMatch(db: any, bundleSlug: string, matchSlug: string): Promise<boolean> {
  const { data: row } = await db.from('birthday_reports').select('report_data').eq('slug', bundleSlug).maybeSingle();
  if (!row || row.report_data?.match_used) return false;
  const { data: upd } = await db.from('birthday_reports').update({ report_data: { ...row.report_data, match_used: matchSlug } })
    .eq('slug', bundleSlug).is('report_data->>match_used', null).select('slug');
  return !!upd && upd.length > 0;
}

async function insertRow(db: any, userId: string, kind: PaidKind, fields: { recipient_name: string; recipient_dob: string; report_data: Record<string, unknown> }, paid = false) {
  const slug = newSlug(kind);
  const { error } = await db.from('birthday_reports').insert({
    slug, user_id: userId, ...fields, report_data: { kind, ...fields.report_data }, is_paid: paid,
    expires_at: paid ? PERMANENT : new Date(Date.now() + 30 * 86400_000).toISOString(),
  });
  if (error) { console.error('[kundli-report] insert', error); return null; }
  return slug;
}
const iso = (b: Birth) => `${b.y}-${String(b.m).padStart(2, '0')}-${String(b.d).padStart(2, '0')}`;

async function post(request: Request): Promise<Response> {
  let body: any;
  try { body = await request.json(); } catch { return json({ error: 'Invalid JSON body' }, 400); }
  const product: PaidKind = (['match_report', 'chat_pack', 'chat_pack_mini', 'year_report', 'bundle'] as const).find(k => k === body?.product) ?? 'kundli_report';
  const bodyLang: ReportLang = body?.lang === 'hi' ? 'hi' : 'en';
  try {
    if (product === 'chat_pack' || product === 'chat_pack_mini') {
      if (body.action !== 'create') return json({ error: 'Unknown action' }, 400);
      const db = serviceClient();
      const caller = await getAuthedUser(request, db);
      if (!caller) return json({ error: 'Please sign in to continue' }, 401);
      // Reuse an unpaid pack row of this user (a cancelled checkout), else start one.
      const { data: open } = await db.from('birthday_reports').select('slug').eq('user_id', caller.id).eq('is_paid', false)
        .eq('report_data->>kind', product).order('created_at', { ascending: false }).limit(1);
      if (open && open[0]) return json({ slug: open[0].slug, is_paid: false });
      const slug = await insertRow(db, caller.id, product, { recipient_name: 'AI chat pack', recipient_dob: new Date().toISOString().slice(0, 10), report_data: { questions: questionsOf(product), used: 0 } });
      return slug ? json({ slug, is_paid: false }) : json({ error: 'Could not start the purchase' }, 500);
    }

    if (product === 'match_report') {
      const m = readMatch(body);
      if ('error' in m) return json({ error: m.error }, 400);
      if (body.action === 'preview') return json({ report: previewOf(await matchReportFor(m, new Date(), bodyLang)), price: priceOf('match_report') });
      if (body.action !== 'create') return json({ error: 'Unknown action' }, 400);
      const db = serviceClient();
      const caller = await getAuthedUser(request, db);
      if (!caller) return json({ error: 'Please sign in to continue' }, 401);
      await matchReportFor(m); // validates (adults, ranges) before a row is made
      const key = matchKey(m);
      const { data: existing } = await db.from('birthday_reports').select('slug, is_paid').eq('user_id', caller.id)
        .eq('report_data->>kind', 'match_report').eq('report_data->>key', key).order('created_at', { ascending: false }).limit(1);
      const bundleSlug = await openBundleMatch(db, caller.id);
      if (existing && existing[0]) {
        if (!existing[0].is_paid && bundleSlug && await claimBundleMatch(db, bundleSlug, existing[0].slug)) {
          await db.from('birthday_reports').update({ is_paid: true, expires_at: PERMANENT }).eq('slug', existing[0].slug);
          return json({ slug: existing[0].slug, is_paid: true, via_bundle: true });
        }
        return json({ slug: existing[0].slug, is_paid: !!existing[0].is_paid });
      }
      const fields = { recipient_name: `${m.a.name || 'Person A'} & ${m.b.name || 'Person B'}`.slice(0, 120), recipient_dob: iso(m.a), report_data: { key, match: m, ...(bodyLang === 'hi' ? { lang: 'hi' } : {}) } as Record<string, unknown> };
      if (bundleSlug) {
        const slug = await insertRow(db, caller.id, 'match_report', { ...fields, report_data: { ...fields.report_data, via_bundle: bundleSlug } }, true);
        if (slug && await claimBundleMatch(db, bundleSlug, slug)) return json({ slug, is_paid: true, via_bundle: true });
        if (slug) { await db.from('birthday_reports').update({ is_paid: false }).eq('slug', slug); return json({ slug, is_paid: false }); }
        return json({ error: 'Could not start the report' }, 500);
      }
      const slug = await insertRow(db, caller.id, 'match_report', fields);
      return slug ? json({ slug, is_paid: false }) : json({ error: 'Could not start the report' }, 500);
    }

    const b = readBirth(body ?? {});
    if ('error' in b) return json({ error: b.error }, 400);
    const year = reportYear();
    if (body.action === 'preview') {
      if (product === 'year_report') return json({ report: previewOf(await yearReportFor(b, year, new Date(), bodyLang)), year, price: priceOf('year_report') });
      return json({ report: previewOf(await reportFor(b, new Date(), bodyLang)), price: product === 'bundle' ? priceOf('bundle') : priceInfo() });
    }
    if (body.action !== 'create') return json({ error: 'Unknown action' }, 400);

    const db = serviceClient();
    const caller = await getAuthedUser(request, db);
    if (!caller) return json({ error: 'Please sign in to continue' }, 401);
    // A gift (Kundli or Year-Ahead report for someone else): the giver's name and a short note
    // are shown on the paid report. Kept apart from the buyer's own rows by its key.
    const gift = body?.gift && (product === 'kundli_report' || product === 'year_report')
      ? { from: String(body.gift.from ?? '').trim().slice(0, 60), note: String(body.gift.note ?? '').trim().slice(0, 280) } : null;
    if (gift && !gift.from) return json({ error: 'Please add your name for the gift card' }, 400);
    if (product === 'year_report') await yearReportFor(b, year); else await reportFor(b); // validates before a row is made
    const baseKey = birthKey(b);
    const key = `${baseKey}${product === 'year_report' ? `#${year}` : ''}${gift ? `#gift:${crypto.randomUUID().slice(0, 8)}` : ''}`;
    // One row per person per chart (per year): reuse an existing one (paid or not). Gifts always get a new row.
    if (!gift) {
      const { data: existing } = await db.from('birthday_reports')
        .select('slug, is_paid').eq('user_id', caller.id).eq('report_data->>kind', product).eq('report_data->>key', key)
        .order('created_at', { ascending: false }).limit(1);
      if (existing && existing[0]) return json({ slug: existing[0].slug, is_paid: !!existing[0].is_paid });
    }
    // Already covered by a paid bundle for this person → open it now.
    const covering = !gift && product !== 'bundle' ? await bundleCovering(db, caller.id, baseKey, product === 'year_report' ? year : undefined) : null;
    const extra: Record<string, unknown> = { key, birth: b, ...(bodyLang === 'hi' ? { lang: 'hi' } : {}), ...(product === 'year_report' || product === 'bundle' ? { year } : {}), ...(gift ? { gift } : {}), ...(covering ? { via_bundle: covering } : {}) };
    const label = product === 'year_report' ? `${year} Year-Ahead report` : product === 'bundle' ? 'Kundli bundle' : 'Kundli report';
    const slug = await insertRow(db, caller.id, product, { recipient_name: b.name || label, recipient_dob: iso(b), report_data: extra }, !!covering);
    return slug ? json({ slug, is_paid: !!covering }) : json({ error: 'Could not start the report' }, 500);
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
