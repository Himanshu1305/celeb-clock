import { describe, it, expect } from 'vitest';
import { checkHindiReading } from '../readingHindi';

// Chart: Lagna Kanya; Jupiter in Karka in the 11th, Mars in Mesha in the 8th, Moon in Vrishabha in the 9th.
const facts = {
  planets: [
    { planet: 'Jupiter', sign: 'Karka', house: 11 },
    { planet: 'Mars', sign: 'Mesha', house: 8 },
    { planet: 'Moon', sign: 'Vrishabha', house: 9 },
    { planet: 'Venus', sign: 'Karka', house: 11 },
  ],
  divisional: { d9: { Venus: 'Kanya' }, d10: {}, d60: {} },
};
const en = { snapshot: 'Your Jupiter in the 11th house supports gains. From 2027 the focus shifts.', career: '', relationships: '', health: '', money: '', family: '', rightNow: '', doshas: '', divisional: '' };

describe('Hindi reading checker', () => {
  it('passes a faithful translation', () => {
    const hi = { ...en, snapshot: 'आपके ग्यारहवें भाव में गुरु लाभ में मदद करता है। 2027 से ध्यान बदलता है।' };
    // Planet before the house: "गुरु … ग्यारहवें भाव" form.
    const hi2 = { ...en, snapshot: 'गुरु आपके ग्यारहवें भाव में कर्क राशि में है और लाभ देता है। 2027 से ध्यान बदलता है।' };
    expect(checkHindiReading(hi as any, en as any, facts).ok).toBe(true);
    const r = checkHindiReading(hi2 as any, en as any, facts);
    expect(r.ok).toBe(true);
    expect(r.checked).toBeGreaterThanOrEqual(1);
  });
  it('catches a wrong house or sign written in Hindi', () => {
    const wrongHouse = { ...en, snapshot: 'गुरु आपके दसवें भाव में है। 2027 से ध्यान बदलता है।' };
    expect(checkHindiReading(wrongHouse as any, en as any, facts).problems.join()).toMatch(/Jupiter in house 10/);
    const wrongSign = { ...en, snapshot: 'मंगल सिंह राशि में है। 2027 से।' };
    expect(checkHindiReading(wrongSign as any, en as any, facts).ok).toBe(false);
    // Navamsa sign is allowed (Venus in Kanya in D9).
    const d9 = { ...en, snapshot: 'शुक्र कन्या में है (नवांश)। 2027 से।' };
    expect(checkHindiReading(d9 as any, en as any, facts).ok).toBe(true);
  });
  it('skips houses counted from the Moon', () => {
    const fromMoon = { ...en, snapshot: 'मंगल चंद्र से बारहवें भाव में है। 2027 से।' };
    expect(checkHindiReading(fromMoon as any, en as any, facts).ok).toBe(true);
  });
  it('rejects new or lost years, English left over and fear words', () => {
    expect(checkHindiReading({ ...en, snapshot: 'गुरु शुभ है। 2028 से।' } as any, en as any, facts).ok).toBe(false);
    expect(checkHindiReading({ ...en, snapshot: 'गुरु शुभ है।' } as any, en as any, facts).ok).toBe(false);
    expect(checkHindiReading({ ...en, snapshot: 'Jupiter शुभ है। 2027 से।' } as any, en as any, facts).ok).toBe(false);
    expect(checkHindiReading({ ...en, snapshot: 'मृत्यु का योग है। 2027 से।' } as any, en as any, facts).ok).toBe(false);
  });
});

describe('Hindi reading pipeline (fake translator)', () => {
  const payload = { reading: { ...en }, facts };
  it('retries once with the problems, then succeeds', async () => {
    const { hindiReadingFor } = await import('../../../../api/vedic-reading');
    const calls: string[] = [];
    const bad = { ...en, snapshot: 'गुरु दसवें भाव में है। 2027 से।' };
    const good = { ...en, snapshot: 'गुरु ग्यारहवें भाव में है। 2027 से।' };
    const out = await hindiReadingFor(payload, async (_r, extra) => { calls.push(extra); return calls.length === 1 ? bad : good; });
    expect(out?.reading.snapshot).toBe(good.snapshot);
    expect(calls[1]).toMatch(/Jupiter in house 10/);
  });
  it('gives up (English fallback) after two failed attempts', async () => {
    const { hindiReadingFor } = await import('../../../../api/vedic-reading');
    const out = await hindiReadingFor(payload, async () => ({ ...en, snapshot: 'Jupiter good' }));
    expect(out).toBeNull();
  });
});

