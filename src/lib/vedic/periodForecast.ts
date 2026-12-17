/**
 * Period-structured predictions — Growth P2 (P2-1, improvements GP2-PERIOD-PREDICT).
 *
 * Re-presents the already-computed Vimshottari Dasha timeline as explicit
 * YEARLY, QUARTERLY and MONTHLY forecasts. Each period names the governing
 * Dasha chain (Maha→Antar→Pratyantar), grades its support strong/moderate/mild
 * from the governing lord's house-rulership and natural nature, and says which
 * life area it most activates (Rule 7: clear, graded, reasoned, attributed).
 *
 * Client-safe and date-dependent (computed against `now`, Rule 13). Introduces
 * NO new astronomy — it reuses whatsAhead's activeChainAt + SIGN_LORDS. Strict
 * guardrails: never a specific date for marriage/illness/death, never fear; a
 * "mild" grade means a gentler/consolidating period, never a bad one.
 */
import { planetDignity } from './planetTableExtras';
import { SIGN_LORDS, activeChainAt, type MahaPeriod } from './whatsAhead';
import { AREA_HI, CAUTION_BY_HOUSE_HI, PERIOD_REMEDY_HI, SIGN_HI, houseIn, monYearHi, planetHi, type ReportLang } from './reportHi';

export type { MahaPeriod };

const NATURAL_BENEFIC = new Set(['Jupiter', 'Venus', 'Mercury', 'Moon']);

/** Dec 2026 (founder decision: say hard periods plainly): 'testing' = the period is ruled
 *  mainly by 6th/8th/12th-house matters. Named as such, with what to watch and what to do. */
export type ForecastGrade = 'strong' | 'moderate' | 'mild' | 'testing';

export interface ForecastPeriod {
  label: string;
  start: string; end: string;
  maha: string | null;
  antar: string | null;
  pratyantar: string | null;
  grade: ForecastGrade;
  area: string;         // life area most activated (English; used for logic)
  /** Dec 2026: the same area in the report language (Hindi when lang = 'hi'). */
  areaLocal?: string;
  lead: string;         // the clear answer
  reason: string;       // the reason from the chart
}

export interface PeriodForecast {
  yearly: ForecastPeriod[];
  quarterly: ForecastPeriod[];
  monthly: ForecastPeriod[];
  note: string;
}

/** Houses (1-based) a planet rules, given the lagna sign index (0-based). */
function housesRuled(planet: string, lagnaSignIndex: number): number[] {
  const out: number[] = [];
  for (let h = 1; h <= 12; h++) {
    const signIdx = (((lagnaSignIndex + (h - 1)) % 12) + 12) % 12;
    if (SIGN_LORDS[signIdx] === planet) out.push(h);
  }
  return out;
}

const AREA_BY_HOUSE: Record<number, string> = {
  1: 'self & vitality', 2: 'wealth & family', 3: 'effort & communication', 4: 'home & comfort',
  5: 'creativity, children & learning', 6: 'work, service & health matters', 7: 'partnership',
  8: 'change & shared resources', 9: 'fortune, travel & higher learning', 10: 'career & standing',
  11: 'gains & networks', 12: 'retreat, expenses & foreign lands',
};

/** Where Rahu/Ketu sit (0-based sign, 1-based house) — the nodes own no sign, so they act through these. */
export interface NodePlacement { signIndex: number; house: number }
export type NodePlacements = Partial<Record<'Rahu' | 'Ketu', NodePlacement>> & {
  /** Dec 2026: where each period lord SITS (house) and its dignity. A lord placed in the
   *  6th/8th/12th or debilitated delivers its houses with more strain; exalted/own eases it. */
  _lords?: Record<string, { house: number; dignity?: string | null }>;
};

/** Build `_lords` from chart planets (house + degree-aware dignity). */
export function lordPlacements(planets: Array<{ name: string; house: number; longitude?: number }>): NonNullable<NodePlacements['_lords']> {
  const out: NonNullable<NodePlacements['_lords']> = {};
  for (const p of planets) out[p.name] = { house: p.house, dignity: typeof p.longitude === 'number' ? planetDignity(p.name, p.longitude) : null };
  return out;
}

const SIGN_NAMES = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];

interface LordReading { grade: ForecastGrade; score: number; area: string; areaHi: string; houses: number[]; why: string; whyHi: string }

