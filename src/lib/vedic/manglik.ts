/**
 * Manglik (Mangal Dosha) — ONE shared assessment used by the /manglik page, the
 * Kundali chart response and the Kundali-match warning, so they can never disagree.
 *
 * Convention (founder decision, Oct 2026 — AstroSage style):
 *   • Mars is checked from the Lagna AND from the Moon (whole-sign houses).
 *   • Dosha houses are 1, 4, 7, 8 and 12. The 2nd house is NOT counted.
 *   • Level: both checks positive → "High"; one check positive → "Low"; none → "None".
 *     This reproduces the AstroSage Manglik column for all 10 people in the
 *     17 Oct 2026 audit (round2.txt) — see manglik.test.ts.
 *
 * Classical cancellations (the same list shown on /manglik) are evaluated and
 * reported separately. AstroSage's level does NOT drop for them (Sukriti, Mars
 * exalted in Capricorn, is still "High" there), so `level` is left as computed and
 * `cancelled` tells the match page whether to treat the dosha as neutralised.
 */

export const MANGLIK_HOUSES = [1, 4, 7, 8, 12] as const;
export const MANGLIK_CONVENTION =
  'Mars is checked from the Lagna (Ascendant) and from the Moon, in the 1st, 4th, 7th, 8th and 12th houses (the 2nd house is not counted). Positive from both = High; from one = Low.';

const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

export interface ManglikInput {
  lagnaSignIndex: number; // 0 = Aries
  moonSignIndex: number;
  marsSignIndex: number;
  jupiterSignIndex?: number;
  venusSignIndex?: number;
  /** Dec 2026: every planet's sign (0 = Aries) — used only for the display-only "other traditions" checks. */
  signs?: Partial<Record<'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn', number>>;
}
export interface ManglikCheck { from: 'Lagna' | 'Moon'; house: number; present: boolean }
export interface ManglikAssessment {
  /** Dosha present by the convention (before cancellations). */
  hasDosha: boolean;
  level: 'None' | 'Low' | 'High';
  fromLagna: ManglikCheck;
  fromMoon: ManglikCheck;
  /** Classical cancellations that apply to this chart (plain-language). */
  cancellations: string[];
  /** True when the dosha is present and at least one classical cancellation applies. */
  cancelled: boolean;
  marsSign: string;
  /** Dec 2026 (Prokerala-style): EVERY rule checked, applied or not, with the chart fact. Display only. */
  checks: ManglikRuleCheck[];
  /** Dec 2026 (Prokerala-style): extra cancellation rules other traditions use. Display only — never changes `cancelled`. */
  otherChecks: ManglikRuleCheck[];
}
export interface ManglikRuleCheck { rule: string; applies: boolean; detail: string }

const houseFrom = (fromSign: number, sign: number) => ((sign - fromSign + 12) % 12) + 1;

export function assessManglik(i: ManglikInput): ManglikAssessment {
  const hL = houseFrom(i.lagnaSignIndex, i.marsSignIndex);
  const hM = houseFrom(i.moonSignIndex, i.marsSignIndex);
  const fromLagna: ManglikCheck = { from: 'Lagna', house: hL, present: (MANGLIK_HOUSES as readonly number[]).includes(hL) };
  const fromMoon: ManglikCheck = { from: 'Moon', house: hM, present: (MANGLIK_HOUSES as readonly number[]).includes(hM) };
  const count = Number(fromLagna.present) + Number(fromMoon.present);
  const hasDosha = count > 0;
  const level = count === 2 ? 'High' : count === 1 ? 'Low' : 'None';

  const cancellations: string[] = [];
  const marsSign = SIGNS[i.marsSignIndex] ?? '';
  // Mars in its own sign (Aries, Scorpio) or exaltation (Capricorn).
  if (i.marsSignIndex === 0 || i.marsSignIndex === 7) cancellations.push(`Mars is in its own sign (${marsSign})`);
  if (i.marsSignIndex === 9) cancellations.push('Mars is exalted (Capricorn)');
  // Benefic aspect on Mars: Jupiter aspects the 5th, 7th and 9th signs from itself; Venus the 7th.
  if (typeof i.jupiterSignIndex === 'number') {
    const h = houseFrom(i.jupiterSignIndex, i.marsSignIndex);
    if (h === 5 || h === 7 || h === 9) cancellations.push('Jupiter aspects Mars');
  }
  if (typeof i.venusSignIndex === 'number' && houseFrom(i.venusSignIndex, i.marsSignIndex) === 7) {
    cancellations.push('Venus aspects Mars');
  }
  // Display-only checklist of every rule above (same logic — never changes the verdict).
  const ownSign = i.marsSignIndex === 0 || i.marsSignIndex === 7;
  const exalted = i.marsSignIndex === 9;
  const jH = typeof i.jupiterSignIndex === 'number' ? houseFrom(i.jupiterSignIndex, i.marsSignIndex) : null;
  const vH = typeof i.venusSignIndex === 'number' ? houseFrom(i.venusSignIndex, i.marsSignIndex) : null;
  const checks: ManglikRuleCheck[] = [
    { rule: 'Mars in its own sign (Aries or Scorpio)', applies: ownSign, detail: `Mars is in ${marsSign}${ownSign ? ' — its own sign' : ' — not its own sign'}` },
    { rule: 'Mars exalted (Capricorn)', applies: exalted, detail: `Mars is in ${marsSign}${exalted ? ' — exalted' : ' — not exalted'}` },
    { rule: 'Jupiter aspects Mars', applies: jH === 5 || jH === 7 || jH === 9,
      detail: jH == null ? 'Jupiter position not available' : `Jupiter is in ${SIGNS[i.jupiterSignIndex!]}; Mars is the ${ord(jH)} sign from it${jH === 5 || jH === 7 || jH === 9 ? ' — Jupiter’s 5th/7th/9th aspect falls on Mars' : ' — Jupiter aspects only the 5th, 7th and 9th'}` },
    { rule: 'Venus aspects Mars', applies: vH === 7,
      detail: vH == null ? 'Venus position not available' : `Venus is in ${SIGNS[i.venusSignIndex!]}; Mars is the ${ord(vH)} sign from it${vH === 7 ? ' — Venus’s 7th aspect falls on Mars' : ' — Venus aspects only the 7th'}` },
  ];
  const otherChecks = otherTraditionChecks(i);
  return { hasDosha, level, fromLagna, fromMoon, cancellations, cancelled: hasDosha && cancellations.length > 0, marsSign, checks, otherChecks };
}

