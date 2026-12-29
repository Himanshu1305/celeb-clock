/** Dec 2026 — the saved 2027 festival data must equal what the engine computes. */
import { describe, it, expect } from 'vitest';
import saved from '@/data/festivals2027.json';
import { computeFestivals2027, festivals2027, festival2027 } from '../festivalData';

describe('festivals2027.json', () => {
  it('matches the engine for English and Hindi (regenerate with scripts/gen-festivals-2027.mts)', () => {
    expect(JSON.parse(JSON.stringify(computeFestivals2027('en')))).toEqual(saved.en);
    expect(JSON.parse(JSON.stringify(computeFestivals2027('hi')))).toEqual(saved.hi);
  }, 120_000);
  it('pages read the saved data instantly', () => {
    const t = performance.now();
    expect(festivals2027('en').length).toBeGreaterThan(20);
    expect(festival2027('diwali', 'en')?.dateISO).toBe('2027-10-29');
    expect(festival2027('holi', 'hi')?.name).toBeTruthy();
    expect(performance.now() - t).toBeLessThan(50);
  });
});