function scoreHouses(houses: number[], benefic: boolean): number {
  let score = 0;
  for (const h of houses) {
    if (h === 1 || h === 5 || h === 9) score += 2;         // trikona
    else if (h === 4 || h === 7 || h === 10) score += 1.5; // kendra
    else if (h === 2 || h === 11) score += 1;              // wealth/gains
    else if (h === 6 || h === 8 || h === 12) score -= 1;   // dusthana
  }
  score += benefic ? 0.5 : -0.25;
  return score;
}
const gradeOf = (score: number): ForecastGrade => (score >= 2.5 ? 'strong' : score >= 0.5 ? 'moderate' : score > -0.5 ? 'mild' : 'testing');

function gradeLord(lord: string | null, lagnaSignIndex: number, nodes: NodePlacements = {}): LordReading {
  if (!lord) return { grade: 'mild', score: 0, area: 'a quiet, transitional', areaHi: 'शांत, बदलाव वाले', houses: [], why: '', whyHi: '' };
  if (lord === 'Rahu' || lord === 'Ketu') {
    // Audit K5: the nodes rule no sign, so "houses ruled" was empty and the text read
    // "rules matters of general". Classically a node gives the results of the house it
    // occupies and of its dispositor (the lord of the sign it sits in).
    const at = nodes[lord];
    if (!at) {
      return { grade: 'mild', score: 0, area: 'the matters of the house it occupies', areaHi: 'जिस भाव में बैठा है उसके मामलों', houses: [],
        why: ` — ${lord} owns no sign of its own, so it acts through the house it occupies and the lord of that sign`,
        whyHi: `${planetHi(lord)} की अपनी कोई राशि नहीं है, इसलिए वह जिस भाव में बैठा है और उस राशि के स्वामी के ज़रिए फल देता है।` };
    }
    const dispositor = SIGN_LORDS[((at.signIndex % 12) + 12) % 12];
    const houses = [at.house, ...housesRuled(dispositor, lagnaSignIndex)];
    const area = AREA_BY_HOUSE[at.house];
    const score = scoreHouses(houses, false);
    return { grade: gradeOf(score), score, area, areaHi: AREA_HI[at.house], houses,
      why: ` — the governing period lord ${lord} sits in your ${ORD[at.house]} house (${area}) in ${SIGN_NAMES[at.signIndex]}, so it acts through those matters and through ${dispositor}, the lord of that sign`,
      whyHi: `दशा स्वामी ${planetHi(lord)} आपके ${houseIn(at.house)} (${AREA_HI[at.house]}) में ${SIGN_HI[at.signIndex]} राशि में बैठा है, इसलिए वह इन्हीं मामलों और उस राशि के स्वामी ${planetHi(dispositor)} के ज़रिए फल देता है।` };
  }
  const houses = housesRuled(lord, lagnaSignIndex);
  let score = scoreHouses(houses, NATURAL_BENEFIC.has(lord));
  const at = nodes._lords?.[lord];
  if (at) {
    if (at.house === 6 || at.house === 8 || at.house === 12) { score -= 1; houses.push(at.house); }
    if (at.dignity === 'debilitated') score -= 1;
    else if (at.dignity === 'exalted' || at.dignity === 'own' || at.dignity === 'moolatrikona') score += 0.5;
  }
  const grade = gradeOf(score);
  // Primary area = the most auspicious house the lord rules (else its first house).
  const priority = [10, 9, 5, 1, 7, 4, 11, 2, 3, 6, 8, 12];
  const primary = priority.find(h => houses.includes(h)) ?? houses[0];
  const area = primary ? AREA_BY_HOUSE[primary] : 'general';
  const areaHi = primary ? AREA_HI[primary] : 'सामान्य';
  return { grade, score, area, areaHi, houses, why: ` — the governing period lord ${lord} rules matters of ${area} in your chart`,
    whyHi: `दशा स्वामी ${planetHi(lord)} आपकी कुंडली में ${areaHi} के मामलों का स्वामी है।` };
}

const DAY = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fmt(ms: number): string { const d = new Date(ms); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }

function gradePhrase(g: ForecastGrade): string {
  return g === 'strong' ? 'a strongly supportive' : g === 'moderate' ? 'a moderately supportive' : g === 'testing' ? 'a testing' : 'a slower, consolidating';
}

