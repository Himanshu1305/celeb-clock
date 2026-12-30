/**
 * Dec 2026 — the report builders, in one place, so the same code runs in three places:
 *   • the visitor's device, for the FREE preview (src/lib/deviceCalc.ts);
 *   • the Supabase Edge Function "report-build", for the FULL report (2 s CPU allowance);
 *   • the Cloudflare Worker (api/kundli-report.ts), as the fallback.
 * A full report costs about 450 ms of CPU — far beyond the Worker's free 10 ms — which is why
 * the Worker hands the building to Supabase and only keeps the payment and sign-in checks.
 *
 * Everything here is pure: birth details + a clock + a language in, a report object out.
 * No database, no secrets, no network.
 */
import { calculateBirthChart } from './calculateBirthChart.js';
import { birthRangeError, resolveRequestBirthTz } from '../../../api/_birthParams.js';
import { buildKundliReport, previewOf } from './kundliReport.js';
import { krAmount, krIsLaunch, KR_LAUNCH_ENDS_ISO, paidAmount, reportYear, type PaidKind } from '../kundliReportPrice.js';
import { buildYearReport, buildMonthAhead, type MonthAhead } from './yearReport.js';
import type { ReportLang } from './reportHi.js';
import { computeVarshphal } from './varshphal.js';
import { buildOutlook } from './varshphalOutlook.js';
import { buildMatchReport } from './matchReport.js';
import { completedYears } from '../ageBreakdown.js';

export interface Birth { y: number; m: number; d: number; h: number; min: number; lat: number; lon: number; tz?: number; tzid?: string; name?: string }
export const SAMPLE: Birth = { y: 1992, m: 8, d: 21, h: 6, min: 45, lat: 19.076, lon: 72.8777, tz: 5.5, name: 'Sample (fictional)' };

export function readBirth(src: Record<string, unknown>): Birth | { error: string } {
  const num = (k: string) => { const v = src[k]; return v === null || v === undefined || v === '' ? NaN : Number(v); };
  const b: Birth = { y: num('y'), m: num('m'), d: num('d'), h: num('h'), min: num('min'), lat: num('lat'), lon: num('lon'), tz: num('tz') };
  if (![b.y, b.m, b.d, b.h, b.min, b.lat, b.lon].every(Number.isFinite)) return { error: 'Missing birth details' };
  if (typeof src.tzid === 'string' && src.tzid) b.tzid = src.tzid.slice(0, 64);
  if (typeof src.name === 'string') b.name = src.name.trim().slice(0, 60);
  const e = birthRangeError({ m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon, tz: Number.isFinite(b.tz!) ? b.tz! : 5.5 });
  return e ? { error: e } : b;
}

export async function reportFor(b: Birth, now = new Date(), lang: ReportLang = 'en') {
  const get = (k: string) => k === 'tzid' ? (b.tzid ?? null) : k === 'tz' ? (Number.isFinite(b.tz!) ? String(b.tz) : null) : null;
  const btz = resolveRequestBirthTz(get, { y: b.y, m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon });
  if ('error' in btz) throw new Error(btz.error);
  const chart = await calculateBirthChart({ year: b.y, month: b.m, day: b.d, hour: b.h, minute: b.min, latitude: b.lat, longitude: b.lon, timezoneOffset: btz.tz }, { includeShadbala: true, refDate: now });
  const birthUtc = new Date(Date.UTC(b.y, b.m - 1, b.d, b.h, b.min) - btz.tz * 3600_000);
  return buildKundliReport(chart, now, { birth: birthUtc, tzHours: btz.tz, lang });
}

