import { describe, it, expect } from 'vitest';
import { calculateBirthChart } from '../calculateBirthChart';
import { buildKundliReport, previewOf } from '../kundliReport';

const NOW = new Date(Date.UTC(2026, 11, 15));
const chart = (year = 1978) => calculateBirthChart(
  { year, month: 5, day: 13, hour: 19, minute: 30, latitude: 32.73, longitude: 74.87, timezoneOffset: 5.5 },
  { includeShadbala: true, refDate: NOW },
);

describe('Complete Kundli Report', () => {
  it('builds every chapter from the chart, with dated windows', async () => {
    const r = buildKundliReport(await chart(), NOW, { birth: new Date(Date.UTC(1978, 4, 13, 14)), tzHours: 5.5 });
    const ids = r.sections.map(s => s.id);
    expect(ids).toEqual(expect.arrayContaining(['who', 'career', 'wealth', 'education', 'foreign', 'health', 'partnership', 'family', 'year', 'months', 'decade', 'careful', 'yogas', 'remedies']));
    expect(r.sections.find(s => s.id === 'months')!.rows!.length).toBeLessThanOrEqual(4); // Dec 2026: brief; month-by-month is the Year-Ahead Report
    expect(r.sections.find(s => s.id === 'decade')!.rows!.length).toBe(9);
    expect(r.sections.find(s => s.id === 'year')!.title).toContain('2027');
    for (const s of r.sections) expect(s.teaser.length).toBeGreaterThan(5);
  });

  it('never uses fear or certainty wording', async () => {
    const text = JSON.stringify(buildKundliReport(await chart(), NOW));
    expect(text).not.toMatch(/\b(death|die|dies|accident|disease|cancer|guarantee|definitely|certainly will|danger)\b/i);
    expect(text).not.toMatch(/undefined|NaN|\[object/);
  });

  it('the preview sends no locked body text', async () => {
    const full = buildKundliReport(await chart(), NOW);
    const p = previewOf(full);
    for (const s of p.sections) {
      if (s.free) continue;
      expect(s.locked).toBe(true);
      expect(s.paragraphs).toBeUndefined();
      expect(s.rows).toBeUndefined();
    }
    expect(p.sections.find(s => s.id === 'remedies')!.free).toBe(true);
    const locked = full.sections.find(s => s.id === 'career')!.paragraphs!.slice(1).join(' ');
    expect(JSON.stringify(p)).not.toContain(locked.slice(0, 60));
  });

  it('gives no career or partnership timing to a child', async () => {
    const r = buildKundliReport(await chart(2016), NOW, { birth: new Date(Date.UTC(2016, 4, 13)), tzHours: 5.5 });
    expect(r.sections.find(s => s.id === 'career')!.rows).toEqual([]);
    expect(r.sections.find(s => s.id === 'partnership')!.rows).toEqual([]);
  });
});
