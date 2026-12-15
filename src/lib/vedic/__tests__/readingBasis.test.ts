import { describe, it, expect } from 'vitest';
import { calculateBirthChart } from '../calculateBirthChart';
import { extractReadingFacts } from '../readingPrompts';
import { buildReadingBasis } from '../readingBasis';

const NOW = new Date(Date.UTC(2026, 11, 15));
describe('"Based on" chips', () => {
  it('names only real placements, and every section gets chips', async () => {
    const chart = await calculateBirthChart({ year: 1978, month: 5, day: 13, hour: 19, minute: 30, latitude: 32.73, longitude: 74.87, timezoneOffset: 5.5 }, { includeShadbala: true, refDate: NOW });
    const facts = extractReadingFacts(chart, NOW, {});
    const sun = facts.planets.find(p => p.planet === 'Sun')!;
    const reading = {
      snapshot: 'You are a Vrischika Lagna.', career: `Your Sun in the ${sun.house}th house gives drive. The Moon in the 3rd house is a made-up claim.`,
      relationships: 'Venus matters.', health: 'Rest.', money: 'Save.', family: 'Family.', rightNow: 'Now.', doshas: 'Calm.', divisional: 'Layers.',
    };
    const b = buildReadingBasis(reading as any, facts);
    for (const k of ['snapshot', 'career', 'relationships', 'health', 'money', 'family', 'rightNow', 'doshas', 'divisional']) {
      expect(b[k as keyof typeof b]?.length ?? 0).toBeGreaterThan(0);
      expect(b[k as keyof typeof b]!.length).toBeLessThanOrEqual(5);
    }
    const labels = JSON.stringify(b);
    expect(labels).toContain(`Sun · ${sun.sign}, ${sun.house}th house`);
    const moon = facts.planets.find(p => p.planet === 'Moon')!;
    if (moon.house !== 3) expect(b.career!.map(c => c.label).join('|')).not.toMatch(/Moon · .*3rd house/);
    expect(labels).not.toMatch(/undefined|NaN/);
  });
});
