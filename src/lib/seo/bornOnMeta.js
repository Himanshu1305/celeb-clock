// @ts-check
/**
 * Meta description for the global /born-on/:month-day pages.
 * Plain ES module so BornOnDay.tsx AND scripts/prerender.mjs share one copy (the served
 * HTML's description must match the live page). GSC (Nov–Dec 2026) shows these pages
 * collecting "<date> zodiac", "<date> star sign" and "<date> birth sign" searches, so the
 * snippet opens with the direct answer: the sign and its date range.
 * Limit checked by src/lib/seo/__tests__/bornOnMeta.test.ts: ≤ 155 characters.
 */

/** Western (tropical) sign date ranges — same cut-offs as getZodiacSign. */
export const SIGN_RANGES = {
  Aries: 'Mar 21–Apr 19',
  Taurus: 'Apr 20–May 20',
  Gemini: 'May 21–Jun 20',
  Cancer: 'Jun 21–Jul 22',
  Leo: 'Jul 23–Aug 22',
  Virgo: 'Aug 23–Sep 22',
  Libra: 'Sep 23–Oct 22',
  Scorpio: 'Oct 23–Nov 21',
  Sagittarius: 'Nov 22–Dec 21',
  Capricorn: 'Dec 22–Jan 19',
  Aquarius: 'Jan 20–Feb 18',
  Pisces: 'Feb 19–Mar 20',
};

export const BORN_ON_META_MAX = 155;

/** "A", "A and B", "A, B and C" */
function joinNames(names) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * @param {string} monthName e.g. "May"
 * @param {number|string} day
 * @param {string} sign e.g. "Gemini"
 * @param {string[]} [names] top celebrities, most recognised first (up to 3 are used)
 * @param {string} [extra] optional trailing sentence, kept only if it still fits
 * @returns {string}
 */
export function bornOnDescription(monthName, day, sign, names = [], extra = '') {
  const d = Number(day);
  const range = SIGN_RANGES[sign];
  const lead = `${monthName} ${d} zodiac sign: ${sign}${range ? ` (${range})` : ''}.`;
  const clean = (names || []).filter(Boolean).slice(0, 3);
  const candidates = [];
  for (let n = clean.length; n >= 1; n--) {
    candidates.push(`${lead} Famous people born on ${monthName} ${d} include ${joinNames(clean.slice(0, n))}, plus birthstone and birthday facts.`);
    candidates.push(`${lead} Famous people born on ${monthName} ${d} include ${joinNames(clean.slice(0, n))}.`);
  }
  candidates.push(`${lead} Famous people born on ${monthName} ${d}, birthstone, Sun degree and day-of-year facts.`);
  const base = candidates.find(c => c.length <= BORN_ON_META_MAX) || candidates[candidates.length - 1];
  const withExtra = extra ? `${base} ${extra.trim()}` : base;
  return withExtra.length <= BORN_ON_META_MAX ? withExtra : base;
}
