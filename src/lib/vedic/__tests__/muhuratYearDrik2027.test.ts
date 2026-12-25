/**
 * Year muhurat lists vs Drik Panchang's full 2027 lists for New Delhi (opened 25 Dec 2026).
 * Fixture: fixtures/drikMuhurat2027.json. Recorded values — if a rule changes, these move.
 * A time window "agrees" when both ends are within 5 minutes (Drik prints after-midnight
 * starts without a next-day mark, so ±24 h is allowed on each end).
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { buildYearMuhurat, panchangTimeline, type Seg } from '../muhuratYear';
import { windowsForPlace, clock, type YearMuhuratType } from '../muhuratYearDays';
import { sunriseSunset } from '../panchangDay';
import fix from './fixtures/drikMuhurat2027.json';

const D = 86400000, TZ = 5.5;
let tl: Seg[];
beforeAll(() => { tl = panchangTimeline(Date.UTC(2027, 0, 1) - 2 * D, Date.UTC(2028, 0, 1) + 2 * D); }, 120000);
const sun = (iso: string) => { const r = sunriseSunset(new Date(iso + 'T12:00:00Z'), 28.6139, 77.209, TZ); return { rise: r.rise.getTime(), set: r.set.getTime(), nextRise: r.nextRise.getTime() }; };
const mins = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5)) + (s.endsWith('+') ? 1440 : 0);
const near = (a: number, b: number) => Math.min(Math.abs(a - b), Math.abs(a + 1440 - b), Math.abs(a - b - 1440)) <= 5;

function compare(type: YearMuhuratType) {
  const F = (fix as unknown as Record<string, { entries: [string, string, string, string][] }>)[type];
  const ours = windowsForPlace(buildYearMuhurat(type, 2027, tl), sun, TZ);
  const dd = new Set(F.entries.map(e => e[0])), od = new Set(ours.map(w => w.date));
  let timeOk = 0, common = 0;
  for (const [date, win] of F.entries) {
    const mine = ours.filter(w => w.date === date);
    if (!mine.length) continue;
    common++;
    const ow = mine.map(w => { const s = clock(w.start, w.date, TZ), e = clock(w.end, w.date, TZ); return [s.hhmm + (s.nextDay ? '+' : ''), e.hhmm + (e.nextDay ? '+' : '')]; });
    if (win.split(';').every(p => { const [a, b] = p.split('-'); return ow.some(o => near(mins(o[0]), mins(a)) && near(mins(o[1]), mins(b))); })) timeOk++;
  }
  return { drik: dd.size, common, timeOk, extra: [...od].filter(d => !dd.has(d)).sort() };
}

describe('match with Drik Panchang 2027, New Delhi, full year (recorded values)', () => {
  it('property purchase: 67 of 67 days, no extras, 65 windows within 5 min', () => {
    expect(compare('property')).toEqual({ drik: 67, common: 67, timeOk: 65, extra: [] });
  });
  it('Griha Pravesh: 45 of 45 days (incl. Kartika before Devutthana), no extras, 44 within 5 min', () => {
    expect(compare('griha-pravesh')).toEqual({ drik: 45, common: 45, timeOk: 44, extra: [] });
  });
  it('marriage: 95 of 96 days, 1 extra, 92 within 5 min', () => {
    expect(compare('marriage')).toEqual({ drik: 96, common: 95, timeOk: 92, extra: ['2027-05-08'] });
  });
  it('vehicle: 109 of 112 days, Pitru Paksha closed, 1 extra, 107 within 5 min', () => {
    expect(compare('vehicle')).toEqual({ drik: 112, common: 109, timeOk: 107, extra: ['2027-06-27'] });
  });
});
