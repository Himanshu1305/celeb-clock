/**
 * Batch 8 (bug 3): the birth-time edge type and its user-facing sentence. Kept free of
 * engine imports so pages can show the note without loading the ephemeris code.
 * Computed by src/lib/vedic/engine/birthTimeEdge.ts.
 */
import { signHi, nakHi } from './reportHi';
export type EdgePoint = 'Lagna' | 'MoonRashi' | 'MoonNakshatra';

export interface BirthTimeEdge {
  point: EdgePoint;
  /** Name now (e.g. "Simha (Leo)" or "Magha"). */
  current: string;
  /** Name it would become. */
  alternative: string;
  /** Signed whole minutes from the given birth time to the first minute where it changes
   *  (negative = an earlier birth time). */
  minutes: number;
  /** 5 = within ±5 minutes; 15 = within ±15 minutes (Lagna only). */
  window: 5 | 15;
}

const whichWay = (m: number) => `${Math.abs(m)} minute${Math.abs(m) === 1 ? '' : 's'} ${m < 0 ? 'earlier' : 'later'}`;

/** Calm, plain sentence for one edge (founder wording for the ±5-minute case). */
export function birthTimeEdgeNote(e: BirthTimeEdge): string {
  if (e.point === 'Lagna' && e.window === 15) {
    return `Your rising sign (Lagna) is fairly near the edge between ${e.current} and ${e.alternative} — a birth time about ${whichWay(e.minutes)} would make it ${e.alternative}. If your birth time is only approximate, check your birth certificate time.`;
  }
  const what = e.point === 'Lagna' ? 'Your rising sign (Lagna)'
    : e.point === 'MoonRashi' ? 'Your Moon sign (Rashi)' : 'Your birth star (Nakshatra)';
  return `${what} is close to the edge between ${e.current} and ${e.alternative} — if your birth time is off by a few minutes, it could be ${e.alternative}. Check your birth certificate time. (It changes at a birth time about ${whichWay(e.minutes)}.)`;
}

/** Dec 2026: the same note in Hindi (/hi/kundali/). Names are passed as given (e.g. "Simha (Leo)"). */
const nameHi = (point: string, x: string) => { const base = String(x).replace(/\s*\(.*\)\s*$/, ''); return (point === 'Lagna' || point === 'MoonRashi' ? signHi(base) : nakHi(base)) || x; };
export function birthTimeEdgeNoteHi(e0: BirthTimeEdge): string {
  const e = { ...e0, current: nameHi(e0.point, e0.current), alternative: nameHi(e0.point, e0.alternative) };
  const way = `${Math.abs(e.minutes)} मिनट ${e.minutes < 0 ? 'पहले' : 'बाद'}`;
  const what = e.point === 'Lagna' ? 'आपका लग्न' : e.point === 'MoonRashi' ? 'आपकी चंद्र राशि' : 'आपका जन्म नक्षत्र';
  if (e.point === 'Lagna' && e.window === 15) return `${what} ${e.current} और ${e.alternative} की सीमा के काफ़ी पास है — जन्म समय लगभग ${way} होता तो यह ${e.alternative} होता। अगर आपको जन्म का सही समय पक्का नहीं पता, तो जन्म प्रमाणपत्र का समय देख लें।`;
  return `${what} ${e.current} और ${e.alternative} की सीमा के पास है — जन्म समय कुछ मिनट अलग हो तो यह ${e.alternative} हो सकता है। जन्म प्रमाणपत्र का समय देख लें। (यह लगभग ${way} के जन्म समय पर बदलता है।)`;
}
