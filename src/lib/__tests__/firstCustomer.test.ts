// Dec 2026 — first-customer release: the chart leaves the page address; the funnel beacon
// can never carry a birth detail; the funnel reads the new steps and splits.
// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { saveChart, readChart, keepChartForReturn, takeReturnChart, stripBirth, hasBirth } from '../chartCarry';
import { beaconBody, visitSource } from '../analytics/funnelBeacon';
import { computeFunnel, ANON_FUNNEL_STAGES, funnelBy, sideCounts, withoutInternal, type AnalyticsEventRow } from '../analytics/funnel';
import { funnelMeta, FUNNEL_EVENTS } from '../../../api/funnel';

const Q = 'dob=1992-04-18&time=07%3A25&place=Lucknow&lat=26.85&lon=80.95&tz=5.5&name=Asha';

describe('chartCarry', () => {
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); });
  it('keeps the chart for this tab and gives it back', () => { saveChart(Q); expect(readChart()).toBe(Q); });
  it('ignores anything that is not a chart query', () => { saveChart('foo=1'); expect(readChart()).toBeNull(); saveChart('x'.repeat(700)); expect(readChart()).toBeNull(); });
  it('a purchase return gets the chart once, and only while fresh', () => {
    saveChart(Q); keepChartForReturn(1_000);
    expect(takeReturnChart(1_000 + 60_000)).toBe(Q);
    expect(takeReturnChart(1_000 + 60_000)).toBeNull();
    keepChartForReturn(1_000);
    expect(takeReturnChart(1_000 + 3 * 3600_000)).toBeNull();
  });
  it('stripBirth removes every birth detail and keeps the rest', () => {
    expect(stripBirth(`?${Q}&krbuy=year_report&ref=share&tu=1&tzid=Asia%2FKolkata`)).toBe('?krbuy=year_report&ref=share');
    expect(stripBirth(`?${Q}`)).toBe('');
    expect(hasBirth('?for=year-report')).toBe(false);
    expect(hasBirth(`?${Q}`)).toBe(true);
  });
});

describe('funnel beacon', () => {
  const loc = { pathname: '/hi/kundali/', search: `?${Q}&ref=share`, hostname: 'bornclock.com' };
  it('never carries a birth detail, even when the address has one', () => {
    const body = beaconBody('visit', loc, { product: 'year_report', placement: 'top', currency: 'INR' }, { pref: 'hi', referrer: `https://bornclock.com/kundali/?${Q}`, internal: false });
    const sent = JSON.stringify(body);
    for (const bad of ['1992-04-18', '07:25', '07%3A25', 'Lucknow', '26.85', '80.95', 'Asha']) expect(sent).not.toContain(bad);
    expect(body).toMatchObject({ e: 'visit', p: '/hi/kundali/', lang: 'hi', src: 'share', product: 'year_report', placement: 'top' });
  });
  it('the server keeps only whitelisted fields', () => {
    const m = funnelMeta({ p: `/kundali/?${Q}`, product: 'year_report', placement: 'top', lang: 'ta', src: 'search', currency: 'USD', internal: true, dob: '1992-04-18', name: 'Asha', place: 'Lucknow' });
    expect(m).toEqual({ page: '/kundali/', product: 'year_report', placement: 'top', lang: 'ta', src: 'search', currency: 'USD', internal: true });
    expect(funnelMeta({ p: '/x/', lang: 'xx', src: 'evil', currency: 'BTC', placement: 'Top 1!' })).toEqual({ page: '/x/', placement: 'op' });
  });
  it('tags the language of all nine languages and leaves English untagged', () => {
    expect(beaconBody('visit', { pathname: '/ta/', search: '', hostname: 'bornclock.com' }, {}, { pref: null, referrer: '', internal: false }).lang).toBe('ta');
    expect(beaconBody('visit', { pathname: '/sade-sati/', search: '', hostname: 'bornclock.com' }, {}, { pref: 'te', referrer: '', internal: false }).lang).toBe('te');
    expect('lang' in beaconBody('visit', { pathname: '/kundali/', search: '', hostname: 'bornclock.com' }, {}, { pref: null, referrer: '', internal: false })).toBe(false);
  });
  it('reads the source from the referrer host only', () => {
    expect(visitSource('https://www.google.co.in/search?q=kundli', '', 'bornclock.com')).toBe('search');
    expect(visitSource('', '', 'bornclock.com')).toBe('direct');
    expect(visitSource('https://bornclock.com/hi/', '', 'bornclock.com')).toBe('direct');
    expect(visitSource('https://web.whatsapp.com/', '', 'bornclock.com')).toBe('other');
    expect(visitSource('https://web.whatsapp.com/', '?ref=share', 'bornclock.com')).toBe('share');
  });
  it('the new steps are accepted by the endpoint', () => {
    for (const e of ['offer_visible', 'sample_opened', 'signup_completed', 'report_delivered', 'preview_failed', 'buy_failed']) expect(FUNNEL_EVENTS.has(e)).toBe(true);
  });
});

