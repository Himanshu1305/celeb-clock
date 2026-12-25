/**
 * Dec 2026 — Drik-Panchang parity extras for the daily Panchang:
 *  • Udaya Lagna (the rising sign through the day)
 *  • Panchaka Rahita Muhurta
 *  • Special yogas: Sarvartha Siddhi, Amrit Siddhi, Guru Pushya, Ravi Pushya, Dwipushkar,
 *    Tripushkar, Ravi Yoga
 *  • Godhuli Muhurta
 * All times are real instants; the Vedic day runs sunrise → next sunrise. Rules as used by
 * Drik Panchang and checked against its New Delhi pages for January 2027 and 2027 yoga lists
 * (src/lib/vedic/__tests__/panchangExtrasDrik.test.ts).
 */
import * as Astronomy from 'astronomy-engine';
import { calculateLagna, getSiderealLongitude } from './engine/vedicEngine';
import type { SpecialYogaKey, PanchakaKind } from './panchangExtrasInfo';
export type { SpecialYogaKey, PanchakaKind } from './panchangExtrasInfo';

export interface Span { start: Date; end: Date }
export interface LagnaSpan extends Span { sign: number }
export interface PanchakaSpan extends Span { kind: PanchakaKind }
export interface SpecialYogaSpan extends Span { key: SpecialYogaKey }

const MIN = 60_000;

/** Sidereal (Lahiri) Lagna sign 0..11 at an instant. */
export function lagnaSignAt(t: Date, lat: number, lon: number): number {
  return Math.floor(calculateLagna(t, lat, lon).ascSidereal / 30) % 12;
}

/** Rising-sign spans covering [from, to]: the first starts at or before `from`, the last ends at or after `to`. */
export function lagnaSpans(from: Date, to: Date, lat: number, lon: number): LagnaSpan[] {
  const step = 4 * MIN;
  const bisect = (a: number, b: number, cur: number) => {
    let lo = a, hi = b;
    for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (lagnaSignAt(new Date(mid), lat, lon) === cur) lo = mid; else hi = mid; }
    return hi;
  };
  // Walk back to the start of the sign rising at `from`.
  let cur = lagnaSignAt(from, lat, lon);
  let t = from.getTime();
  while (lagnaSignAt(new Date(t - step), lat, lon) === cur && from.getTime() - t < 6 * 3600 * 1000) t -= step;
  let start = bisect(t - step, t, lagnaSignAt(new Date(t - step), lat, lon));
  const out: LagnaSpan[] = [];
  t = start;
  while (start < to.getTime() && out.length < 16) {
    cur = lagnaSignAt(new Date(start + MIN), lat, lon);
    let u = start + MIN;
    while (lagnaSignAt(new Date(u + step), lat, lon) === cur && u - start < 6 * 3600 * 1000) u += step;
    const end = bisect(u, u + step, cur);
    out.push({ sign: cur, start: new Date(start), end: new Date(end) });
    start = end;
  }
  return out;
}

/**
 * Panchaka Rahita Muhurta: (Tithi 1..30 + weekday 1..7 (Sun = 1) + Nakshatra 1..27 + Lagna 1..12) mod 9 →
 * 1 Mrityu, 2 Agni, 4 Raja, 6 Chora, 8 Roga; anything else is a good muhurta. A new segment starts
 * whenever the Lagna, Tithi or Nakshatra changes. Weekday is the Vedic weekday (sunrise to sunrise).
 */