/** What a testing period classically presses on, by the dusthana its lord rules or occupies. Plain, practical, no fear words. */
const CAUTION_BY_HOUSE: Record<number, string> = {
  6: 'Health routines, debts and disputes need attention — avoid new loans and quarrels, and don’t skip check-ups.',
  8: 'Sudden changes and joint money need care; it is a period to take your health and your family’s seriously, and difficult or sad news in the family is possible — stay in close touch with elders.',
  12: 'Expenses can run ahead of income and rest suffers — keep a buffer, avoid big outlays, and protect your sleep.',
};
/** Optional traditional remedy for a period lord (free first; the puja is optional). */
const PERIOD_REMEDY: Record<string, string> = {
  Sun: 'Surya arghya at sunrise and Aditya Hridayam; Surya graha shanti if you wish',
  Moon: 'Om Namah Shivaya, Shiva abhishek on Mondays; Chandra graha shanti if you wish',
  Mars: 'Hanuman Chalisa on Tuesdays; Mangal graha shanti if you wish',
  Mercury: 'Ganesha puja on Wednesdays; Budh graha shanti if you wish',
  Jupiter: 'Guru mantra on Thursdays and respect for teachers; Guru graha shanti if you wish',
  Venus: 'Lakshmi puja on Fridays; Shukra graha shanti if you wish',
  Saturn: 'Hanuman Chalisa and Shani Tailabhishekam on Saturdays; Shani graha shanti if you wish',
  Rahu: 'Durga Saptashati or Durga puja; Rahu graha shanti if you wish',
  Ketu: 'Ganesha puja; Ketu graha shanti if you wish',
};

interface Segment { antar: string | null; pratyantar: string | null; maha: string | null; from: number; to: number }

/** The Dasha chain across [startMs, endMs), sampled every few days and merged into runs. */
function chainSegments(timeline: MahaPeriod[], startMs: number, endMs: number): Segment[] {
  const step = Math.max(DAY, Math.floor((endMs - startMs) / 120));
  const out: Segment[] = [];
  for (let t = startMs; t < endMs; t += step) {
    const c = activeChainAt(timeline, t);
    const last = out[out.length - 1];
    if (last && last.antar === c.antar && last.pratyantar === c.pratyantar && last.maha === c.maha) last.to = Math.min(t + step, endMs);
    else out.push({ maha: c.maha, antar: c.antar, pratyantar: c.pratyantar, from: t, to: Math.min(t + step, endMs) });
  }
  return out;
}

const dur = (x: { from: number; to: number }) => x.to - x.from;

/**
 * Grade a period from EVERY sub-period running through it, not just the one at its
 * midpoint (audit Dec 2026: a 32-month Antardasha made three years read identically).
 * Score = time-weighted mix of the Antardasha lord (65%) and the Pratyantar lord (35%);
 * the lead names the main theme, and either the shift to a new Antardasha inside the
 * period or the Pratyantar stretch that brings a different area forward.
 */
const GRADE_PHRASE_HI: Record<ForecastGrade, string> = { strong: 'प्रबल रूप से सहायक', moderate: 'मध्यम रूप से सहायक', testing: 'कठिन', mild: 'धीमा, स्थिर करने वाला' };

