// Dec 2026 — "which field, and business or a job?" for a child or an adult.
import { describe, it, expect } from 'vitest';
import { calculateBirthChart } from '../calculateBirthChart';
import { careerDirections } from '../careerFields';

const chartOf = (y: number, m: number, d: number, h: number, min: number, lat: number, lon: number) =>
  calculateBirthChart({ year: y, month: m, day: d, hour: h, minute: min, latitude: lat, longitude: lon, timezoneOffset: 5.5 }, { includeShadbala: true, refDate: new Date('2026-12-31T06:00:00Z') });

describe('careerDirections', () => {
  it('names up to five real fields, at most two per planet, each with its reason', async () => {
    for (const b of [[2019, 6, 14, 10, 20, 17.38, 78.48], [1992, 4, 18, 7, 25, 26.85, 80.95], [2021, 1, 3, 22, 5, 19.07, 72.87]] as const) {
      const d = careerDirections(await chartOf(b[0], b[1], b[2], b[3], b[4], b[5], b[6]));
      expect(d.fields.length).toBeGreaterThanOrEqual(3); expect(d.fields.length).toBeLessThanOrEqual(5);
      const per: Record<string, number> = {};
      for (const f of d.fields) { per[f.planet] = (per[f.planet] || 0) + 1; expect(f.reason.length).toBeGreaterThan(10); expect(['strong', 'moderate', 'mild']).toContain(f.grade); }
      expect(Math.max(...Object.values(per))).toBeLessThanOrEqual(2);
      expect(['business', 'job', 'either']).toContain(d.workStyle.lean);
      if (d.workStyle.lean !== 'either') expect(d.workStyle.reasons.length).toBeGreaterThan(0);
    }
  }, 60_000);
  it('is the same answer every time for the same chart', async () => {
    const a = careerDirections(await chartOf(1992, 4, 18, 7, 25, 26.85, 80.95)), b = careerDirections(await chartOf(1992, 4, 18, 7, 25, 26.85, 80.95));
    expect(a).toEqual(b);
    expect(a.workStyle.lean).toBe('business'); // 7th lord Mars in the 10th, Mercury in the 11th
  }, 60_000);
});
