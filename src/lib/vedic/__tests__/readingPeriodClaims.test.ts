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
});
it('does not flag time spans or the running period (married-chart live false positive)', async () => {
  const chart = await calculateBirthChart({ year: 1981, month: 7, day: 9, hour: 4, minute: 30, latitude: 25.5941, longitude: 85.1376, timezoneOffset: 5.5 } as any);
  const f = extractReadingFacts(chart, new Date('2026-12-24T06:00:00Z'), { maritalStatus: 'married' });
  const txt = 'Over the next 18 months your Saturn sub-period closes on 1 January 2027. In the next few months the Saturn Antardasha winds down. Your next sub-period is the Mercury Antardasha. After that, the Ketu Antardasha follows.';
  const r = verifyReadingClaims({ rightNow: txt } as any, f);
  expect(r.wrong.filter(w => w.type === 'period-claim')).toEqual([]);
  const bad = verifyReadingClaims({ rightNow: 'Your next sub-period is the Venus Antardasha.' } as any, f);
  expect(bad.wrong.some(w => w.type === 'period-claim')).toBe(true);
});});