export function panchakaRahita(
  rise: Date, nextRise: Date, weekday: number,
  tithis: Array<{ idx: number; end: Date }>, naks: Array<{ idx: number; end: Date }>, lagnas: LagnaSpan[],
): PanchakaSpan[] {
  const cuts = new Set<number>([rise.getTime(), nextRise.getTime()]);
  for (const a of [...tithis, ...naks]) if (a.end > rise && a.end < nextRise) cuts.add(a.end.getTime());
  for (const l of lagnas) if (l.start > rise && l.start < nextRise) cuts.add(l.start.getTime());
  const pts = [...cuts].sort((a, b) => a - b);
  const at = <T extends { end: Date }>(arr: T[], t: number) => arr.find(a => a.end.getTime() > t) ?? arr[arr.length - 1];
  const KIND: Record<number, PanchakaKind> = { 1: 'mrityu', 2: 'agni', 4: 'raja', 6: 'chora', 8: 'roga' };
  const out: PanchakaSpan[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const mid = (pts[i] + pts[i + 1]) / 2;
    const ti = at(tithis, mid).idx + 1, nk = at(naks, mid).idx + 1;
    const lg = (lagnas.find(l => l.start.getTime() <= mid && l.end.getTime() > mid)?.sign ?? 0) + 1;
    const kind = KIND[(ti + (weekday + 1) + nk + lg) % 9] ?? 'good';
    const last = out[out.length - 1];
    if (last && last.kind === kind && kind !== 'good') last.end = new Date(pts[i + 1]);
    else out.push({ kind, start: new Date(pts[i]), end: new Date(pts[i + 1]) });
  }
  return out;
}

// Nakshatra indexes 0..26 (Ashwini = 0).
const N = { Ashwini: 0, Bharani: 1, Krittika: 2, Rohini: 3, Mrigashira: 4, Ardra: 5, Punarvasu: 6, Pushya: 7, Ashlesha: 8, Magha: 9, PurvaPhalguni: 10, UttaraPhalguni: 11, Hasta: 12, Chitra: 13, Swati: 14, Vishakha: 15, Anuradha: 16, Jyeshtha: 17, Mula: 18, PurvaAshadha: 19, UttaraAshadha: 20, Shravana: 21, Dhanishta: 22, Shatabhisha: 23, PurvaBhadrapada: 24, UttaraBhadrapada: 25, Revati: 26 };
/** Sarvartha Siddhi Yoga — weekday (Sun..Sat) + Nakshatra. */
const SARVARTHA: number[][] = [
  [N.Ashwini, N.Pushya, N.UttaraPhalguni, N.Hasta, N.Mula, N.UttaraAshadha, N.UttaraBhadrapada],
  [N.Rohini, N.Mrigashira, N.Pushya, N.Anuradha, N.Shravana],
  [N.Ashwini, N.Krittika, N.Ashlesha, N.UttaraBhadrapada],
  [N.Krittika, N.Rohini, N.Mrigashira, N.Hasta, N.Anuradha],
  [N.Ashwini, N.Punarvasu, N.Pushya, N.Anuradha, N.Revati],
  [N.Ashwini, N.Punarvasu, N.Anuradha, N.Shravana, N.Revati],
  [N.Rohini, N.Swati, N.Shravana],
];
/** Amrit Siddhi Yoga — one Nakshatra per weekday. */
const AMRIT = [N.Hasta, N.Mrigashira, N.Ashwini, N.Anuradha, N.Pushya, N.Revati, N.Rohini];
/** Dwipushkar / Tripushkar: Sunday, Tuesday or Saturday + a Bhadra Tithi (2, 7, 12) + the Nakshatra group. */
const PUSHKAR_DAYS = [0, 2, 6];
const BHADRA_TITHI = [1, 6, 11]; // 0-based within the paksha (Dwitiya, Saptami, Dwadashi)
const DWIPADA = [N.Mrigashira, N.Chitra, N.Dhanishta];
const TRIPADA = [N.Krittika, N.Punarvasu, N.UttaraPhalguni, N.Vishakha, N.UttaraAshadha, N.PurvaBhadrapada];
/** Ravi Yoga: the Moon's Nakshatra counted from the Sun's (Sun's own = 1) is 4, 6, 9, 10, 13 or 20. */
const RAVI_COUNTS = [4, 6, 9, 10, 13, 20];

