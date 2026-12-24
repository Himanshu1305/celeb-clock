import { describe, it, expect } from 'vitest';
import { calculateBirthChart } from '../calculateBirthChart';
import { extractReadingFacts } from '../readingPrompts';
import { verifyReadingClaims } from '../readingSpecificity';
describe('period-claim (Dec 2026 live bug: "Sun Antardasha" as next)', () => { it('catches wrong next antar', async () => {
  const chart = await calculateBirthChart({ year: 1995, month: 8, day: 15, hour: 10, minute: 30, latitude: 28.6139, longitude: 77.209, timezoneOffset: 5.5 } as any);
  const f = extractReadingFacts(chart, new Date('2026-12-24T06:00:00Z'));
  const bad = verifyReadingClaims({ rightNow: 'On the horizon, your next major chapter begins when the Sun Antardasha opens.' } as any, f);
  const good = verifyReadingClaims({ rightNow: 'Your next sub-period is the Ketu Antardasha, 3 December 2027 to 1 February 2029. Your next main period is the Sun Mahadasha.' } as any, f);
  expect(bad.wrong.some(w => w.type === 'period-claim')).toBe(true);
  expect(good.wrong.length).toBe(0);
});});
