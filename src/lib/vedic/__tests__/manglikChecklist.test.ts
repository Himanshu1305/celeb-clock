import { describe, it, expect } from 'vitest';
import { assessManglik } from '../manglik';

describe('Manglik checklist (Dec 2026, display only)', () => {
  it('lists all four rules with applies flags matching the cancellations', () => {
    // Mars in Scorpio (7), Lagna Taurus (1) → Mars in 7th from Lagna; Jupiter in Cancer (3) → Mars 5th from Jupiter.
    const m = assessManglik({ lagnaSignIndex: 1, moonSignIndex: 1, marsSignIndex: 7, jupiterSignIndex: 3, venusSignIndex: 5 });
    expect(m.checks.map(c => c.rule)).toEqual([
      'Mars in its own sign (Aries or Scorpio)', 'Mars exalted (Capricorn)', 'Jupiter aspects Mars', 'Venus aspects Mars',
    ]);
    expect(m.checks.map(c => c.applies)).toEqual([true, false, true, false]);
    expect(m.cancellations.length).toBe(m.checks.filter(c => c.applies).length);
    expect(m.hasDosha).toBe(true);
    expect(m.cancelled).toBe(true);
  });
  it('no rule applies → verdict unchanged, every row "does not apply"', () => {
    const m = assessManglik({ lagnaSignIndex: 0, moonSignIndex: 0, marsSignIndex: 3, jupiterSignIndex: 3, venusSignIndex: 3 });
    expect(m.checks.every(c => !c.applies)).toBe(true);
    expect(m.cancelled).toBe(false);
    expect(m.checks[2].detail).toMatch(/Jupiter is in Cancer; Mars is the 1st sign from it/);
  });
});

describe('Manglik other-tradition checks (Dec 2026, display only)', () => {
  it('Test A (Virgo Lagna, Mars Virgo, Moon Pisces, Jupiter Scorpio) → the three rules Prokerala lists apply', () => {
    const m = assessManglik({ lagnaSignIndex: 5, moonSignIndex: 11, marsSignIndex: 5, jupiterSignIndex: 7, venusSignIndex: 3,
      signs: { Sun: 3, Moon: 11, Mars: 5, Mercury: 4, Jupiter: 7, Venus: 3, Saturn: 10 } });
    expect(m.otherChecks.map(c => c.applies)).toEqual([true, true, true, false]);
    expect(m.cancelled).toBe(false); // verdict still follows the AstroSage convention
  });
});
