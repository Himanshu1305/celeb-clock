// Dec 2026: Year-Ahead Report, bundle (one payment → three reports) and gift rows on the
// shared report path; plus the monthly "Your month ahead" runner. A small in-memory fake of
// the Supabase query builder (eq on jsonb ->> paths, is, not, order, limit, maybeSingle, insert, update).
import { describe, it, expect, vi, beforeEach } from 'vitest';

type Row = Record<string, any>;
const h = vi.hoisted(() => ({ tables: {} as Record<string, Row[]>, user: null as null | { id: string; email: string }, sent: [] as any[] }));

function getPath(row: Row, col: string): any {
  const m = col.split(/->>|->/);
  let v: any = row[m[0]];
  for (const k of m.slice(1)) v = v == null ? undefined : v[k];
  if (col.includes('->>') && v !== undefined && v !== null) return String(v);
  return v;
}
function query(table: string) {
  const filters: Array<(r: Row) => boolean> = [];
  let op: 'select' | 'update' | 'insert' = 'select';
  let payload: any = null;
  let lim = Infinity;
  let order: { col: string; asc: boolean } | null = null;
  const rows = () => (h.tables[table] ??= []);
  const run = () => {
    if (op === 'insert') { rows().push({ created_at: new Date().toISOString(), ...payload }); return { data: [payload], error: null }; }
    let hit = rows().filter(r => filters.every(f => f(r)));
    if (order) hit = [...hit].sort((a, b) => (String(a[order!.col]) < String(b[order!.col]) ? -1 : 1) * (order!.asc ? 1 : -1));
    hit = hit.slice(0, lim);
    if (op === 'update') { for (const r of hit) Object.assign(r, structuredClone(payload)); }
    return { data: hit.map(r => structuredClone(r)), error: null };
  };
  const b: any = {
    select() { return b; },
    insert(p: any) { op = 'insert'; payload = structuredClone(p); return b; },
    update(p: any) { op = 'update'; payload = p; return b; },
    eq(c: string, v: any) { filters.push(r => getPath(r, c) === v); return b; },
    is(c: string, v: any) { filters.push(r => (getPath(r, c) ?? null) === v); return b; },
    not(c: string, _o: string, v: any) { filters.push(r => (getPath(r, c) ?? null) !== v); return b; },
    order(col: string, o?: { ascending?: boolean }) { order = { col, asc: o?.ascending !== false }; return b; },
    limit(n: number) { lim = n; return b; },
    maybeSingle() { const r = run(); return Promise.resolve({ data: r.data[0] ?? null, error: null }); },
    single() { const r = run(); return Promise.resolve({ data: r.data[0] ?? null, error: r.data[0] ? null : { message: 'no row' } }); },
    then(res: any, rej: any) { return Promise.resolve(run()).then(res, rej); },
  };
  return b;
}
vi.mock('../_userAuth.js', async (orig) => ({
  ...(await orig() as object),
  serviceClient: () => ({ from: (t: string) => query(t) }),
  getAuthedUser: async () => h.user,
}));
vi.mock('../_email.js', async (orig) => ({ ...(await orig() as object), sendRawEmail: async (o: any) => { h.sent.push(o); return true; } }));

const { handler } = await import('../kundli-report.js');
const { runMonthAhead, handler: monthHandler } = await import('../month-ahead.js');