/** Dec 2026: the Year-Ahead Report for one calendar year (Varshphal of the birthday in that year included). */
export async function yearReportFor(b: Birth, year: number, now = new Date(), lang: ReportLang = 'en') {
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

export const priceInfo = () => ({ launch: krIsLaunch(), launchEnds: KR_LAUNCH_ENDS_ISO, INR: krAmount('INR'), USD: krAmount('USD') });
export const priceOf = (kind: PaidKind) => kind === 'kundli_report' ? priceInfo() : { launch: false, launchEnds: null, INR: paidAmount(kind, 'INR'), USD: paidAmount(kind, 'USD') };

// ── Matching report (Dec 2026) ──────────────────────────────────────────────
export interface MatchBirth { a: Birth; b: Birth; groom: 'A' | 'B' }
export const SAMPLE_MATCH: MatchBirth = {
  a: { y: 1993, m: 2, d: 11, h: 8, min: 20, lat: 28.6139, lon: 77.209, tz: 5.5, name: 'Aarav (fictional)' },
  b: { y: 1995, m: 10, d: 3, h: 17, min: 5, lat: 18.5204, lon: 73.8567, tz: 5.5, name: 'Meera (fictional)' },
  groom: 'A',
};
export async function chartOf(b: Birth, now: Date) {
  const get = (k: string) => k === 'tzid' ? (b.tzid ?? null) : k === 'tz' ? (Number.isFinite(b.tz!) ? String(b.tz) : null) : null;
  const btz = resolveRequestBirthTz(get, { y: b.y, m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon });
  if ('error' in btz) throw new Error(btz.error);
  const chart = await calculateBirthChart({ year: b.y, month: b.m, day: b.d, hour: b.h, minute: b.min, latitude: b.lat, longitude: b.lon, timezoneOffset: btz.tz }, { includeShadbala: true, refDate: now });
  return { chart, age: completedYears(new Date(b.y, b.m - 1, b.d), new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) };
}
export async function matchReportFor(m: MatchBirth, now = new Date(), lang: ReportLang = 'en') {
  const [A, B] = await Promise.all([chartOf(m.a, now), chartOf(m.b, now)]);
  if (A.age < 18 || B.age < 18) throw new Error('The matching report is for adults (both 18 or older).');
  return buildMatchReport(A.chart, B.chart, now, { nameA: m.a.name || (lang === 'hi' ? '' : 'Person A'), nameB: m.b.name || (lang === 'hi' ? '' : 'Person B'), groom: m.groom, lang });
}
export function readMatch(src: any): MatchBirth | { error: string } {
  const a = readBirth(src?.a ?? {}), b = readBirth(src?.b ?? {});
  if ('error' in a) return a;
  if ('error' in b) return b;
  return { a, b, groom: src?.groom === 'B' ? 'B' : 'A' };
}

// ── Month-ahead email (Dec 2026): one calendar month for one person ─────────
export interface MonthBirthIn { y: number; m: number; d: number; h: number; min: number; lat: number; lon: number; tz?: number; tzid?: string; name?: string; lang?: 'en' | 'hi' }
export async function monthAheadFor(b: MonthBirthIn, year: number, monthIdx: number, lang: 'en' | 'hi' = b.lang ?? 'en'): Promise<MonthAhead> {
  const get = (k: string) => k === 'tzid' ? (b.tzid ?? null) : k === 'tz' ? (b.tz !== undefined ? String(b.tz) : null) : null;
  const btz = resolveRequestBirthTz(get, { y: b.y, m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon });
  if ('error' in btz) throw new Error(btz.error);
  const ref = new Date(Date.UTC(year, monthIdx, 15));
  const chart = await calculateBirthChart({ year: b.y, month: b.m, day: b.d, hour: b.h, minute: b.min, latitude: b.lat, longitude: b.lon, timezoneOffset: btz.tz }, { refDate: ref });
  const birthUtc = new Date(Date.UTC(b.y, b.m - 1, b.d, b.h, b.min) - btz.tz * 3600_000);
  return buildMonthAhead(chart, year, monthIdx, birthUtc, lang);
}

// ── One entry point for "build this report" ─────────────────────────────────
export type ReportJob =
  | { kind: 'kundli'; b: Birth; now: string; lang: ReportLang }
  | { kind: 'year'; b: Birth; year: number; now: string; lang: ReportLang }
  | { kind: 'match'; m: MatchBirth; now: string; lang: ReportLang }
  | { kind: 'month'; b: MonthBirthIn; year: number; monthIdx: number; lang: 'en' | 'hi' };

/** Build the FULL report for a job. Throws the same errors the builders throw. */
export async function buildReport(job: ReportJob): Promise<unknown> {
  const lang: ReportLang = job.lang === 'hi' ? 'hi' : 'en';
  if (job.kind === 'month') {
    if (!Number.isInteger(job.year) || !Number.isInteger(job.monthIdx) || job.monthIdx < 0 || job.monthIdx > 11) throw new Error('Unknown month');
    return monthAheadFor(job.b, job.year, job.monthIdx, lang);
  }
  const now = new Date(job.now);
  if (job.kind === 'kundli') return reportFor(job.b, now, lang);
  if (job.kind === 'year') return yearReportFor(job.b, job.year, now, lang);
  if (job.kind === 'match') return matchReportFor(job.m, now, lang);
  throw new Error('Unknown report kind');
}

/**
 * The free preview, exactly as POST /api/kundli-report { action: 'preview' } answers it.
 * Returns null when the body is not a preview request (the server must handle it).
 */
export async function previewResponse(body: any, now = new Date()): Promise<{ status: number; body: unknown } | null> {
  if (!body || body.action !== 'preview') return null;
  const product = (['match_report', 'year_report', 'bundle'] as const).find(k => k === body.product) ?? (body.product === undefined || body.product === 'kundli_report' ? 'kundli_report' : null);
  if (!product) return null;
  const lang: ReportLang = body.lang === 'hi' ? 'hi' : 'en';
  try {
    if (product === 'match_report') {
      const m = readMatch(body);
      if ('error' in m) return { status: 400, body: { error: m.error } };
      return { status: 200, body: { report: previewOf(await matchReportFor(m, now, lang)), price: priceOf('match_report') } };
    }
    const b = readBirth(body);
    if ('error' in b) return { status: 400, body: { error: b.error } };
    if (product === 'year_report') {
      const year = reportYear();
      return { status: 200, body: { report: previewOf(await yearReportFor(b, year, now, lang)), year, price: priceOf('year_report') } };
    }
    return { status: 200, body: { report: previewOf(await reportFor(b, now, lang)), price: product === 'bundle' ? priceOf('bundle') : priceInfo() } };
  } catch (e: any) {
    const msg = String(e?.message || e);
    return /adults/.test(msg) ? { status: 400, body: { error: msg, detail: msg } } : null; // anything else: let the server answer
  }
}

/**
 * The public sample reports (GET /api/kundli-report?sample=1|match|year): a fictional chart,
 * shown in full to everyone. Returns null for anything else.
 */
export async function sampleResponse(sample: string | null, langParam: string | null, now = new Date()): Promise<{ status: number; body: unknown } | null> {
  const L: ReportLang = langParam === 'hi' ? 'hi' : 'en';
  if (sample === '1') return { status: 200, body: { report: await reportFor(SAMPLE, now, L), sample: true, kind: 'kundli_report', birth: SAMPLE, price: priceInfo() } };
  if (sample === 'match') {
    const m = L === 'hi' ? { ...SAMPLE_MATCH, a: { ...SAMPLE_MATCH.a, name: 'आरव (काल्पनिक)' }, b: { ...SAMPLE_MATCH.b, name: 'मीरा (काल्पनिक)' } } : SAMPLE_MATCH;
    return { status: 200, body: { report: await matchReportFor(m, now, L), sample: true, kind: 'match_report', price: priceOf('match_report') } };
  }
  if (sample === 'year') return { status: 200, body: { report: await yearReportFor(SAMPLE, reportYear(), now, L), sample: true, kind: 'year_report', year: reportYear(), price: priceOf('year_report') } };
  return null;
}
