// api/month-ahead.ts — Dec 2026: the free "Your month ahead" email, built from each subscriber's own chart.
//
//   POST { action: 'subscribe', y,m,d,h,min,lat,lon,tz[,tzid,name] }  (signed in) → { ok, preview }
//   POST { action: 'status' }                                         (signed in) → { subscribed }
//   POST { action: 'unsubscribe' }                                    (signed in) → { ok }
//   GET  ?unsub=<token>                                               → one-click unsubscribe page
//
// Storage (no new column): profiles.birth_profile.monthAhead = { birth, token, since, lastSent }.
// The client profile sync keeps this key (src/services/profileSync.ts).
//
// Sending: runMonthAhead() is called by the daily scheduler job (api/cron-dispatch.ts). It mails
// each subscriber once per calendar month (lastSent = 'YYYY-MM'), on days 1–3 of the month in IST
// so a missed scheduler day still catches up. Everyone on the list asked for it explicitly, so it
// sends by default; MONTH_AHEAD_LIVE=false switches it to a dry run. Staging suppression applies.
import { calculateBirthChart } from '../src/lib/vedic/calculateBirthChart.js';
import { buildMonthAhead, type MonthAhead } from '../src/lib/vedic/yearReport.js';
import { birthRangeError, resolveRequestBirthTz } from './_birthParams.js';
import { serviceClient, getAuthedUser, escapeHtml } from './_userAuth.js';
import { sendRawEmail } from './_email.js';
import { paidPriceLabel, reportYear } from '../src/lib/kundliReportPrice.js';

