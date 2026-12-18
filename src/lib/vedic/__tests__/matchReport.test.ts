import { describe, it, expect } from 'vitest';
import { calculateBirthChart } from '../calculateBirthChart';
import { buildMatchReport } from '../matchReport';
import { previewOf } from '../kundliReport';

const NOW = new Date(Date.UTC(2026, 11, 16));
const ch = (y: number, m: number, d: number, h: number, min: number, lat: number, lon: number) =>
  calculateBirthChart({ year: y, month: m, day: d, hour: h, minute: min, latitude: lat, longitude: lon, timezoneOffset: 5.5 }, { includeShadbala: true, refDate: NOW });

describe('Kundli Matching Report', () => {
  it('builds all chapters from both charts, calmly', async () => {
    const a = await ch(1978, 5, 13, 19, 30, 32.73, 74.87), b = await ch(1981, 7, 9, 4, 30, 25.59, 85.14);
    const r = buildMatchReport(a, b, NOW, { nameA: 'Himanshu', nameB: 'Partner' });
    const ids = r.sections.map(s => s.id);
    expect(ids).toEqual(['glance', 'temperament', 'seventhA', 'seventhB', 'cross', 'timeline', 'together', 'remedies']);
    expect(r.sections.find(s => s.id === 'timeline')!.rows).toHaveLength(6);
    expect(r.sections.find(s => s.id === 'together')!.rows!.length).toBeGreaterThanOrEqual(5);
    expect(r.sections.find(s => s.id === 'timeline')!.rows!.every(x => !!x.note)).toBe(true);
    const text = JSON.stringify(r);
    expect(text).not.toMatch(/undefined|NaN|\[object/);
    expect(text).not.toMatch(/\b(death|divorce|widow|accident|disease|danger|will fail|doomed)\b/i);
    expect(text).toContain('Navamsa');
    const p = previewOf(r);
    expect(p.sections.filter(s => !s.free).every(s => !s.paragraphs && !s.rows)).toBe(true);
    expect(p.sections.find(s => s.id === 'glance')!.paragraphs!.length).toBeGreaterThan(0);
  });
});
