import { describe, it, expect } from 'vitest';
import { dignityAt } from '../planetPlacements';
import { nakshatraAt, planetDignity, isCombust } from '../planetTableExtras';

describe('degree-aware dignity (BPHS ranges)', () => {
  it('Moolatrikona vs own sign by degree', () => {
    expect(dignityAt('sun', 'leo', 10)).toBe('moolatrikona');
    expect(dignityAt('sun', 'leo', 25)).toBe('own');
    expect(dignityAt('moon', 'taurus', 2)).toBe('exalted');
    expect(dignityAt('moon', 'taurus', 10)).toBe('moolatrikona');
    expect(dignityAt('mercury', 'virgo', 10)).toBe('exalted');
    expect(dignityAt('mercury', 'virgo', 17)).toBe('moolatrikona');
    expect(dignityAt('mercury', 'virgo', 25)).toBe('own');
    expect(dignityAt('mars', 'aries', 15)).toBe('own');
    expect(dignityAt('saturn', 'libra', 5)).toBe('exalted');
    expect(dignityAt('venus', 'virgo', 5)).toBe('debilitated');
  });
  it('planetDignity reads the sidereal longitude; nodes get none', () => {
    expect(planetDignity('Sun', 120 + 25)).toBe('own');
    expect(planetDignity('Rahu', 10)).toBeNull();
  });
  it('nakshatra + pada from longitude', () => {
    expect(nakshatraAt(0)).toMatchObject({ name: 'Ashwini', pada: 1 });
    expect(nakshatraAt(359.9)).toMatchObject({ name: 'Revati', pada: 4 });
    expect(nakshatraAt(93.5)).toMatchObject({ name: 'Pushya', pada: 1 });
  });
  it('combustion orbs, smaller when retrograde', () => {
    expect(isCombust('Mercury', 13, 0)).toBe(true);
    expect(isCombust('Mercury', 13, 0, true)).toBe(false);
    expect(isCombust('Jupiter', 350, 0)).toBe(true);
    expect(isCombust('Sun', 0, 0)).toBe(false);
  });
});

import { verifyReadingClaims } from '../readingSpecificity';
import { calculateBirthChart } from '../calculateBirthChart';
import { extractReadingFacts } from '../readingPrompts';
describe('accuracy checker: houses counted from the Moon', () => {
  it('does not flag "Mars in the 1st house from your Moon"', async () => {
    const NOW = new Date(Date.UTC(2026, 11, 15));
    const chart = await calculateBirthChart({ year: 1978, month: 5, day: 13, hour: 19, minute: 30, latitude: 32.73, longitude: 74.87, timezoneOffset: 5.5 }, { includeShadbala: true, refDate: NOW });
    const facts = extractReadingFacts(chart, NOW, {});
    const ok = verifyReadingClaims({ doshas: 'Mars sits in the 1st house from your Moon, which is why the Moon-based Manglik check applies.' } as any, facts);
    expect(ok.wrong).toEqual([]);
    const ok2 = verifyReadingClaims({ doshas: 'Counted from the Moon, Mars is in the 1st house.' } as any, facts);
    expect(ok2.wrong).toEqual([]);
    const bad = verifyReadingClaims({ doshas: 'Mars sits in your 1st house, shaping your personality.' } as any, facts);
    expect(bad.wrong.length).toBe(1);
  });
});
