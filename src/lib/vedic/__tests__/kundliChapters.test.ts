import { describe, it, expect } from 'vitest';
import { calculateBirthChart } from '../calculateBirthChart';
import { buildKundliReport } from '../kundliReport';
import { buildMonthCards } from '../yearReport';

const NOW = new Date(Date.UTC(2026, 11, 15));
// Six different births: different Lagnas (so different 7th and 4th signs and lords).
const BIRTHS = [
  { year: 1978, month: 5, day: 13, hour: 19, minute: 30, latitude: 32.73, longitude: 74.87, timezoneOffset: 5.5 },
  { year: 1992, month: 8, day: 21, hour: 6, minute: 45, latitude: 19.07, longitude: 72.87, timezoneOffset: 5.5 },
  { year: 1985, month: 1, day: 3, hour: 11, minute: 10, latitude: 28.61, longitude: 77.2, timezoneOffset: 5.5 },
  { year: 2001, month: 11, day: 27, hour: 22, minute: 5, latitude: 13.08, longitude: 80.27, timezoneOffset: 5.5 },
  { year: 1969, month: 3, day: 9, hour: 3, minute: 20, latitude: 22.57, longitude: 88.36, timezoneOffset: 5.5 },
  { year: 1996, month: 6, day: 30, hour: 15, minute: 40, latitude: 26.91, longitude: 75.79, timezoneOffset: 5.5 },
];
const charts = BIRTHS.map(b => calculateBirthChart(b, { includeShadbala: true, refDate: NOW }));
const birthOf = (b: typeof BIRTHS[number]) => new Date(Date.UTC(b.year, b.month - 1, b.day, b.hour - 5, b.minute - 30));
const sentences = (ps: string[]) => ps.join(' ').split(/[.।]\s/).filter(x => x.trim().length > 10).length;
const FEAR = /\b(death|die|dies|accident|disease|cancer|guarantee|definitely|will marry on)\b|मृत्यु|मौत|कैंसर|तलाक होगा/i;

describe.each(['en', 'hi'] as const)('Kundli report chapters 7, 8 and 10 (%s)', lang => {
  it('Chapters 7 and 8 have real, different content per chart (≥5 sentences)', async () => {
    const reports = [] as ReturnType<typeof buildKundliReport>[];
    for (let i = 0; i < charts.length; i++) reports.push(buildKundliReport(await charts[i], NOW, { lang, birth: birthOf(BIRTHS[i]), tzHours: 5.5 }));
    for (const id of ['partnership', 'family'] as const) {
      const mains = reports.map(r => (r.sections.find(s => s.id === id)!.paragraphs ?? []).slice(0, 3).join(' '));
      expect(new Set(mains).size).toBe(mains.length); // every chart reads differently
      for (const r of reports) {
        const ps = r.sections.find(s => s.id === id)!.paragraphs ?? [];
        expect(sentences(ps)).toBeGreaterThanOrEqual(5);
        expect(ps.join(' ')).not.toMatch(FEAR);
        expect(ps.join(' ')).not.toMatch(/undefined|NaN|\[object/);
      }
    }
  });

  it('every timing row carries a one-line plain meaning', async () => {
    const r = buildKundliReport(await charts[0], NOW, { lang, birth: birthOf(BIRTHS[0]), tzHours: 5.5 });
    for (const id of ['career', 'wealth', 'partnership', 'family']) {
      const rows = r.sections.find(s => s.id === id)!.rows ?? [];
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) expect(row.note && row.note.length).toBeGreaterThan(30);
    }
  });

  it('Chapter 10: 12 months, moods vary, each month has why + tip, summary and link to the Year-Ahead report', async () => {
    for (let i = 0; i < 5; i++) {
      const cards = buildMonthCards(await charts[i], 2027, lang);
      expect(cards).toHaveLength(12);
      expect(new Set(cards.map(c => c.why)).size).toBeGreaterThan(6);
      expect(new Set(cards.map(c => c.tip)).size).toBeGreaterThan(4);
      for (const c of cards) { expect(c.why.length).toBeGreaterThan(20); expect(c.tip.length).toBeGreaterThan(10); }
      expect(new Set(cards.map(c => `${c.mood}|${c.why}|${c.tip}`)).size).toBeGreaterThan(1);
    }
    const r = buildKundliReport(await charts[1], NOW, { lang, birth: birthOf(BIRTHS[1]), tzHours: 5.5 });
    const m = r.sections.find(s => s.id === 'months')!;
    // Dec 2026: the Complete Kundli keeps only the best and careful months (at most four);
    // the month-by-month reading lives in the Year-Ahead Report, as competitors split it.
    expect(m.rows!.length).toBeGreaterThan(0); expect(m.rows!.length).toBeLessThanOrEqual(4);
    expect(m.title).toMatch(lang === 'hi' ? /संक्षेप में/ : /in brief/);
    expect(m.paragraphs![1]).toMatch(lang === 'hi' ? /सालाना रिपोर्ट/ : /Year-Ahead Report/);
    expect(m.links![0].href).toMatch(/year-ahead-report/);
    expect(m.paragraphs![0]).toMatch(lang === 'hi' ? /सबसे अच्छे 2 महीने/ : /Best two months/);
  });

  it('Chapter 14 shows the person’s own remedies in warm wording, without defensive lines', async () => {
    const r = buildKundliReport(await charts[2], NOW, { lang });
    const rem = r.sections.find(s => s.id === 'remedies')!;
    const text = JSON.stringify(rem);
    expect(rem.rows!.length).toBeGreaterThan(0);
    expect(text).not.toMatch(/पैसे नहीं लिए|कभी ज़रूरी|कुछ भी करना ज़रूरी नहीं|नहीं बेचते|never sell|never part of what you pay|Nothing is required|पुराने|पुराना उपाय/);
    expect(text).toMatch(lang === 'hi' ? /श्रद्धा और सुविधा/ : /faith and routine/);
    expect(text).toMatch(lang === 'hi' ? /अच्छे ज्योतिषी से पूरी कुंडली/ : /good astrologer read your full chart/);
  });

  it('Chapter 9 uses the plain wording', async () => {
    const r = buildKundliReport(await charts[0], NOW, { lang, birth: birthOf(BIRTHS[0]), tzHours: 5.5 });
    const y = JSON.stringify(r.sections.find(s => s.id === 'year'));
    if (lang === 'hi') { expect(y).toContain('देखकर बताया गया है'); expect(y).not.toMatch(/मुख्य मूड|तौलता/); }
    else expect(y).toContain('main influence');
  });
});
