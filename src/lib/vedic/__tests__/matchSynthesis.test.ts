import { describe, it, expect } from 'vitest';
import { buildMatchSynthesis, verifyMatchSynthesis } from '../matchSynthesis';
import type { GunaMilanResult, KootaDetail, DoshaDetail } from '../matchmaking';

const koota = (key: string, label: string, score: number, max: number, heavy = false): KootaDetail =>
  ({ key, label, score, max, heavy, explanation: '' });

function make(kootas: KootaDetail[], doshas: DoshaDetail[]): GunaMilanResult {
  const total = kootas.reduce((s, k) => s + k.score, 0);
  const compatibility = total >= 28 ? 'Excellent' : total >= 24 ? 'Good' : total >= 18 ? 'Acceptable' : 'Challenging';
  return { kootas, total, max: 36, compatibility, doshas, methodology: '', a: {} as any, b: {} as any };
}
const noDosha: DoshaDetail[] = [
  { name: 'Nadi Dosha', present: false, cancelled: false, reason: 'Different Nadi — no dosha.' },
  { name: 'Gana Dosha', present: false, cancelled: false, reason: 'no dosha' },
];

// A genuinely strong pairing: both heavy Kootas full, no dosha, total 26 (Good).
const STRONG = make([
  koota('varna', 'Varna', 1, 1), koota('vashya', 'Vashya', 2, 2), koota('tara', 'Tara', 1.5, 3),
  koota('yoni', 'Yoni', 2, 4), koota('graha_maitri', 'Graha Maitri', 4, 5), koota('gana', 'Gana', 0.5, 6),
  koota('bhakoot', 'Bhakoot', 7, 7, true), koota('nadi', 'Nadi', 8, 8, true),
], noDosha);

// A mixed pairing: uncancelled Nadi + Gana dosha, low total (Challenging).
const MIXED = make([
  koota('varna', 'Varna', 1, 1), koota('vashya', 'Vashya', 1, 2), koota('tara', 'Tara', 0, 3),
  koota('yoni', 'Yoni', 2, 4), koota('graha_maitri', 'Graha Maitri', 1, 5), koota('gana', 'Gana', 0, 6),
  koota('bhakoot', 'Bhakoot', 7, 7, true), koota('nadi', 'Nadi', 0, 8, true),
], [
  { name: 'Nadi Dosha', present: true, cancelled: false, reason: 'Present and not cancelled by the standard exceptions — treat as significant.' },
  { name: 'Gana Dosha', present: true, cancelled: false, reason: 'Present (Manushya–Rakshasa) and not cancelled — a genuine temperament gap.' },
]);

// A cancelled-Nadi pairing that is still Good (25) — must NOT be demoted below "strong".
const STRONG_CANCELLED = make([
  koota('varna', 'Varna', 1, 1), koota('vashya', 'Vashya', 2, 2), koota('tara', 'Tara', 3, 3),
  koota('yoni', 'Yoni', 2, 4), koota('graha_maitri', 'Graha Maitri', 5, 5), koota('gana', 'Gana', 5, 6),
  koota('bhakoot', 'Bhakoot', 7, 7, true), koota('nadi', 'Nadi', 0, 8, true),
], [
  { name: 'Nadi Dosha', present: true, cancelled: true, reason: 'Present, but classically cancelled: friendly sign-lords.' },
  { name: 'Gana Dosha', present: false, cancelled: false, reason: 'no dosha' },
]);

const overlaps = [{ range: 'March 2026 to July 2027' }];

