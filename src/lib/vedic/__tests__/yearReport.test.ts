import { describe, it, expect } from 'vitest';
import { calculateBirthChart } from '../calculateBirthChart';
import { buildYearReport, buildMonthAhead } from '../yearReport';
import { previewOf } from '../kundliReport';
import { computeVarshphal } from '../varshphal';
import { buildOutlook } from '../varshphalOutlook';
import { paidAmount, paidPriceLabel, kindOfSlug, reportYear, SLUG_PREFIX, GIFTABLE } from '../../kundliReportPrice';

const NOW = new Date(Date.UTC(2026, 11, 17));
const BIRTH = new Date(Date.UTC(1978, 4, 13, 14));
const chart = (year = 1978) => calculateBirthChart(
  { year, month: 5, day: 13, hour: 19, minute: 30, latitude: 32.73, longitude: 74.87, timezoneOffset: 5.5 },
  { includeShadbala: true, refDate: NOW },
);

describe('Year-Ahead Report', () => {
  it('builds every chapter for the calendar year, all twelve months', async () => {
    const v = computeVarshphal({ birthUTC: BIRTH, birthLat: 32.73, birthLon: 74.87, lat: 32.73, lon: 74.87, timezone: 'Asia/Kolkata', year: 2027 });
    const r = buildYearReport(await chart(), 2027, NOW, { birth: BIRTH, tzHours: 5.5, varshphal: { outlook: buildOutlook(v, 'en'), pravesh: v.varshaPravesh.localDate } });
    expect(r.sections.map(s => s.id)).toEqual(['glance', 'sky', 'transits', 'months', 'best', 'careful', 'varshphal', 'limits', 'remedies']);
    const months = r.sections.find(s => s.id === 'months')!.rows!;
    expect(months).toHaveLength(12);
    expect(months[0].label).toBe('January');
    // Months inside the same sub-period still read differently (monthly Sun/Mars gochar).
    expect(new Set(months.map(m => m.value)).size).toBe(12);
    expect(r.sections.find(s => s.id === 'glance')!.title).toContain('2027');
    expect(r.sections.find(s => s.id === 'sky')!.rows!.length).toBeGreaterThan(3);
    for (const row of r.sections.find(s => s.id === 'best')!.rows!) expect(row.value.split(', ').length).toBeLessThanOrEqual(3);
  });

  it('never uses fear or certainty wording, and has no broken values', async () => {
    const text = JSON.stringify(buildYearReport(await chart(), 2027, NOW, { birth: BIRTH, tzHours: 5.5 }));
    expect(text).not.toMatch(/\b(death|die|dies|accident|disease|cancer|guarantee|definitely|certainly will|danger)\b/i);
    expect(text).not.toMatch(/undefined|NaN|\[object/);
  });

  it('gives no career, money or relationship timing to under-18s', async () => {
    const kid = buildYearReport(await chart(2015), 2027, NOW, { birth: new Date(Date.UTC(2015, 4, 13, 14)), tzHours: 5.5 });
    const best = kid.sections.find(s => s.id === 'best')!;
    expect(best.rows!.map(r => r.label)).toEqual(['Travel and learning', 'Home and family']);
    expect(best.paragraphs!.join(' ')).toContain('under 18');
  });

  it('the preview keeps the free chapters and locks the rest', async () => {
    const p = previewOf(buildYearReport(await chart(), 2027, NOW, { birth: BIRTH, tzHours: 5.5 }));
    expect(p.sections.filter(s => s.free).map(s => s.id)).toEqual(['glance', 'sky', 'limits', 'remedies']);
    for (const s of p.sections.filter(x => !x.free)) { expect(s.rows).toBeUndefined(); expect(s.paragraphs).toBeUndefined(); }
  });

  it('month ahead: one month with period, transits and dates', async () => {
    const m = buildMonthAhead(await chart(), 2027, 0, BIRTH);
    expect(m.monthLabel).toBe('January 2027');
    expect(m.period).toMatch(/–/);
    expect(m.transits.map(t => t.planet)).toEqual(['Jupiter', 'Saturn']);
    expect(JSON.stringify(m)).not.toMatch(/undefined|NaN/);
    expect(m.card?.why && m.card.tip && m.card.moodLabel).toBeTruthy();
  });

  it('the twelve month notes are not copies of each other', async () => {
    for (const lang of ['en', 'hi'] as const) {
      const r = buildYearReport(await chart(), 2027, NOW, { birth: BIRTH, tzHours: 5.5, lang });
      const rows = r.sections.find(s => s.id === 'months')!.rows!;
      expect(rows).toHaveLength(12);
      expect(new Set(rows.map(x => x.value)).size).toBe(12);
      // The advice itself must vary too, not only dates and period names.
      expect(new Set(rows.map(x => x.value.replace(/^[^.।]*[.।]/, '').slice(-90))).size).toBeGreaterThanOrEqual(8);
    }
  });
});

describe('Year-Ahead and bundle prices', () => {
  it('prices, prefixes and labels', () => {
    expect(paidAmount('year_report', 'INR')).toBe(14900);
    expect(paidAmount('bundle', 'INR')).toBe(34900);
    expect(paidPriceLabel('bundle', 'USD')).toBe('$12.99');
    expect(SLUG_PREFIX.year_report).toBe('yr');
    expect(kindOfSlug('yrabcdefghijkl')).toBe('year_report');
    expect(kindOfSlug('bdabcdefghijkl')).toBe('bundle');
    expect(GIFTABLE).toEqual(['kundli_report', 'year_report']);
  });
  it('the bundle costs less than the three reports bought one by one', () => {
    for (const c of ['INR', 'USD'] as const) {
      const sum = paidAmount('kundli_report', c, NOW) + paidAmount('year_report', c) + paidAmount('match_report', c);
      expect(paidAmount('bundle', c)).toBeLessThan(sum);
    }
  });
  it('the report year rolls to the coming year from November', () => {
    expect(reportYear(new Date(Date.UTC(2026, 11, 17)))).toBe(2027);
    expect(reportYear(new Date(Date.UTC(2027, 5, 1)))).toBe(2027);
    expect(reportYear(new Date(Date.UTC(2027, 10, 2)))).toBe(2028);
  });
});


// Dec 2026 — the deeper month chapter and the one free month.
import { previewOf as previewOf2 } from '../kundliReport';
describe('Year-Ahead month chapter (Dec 2026)', () => {
  const FORBIDDEN = /\b(death|die[sd]?|dying|fatal|lifespan|cancer|diabetes|stroke|heart attack|tumou?r|suicide)\b|मृत्यु|मौत|कैंसर|मधुमेह|आयु कम/i;
  for (const lang of ['en', 'hi'] as const) {
    it(`${lang}: every month reads four life areas, dates, do and hold-off; no two months are the same`, async () => {
      const { yearReportFor, SAMPLE } = await import('../reportBuild');
      const r = await yearReportFor(SAMPLE, 2027, new Date('2026-12-31T06:00:00Z'), lang);
      const m = r.sections.find(s => s.id === 'months')!;
      expect(m.rows).toHaveLength(12);
      for (const row of m.rows!) expect(row.lines).toHaveLength(7);
      expect(new Set(m.rows!.map(x => x.value + JSON.stringify(x.lines))).size).toBe(12);
      const all = JSON.stringify(r.sections);
      expect(all).not.toMatch(FORBIDDEN);
      const words = m.rows!.reduce((a, x) => a + (x.value + ' ' + x.lines!.map(l => l.text).join(' ')).split(/\s+/).length, 0);
      expect(words).toBeGreaterThan(1430); // at least 1.6x the 893 words of the old chapter
    });
    it(`${lang}: the preview shows exactly one whole month and only headlines for the rest`, async () => {
      const { yearReportFor, SAMPLE } = await import('../reportBuild');
      const full = await yearReportFor(SAMPLE, 2027, new Date('2026-12-31T06:00:00Z'), lang);
      const pv = previewOf2(full).sections.find(s => s.id === 'months')!;
      const rows = full.sections.find(s => s.id === 'months')!.rows!;
      expect(pv.rows).toBeUndefined();
      expect(pv.sampleRow).toEqual(rows[0]); // 2027 has not started: January
      expect(pv.outline).toHaveLength(12);
      const sent = JSON.stringify(pv);
      // Another month's own reading (its 'why' sentence and its full set of lines) never rides along.
      for (const row of rows.slice(1)) { expect(sent).not.toContain(row.value); expect(sent).not.toContain(JSON.stringify(row.lines)); }
    });
  }
  it('a report built inside its year previews the current month', async () => {
    const { yearReportFor, SAMPLE } = await import('../reportBuild');
    const full = await yearReportFor(SAMPLE, 2027, new Date('2027-05-10T06:00:00Z'), 'en');
    expect(previewOf2(full).sections.find(s => s.id === 'months')!.sampleRow!.label).toBe('May');
  });
});