function build(timeline: MahaPeriod[], lagnaSignIndex: number, label: string, startMs: number, endMs: number, nodes: NodePlacements, lang: ReportLang = 'en'): ForecastPeriod {
  const hi = lang === 'hi';
  const segs = chainSegments(timeline, startMs, endMs);
  const total = Math.max(1, endMs - startMs);
  const cache = new Map<string, LordReading>();
  const read = (lord: string | null) => { const k = lord ?? ''; if (!cache.has(k)) cache.set(k, gradeLord(lord, lagnaSignIndex, nodes)); return cache.get(k)!; };

  // Antardasha runs within the period (merging pratyantar splits), longest first.
  const antarRuns: Array<{ lord: string | null; maha: string | null; from: number; to: number }> = [];
  for (const sg of segs) {
    const last = antarRuns[antarRuns.length - 1];
    if (last && last.lord === sg.antar && last.maha === sg.maha) last.to = sg.to;
    else antarRuns.push({ lord: sg.antar ?? sg.maha, maha: sg.maha, from: sg.from, to: sg.to });
  }
  const primaryRun = [...antarRuns].sort((a, b) => dur(b) - dur(a))[0];
  const primary = read(primaryRun?.lord ?? null);

  let score = 0;
  for (const sg of segs) {
    const a = read(sg.antar ?? sg.maha).score;
    const pr = sg.pratyantar ? read(sg.pratyantar).score : a;
    score += (dur(sg) / total) * (0.65 * a + 0.35 * pr);
  }
  const grade = gradeOf(score);
  const area = primary.area;

  let extra = '';
  const laterRun = antarRuns.find(r => r !== primaryRun && r.from > (primaryRun?.from ?? 0) && dur(r) >= 20 * DAY);
  const earlierRun = antarRuns.find(r => r !== primaryRun && r.from < (primaryRun?.from ?? 0) && dur(r) >= 20 * DAY);
  if (laterRun && read(laterRun.lord).area !== area) {
    extra = hi ? ` ${monYearHi(laterRun.from)} से ${planetHi(laterRun.lord)} की अंतर्दशा ध्यान ${read(laterRun.lord).areaHi} की ओर ले जाती है।`
      : ` From ${fmt(laterRun.from)} the ${laterRun.lord} sub-period turns the focus to ${read(laterRun.lord).area}.`;
  } else if (earlierRun && read(earlierRun.lord).area !== area) {
    extra = hi ? ` ${monYearHi(earlierRun.to)} तक ${planetHi(earlierRun.lord)} की अंतर्दशा ${read(earlierRun.lord).areaHi} को सामने रखती है।`
      : ` Until ${fmt(earlierRun.to)} the ${earlierRun.lord} sub-period keeps ${read(earlierRun.lord).area} in view.`;
  } else {
    // Pratyantar runs whose area differs from the main theme; name the longest.
    const prRuns = segs.filter(sg => sg.pratyantar && read(sg.pratyantar).area !== area && dur(sg) >= 10 * DAY);
    const best = prRuns.sort((a, b) => dur(b) - dur(a))[0];
    if (best) {
      const short = total <= 35 * DAY;
      if (hi) {
        const span = short ? '' : monYearHi(best.from) === monYearHi(best.to - DAY) ? `${monYearHi(best.from)} में ` : `${monYearHi(best.from)}–${monYearHi(best.to - DAY)} में `;
        extra = ` ${span}${planetHi(best.pratyantar)} की प्रत्यंतर दशा ${read(best.pratyantar).areaHi} को भी आगे लाती है।`;
      } else {
        const span = short ? '' : fmt(best.from) === fmt(best.to - DAY) ? `In ${fmt(best.from)}, ` : `${fmt(best.from)}–${fmt(best.to - DAY)}, `;
        const sentence = `${best.pratyantar}'s shorter period also brings ${read(best.pratyantar).area} forward.`;
        extra = ` ${span}${span ? sentence : sentence.charAt(0).toUpperCase() + sentence.slice(1)}`;
      }
    }
  }

  const mid = activeChainAt(timeline, Math.floor((startMs + endMs) / 2));
  let caution = '';
  if (grade === 'testing') {
    const h = [8, 6, 12].find(x => primary.houses.includes(x));
    const lordName = primaryRun?.lord ?? mid.antar;
    caution = hi
      ? ` ${h ? CAUTION_BY_HOUSE_HI[h] : 'एक ही परिणाम के लिए ज़्यादा मेहनत लगेगी — बड़े फ़ैसलों में धीरे चलें।'}${lordName && PERIOD_REMEDY_HI[lordName] ? ` पारंपरिक उपाय: ${PERIOD_REMEDY_HI[lordName]}।` : ''}`
      : ` ${h ? CAUTION_BY_HOUSE[h] : 'Expect more effort for the same result — go slower on big decisions.'}${lordName && PERIOD_REMEDY[lordName] ? ` Traditional remedy: ${PERIOD_REMEDY[lordName]}.` : ''}`;
  }
  const chainLords = [primaryRun?.maha ?? mid.maha, primaryRun?.lord ?? mid.antar].filter(Boolean) as string[];
  const lead = hi
    ? `${label}: ${GRADE_PHRASE_HI[grade]} समय, सबसे ज़्यादा ${primary.areaHi} में सक्रिय।${extra}${caution}`
    : `${label}: ${gradePhrase(grade)} period, most active in ${area}.${extra}${caution}`;
  const reason = hi
    ? `वैदिक ज्योतिष यह आपकी चल रही दशा${chainLords.length ? ` (${chainLords.map(planetHi).join(' → ')})` : ''} से पढ़ता है, और इसके भीतर की छोटी उप-दशाओं को भी तौलता है।${primary.whyHi ? ` ${primary.whyHi}` : ''} इसे उस समय का मुख्य भाव और ऊर्जा समझें, कोई तय घटना नहीं।`
    : `Vedic astrology reads this from your running Dasha${chainLords.length ? ` (${chainLords.join(' → ')})` : ''}${primary.why}, weighed with the shorter sub-periods inside it. Treat it as the prevailing theme and energy, not a fixed event.`;
  return { label, start: new Date(startMs).toISOString(), end: new Date(endMs).toISOString(), maha: primaryRun?.maha ?? mid.maha, antar: primaryRun?.lord ?? mid.antar, pratyantar: mid.pratyantar, grade, area, areaLocal: hi ? primary.areaHi : area, lead, reason };
}

