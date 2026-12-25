/**
 * Dec 2026 — Hindu month, Samvat, moonrise/moonset, Sandhya and Nishita for New Delhi,
 * checked against Drik Panchang (drikpanchang.com day-panchang, geoname 1261481, fetched 25 Dec 2026).
 */
import { describe, it, expect } from 'vitest';
import { computeDayPanchang } from '../panchangDay';

const day = (iso: string) => computeDayPanchang(new Date(iso + 'T12:00:00Z'), 28.6139, 77.209, 5.5, 'Delhi');

describe('Panchang extras match Drik Panchang (New Delhi)', () => {
  it('25 Dec 2026', () => {
    const p = day('2026-12-25');
    expect([p.lunarMonthPurnimanta, p.lunarMonthAmanta, p.vikramSamvat, p.shakaSamvat]).toEqual(['Pausha', 'Margashirsha', 2083, 1948]);
    expect([p.moonrise, p.moonset]).toEqual(['19:06', '08:22']);
    expect([p.pratahSandhya!.start, p.pratahSandhya!.end, p.sayahnaSandhya!.start, p.sayahnaSandhya!.end]).toEqual(['05:49', '07:11', '17:31', '18:53']);
    expect([p.nishita!.start, p.nishita!.end]).toEqual(['23:54', '00:49']);
    expect(p.dishaShool).toBe('West');
  });
  it.each([
    ['2027-04-20', 'Chaitra', 2084, '18:31', '05:34 (next day)'],
    ['2027-01-15', 'Pausha', 2083, '11:21', '00:32 (next day)'],
    ['2027-03-10', 'Phalguna', 2083, '07:27', '20:20'],
    ['2026-10-25', 'Ashwina', 2083, '17:00', '06:23 (next day)'],
  ])('%s', (iso, purnimanta, vs, mr, mo) => {
    const p = day(iso);
    expect(p.lunarMonthPurnimanta).toBe(purnimanta);
    expect(p.vikramSamvat).toBe(vs);
    expect(p.moonrise).toBe(mr);
    expect(p.moonset).toBe(mo);
  });
});