/** Special yogas in one Vedic day (sunrise → next sunrise). */
export function specialYogas(
  rise: Date, nextRise: Date, weekday: number,
  tithis: Array<{ idx: number; end: Date }>, naks: Array<{ idx: number; end: Date }>,
): SpecialYogaSpan[] {
  const out: SpecialYogaSpan[] = [];
  const add = (key: SpecialYogaKey, start: number, end: number) => {
    if (end - start < MIN) return;
    const last = out.filter(o => o.key === key).pop();
    if (last && Math.abs(last.end.getTime() - start) < MIN) { last.end = new Date(end); return; }
    out.push({ key, start: new Date(start), end: new Date(end) });
  };
  const r0 = rise.getTime(), r1 = nextRise.getTime();
  let ns = r0;
  for (const n of naks) {
    const ne = Math.min(n.end.getTime(), r1);
    if (ne > ns) {
      if (SARVARTHA[weekday].includes(n.idx)) add('sarvarthaSiddhi', ns, ne);
      if (AMRIT[weekday] === n.idx) add('amritSiddhi', ns, ne);
      if (weekday === 4 && n.idx === N.Pushya) add('guruPushya', ns, ne);
      if (weekday === 0 && n.idx === N.Pushya) add('raviPushya', ns, ne);
      // Ravi Yoga — split at a Sun-Nakshatra change inside this span (Drik does the same: 11 Jan 2027
      // shows 07:15–14:43 and 17:53 onward, the Sun changing Nakshatra at 14:43).
      const sunNak = (t: number) => Math.floor(getSiderealLongitude('Sun', new Date(t), 'drik') / (360 / 27)) % 27;
      const sa = sunNak(ns), sb = sunNak(ne - 1000);
      const raviOk = (sn: number) => RAVI_COUNTS.includes(((n.idx - sn + 27) % 27) + 1);
      if (sa === sb) { if (raviOk(sa)) add('raviYoga', ns, ne); }
      else {
        let lo = ns, hi = ne;
        for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (sunNak(m) === sa) lo = m; else hi = m; }
        if (raviOk(sa)) add('raviYoga', ns, hi);
        if (raviOk(sb)) add('raviYoga', hi, ne);
      }
      // Dwipushkar / Tripushkar need weekday + Bhadra Tithi + Nakshatra together.
      if (PUSHKAR_DAYS.includes(weekday)) {
        let ts = r0;
        for (const t of tithis) {
          const te = Math.min(t.end.getTime(), r1);
          const a = Math.max(ts, ns), b = Math.min(te, ne);
          if (b > a && BHADRA_TITHI.includes(t.idx % 15)) {
            if (DWIPADA.includes(n.idx)) add('dwipushkar', a, b);
            if (TRIPADA.includes(n.idx)) add('tripushkar', a, b);
          }
          ts = te;
          if (ts >= r1) break;
        }
      }
    }
    ns = ne;
    if (ns >= r1) break;
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/**
 * Godhuli Muhurta ("cow-dust time"): starts as the Sun's lower edge touches the horizon (centre at −0.3°,
 * a couple of minutes before sunset) and lasts half a night-muhurta (night ÷ 30). Matches Drik Panchang
 * to the minute on its January 2027 New Delhi pages.
 */
export function godhuli(set: Date, nextRise: Date, lat: number, lon: number): Span {
  const obs = new Astronomy.Observer(lat, lon, 0);
  let start = set;
  try {
    const r = Astronomy.SearchAltitude(Astronomy.Body.Sun, obs, -1, new Date(set.getTime() - 30 * MIN), 1, -0.3);
    if (r && Math.abs(r.date.getTime() - set.getTime()) < 30 * MIN) start = r.date;
  } catch { /* keep sunset */ }
  const halfMuh = (nextRise.getTime() - set.getTime()) / 30;
  return { start, end: new Date(start.getTime() + halfMuh) };
}