export function buildPeriodForecast(timeline: MahaPeriod[], lagnaSignIndex: number, nowMs: number, nodes: NodePlacements = {}, lang: ReportLang = 'en'): PeriodForecast {
  const hi = lang === 'hi';
  // Yearly: this year + next two (calendar years from now).
  const yearly: ForecastPeriod[] = [];
  const nowYear = new Date(nowMs).getUTCFullYear();
  for (let i = 0; i < 3; i++) {
    const y = nowYear + i;
    const start = i === 0 ? nowMs : Date.UTC(y, 0, 1);
    const end = Date.UTC(y + 1, 0, 1);
    yearly.push(build(timeline, lagnaSignIndex, i === 0 ? (hi ? `${y} का बाकी समय` : `Rest of ${y}`) : `${y}`, start, end, nodes, lang));
  }

  // Quarterly: next 4 quarters of ~91 days.
  const quarterly: ForecastPeriod[] = [];
  for (let q = 0; q < 4; q++) {
    const start = nowMs + q * 91 * DAY;
    const end = start + 91 * DAY;
    quarterly.push(build(timeline, lagnaSignIndex, q === 0 ? (hi ? 'यह तिमाही' : 'This quarter') : (hi ? `${q * 3}–${q * 3 + 3} महीने बाद` : `In ${q * 3}–${q * 3 + 3} months`), start, end, nodes, lang));
  }

  // Monthly: next 12 months of ~30 days.
  const monthly: ForecastPeriod[] = [];
  for (let m = 0; m < 12; m++) {
    const start = nowMs + m * 30 * DAY;
    const end = start + 30 * DAY;
    monthly.push(build(timeline, lagnaSignIndex, hi ? monYearHi(start) : `${fmt(start)}`, start, end, nodes, lang));
  }

  return {
    yearly, quarterly, monthly,
    note: hi ? 'हर अवधि आपकी चल रही विंशोत्तरी दशा बताती है और आपकी कुंडली से आँकती है कि वह कितनी सहायक है। "धीमा" का मतलब शांत, स्थिर करने वाला दौर है — कभी बुरा नहीं; "कठिन" अवधियाँ साफ़ बताई जाती हैं, क्या करें के साथ। ये विषय और समय हैं, कभी तय तारीख़ वाली घटनाएँ नहीं; विवाह, सेहत जैसे संवेदनशील मामले सिर्फ़ अनुकूल समय-खिड़कियों के रूप में बताए जाते हैं, कभी तय तारीख़ों के रूप में नहीं।' : 'Each period names your running Vimshottari Dasha (planetary period) and grades how supportive it is, from your chart. A "mild" grade means a gentler, consolidating phase — never a bad one. These are themes and timing, never specific dated events; marriage, health and similar sensitive matters are only ever described as favourable windows, never as fixed dates.',
  };
}

/** Dec 2026 (Complete Kundli Report): one forecast per calendar year / per month of a year. */
export function calendarYearForecast(timeline: MahaPeriod[], lagnaSignIndex: number, years: number[], nodes: NodePlacements = {}, lang: ReportLang = 'en'): ForecastPeriod[] {
  return years.map(y => build(timeline, lagnaSignIndex, String(y), Date.UTC(y, 0, 1), Date.UTC(y + 1, 0, 1), nodes, lang));
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function monthForecast(timeline: MahaPeriod[], lagnaSignIndex: number, year: number, nodes: NodePlacements = {}, lang: ReportLang = 'en'): ForecastPeriod[] {
  return MON.map((m, i) => build(timeline, lagnaSignIndex, lang === 'hi' ? `${MONTH_HI_SHORT[i]} ${year}` : `${m} ${year}`, Date.UTC(year, i, 1), Date.UTC(year, i + 1, 1), nodes, lang));
}
const MONTH_HI_SHORT = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
