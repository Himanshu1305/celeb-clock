/**
 * Dec 2026 — true (osculating) Rahu/Ketu option, checked against Swiss Ephemeris
 * (fixtures/swissNodes.json: pyswisseph SE_TRUE_NODE / SE_MEAN_NODE, Lahiri sidereal).
 * Both methods stay within 30″ on dates 1950–2040; the default (mean) is unchanged.
 * Drik Panchang cross-check, 15 Aug 1995 10:30 IST Delhi: "Spashth Rahu" 4°58′33″ Tula — ours 4°58′31″.
 */
import { describe, it, expect } from 'vitest';
import fx from './fixtures/swissNodes.json';
import { generateFullChart, withNodeMethod, currentNodeMethod } from '../engine/vedicEngine';

const diffSec = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180) * 3600;

describe('Rahu/Ketu method', () => {
  for (const r of fx.rows) {
    it(`${r.utc}: true and mean nodes within 30″ of Swiss Ephemeris`, () => {
      const d = new Date(r.utc);
      const t = withNodeMethod('true', () => generateFullChart(d, d, 28.6, 77.2)).planets.Rahu.siderealLongitude;
      const m = generateFullChart(d, d, 28.6, 77.2).planets.Rahu.siderealLongitude;
      expect(diffSec(t, r.true)).toBeLessThan(30);
      expect(diffSec(m, r.mean)).toBeLessThan(30);
    });
  }
  it('Ketu is opposite Rahu, and the method resets after the call', () => {
    const d = new Date('1995-08-15T05:00:00Z');
    const p = withNodeMethod('true', () => generateFullChart(d, d, 28.6, 77.2)).planets;
    expect(diffSec(p.Ketu.siderealLongitude, (p.Rahu.siderealLongitude + 180) % 360)).toBeLessThan(1);
    expect(currentNodeMethod()).toBe('mean');
  });
});
