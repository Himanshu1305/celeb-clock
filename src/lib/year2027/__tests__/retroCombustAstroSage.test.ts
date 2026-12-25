/**
 * Dec 2026 — 2027 retrograde and combust dates vs AstroSage's Pisces Horoscope 2027 page
 * (astrosage.com/2027/pisces-horoscope-2027.asp, read 25 Dec 2026).
 */
import { describe, it, expect } from 'vitest';
import { computeYearReading } from '../reading';

describe('2027 retrograde / combust periods', () => {
  const r = computeYearReading(11, 'vedic', 'en');
  const has = (planet: string, kind: string, from: string, to: string) =>
    r.planetStates.some(s => s.planet === planet && s.kind === kind && s.from === from && s.to === to);
  it('retrograde dates match AstroSage', () => {
    expect(has('Mars', 'retro', '2027-01-10', '2027-04-01')).toBe(true);
    expect(has('Mercury', 'retro', '2027-02-09', '2027-03-03')).toBe(true);
    expect(has('Mercury', 'retro', '2027-06-10', '2027-07-05')).toBe(true);
    expect(has('Mercury', 'retro', '2027-10-07', '2027-10-28')).toBe(true);
    expect(has('Saturn', 'retro', '2027-08-09', '2027-12-24')).toBe(true);
    expect(r.planetStates.some(s => s.planet === 'Jupiter' && s.kind === 'retro' && s.to === '2027-04-13')).toBe(true);
  });
  it('Venus and Saturn combust match AstroSage to the day; Jupiter within 2 days', () => {
    expect(has('Venus', 'combust', '2027-07-06', '2027-09-17')).toBe(true);
    expect(has('Saturn', 'combust', '2027-03-21', '2027-04-25')).toBe(true);
    const j = r.planetStates.find(s => s.planet === 'Jupiter' && s.kind === 'combust')!;
    expect(Math.abs(Date.parse(j.from) - Date.parse('2027-08-17'))).toBeLessThanOrEqual(2 * 86400000);
    expect(Math.abs(Date.parse(j.to) - Date.parse('2027-09-13'))).toBeLessThanOrEqual(2 * 86400000);
  });
});
