/** Dec 2026 — "near the edge" check for divisional charts (user feedback on Navamsa differences). */
import { describe, it, expect } from 'vitest';
import { buildVargaChart, edgeOf, VARGA_SIGN_FN, EDGE_ARCMIN } from '../engine/shodashvarga';
import { edgeNote } from '@/components/vedic/ShodashvargaCharts';

describe('varga edge margin', () => {
  it('D9: a planet 6′ before a 3°20′ boundary is flagged with the next Navamsa sign', () => {
    // Aries 3°14′ → Navamsa Aries (part 1); the edge is at 3°20′ → Taurus.
    const e = edgeOf(VARGA_SIGN_FN.D9, 3 + 14 / 60)!;
    expect(e.arcmin).toBe(6);
    expect(e.otherSign).toBe(2);
    expect(edgeOf(VARGA_SIGN_FN.D9, 1.5)).toBeNull();   // 1°30′ is mid-part
  });
  it('flags only points within the margin, Lagna included', () => {
    const lons = { Lagna: 13 + 18 / 60, Sun: 51.5, Moon: 101.5, Mars: 151.5, Mercury: 201.5, Jupiter: 251.5, Venus: 6 + 41 / 60, Saturn: 301.5, Rahu: 321.5, Ketu: 141.5 };
    const c = buildVargaChart('D9', lons);
    const pts = c.nearEdge!.map(e => e.point);
    expect(pts).toContain('Lagna');   // 13°18′ is 2′ from 13°20′
    expect(pts).toContain('Venus');   // 6°41′ is 1′ from 6°40′
    expect(pts).not.toContain('Sun');
    expect(c.nearEdge!.every(e => e.arcmin <= EDGE_ARCMIN)).toBe(true);
  });
  it('note names the other sign and explains the mean node', () => {
    const t = edgeNote([{ point: 'Venus', arcmin: 6, otherSign: 3 }, { point: 'Rahu', arcmin: 2, otherSign: 11 }], 'Navamsha (D9)')!;
    expect(t).toContain('Venus is 0°06′ from the edge (other software may show Mithuna (Gemini))');
    expect(t).toContain('mean Rahu/Ketu');
    expect(edgeNote([], 'Navamsha (D9)')).toBeNull();
  });
});