describe('buildMatchSynthesis — calibrated, chart-specific narrative', () => {
  it('STRONG: confident verdict, both heavyweights named, cites timing', () => {
    const s = buildMatchSynthesis({ gunaMilan: STRONG, overlaps });
    expect(s.verdict).toMatch(/strong match/i);
    expect(s.verdict).toContain('26/36');
    expect(s.paragraphs[0]).toMatch(/Nadi \(8 points/);
    expect(s.paragraphs[0]).toMatch(/Bhakoot \(7 points/);
    expect(s.paragraphs.join(' ')).toContain('March 2026 to July 2027');
    // decisive-but-not-guaranteed boundary
    expect(s.paragraphs[2]).toMatch(/not a prediction/i);
  });

  it('MIXED (12/36): score band first (M6), still surfaces uncancelled doshas with non-fear framing', () => {
    const s = buildMatchSynthesis({ gunaMilan: MIXED, overlaps });
    // Below 18 the verdict leads with the band, never a softer "mixed" label.
    expect(s.verdict).toMatch(/more challenging match/i);
    expect(s.verdict).toContain('Nadi Dosha');
    expect(s.verdict).toContain('Gana Dosha');
    const all = [s.verdict, ...s.paragraphs].join(' ');
    expect(all).toMatch(/mindful|conscious attention|work with honestly/i);
    // never fear-based
    expect(all).not.toMatch(/doomed|curse|disaster|dangerous/i);
    // plural grammar
    expect(s.paragraphs[2]).toMatch(/are the specific things/);
  });

  it('STRONG_CANCELLED: a cancelled Nadi dosha does NOT demote a 25/36 below "strong"', () => {
    const s = buildMatchSynthesis({ gunaMilan: STRONG_CANCELLED, overlaps });
    expect(s.verdict).toMatch(/strong match/i);
    expect(s.paragraphs.join(' ')).toMatch(/cancelled/);
  });

  it('EDGE: total exactly 18 reads "workable/above the line", not overconfident', () => {
    const edge = make([
      koota('varna', 'Varna', 1, 1), koota('vashya', 'Vashya', 0, 2), koota('tara', 'Tara', 1.5, 3),
      koota('yoni', 'Yoni', 0, 4), koota('graha_maitri', 'Graha Maitri', 0.5, 5), koota('gana', 'Gana', 0, 6),
      koota('bhakoot', 'Bhakoot', 7, 7, true), koota('nadi', 'Nadi', 8, 8, true),
    ], noDosha);
    expect(edge.total).toBe(18);
    const s = buildMatchSynthesis({ gunaMilan: edge, overlaps });
    expect(s.verdict).toMatch(/workable match/i);
    expect(s.verdict).toMatch(/above the classical 18-point line/);
    expect(s.verdict).not.toMatch(/strong match/i);
  });

  it('narratives genuinely differ between pairings (not a reworded template)', () => {
    const a = buildMatchSynthesis({ gunaMilan: STRONG, overlaps }).paragraphs.join(' ');
    const b = buildMatchSynthesis({ gunaMilan: MIXED, overlaps }).paragraphs.join(' ');
    expect(a).not.toBe(b);
  });

  it('no timing overlap → states that plainly, no invented window', () => {
    const s = buildMatchSynthesis({ gunaMilan: STRONG, overlaps: [] });
    expect(s.paragraphs.join(' ')).toMatch(/no overlapping favourable window/);
  });
});

describe('verifyMatchSynthesis — independent accuracy checker', () => {
  it('passes clean synthesis at 100%', () => {
    for (const g of [STRONG, MIXED, STRONG_CANCELLED]) {
      const s = buildMatchSynthesis({ gunaMilan: g, overlaps });
      const c = verifyMatchSynthesis(s, g, overlaps);
      expect(c.correct).toBe(c.checked);
      expect(c.checked).toBeGreaterThan(3);
    }
  });

  it('catches a tampered total', () => {
    const s = buildMatchSynthesis({ gunaMilan: STRONG, overlaps });
    s.paragraphs[0] = s.paragraphs[0] + ' (overall 99/36).';
    const c = verifyMatchSynthesis(s, STRONG, overlaps);
    expect(c.correct).toBeLessThan(c.checked);
    expect(c.failures.join(' ')).toMatch(/99\/36/);
  });

  it('catches an invented timing window', () => {
    const s = buildMatchSynthesis({ gunaMilan: STRONG, overlaps });
    // claims a joint window but real overlaps is empty
    const c = verifyMatchSynthesis(s, STRONG, []);
    expect(c.correct).toBeLessThan(c.checked);
  });
});

describe('buildMatchSynthesis — sections (Dec 2026)', () => {
  // The Test A + Test B couple (25.5, AstroSage-identical): Bhakoot 0 with the dosha cancelled.
  const TEST_AB = make([
    koota('varna', 'Varna', 1, 1), koota('vashya', 'Vashya', 1, 2), koota('tara', 'Tara', 1.5, 3),
    koota('yoni', 'Yoni', 3, 4), koota('graha_maitri', 'Graha Maitri', 5, 5), koota('gana', 'Gana', 6, 6),
    koota('bhakoot', 'Bhakoot', 0, 7, true), koota('nadi', 'Nadi', 8, 8, true),
  ], [
    { name: 'Bhakoot Dosha', present: true, cancelled: true, reason: 'Present, but cancelled.' },
    { name: 'Nadi Dosha', present: false, cancelled: false, reason: 'no dosha' },
  ]);
  const ov = [{ range: 'February 2031 to October 2031' }, { range: 'February 2034 to September 2034' }];
  const BANNED = /\b(must|definitely|guaranteed|divorce|death|die|disease|cancer|diabetes)\b/i;

  it('splits the Test A+B reading into bright / watch / todo / when', () => {
    const sec = buildMatchSynthesis({ gunaMilan: TEST_AB, overlaps: ov }).sections!;
    const bright = sec.bright.join(' | ');
    expect(bright).toMatch(/Nadi 8\/8/);
    expect(bright).toMatch(/Gana 6\/6/);
    expect(bright).toMatch(/Bhakoot Dosha is cancelled/);
    const watch = sec.watch.join(' | ');
    expect(watch).toMatch(/Bhakoot 0\/7/);
    expect(watch).toMatch(/Vashya 1\/2/);
    expect(sec.todo.join(' ')).toMatch(/shared budget/);
    expect(sec.when).toContain('February 2031 to October 2031');
    for (const t of [...sec.bright, ...sec.watch, ...sec.todo, sec.optionalFaith]) expect(t).not.toMatch(BANNED);
    expect(sec.optionalFaith).toMatch(/^If it suits your faith/);
  });

  it('minor couple: no "when" section', () => {
    const sec = buildMatchSynthesis({ gunaMilan: TEST_AB, overlaps: ov, minor: true }).sections!;
    expect(sec.when).toBe('');
  });
});
