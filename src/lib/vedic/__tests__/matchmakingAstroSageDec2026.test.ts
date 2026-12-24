/**
 * Dec 2026: 31 couples entered on AstroSage (30 random + the comparison-page test couple).
 * BornClock must give the same score for every one of the 8 kootas and the same total —
 * founder rule: Kundli matching follows AstroSage exactly. This caught the Yoni table
 * (37 classical cells + 6 one-way cells) that the October 7-couple check had missed.
 */
import { describe, it, expect } from 'vitest';
import { GET } from '../../../../api/kundali-match';
import FX from './fixtures/astrosageCouplesDec2026.json';

const q = (g: any, b: any) => new URLSearchParams({
  yA: g.y, mA: g.m, dA: g.d, hA: g.h, minA: g.mi, latA: g.lat ?? 28.6, lonA: g.lon ?? 77.2,
  yB: b.y, mB: b.m, dB: b.d, hB: b.h, minB: b.mi, latB: b.lat ?? 28.6, lonB: b.lon ?? 77.2, groom: 'A',
} as any);

describe('Guna Milan = AstroSage for 31 couples (24 Dec 2026)', () => {
  it('has 31 recorded couples', () => expect(FX.couples.length).toBe(31));
  for (const [i, c] of FX.couples.entries()) {
    it(`couple ${i + 1}: same 8 kootas and total`, async () => {
      const j = await (await GET(new Request('http://localhost/api/kundali-match?' + q(c.groom, c.bride)))).json();
      expect(j.gunaMilan.kootas.map((k: any) => k.score)).toEqual(c.astrosage.kootas);
      expect(j.gunaMilan.total).toBe(c.astrosage.total);
    });
  }
});
