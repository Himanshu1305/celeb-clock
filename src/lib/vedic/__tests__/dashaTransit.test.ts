/** Dec 2026 — Dasha + transit timing (double transit, Saturn/Jupiter from the Moon). */
import { describe, it, expect } from 'vitest';
import { doubleTransitHouses, lordHouses, dashaTransitItems, type TransitPoint } from '../dashaTransit';
import { transitSeries } from '../engine/transitSeries';

const tp = (date: string, jupiter: number, saturn: number): TransitPoint => ({ date, jupiter, saturn, rahu: 1 });

describe('double transit', () => {
  it('Jupiter in the 1st (aspects 5/7/9) and Saturn in the 1st (aspects 3/7/10) both reach houses 1 and 7', () => {
    expect(doubleTransitHouses(tp('2027-01-01', 1, 1), 1).sort((a, b) => a - b)).toEqual([1, 7]);
  });
  it('lordHouses: for a Mesha Lagna, Venus rules 2 and 7, plus the house it sits in', () => {
    expect(lordHouses('Venus', 1, [{ name: 'Venus', house: 10 }]).sort((a, b) => a - b)).toEqual([2, 7, 10]);
  });
});

describe('dashaTransitItems', () => {
  const timeline = [{ lord: 'Venus', start: '2020-01-01', end: '2040-01-01', antardashas: [{ lord: 'Venus', start: '2020-01-01', end: '2040-01-01' }] }];
  const planets = [{ name: 'Venus', house: 10 }, { name: 'Moon', house: 4 }];
  it('says the triggered area now, plainly, in English and Hindi', () => {
    const transits = [tp('2027-01-01', 1, 1), tp('2027-01-15', 1, 1)];
    const en = dashaTransitItems({ lagnaSignIndex: 1, moonSignIndex: 4, planets, dashaTimeline: timeline, transits, now: new Date('2027-01-02'), lang: 'en' });
    expect(en[0].id).toBe('now');
    expect(en[0].lead).toMatch(/marriage and partnerships/);
    const hi = dashaTransitItems({ lagnaSignIndex: 1, moonSignIndex: 4, planets, dashaTimeline: timeline, transits, now: new Date('2027-01-02'), lang: 'hi' });
    expect(hi[0].reason).toMatch(/सातवें भाव/);
    expect(hi.map(i => i.lead + i.reason).join(' ')).not.toMatch(/\dवें/);
  });
  it('flags Ashtama Shani plainly with what to do, never a named disease or death', () => {
    const items = dashaTransitItems({ lagnaSignIndex: 1, moonSignIndex: 4, planets, dashaTimeline: timeline, transits: [tp('2027-01-01', 3, 11)], now: new Date('2027-01-02') });
    const sat = items.find(i => i.id === 'saturn')!;
    expect(sat.tone).toBe('care');
    expect(sat.lead).toMatch(/Ashtama Shani/);
    expect(items.map(i => `${i.lead} ${i.reason} ${i.todo ?? ''}`).join(' ')).not.toMatch(/\b(death|die|dies|cancer|disease)\b/i);
  });
});

describe('transitSeries (engine)', () => {
  it('Saturn is in Meena and Jupiter changes sign within the next 13 months of Dec 2026', () => {
    const s = transitSeries(new Date('2026-12-26T00:00:00Z'));
    expect(s).toHaveLength(26);
    expect(s[0].saturn).toBe(12);
    expect(new Set(s.map(t => t.jupiter)).size).toBeGreaterThan(1);
  });
});