const BASE_URL = 'https://bornclock.com';
const LOGO_URL = 'https://bornclock.com/bornclock-logo.png';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
function page(msg: string, status = 200): Response {
  return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>BornClock</title></head><body style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#FBF6EA;padding:40px 16px;text-align:center"><p style="max-width:480px;margin:0 auto;font-size:16px">${escapeHtml(msg)}</p><p><a href="${BASE_URL}/kundali/">Back to BornClock</a></p></body></html>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

export interface MonthBirth { y: number; m: number; d: number; h: number; min: number; lat: number; lon: number; tz?: number; tzid?: string; name?: string; lang?: 'en' | 'hi' }

function readBirth(src: Record<string, unknown>): MonthBirth | { error: string } {
  const num = (k: string) => { const v = src[k]; return v === null || v === undefined || v === '' ? NaN : Number(v); };
  const b: MonthBirth = { y: num('y'), m: num('m'), d: num('d'), h: num('h'), min: num('min'), lat: num('lat'), lon: num('lon'), tz: num('tz') };
  if (![b.y, b.m, b.d, b.h, b.min, b.lat, b.lon].every(Number.isFinite)) return { error: 'Missing birth details' };
  if (!Number.isFinite(b.tz!)) delete b.tz;
  if (typeof src.tzid === 'string' && src.tzid) b.tzid = src.tzid.slice(0, 64);
  if (typeof src.name === 'string' && src.name.trim()) b.name = src.name.trim().slice(0, 60);
  if (src.lang === 'hi') b.lang = 'hi';
  const e = birthRangeError({ m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon, tz: b.tz ?? 5.5 });
  return e ? { error: e } : b;
}

/** IST calendar parts of an instant. */
function istParts(at: Date) { const x = new Date(at.getTime() + 5.5 * 3600_000); return { y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate() }; }

export async function monthAheadFor(b: MonthBirth, year: number, monthIdx: number, lang: 'en' | 'hi' = b.lang ?? 'en'): Promise<MonthAhead> {
  const get = (k: string) => k === 'tzid' ? (b.tzid ?? null) : k === 'tz' ? (b.tz !== undefined ? String(b.tz) : null) : null;
  const btz = resolveRequestBirthTz(get, { y: b.y, m: b.m, d: b.d, h: b.h, min: b.min, lat: b.lat, lon: b.lon });
  if ('error' in btz) throw new Error(btz.error);
  const ref = new Date(Date.UTC(year, monthIdx, 15));
  const chart = await calculateBirthChart({ year: b.y, month: b.m, day: b.d, hour: b.h, minute: b.min, latitude: b.lat, longitude: b.lon, timezoneOffset: btz.tz }, { refDate: ref });
  const birthUtc = new Date(Date.UTC(b.y, b.m - 1, b.d, b.h, b.min) - btz.tz * 3600_000);
  return buildMonthAhead(chart, year, monthIdx, birthUtc, lang);
}

const GRADE_LINE: Record<MonthAhead['grade'], string> = {
  strong: 'A strongly supported month', moderate: 'A steady, supported month', mild: 'A quieter, consolidating month', testing: 'A month to take care',
};

const GRADE_LINE_HI: Record<MonthAhead['grade'], string> = {
  strong: 'बहुत अच्छा महीना', moderate: 'ठीक-ठाक, साथ देने वाला महीना', mild: 'शांत, ठहराव वाला महीना', testing: 'संभलकर चलने का महीना',
};

export function monthAheadHtml(ma: MonthAhead, name: string | undefined, unsubUrl: string, currencyIndia = true, lang: 'en' | 'hi' = 'en'): string {
  if (lang === 'hi') return monthAheadHtmlHi(ma, name, unsubUrl, currencyIndia);
  const yr = reportYear();
  const li = (s: string) => `<li style="margin:0 0 6px">${escapeHtml(s)}</li>`;
  return `<!doctype html><html><body style="margin:0;background:#FBF6EA;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto">
    <div style="text-align:center;padding-bottom:20px"><img src="${LOGO_URL}" alt="BornClock" height="44" width="165" style="height:44px;width:165px;display:inline-block;border:0" border="0" /></div>
    <div style="background:#fff;border-radius:12px;padding:28px;border:1px solid #E6D8B8;color:#1f2937;font-size:15px;line-height:1.55">
      <p style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#B8862F;margin:0 0 6px;font-weight:700">Your month ahead · ${escapeHtml(ma.monthLabel)}</p>
      <h1 style="font-size:22px;margin:0 0 12px;color:#103A5C">${escapeHtml(name ? `${name}, ${GRADE_LINE[ma.grade].charAt(0).toLowerCase()}${GRADE_LINE[ma.grade].slice(1)}` : GRADE_LINE[ma.grade])}</h1>
      <p style="margin:0 0 12px">${escapeHtml(ma.lead.charAt(0).toUpperCase() + ma.lead.slice(1))}</p>
      ${ma.card ? `<div style="background:#FBF6EA;border-radius:8px;padding:12px 14px;margin:0 0 14px"><p style="margin:0 0 6px"><strong>This month’s mood: ${escapeHtml(ma.card.moodLabel)}</strong></p><p style="margin:0 0 6px"><strong>Why:</strong> ${escapeHtml(ma.card.why)}</p><p style="margin:0"><strong>Tip:</strong> ${escapeHtml(ma.card.tip)}</p></div>` : ''}
      <p style="margin:0 0 16px;color:#4b5563;font-size:13px">Running period: <strong>${escapeHtml(ma.period)}</strong>. ${escapeHtml(ma.reason)}</p>
      <h2 style="font-size:16px;margin:16px 0 6px;color:#103A5C">Jupiter and Saturn for you this month</h2>
      <ul style="padding-left:18px;margin:0 0 12px">${ma.transits.map(t => li(t.text)).join('')}</ul>
      ${ma.sadeSati ? `<p style="margin:0 0 12px">${escapeHtml(ma.sadeSati)}</p>` : ''}
      ${ma.sky.length ? `<h2 style="font-size:16px;margin:16px 0 6px;color:#103A5C">Dates to note</h2><ul style="padding-left:18px;margin:0 0 12px">${ma.sky.map(li).join('')}</ul>` : ''}
      <p style="margin:18px 0 0;font-size:14px">Want every month of ${yr} at once — the best months for career, money and relationships, and the months to be careful? <a href="${BASE_URL}/year-ahead-report/" style="color:#103A5C;font-weight:700">See the ${yr} Year-Ahead Report</a> (${currencyIndia ? paidPriceLabel('year_report', 'INR') : paidPriceLabel('year_report', 'USD')}, one-time).</p>
      <p style="margin:12px 0 0;font-size:12px;color:#6b7280">Computed from your birth chart: themes and timing, never fixed events. Remedies are always free on <a href="${BASE_URL}/kundali/" style="color:#6b7280">your Kundli page</a>.</p>
      <p style="font-size:11px;color:#9DB0BF;margin-top:22px;text-align:center">You asked BornClock to send this once a month. <a href="${unsubUrl}" style="color:#9DB0BF">Unsubscribe</a>.</p>
    </div>
    <p style="text-align:center;font-size:12px;color:#9ca3af;font-style:italic;margin:18px 0 0">Know your time. Live it well.</p>
  </div></body></html>`;
}

const live = () => process.env.MONTH_AHEAD_LIVE !== 'false';

/** Daily scheduler hook: on IST days 1–3, mail every subscriber not yet mailed this month. */
export async function runMonthAhead(now = new Date(), opts: { force?: boolean } = {}): Promise<Record<string, unknown>> {
  const { y, m, d } = istParts(now);
  if (d > 3 && !opts.force) return { ok: true, skipped: 'not-start-of-month', live: live() };
  const tag = `${y}-${String(m + 1).padStart(2, '0')}`;
  let db: any;
  try { db = serviceClient(); } catch { return { ok: false, error: 'db-unavailable' }; }
  const { data, error } = await db.from('profiles').select('user_id, email, first_name, name, country, birth_profile').not('birth_profile->monthAhead', 'is', null).limit(2000);
  if (error) return { ok: false, error: error.message };
  const out = { ok: true, live: live(), month: tag, due: 0, sent: 0, failed: 0, skippedSent: 0, would: [] as string[] };
  for (const row of data ?? []) {
    const ma = row.birth_profile?.monthAhead;
    if (!ma?.birth || !row.email || ma.unsubscribedAt) continue;
    if (ma.lastSent === tag) { out.skippedSent++; continue; }
    out.due++;
    if (!out.live) { out.would.push(String(row.email).replace(/(.).*(@.*)/, '$1***$2')); continue; }
    try {
      const month = await monthAheadFor(ma.birth as MonthBirth, y, m);
      const unsub = `${BASE_URL}/api/month-ahead?unsub=${encodeURIComponent(ma.token)}`;
      const who = (ma.birth as MonthBirth).name || row.first_name || undefined;
      const lang = (ma.birth as MonthBirth).lang === 'hi' ? 'hi' : 'en';
      const ok = await sendRawEmail({
        to: row.email, subject: lang === 'hi' ? `आपका आने वाला महीना — ${month.monthLabel}` : `Your month ahead — ${month.monthLabel}`,
        html: monthAheadHtml(month, who, unsub, (row.country ?? 'India') === 'India', lang),
        headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      });
      if (!ok) { out.failed++; continue; }
      await db.from('profiles').update({ birth_profile: { ...row.birth_profile, monthAhead: { ...ma, lastSent: tag } } }).eq('user_id', row.user_id);
      out.sent++;
    } catch (e) { console.error('[month-ahead] send', e); out.failed++; }
  }
  return out;
}

async function post(request: Request): Promise<Response> {
  let body: any;
  try { body = await request.json(); } catch { return json({ error: 'Invalid JSON body' }, 400); }
  let db: any;
  try { db = serviceClient(); } catch { return json({ error: 'Not available right now' }, 503); }
  const caller = await getAuthedUser(request, db);
  if (!caller) return json({ error: 'Please sign in to continue' }, 401);
  const { data: prof } = await db.from('profiles').select('birth_profile').eq('user_id', caller.id).maybeSingle();
  const bp = (prof?.birth_profile ?? {}) as Record<string, any>;

  if (body?.action === 'status') return json({ subscribed: !!bp.monthAhead && !bp.monthAhead.unsubscribedAt, name: bp.monthAhead?.birth?.name ?? null });
  if (body?.action === 'unsubscribe') {
    if (bp.monthAhead) await db.from('profiles').update({ birth_profile: { ...bp, monthAhead: { ...bp.monthAhead, unsubscribedAt: new Date().toISOString() } } }).eq('user_id', caller.id);
    return json({ ok: true });
  }
  if (body?.action !== 'subscribe') return json({ error: 'Unknown action' }, 400);
  const b = readBirth(body);
  if ('error' in b) return json({ error: b.error }, 400);
  const { y, m } = istParts(new Date());
  let preview: MonthAhead;
  try { preview = await monthAheadFor(b, y, m); } catch (e: any) { return json({ error: String(e?.message || e) }, 400); }
  const token = bp.monthAhead?.token ?? crypto.randomUUID();
  // This month's email is "sent" as the on-page preview; the first email arrives on the 1st.
  const monthAhead = { birth: b, token, since: new Date().toISOString(), lastSent: `${y}-${String(m + 1).padStart(2, '0')}` };
  const { error } = await db.from('profiles').update({ birth_profile: { ...bp, monthAhead } }).eq('user_id', caller.id);
  if (error) return json({ error: 'Could not save. Please try again.' }, 500);
  return json({ ok: true, preview });
}

async function get(request: Request): Promise<Response> {
  const token = new URL(request.url, 'http://localhost').searchParams.get('unsub') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(token)) return page('This link is no longer valid.', 400);
  let db: any;
  try { db = serviceClient(); } catch { return page('Something went wrong. Please email hello@bornclock.com to unsubscribe.', 500); }
  const { data } = await db.from('profiles').select('user_id, birth_profile').eq('birth_profile->monthAhead->>token', token).limit(1);
  const row = data?.[0];
  if (!row) return page("This link is no longer valid, or you're already unsubscribed.");
  const ma = row.birth_profile.monthAhead;
  if (!ma.unsubscribedAt) await db.from('profiles').update({ birth_profile: { ...row.birth_profile, monthAhead: { ...ma, unsubscribedAt: new Date().toISOString() } } }).eq('user_id', row.user_id);
  return page("Done — BornClock won't send you the monthly email any more. Your other BornClock emails, if any, are unchanged. · हो गया — BornClock अब आपको मासिक ईमेल नहीं भेजेगा।");
}

