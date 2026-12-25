/**
 * /numerology-chart — recorded against Prokerala (opened 25 Dec 2026) for the test name
 * "Rahul Sharma", born 15 Aug 1995: Life Path 2, Destiny 3, Balance 1, Pinnacles 5, 3, 8, 5
 * at ages 0–34, 35–43, 44–52, 53 & beyond, Challenges 2, 0, 2, 2, Personal Year 2026 = 6,
 * Karmic lesson 2 (missing from the name). Prokerala's life cycles list the birth day first
 * (6, 8, 6); we follow the more common month → day → year order (8, 6, 6).
 */
import { describe, it, expect } from 'vitest';
import { numerologyChart, periodAt } from '../numerologyChart';

const c = numerologyChart('Rahul Sharma', 15, 8, 1995, '2026-12-25')!;
const core = Object.fromEntries(c.core.map(x => [x.key, x.number]));

describe('numerology chart — Prokerala match (Rahul Sharma, 15 Aug 1995)', () => {
  it('core numbers', () => {
    expect(core.lifePath).toBe(2);
    expect(core.expression).toBe(3);   // Prokerala "Destiny Number 3" (RAHUL 24 + SHARMA 24 = 48 → 12 → 3)
    expect(core.balance).toBe(1);      // R 9 + S 1 = 10 → 1
    expect(core.soulUrge).toBe(6);     // A 1 + U 3 + A 1 + A 1
    expect(core.personality).toBe(6);  // 48 − 6 = 42 → 6
    expect(core.birthday).toBe(6);
    expect(core.maturity).toBe(5);     // 2 + 3
  });
  it('pinnacles and challenges with ages', () => {
    expect(c.pinnacles.map(p => [p.number, p.from, p.to])).toEqual([[5, 0, 34], [3, 35, 43], [8, 44, 52], [5, 53, null]]);
    expect(c.challenges.map(p => p.number)).toEqual([2, 0, 2, 2]);
  });
  it('karmic lessons include 2; cycles month → day → year', () => {
    expect(c.karmicLessons).toEqual([2, 5, 6, 7]);
    expect(c.cycles.map(p => p.number)).toEqual([8, 6, 6]);
  });
  it('personal year 2026 = 6, month and day follow', () => {
    expect(c.personal.personalYear).toBe(6);
    expect(c.personal.personalMonth).toBe(9);  // 6 + 12 = 18 → 9
    expect(c.personal.personalDay).toBe(7);    // 9 + 25 = 34 → 7
  });
  it('period lookup', () => {
    expect(periodAt(c.pinnacles, 31)).toBe(0);
    expect(periodAt(c.pinnacles, 40)).toBe(1);
    expect(periodAt(c.pinnacles, 70)).toBe(3);
  });
  it('master numbers kept where the convention keeps them', () => {
    const m = numerologyChart('Test', 29, 11, 1980, '2026-01-01')!;
    expect(m.core.find(x => x.key === 'birthday')!.number).toBe(11);
    expect(numerologyChart('   ', 1, 1, 2000, '2026-01-01')).toBeNull();
  });
});
