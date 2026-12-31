// Dec 2026: the paid reports in Hindi — every chapter, no English left in the text, same facts as English.
import { describe, it, expect } from 'vitest';
import { calculateBirthChart } from '../calculateBirthChart';
import { buildKundliReport, previewOf } from '../kundliReport';
import { buildYearReport, buildMonthAhead } from '../yearReport';
import { buildMatchReport } from '../matchReport';
import { computeVarshphal } from '../varshphal';
import { buildOutlook } from '../varshphalOutlook';

const NOW = new Date(Date.UTC(2026, 11, 17));
const mk = (y: number, m: number, d: number, h: number, mi: number, lat: number, lon: number) =>
  calculateBirthChart({ year: y, month: m, day: d, hour: h, minute: mi, latitude: lat, longitude: lon, timezoneOffset: 5.5 }, { includeShadbala: true, refDate: NOW });

/** All words in the visible text (titles, teasers, paragraphs, rows) — not the JSON keys. */
function visible(r: { sections: Array<{ title: string; teaser: string; paragraphs?: string[]; rows?: Array<{ label: string; value: string }> }>; summary: Record<string, unknown> }) {
  return [
    ...Object.values(r.summary).map(String),
    ...r.sections.flatMap(s => [s.title, s.teaser, ...(s.paragraphs ?? []), ...(s.rows ?? []).flatMap(x => [x.label, x.value])]),
  ].join('\n');
}
// Allowed Latin in Hindi text: chart abbreviations, GST, and numbers.
const ENGLISH = /\b(?!D9\b|D10\b|GST\b|PDF\b)[A-Za-z]{3,}\b/g;

describe('Hindi reports', () => {
  it('Complete Kundli Report: all 14 chapters, written in Hindi', async () => {
    const c = await mk(1990, 8, 15, 10, 30, 28.61, 77.2);
    const en = buildKundliReport(c, NOW, { birth: new Date(Date.UTC(1990, 7, 15, 5)), tzHours: 5.5 });
    const hi = buildKundliReport(c, NOW, { birth: new Date(Date.UTC(1990, 7, 15, 5)), tzHours: 5.5, lang: 'hi' });
    expect(hi.lang).toBe('hi');
    expect(hi.sections.map(s => s.id)).toEqual(en.sections.map(s => s.id));
    expect(hi.sections.map(s => s.free)).toEqual(en.sections.map(s => s.free));
    const text = visible(hi);
    expect(text.match(ENGLISH) ?? []).toEqual([]);
    expect(text).not.toMatch(/undefined|NaN/);
    expect(hi.sections[0].title).toBe('अध्याय 1 · आप कौन हैं');
    // Same rows count where rows are facts (planets, windows, months, decade).
    for (const id of ['who', 'months', 'decade', 'yogas']) {
      expect(hi.sections.find(s => s.id === id)?.rows?.length).toBe(en.sections.find(s => s.id === id)?.rows?.length);
    }
    // The preview still hides locked chapters.
    expect(previewOf(hi).sections.filter(s => s.locked).every(s => !s.paragraphs && !s.rows)).toBe(true);
  });

  it('Year-Ahead Report and the monthly email in Hindi', async () => {
    const c = await mk(1990, 8, 15, 10, 30, 28.61, 77.2);
    const birth = new Date(Date.UTC(1990, 7, 15, 5));
    const v = computeVarshphal({ birthUTC: birth, birthLat: 28.61, birthLon: 77.2, lat: 28.61, lon: 77.2, timezone: 'Asia/Kolkata', year: 2027 });
    const hi = buildYearReport(c, 2027, NOW, { birth, tzHours: 5.5, lang: 'hi', varshphal: { outlook: buildOutlook(v, 'hi'), pravesh: v.varshaPravesh.localDate } });
    expect(hi.sections.map(s => s.id)).toEqual(['glance', 'sky', 'transits', 'months', 'best', 'careful', 'varshphal', 'limits', 'remedies']);
    const text = visible(hi);
    expect(text.match(ENGLISH) ?? []).toEqual([]);
    expect(text).not.toMatch(/undefined|NaN|\d+वें भाव/);
    expect(hi.sections.find(s => s.id === 'months')!.rows![0].label).toBe('जनवरी');
    const m = buildMonthAhead(c, 2027, 1, birth, 'hi');
    expect(m.monthLabel).toBe('फ़रवरी 2027');
    expect([m.lead, m.reason, m.period, ...m.sky, ...m.transits.map(t => t.text), m.sadeSati].join(' ').match(ENGLISH) ?? []).toEqual([]);
  });

  it('Kundli Matching Report in Hindi, with the same guna score', async () => {
    const a = await mk(1990, 8, 15, 10, 30, 28.61, 77.2), b = await mk(1992, 3, 4, 9, 0, 19.07, 72.87);
    const en = buildMatchReport(a, b, NOW, { nameA: 'A', nameB: 'B', groom: 'B' });
    const hi = buildMatchReport(a, b, NOW, { nameA: 'आशा', nameB: 'रवि', groom: 'B', lang: 'hi' });
    expect(hi.sections.map(s => s.id)).toEqual(en.sections.map(s => s.id));
    expect(hi.summary.mahadasha).toBe(en.summary.mahadasha); // "x/36"
    const text = visible(hi);
    expect(text.match(ENGLISH) ?? []).toEqual([]);
    expect(text).not.toMatch(/undefined|NaN/);
  });

  it('English output is unchanged by the Hindi work (no lang field)', async () => {
    const c = await mk(1990, 8, 15, 10, 30, 28.61, 77.2);
    const en = buildKundliReport(c, NOW, {});
    expect(en.lang).toBeUndefined();
    expect(en.sections[0].title).toBe('Chapter 1 · Who you are');
  });
});