const ord = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
/** One-line plain description of a single check, e.g. "From the Moon: Mars in the 4th house — Manglik". */
export function describeCheck(c: ManglikCheck): string {
  return `From the ${c.from === 'Lagna' ? 'Lagna (Ascendant)' : 'Moon'}: Mars in the ${ord(c.house)} house — ${c.present ? 'counts for Manglik' : 'does not count'}`;
}

/*
 * Dec 2026 — extra cancellation rules used by other traditions (e.g. Prokerala lists these). Shown
 * as "other traditions also consider", never folded into the verdict (which follows AstroSage).
 * Aspects: every planet aspects the 7th sign from itself; Mars also the 4th and 8th, Jupiter the
 * 5th and 9th, Saturn the 3rd and 10th.
 */
const SIGN_LORD_NAMES = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'] as const;
const SPECIAL_ASPECTS: Record<string, number[]> = { Mars: [4, 7, 8], Jupiter: [5, 7, 9], Saturn: [3, 7, 10] };
function aspectsSign(planet: string, fromSign: number, target: number): boolean {
  const h = ((target - fromSign + 12) % 12) + 1;
  return (SPECIAL_ASPECTS[planet] ?? [7]).includes(h);
}
function otherTraditionChecks(i: ManglikInput): ManglikRuleCheck[] {
  const s: Record<string, number | undefined> = { ...i.signs, Moon: i.signs?.Moon ?? i.moonSignIndex, Mars: i.signs?.Mars ?? i.marsSignIndex, Jupiter: i.signs?.Jupiter ?? i.jupiterSignIndex, Venus: i.signs?.Venus ?? i.venusSignIndex };
  const seventh = (i.lagnaSignIndex + 6) % 12;
  const out: ManglikRuleCheck[] = [];
  if (typeof s.Jupiter === 'number') {
    const ok = s.Jupiter === seventh || aspectsSign('Jupiter', s.Jupiter, seventh);
    out.push({ rule: 'Jupiter in or aspecting the 7th house', applies: ok,
      detail: `Jupiter is in ${SIGNS[s.Jupiter]}, the ${ord(houseFrom(i.lagnaSignIndex, s.Jupiter))} house; the 7th house is ${SIGNS[seventh]}${ok ? ' — Jupiter protects it' : ' — no Jupiter aspect on it'}` });
  }
  const lord = SIGN_LORD_NAMES[seventh];
  const ls = s[lord];
  if (typeof ls === 'number') {
    const ok = ls === seventh || aspectsSign(lord, ls, seventh);
    out.push({ rule: 'The 7th-house lord in or aspecting the 7th house', applies: ok,
      detail: `the 7th lord ${lord} is in ${SIGNS[ls]}${ok ? ` — it ${ls === seventh ? 'sits in' : 'aspects'} its own 7th house` : ' — it does not aspect the 7th house'}` });
  }
  const moonH = houseFrom(i.lagnaSignIndex, i.moonSignIndex);
  out.push({ rule: 'Moon in a Kendra (1st, 4th, 7th or 10th house)', applies: [1, 4, 7, 10].includes(moonH),
    detail: `the Moon is in the ${ord(moonH)} house` });
  const withMars = (['Jupiter', 'Moon'] as const).filter(p => s[p] === i.marsSignIndex);
  out.push({ rule: 'Mars together with Jupiter or the Moon', applies: withMars.length > 0,
    detail: withMars.length ? `Mars shares ${SIGNS[i.marsSignIndex]} with ${withMars.join(' and ')}` : `no Jupiter or Moon in ${SIGNS[i.marsSignIndex]} with Mars` });
  return out;
}