describe('Hindi reading: idioms', () => {
  it('flags idioms so the translator retries', async () => {
    const { checkHindiReading } = await import('../readingHindi');
    const r = checkHindiReading({ ...en, snapshot: 'यह कुंडली ज़मीन से जुड़ी और बरकत देने वाली है। 2027 से मेहनत रंग लाती है।' } as any, en as any, facts);
    expect(r.ok).toBe(false);
    expect(r.problems.join()).toMatch(/रंग लाना/);
  });
  it('replaces a leftover idiom with a plain phrase instead of falling back to English', async () => {
    const { hindiReadingFor } = await import('../../../../api/vedic-reading');
    const idiom = { ...en, snapshot: 'गुरु ग्यारहवें भाव में है। 2027 से प्लानिंग रंग लाती है।' };
    const out = await hindiReadingFor({ reading: { ...en }, facts }, async () => idiom);
    expect(out?.reading.snapshot).toBe('गुरु ग्यारहवें भाव में है। 2027 से प्लानिंग फल देती है।');
  });
  it('still falls back to English when a fact is wrong, idioms or not', async () => {
    const { hindiReadingFor } = await import('../../../../api/vedic-reading');
    const wrong = { ...en, snapshot: 'गुरु दसवें भाव में है। 2027 से मेहनत रंग लाती है।' };
    expect(await hindiReadingFor({ reading: { ...en }, facts }, async () => wrong)).toBeNull();
  });
});

describe('Hindi reading: looser, still accurate (Dec 2026)', () => {
  it('allows D-chart tokens and a year range written as 2027–28 in the English', () => {
    const e = { ...en, snapshot: 'In 2027–28 your Jupiter in the 11th house helps. Navamsa D9 adds depth.' };
    const hi = { ...en, snapshot: '2027 से 2028 तक गुरु आपके ग्यारहवें भाव में मदद करता है। नवांश D9 गहराई देता है।' };
    expect(checkHindiReading(hi as any, e as any, facts).ok).toBe(true);
  });
  it('does not treat house lordship or counting from the Lagna as a placement', () => {
    const hi = { ...en, snapshot: 'गुरु आपके दसवें भाव के स्वामी हैं। 2027 से ध्यान बदलता है।' };
    expect(checkHindiReading(hi as any, en as any, facts).ok).toBe(true);
    const hi2 = { ...en, snapshot: 'शुक्र लग्न से दसवें भाव को देखता है। 2027 से ध्यान बदलता है।' };
    expect(checkHindiReading(hi2 as any, en as any, facts).ok).toBe(true);
  });
  it('still catches a wrong house', () => {
    const hi = { ...en, snapshot: 'गुरु आपके दसवें भाव में है। 2027 से ध्यान बदलता है।' };
    expect(checkHindiReading(hi as any, en as any, facts).ok).toBe(false);
  });
  it('turns leftover Latin astrology words into Devanagari', async () => {
    const { transliterateLatin } = await import('../readingHindi');
    const out = transliterateLatin({ a: 'आपका Lagna और Mahadasha अच्छा है, Navamsa में Venus मज़बूत है।' });
    expect(out.a).toBe('आपका लग्न और महादशा अच्छा है, नवांश में शुक्र मज़बूत है।');
  });
  it('makes three attempts and lists every problem on the last one', async () => {
    const { hindiReadingFor } = await import('../../../../api/vedic-reading');
    const extras: string[] = [];
    const dbg: any[] = [];
    const out = await hindiReadingFor({ reading: { ...en }, facts }, async (_r, extra) => { extras.push(extra); return { ...en, snapshot: 'गुरु आपके दसवें भाव में है। 2027' }; }, dbg);
    expect(out).toBeNull();
    expect(extras.length).toBe(3);
    expect(dbg.length).toBe(3);
    expect(dbg[0].problems.join(' ')).toMatch(/Jupiter in house 10/);
  });
});

describe('Round A2: one bad section or sentence no longer loses the whole reading', () => {
  const two = { ...en, snapshot: 'Your Jupiter in the 11th house supports gains. From 2027 the focus shifts.', doshas: 'No major dosha. Stay calm. Keep a routine. Walk daily.' };
  const goodSnap = 'गुरु आपके ग्यारहवें भाव में है। 2027 से ध्यान बदलता है।';
  it('retries only the failing section, naming the flagged word', async () => {
    const { hindiReadingFor } = await import('../../../../api/vedic-reading');
    const asked: string[][] = []; const extras: string[] = [];
    const out = await hindiReadingFor({ reading: two, facts }, async (r, extra) => {
      asked.push(Object.keys(r)); extras.push(extra);
      return { snapshot: goodSnap, doshas: asked.length === 1 ? 'कोई बड़ा दोष नहीं। मौत का डर न रखें।' : 'कोई बड़ा दोष नहीं है। शांत रहें।' };
    });
    expect(asked[1]).toEqual(['doshas']);
    expect(extras[1]).toContain('मौत');
    expect(out?.enSections).toEqual([]);
  });
  it('drops the one bad sentence, or keeps only that section in English', async () => {
    const { hindiReadingFor } = await import('../../../../api/vedic-reading');
    const dropped = await hindiReadingFor({ reading: two, facts }, async () => ({ snapshot: goodSnap, doshas: 'कोई बड़ा दोष नहीं है। शांत रहें। मौत का डर न रखें। रोज़ टहलें।' }));
    expect(dropped?.reading.doshas).toBe('कोई बड़ा दोष नहीं है। शांत रहें। रोज़ टहलें।');
    const mixed = await hindiReadingFor({ reading: two, facts }, async () => ({ snapshot: goodSnap, doshas: 'मौत।' }));
    expect(mixed?.enSections).toEqual(['doshas']);
    expect(mixed?.reading.doshas).toBe(two.doshas);
  });
});