export const GET = get;
export async function POST(request: Request): Promise<Response> {
  if (request.method === 'POST' && new URL(request.url, 'http://localhost').searchParams.get('unsub')) return get(request); // one-click (RFC 8058)
  return post(request);
}
export async function handler(request: Request): Promise<Response> {
  if (request.method === 'GET') return get(request);
  if (request.method === 'POST') return POST(request);
  return json({ error: 'Method not allowed' }, 405);
}

function monthAheadHtmlHi(ma: MonthAhead, name: string | undefined, unsubUrl: string, currencyIndia: boolean): string {
  const yr = reportYear();
  const li = (s: string) => `<li style="margin:0 0 6px">${escapeHtml(s)}</li>`;
  return `<!doctype html><html lang="hi"><body style="margin:0;background:#FBF6EA;padding:24px;font-family:-apple-system,Segoe UI,Roboto,'Noto Sans Devanagari',Helvetica,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto">
    <div style="text-align:center;padding-bottom:20px"><img src="${LOGO_URL}" alt="BornClock" height="44" width="165" style="height:44px;width:165px;display:inline-block;border:0" border="0" /></div>
    <div style="background:#fff;border-radius:12px;padding:28px;border:1px solid #E6D8B8;color:#1f2937;font-size:16px;line-height:1.7">
      <p style="font-size:13px;color:#B8862F;margin:0 0 6px;font-weight:700">आपका आने वाला महीना · ${escapeHtml(ma.monthLabel)}</p>
      <h1 style="font-size:22px;margin:0 0 12px;color:#103A5C">${escapeHtml(name ? `${name}, यह ${GRADE_LINE_HI[ma.grade]} है` : GRADE_LINE_HI[ma.grade])}</h1>
      <p style="margin:0 0 12px">${escapeHtml(ma.lead)}</p>
      ${ma.card ? `<div style="background:#FBF6EA;border-radius:8px;padding:12px 14px;margin:0 0 14px"><p style="margin:0 0 6px"><strong>इस महीने का मिज़ाज: ${escapeHtml(ma.card.moodLabel)}</strong></p><p style="margin:0 0 6px"><strong>क्यों:</strong> ${escapeHtml(ma.card.why)}</p><p style="margin:0"><strong>सलाह:</strong> ${escapeHtml(ma.card.tip)}</p></div>` : ''}
      <p style="margin:0 0 16px;color:#4b5563;font-size:14px">चल रही दशा: <strong>${escapeHtml(ma.period)}</strong>। ${escapeHtml(ma.reason)}</p>
      <h2 style="font-size:17px;margin:16px 0 6px;color:#103A5C">इस महीने आपके लिए गुरु और शनि</h2>
      <ul style="padding-left:18px;margin:0 0 12px">${ma.transits.map(t => li(t.text)).join('')}</ul>
      ${ma.sadeSati ? `<p style="margin:0 0 12px">${escapeHtml(ma.sadeSati)}</p>` : ''}
      ${ma.sky.length ? `<h2 style="font-size:17px;margin:16px 0 6px;color:#103A5C">ध्यान रखने वाली तारीख़ें</h2><ul style="padding-left:18px;margin:0 0 12px">${ma.sky.map(li).join('')}</ul>` : ''}
      <p style="margin:18px 0 0;font-size:15px">${yr} के सभी महीने एक साथ चाहिए — करियर, पैसे और रिश्तों के सबसे अच्छे महीने, और संभलकर चलने वाले महीने? <a href="${BASE_URL}/hi/year-ahead-report/" style="color:#103A5C;font-weight:700">${yr} सालाना रिपोर्ट देखें</a> (${currencyIndia ? paidPriceLabel('year_report', 'INR') : paidPriceLabel('year_report', 'USD')}, एक बार)।</p>
      <p style="margin:12px 0 0;font-size:13px;color:#6b7280">आपकी जन्म कुंडली से हिसाब: विषय और समय, कभी तय घटनाएँ नहीं। उपाय हमेशा <a href="${BASE_URL}/hi/kundali/" style="color:#6b7280">आपके कुंडली पेज</a> पर मुफ़्त हैं।</p>
      <p style="font-size:12px;color:#9DB0BF;margin-top:22px;text-align:center">आपने BornClock से महीने में एक बार यह ईमेल भेजने को कहा था। <a href="${unsubUrl}" style="color:#9DB0BF">ईमेल बंद करें</a>।</p>
    </div>
  </div></body></html>`;
}
