/**
 * Dec 2026 — special yogas, Godhuli, Panchaka Rahita and Udaya Lagna for New Delhi, checked
 * against Drik Panchang (drikpanchang.com, geoname 1261481), fetched 25 Dec 2026:
 *  • every January 2027 day page (fixtures/drikJan2027Yogas.json)
 *  • the 2027 Amrit Siddhi / Guru Pushya / Dwipushkar / Tripushkar yearly lists (counts below)
 *  • Panchaka Rahita + Udaya Lagna on 25 Dec 2026.
 * Drik's Nakshatra ends ~1 min earlier than ours, so boundaries are compared within 2 minutes.
 */
import { describe, it, expect } from 'vitest';
import fx from './fixtures/drikJan2027Yogas.json';
import { computeDayPanchang } from '../panchangDay';

const DEL = (y: number, m: number, d: number) => computeDayPanchang(new Date(Date.UTC(y, m, d, 6)), 28.6139, 77.209, 5.5, 'Delhi');
const to24 = (s: string) => { const m = s.match(/(\d\d):(\d\d) (AM|PM)/)!; let h = +m[1] % 12; if (m[3] === 'PM') h += 12; return h * 60 + +m[2]; };
const mins = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3, 5);
const near = (a: number, b: number) => Math.min(Math.abs(a - b), 1440 - Math.abs(a - b)) <= 2;
const KEY: Record<string, string> = { 'Sarvartha Siddhi Yoga': 'sarvarthaSiddhi', 'Amrit Siddhi Yoga': 'amritSiddhi', 'Ravi Yoga': 'raviYoga' };

describe('Drik Panchang parity — January 2027, New Delhi', () => {
  for (const [date, v] of Object.entries(fx as Record<string, any>)) {
    it(date, () => {
      const p = DEL(2027, 0, +date.slice(0, 2));
      const g = v.godhuli.split(' to ').map(to24);
      expect(near(mins(p.godhuli!.start), g[0]) && near(mins(p.godhuli!.end), g[1])).toBe(true);
      for (const [label, key] of Object.entries(KEY)) {
        const drik: string[] = v[label] || [];
        const ours = (p.specialYogas || []).filter(y => y.name === key);
        // Every Drik window has a matching one of ours (start and end within 2 min; "Whole Day" = sunrise → next sunrise).
        for (const w of drik) {
          if (w === 'Whole Day') { expect(ours.length).toBeGreaterThan(0); continue; }
          const [a, b] = w.split(' to ').map(to24);
          expect(ours.some(o => near(mins(o.start), a) && near(mins(o.end), b))).toBe(true);
        }
        if (!drik.length) expect(ours.length).toBe(0);
      }
    });
  }
});

describe('Drik Panchang parity — 2027 yearly lists', () => {
  it('Amrit Siddhi 27, Guru Pushya 5, Dwipushkar 10, Tripushkar 19 windows', () => {
    const n: Record<string, number> = {};
    for (let d = 0; d < 365; d++) for (const y of DEL(2027, 0, 1 + d).specialYogas || []) n[y.name] = (n[y.name] || 0) + 1;
    // Our list is per Vedic day (sunrise → sunrise); Jan 1's pre-sunrise part belongs to 31 Dec 2026.
    expect([n.amritSiddhi, n.guruPushya, n.dwipushkar, n.tripushkar]).toEqual([27, 5, 10, 19]);
  }, 60000);
});

describe('Panchaka Rahita + Udaya Lagna — 25 Dec 2026', () => {
  it('matches Drik', () => {
    const p = DEL(2026, 11, 25);
    expect(p.udayaLagna!.map(l => l.name)).toEqual(['Dhanu', 'Makara', 'Kumbha', 'Meena', 'Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika']);
    const drikUL = ['06:35', '08:39', '10:22', '11:49', '13:14', '14:49', '16:45', '18:59', '21:20', '23:37', '01:53', '04:13'];
    p.udayaLagna!.forEach((l, i) => expect(near(mins(l.start), mins(drikUL[i]))).toBe(true));
    expect(p.panchakaRahita!.map(k => k.name)).toEqual(['good', 'raja', 'good', 'chora', 'raja', 'good', 'chora', 'good', 'roga', 'good', 'mrityu', 'agni', 'good', 'raja', 'good']);
  });
});
