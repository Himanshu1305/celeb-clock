/**
 * Dec 2026 — slow-planet transit series for the Kundli's "Dasha + transit" timing.
 * Sidereal signs (Drik/Lahiri convention, as Panchang and Gochar) of Jupiter, Saturn and
 * Rahu on the 1st and 15th of each month for the next 13 months. Birth-independent and
 * cheap, so /api/kundali adds it to every response (cache hits included).
 */
import { getSiderealLongitude } from './vedicEngine';

export interface TransitPoint { date: string; jupiter: number; saturn: number; rahu: number } // signs 1–12

export function transitSeries(now: Date = new Date(), months = 13): TransitPoint[] {
  const out: TransitPoint[] = [];
  const y0 = now.getUTCFullYear(), m0 = now.getUTCMonth();
  for (let i = 0; i < months; i++) {
    for (const day of [1, 15]) {
      const d = new Date(Date.UTC(y0, m0 + i, day, 6));
      const sign = (p: string) => Math.floor(getSiderealLongitude(p, d, 'drik') / 30) + 1;
      out.push({ date: d.toISOString().slice(0, 10), jupiter: sign('Jupiter'), saturn: sign('Saturn'), rahu: sign('Rahu') });
    }
  }
  return out;
}