describe('funnel stages and splits', () => {
  const row = (event_name: string, session_id: string, metadata: Record<string, unknown> = {}): AnalyticsEventRow => ({ event_type: 'funnel_anon', event_name, session_id, metadata });
  const rows = [
    row('visit', 'a', { lang: 'hi', src: 'share' }), row('chart_generated', 'a', { lang: 'hi' }), row('report_preview_viewed', 'a', { lang: 'hi' }),
    row('offer_visible', 'a', { lang: 'hi', product: 'year_report' }), row('paywall_opened', 'a', { lang: 'hi', product: 'year_report' }),
    row('visit', 'b', { src: 'search' }), row('chart_generated', 'b'), row('report_preview_viewed', 'b'), row('sample_opened', 'b', { product: 'year_report' }),
    row('visit', 'me', { internal: true }), row('paywall_opened', 'me', { internal: true }),
  ];
  it('a loaded preview is not "offer on screen"', () => {
    const f = computeFunnel(withoutInternal(rows), ANON_FUNNEL_STAGES);
    const by = Object.fromEntries(f.map(s => [s.key, s.sessions]));
    expect(by).toMatchObject({ visit: 2, used_tool: 2, offer_visible: 1, clicked_buy: 1, purchase_completed: 0, report_delivered: 0 });
  });
  it("the founder's own devices are left out", () => { expect(withoutInternal(rows)).toHaveLength(9); });
  it('splits by language and counts side steps', () => {
    const live = withoutInternal(rows);
    const lang = funnelBy(live, 'lang', 'en');
    expect(lang.map(l => l.value).sort()).toEqual(['en', 'hi']);
    expect(lang.find(l => l.value === 'hi')!.stages.find(s => s.key === 'clicked_buy')!.sessions).toBe(1);
    expect(sideCounts(live)).toMatchObject({ report_preview_viewed: 2, sample_opened: 1, preview_failed: 0 });
  });
});

// Dec 2026 (second batch) — links between tools, Pricing order, career directions.
import { carriedParams, cameFromKundli } from '../chartCarry';
describe('chart carried between tools without the address', () => {
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); });
  it('?use=chart reads this tab’s chart and keeps other parameters', () => {
    saveChart(Q);
    const sp = carriedParams('?use=chart&year=2027');
    expect(sp.get('dob')).toBe('1992-04-18'); expect(sp.get('place')).toBe('Lucknow'); expect(sp.get('year')).toBe('2027'); expect(sp.has('use')).toBe(false);
  });
  it('an old link with details wins; no flag means no auto-fill', () => {
    saveChart(Q);
    expect(carriedParams('?dob=1988-11-02&time=09:10').get('dob')).toBe('1988-11-02');
    expect(carriedParams('').has('dob')).toBe(false);
    sessionStorage.clear();
    expect(carriedParams('?use=chart').has('dob')).toBe(false);
  });
  it('Pricing knows a Kundli visitor', () => {
    expect(cameFromKundli('?from=kundli', '', 'bornclock.com')).toBe(true);
    expect(cameFromKundli('', 'https://bornclock.com/hi/kundali/', 'bornclock.com')).toBe(true);
    expect(cameFromKundli('', 'https://www.google.com/search?q=kundli', 'bornclock.com')).toBe(false);
    expect(cameFromKundli('', '', 'bornclock.com')).toBe(false);
    saveChart(Q); expect(cameFromKundli('', '', 'bornclock.com')).toBe(true);
  });
});
