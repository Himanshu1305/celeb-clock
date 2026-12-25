/**
 * Complete numerology chart (Pythagorean / Western method) — /numerology-chart.
 * One page with every number the market leaders spread over separate calculators
 * (Prokerala: life path, destiny, balance, pinnacle, challenge, life cycles, karmic
 * lessons, personal year — 8 pages). Verified on 25 Dec 2026 against Prokerala for the
 * test name "Rahul Sharma", 15 Aug 1995 (see __tests__/numerologyChart.test.ts):
 *   Life Path 2 · Destiny 3 · Balance 1 · Pinnacles 5/3/8/5 at ages 0–34, 35–43, 44–52,
 *   53+ · Challenges 2/0/2/2 · Personal Year 2026 = 6.
 *
 * Conventions (the ones most public calculators use, stated on the page):
 *  - Letters: Pythagorean A=1 … I=9, J=1 …; Y counts as a consonant.
 *  - Life Path, Expression, Soul Urge, Personality, Birthday and Maturity keep 11/22/33.
 *  - Pinnacles keep 11/22; challenges are differences of single digits (0–8).
 *  - Pinnacle and cycle ages: the first ends at 36 − (Life Path reduced to 1–9); each
 *    middle pinnacle lasts 9 years; the second cycle lasts 27 years.
 *  - Life cycles follow month → day → year (Prokerala lists day first; noted on the page).
 */
import { pythagoreanLetterValue } from './numerologyExtra';
import { lifePathWorking } from './lifePath';
import { computePersonalYear } from './personalYear';

const digitSum = (n: number) => String(Math.abs(n)).split('').reduce((s, d) => s + Number(d), 0);
/** Reduce to 1–9. */
export const reduce = (n: number): number => { let x = Math.abs(n); while (x > 9) x = digitSum(x); return x; };
/** Reduce to 1–9, but stop at 11, 22 or 33. */
export const reduceMaster = (n: number): number => { let x = Math.abs(n); while (x > 9 && x !== 11 && x !== 22 && x !== 33) x = digitSum(x); return x; };
/** Reduce to 1–9, stopping at 11 or 22 (pinnacles). */
const reducePinnacle = (n: number): number => { let x = Math.abs(n); while (x > 9 && x !== 11 && x !== 22) x = digitSum(x); return x; };

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
const letters = (name: string) => name.toLowerCase().replace(/[^a-z]/g, '').split('');
const sum = (chars: string[]) => chars.reduce((s, c) => s + pythagoreanLetterValue(c), 0);

export interface CoreNumber { key: CoreKey; number: number; total: number }
export type CoreKey = 'lifePath' | 'expression' | 'soulUrge' | 'personality' | 'birthday' | 'maturity' | 'balance';
export interface Period { number: number; from: number; to: number | null }
export interface NumerologyChart {
  core: CoreNumber[];
  /** Numbers 1–9 that no letter of the name carries. */
  karmicLessons: number[];
  /** The value(s) that appear most often in the name (Hidden Passion). */
  hiddenPassion: number[];
  /** How many letters carry each value 1–9. */
  letterCounts: number[];
  pinnacles: Period[];
  challenges: Period[];
  cycles: Period[];
  personal: { year: number; personalYear: number; personalMonth: number; personalDay: number; on: string };
}

/**
 * The full chart. `today` (YYYY-MM-DD) is the date the personal year/month/day are for —
 * computed in the browser, never at build time.
 */
export function numerologyChart(name: string, day: number, month: number, year: number, today: string): NumerologyChart | null {
  const ls = letters(name);
  if (ls.length === 0) return null;
  const lp = lifePathWorking(day, month, year).number;
  const lpSingle = reduce(lp);

  const exprTotal = sum(ls);
  const vowels = ls.filter(c => VOWELS.has(c)), cons = ls.filter(c => !VOWELS.has(c));
  const initials = name.split(/\s+/).map(p => p.toLowerCase().replace(/[^a-z]/g, '')).filter(Boolean).map(p => p[0]);
  const expression = reduceMaster(exprTotal);
  const core: CoreNumber[] = [
    { key: 'lifePath', number: lp, total: lp },
    { key: 'expression', number: expression, total: exprTotal },
    { key: 'soulUrge', number: reduceMaster(sum(vowels)), total: sum(vowels) },
    { key: 'personality', number: reduceMaster(sum(cons)), total: sum(cons) },
    { key: 'birthday', number: reduceMaster(day), total: day },
    { key: 'maturity', number: reduceMaster(lp + expression), total: lp + expression },
    { key: 'balance', number: reduce(sum(initials)), total: sum(initials) },
  ];

  const letterCounts = Array.from({ length: 10 }, () => 0);
  for (const c of ls) letterCounts[pythagoreanLetterValue(c)]++;
  const karmicLessons = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => letterCounts[n] === 0);
  const maxCount = Math.max(...letterCounts.slice(1));
  const hiddenPassion = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => letterCounts[n] === maxCount);

  const m = reduce(month), d = reduce(day), y = reduce(year);
  const end1 = 36 - lpSingle;
  const p1 = reducePinnacle(m + d), p2 = reducePinnacle(d + y), p3 = reducePinnacle(p1 + p2), p4 = reducePinnacle(m + y);
  const pinnacles: Period[] = [
    { number: p1, from: 0, to: end1 },
    { number: p2, from: end1 + 1, to: end1 + 9 },
    { number: p3, from: end1 + 10, to: end1 + 18 },
    { number: p4, from: end1 + 19, to: null },
  ];
  const c1 = Math.abs(m - d), c2 = Math.abs(d - y), c3 = Math.abs(c1 - c2), c4 = Math.abs(m - y);
  const challenges: Period[] = [c1, c2, c3, c4].map((n, i) => ({ number: n, from: pinnacles[i].from, to: pinnacles[i].to }));
  const cycles: Period[] = [
    { number: reduceMaster(month), from: 0, to: end1 },
    { number: reduceMaster(day), from: end1 + 1, to: end1 + 27 },
    { number: reduceMaster(digitSum(year)), from: end1 + 28, to: null },
  ];

  const [ty, tm, td] = today.split('-').map(Number);
  const py = computePersonalYear(month, day, ty).number;
  const pm = reduce(py + tm);
  const pd = reduce(pm + td);
  return { core, karmicLessons, hiddenPassion, letterCounts, pinnacles, challenges, cycles, personal: { year: ty, personalYear: py, personalMonth: pm, personalDay: pd, on: today } };
}

/** Which pinnacle/challenge/cycle a person of `age` is in. */
export function periodAt(periods: Period[], age: number): number {
  const i = periods.findIndex(p => age >= p.from && (p.to === null || age <= p.to));
  return i < 0 ? periods.length - 1 : i;
}