const BIRTH = { y: 1990, m: 8, d: 15, h: 10, min: 30, lat: 28.6139, lon: 77.209, tz: 5.5, name: 'Asha' };
const post = (body: any) => handler(new Request('http://x/api/kundli-report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));
const get = (q: string) => handler(new Request(`http://x/api/kundli-report?${q}`));

beforeEach(() => { h.tables = { birthday_reports: [], profiles: [] }; h.user = { id: 'u1', email: 'u1@example.com' }; h.sent = []; });

describe('Year-Ahead Report rows', () => {
  it('creates one row per person per year, and reuses it', async () => {
    const a = await (await post({ action: 'create', product: 'year_report', ...BIRTH })).json();
    expect(a.slug).toMatch(/^yr[a-z0-9]{14}$/);
    expect(a.is_paid).toBe(false);
    const b = await (await post({ action: 'create', product: 'year_report', ...BIRTH })).json();
    expect(b.slug).toBe(a.slug);
    const row = h.tables.birthday_reports[0];
    expect(row.report_data.kind).toBe('year_report');
    expect(row.report_data.year).toBe(new Date().getUTCFullYear() + (new Date().getUTCMonth() >= 10 ? 1 : 0));
    // Unpaid: preview only (locked chapters carry no body).
    const g = await (await get(`slug=${a.slug}`)).json();
    expect(g.kind).toBe('year_report');
    expect(g.unlocked).toBe(false);
    expect(g.report.sections.find((s: any) => s.id === 'months').locked).toBe(true);
  });
});

describe('Bundle', () => {
  it('once paid, opens the Kundli and Year reports and one Matching Report', async () => {
    const bd = await (await post({ action: 'create', product: 'bundle', ...BIRTH })).json();
    expect(bd.slug).toMatch(/^bd/);
    // Not paid yet → no parts.
    let g = await (await get(`slug=${bd.slug}`)).json();
    expect(g.parts.kundli).toBeNull();
    // Payment lands (verify-payment / webhook set is_paid).
    h.tables.birthday_reports.find(r => r.slug === bd.slug)!.is_paid = true;
    g = await (await get(`slug=${bd.slug}`)).json();
    expect(g.parts.kundli).toMatch(/^kr/);
    expect(g.parts.year).toMatch(/^yr/);
    const kr = h.tables.birthday_reports.find(r => r.slug === g.parts.kundli)!;
    expect(kr.is_paid).toBe(true);
    expect(kr.report_data.via_bundle).toBe(bd.slug);
    // Opening it again does not create duplicates.
    await get(`slug=${bd.slug}`);
    expect(h.tables.birthday_reports.filter(r => r.report_data.kind === 'kundli_report')).toHaveLength(1);
    // Creating the Kundli report from the Kundli page now returns the paid row.
    const again = await (await post({ action: 'create', product: 'kundli_report', ...BIRTH })).json();
    expect(again).toEqual({ slug: g.parts.kundli, is_paid: true });
    // The first Matching Report opens with the bundle credit; the second must be paid.
    const B2 = { y: 1992, m: 3, d: 4, h: 9, min: 0, lat: 19.076, lon: 72.8777, tz: 5.5, name: 'Ravi' };
    const m1 = await (await post({ action: 'create', product: 'match_report', a: BIRTH, b: B2, groom: 'B' })).json();
    expect(m1.is_paid).toBe(true);
    const m2 = await (await post({ action: 'create', product: 'match_report', a: BIRTH, b: { ...B2, d: 5 }, groom: 'B' })).json();
    expect(m2.is_paid).toBe(false);
    expect(h.tables.birthday_reports.find(r => r.slug === bd.slug)!.report_data.match_used).toBe(m1.slug);
  });

  it('is visible only to its owner', async () => {
    const bd = await (await post({ action: 'create', product: 'bundle', ...BIRTH })).json();
    h.user = { id: 'someone-else', email: 'x@example.com' };
    expect((await get(`slug=${bd.slug}`)).status).toBe(404);
  });
});

describe('Gift', () => {
  it('needs the giver name, makes a new row each time, and shows the card once paid', async () => {
    expect((await post({ action: 'create', product: 'kundli_report', ...BIRTH, gift: { from: '' } })).status).toBe(400);
    const a = await (await post({ action: 'create', product: 'kundli_report', ...BIRTH, gift: { from: 'Rohan', note: 'Happy birthday!' } })).json();
    const b = await (await post({ action: 'create', product: 'kundli_report', ...BIRTH, gift: { from: 'Rohan', note: 'Again' } })).json();
    expect(a.slug).not.toBe(b.slug);
    // The recipient (not signed in) sees nothing personal before payment …
    h.user = null;
    let g = await (await get(`slug=${a.slug}`)).json();
    expect(g.gift).toBeNull();
    expect(g.name).toBe('');
    // … and the full report with the gift card after.
    h.tables.birthday_reports.find(r => r.slug === a.slug)!.is_paid = true;
    g = await (await get(`slug=${a.slug}`)).json();
    expect(g.unlocked).toBe(true);
    expect(g.gift).toEqual({ from: 'Rohan', note: 'Happy birthday!' });
    expect(g.name).toBe('Asha');
    expect(g.birth).toBeNull();
  });
});

describe('Your month ahead', () => {
  const mpost = (body: any) => monthHandler(new Request('http://x/api/month-ahead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));

  it('subscribes, mails once a month on days 1–3, and unsubscribes by link', async () => {
    h.tables.profiles = [{ user_id: 'u1', email: 'u1@example.com', first_name: 'Asha', country: 'India', birth_profile: { dob: '1990-08-15', time: '10:30' } }];
    const s = await (await mpost({ action: 'subscribe', ...BIRTH })).json();
    expect(s.ok).toBe(true);
    expect(s.preview.monthLabel).toMatch(/20\d\d/);
    const bp = h.tables.profiles[0].birth_profile;
    expect(bp.dob).toBe('1990-08-15'); // the saved profile is kept
    expect(bp.monthAhead.token).toMatch(/^[0-9a-f-]{36}$/);

    expect((await runMonthAhead(new Date(Date.UTC(2027, 0, 10)))).skipped).toBe('not-start-of-month');
    const r1 = await runMonthAhead(new Date(Date.UTC(2027, 1, 1, 3)));
    expect(r1).toMatchObject({ month: '2027-02', due: 1, sent: 1 });
    expect(h.sent[0].subject).toBe('Your month ahead — February 2027');
    expect(h.sent[0].html).toContain('Unsubscribe');
    expect(h.sent[0].html).not.toMatch(/undefined|NaN/);
    const r2 = await runMonthAhead(new Date(Date.UTC(2027, 1, 2, 3)));
    expect(r2).toMatchObject({ due: 0, skippedSent: 1, sent: 0 });

    const tok = h.tables.profiles[0].birth_profile.monthAhead.token;
    const u = await monthHandler(new Request(`http://x/api/month-ahead?unsub=${tok}`));
    expect(await u.text()).toContain('send you the monthly email any more');
    const r3 = await runMonthAhead(new Date(Date.UTC(2027, 2, 1, 3)));
    expect(r3.due).toBe(0);
  });

  it('needs sign-in', async () => {
    h.user = null;
    expect((await mpost({ action: 'subscribe', ...BIRTH })).status).toBe(401);
  });
});
