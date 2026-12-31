/**
 * Ranked best-suited career fields — Growth P2 (P2-3, improvements GP2-CAREER-RANKED).
 *
 * Extends the deterministic career report with a ranked list of fields and
 * "approach with care" fields, scored from the real chart: each planet's
 * Shadbala strength, plus bonuses for ruling the 10th, sitting in the 10th,
 * appearing strongly in the Dasamsa (D10), and taking part in a career Yoga.
 * No LLM, no template — every field's placement is earned from the data.
 * Graded strong/moderate/mild (Rule 7); a decision-support layer, not a verdict.
 */
import type { BirthChartResult } from './calculateBirthChart';
import { SIGN_LORDS } from './engine/sthanaBala';
import { shadbalaCategory } from './strengthScale';

const RASHI = ['Mesha', 'Vrisha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];

// Career fields each planet classically signifies.
const PLANET_FIELDS: Record<string, string[]> = {
  Sun: ['Government & civil service', 'Leadership & management', 'Medicine', 'Politics'],
  Moon: ['Public-facing & hospitality', 'Nursing & caregiving', 'Food & beverages', 'Psychology & counselling'],
  Mars: ['Engineering & technical trades', 'Defence, police & security', 'Surgery', 'Sports & athletics'],
  Mercury: ['Writing, media & communication', 'Accounting & finance ops', 'IT & software', 'Commerce & trading'],
  Jupiter: ['Teaching & academia', 'Law & judiciary', 'Finance & advisory', 'Counselling & spirituality'],
  Venus: ['Arts, design & fashion', 'Entertainment & music', 'Luxury, beauty & hospitality', 'Diplomacy & relations'],
  Saturn: ['Administration & operations', 'Law, labour & social service', 'Mining, construction & real estate', 'Research & long-haul institutions'],
};

export interface CareerFieldRank {
  field: string;
  planet: string;
  grade: 'strong' | 'moderate' | 'mild';
  reason: string;
}

export interface CareerFieldsResult {
  ranked: CareerFieldRank[];        // best-suited, high → low
  approachWithCare: CareerFieldRank[]; // fields of the weakest significators
  note: string;
}

const CAREER_YOGA_PLANETS: Record<string, string[]> = {
  Ruchaka: ['Mars'], Bhadra: ['Mercury'], Hamsa: ['Jupiter'], Malavya: ['Venus'], Sasa: ['Saturn'],
  'Budha-Aditya': ['Mercury', 'Sun'],
};

function shadbalaScore(chart: BirthChartResult, planet: string): number {
  const t = chart.shadbala?.[planet]?.total;
  return typeof t === 'number' ? t : 250; // neutral fallback if unavailable
}

export function rankCareerFields(chart: BirthChartResult): CareerFieldsResult {
  const lagnaIdx = chart.lagna.rashiIndex;
  const tenthSignIdx = (lagnaIdx + 9) % 12;
  const tenthLord = SIGN_LORDS[tenthSignIdx];
  const byName: Record<string, BirthChartResult['planets'][number]> = {};
  for (const p of chart.planets) byName[p.name] = p;

  const d10 = chart.divisionalCharts?.d10 || {};
  const yogaPlanets = new Set<string>();
  for (const y of chart.yogas || []) {
    for (const [name, planets] of Object.entries(CAREER_YOGA_PLANETS)) {
      if (y.name.includes(name) && (y.grade === 'full' || y.grade === 'strong' || y.grade === 'moderate')) {
        planets.forEach(pl => yogaPlanets.add(pl));
      }
    }
  }

  const planetScore: Record<string, { score: number; reasons: string[] }> = {};
  for (const planet of Object.keys(PLANET_FIELDS)) {
    const reasons: string[] = [];
    let score = shadbalaScore(chart, planet); // base ~150..450 virupas
    const sb = chart.shadbala?.[planet]?.total;
    if (typeof sb === 'number') { const cat = shadbalaCategory(planet, sb); reasons.push(`${planet} is ${cat === 'strong' ? 'strong' : cat === 'moderate' ? 'moderately strong' : 'gentle'} by Shadbala`); } // K9: shared scale
    if (planet === tenthLord) { score += 120; reasons.push('rules your 10th house of career'); }
    const p = byName[planet];
    if (p?.house === 10) { score += 100; reasons.push('sits in your 10th house'); }
    if (p?.house === 1 || p?.house === 11) { score += 40; reasons.push(`is placed in your ${p.house === 1 ? '1st (self)' : '11th (gains)'} house`); }
    if (d10[planet] && byName[tenthLord] && d10[planet] === d10[tenthLord]) { score += 60; reasons.push('joins your 10th lord in the D10 career chart'); }
    if (yogaPlanets.has(planet)) { score += 80; reasons.push('takes part in a career Yoga'); }
    planetScore[planet] = { score, reasons };
  }

  const ordered = Object.entries(planetScore).sort((a, b) => b[1].score - a[1].score);
  const maxScore = ordered[0][1].score;
  const minScore = ordered[ordered.length - 1][1].score;

  const grade = (s: number): CareerFieldRank['grade'] => {
    const rel = (s - minScore) / Math.max(1, maxScore - minScore);
    return rel >= 0.66 ? 'strong' : rel >= 0.33 ? 'moderate' : 'mild';
  };

  // Top 3 significators → their fields, ranked.
  const ranked: CareerFieldRank[] = [];
  for (const [planet, info] of ordered.slice(0, 3)) {
    for (const field of PLANET_FIELDS[planet]) {
      ranked.push({ field, planet, grade: grade(info.score), reason: `${planet} — ${info.reasons.join('; ')}.` });
    }
  }

  // Weakest significator's fields → approach with care.
  const [weakPlanet, weakInfo] = ordered[ordered.length - 1];
  const approachWithCare: CareerFieldRank[] = PLANET_FIELDS[weakPlanet].slice(0, 3).map(field => ({
    field, planet: weakPlanet, grade: 'mild' as const,
    reason: `${weakPlanet} is the gentlest career significator in your chart (${weakInfo.reasons.join('; ')}) — these fields are workable but ask for more conscious effort and support.`,
  }));

  return {
    ranked,
    approachWithCare,
    note: 'Fields are ranked from your three strongest career significators (by Shadbala strength plus their involvement with your 10th house, the D10 career chart, and any career Yogas). This is decision-support from the classical significations — a lean, never a limit on what you can do.',
  };
}

// ───────────────────────────────────────────────────────────────────────────────────────
// Dec 2026 — "Which field should this child (or I) go into?" in one plain answer:
// the five best-suited fields, and whether the chart leans to own business or to a
// profession / salaried career. Same scoring as rankCareerFields; nothing is guessed.
export interface CareerDirections {
  /** Best-suited fields, strongest first (at most five, at most two per planet). */
  fields: Array<{ field: string; planet: string; grade: CareerFieldRank['grade']; reason: string }>;
  workStyle: { lean: 'business' | 'job' | 'either'; reasons: string[] };
}

export function careerDirections(chart: BirthChartResult): CareerDirections {
  const r = rankCareerFields(chart);
  const per: Record<string, number> = {};
  const fields = r.ranked.filter(f => (per[f.planet] = (per[f.planet] || 0) + 1) <= 2).slice(0, 5);

  const lagnaIdx = chart.lagna.rashiIndex;
  const lordOf = (house: number) => SIGN_LORDS[(lagnaIdx + house - 1) % 12];
  const houseOf = (planet: string) => chart.planets.find(p => p.name === planet)?.house;
  const ord = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
  const tenthLord = lordOf(10), seventhLord = lordOf(7), sixthLord = lordOf(6);
  let b = 0, j = 0; const br: string[] = [], jr: string[] = [];
  const h10 = houseOf(tenthLord), h7 = houseOf(seventhLord), h6 = houseOf(sixthLord);
  if (h10 && [2, 7, 11].includes(h10)) { b += 2; br.push(`the 10th lord ${tenthLord} sits in the ${ord(h10)} house (${h10 === 7 ? 'partnership and trade' : h10 === 11 ? 'gains' : 'earnings'})`); }
  if (h7 && [10, 11].includes(h7)) { b += 2; br.push(`the 7th lord ${seventhLord} (trade and partnership) sits in the ${ord(h7)} house`); }
  const merc = houseOf('Mercury'); if (merc && [7, 10, 11].includes(merc)) { b += 1; br.push(`Mercury, the planet of commerce, is in the ${ord(merc)} house`); }
  const rahu = houseOf('Rahu'); if (rahu && [10, 11].includes(rahu)) { b += 1; br.push(`Rahu in the ${ord(rahu)} house favours an independent, unconventional path`); }
  const mars = houseOf('Mars'); if (mars === 3) { b += 1; br.push('Mars in the 3rd house gives the nerve for self-started work'); }
  if (h10 === 6) { j += 2; jr.push(`the 10th lord ${tenthLord} sits in the 6th house of service`); }
  if (h6 === 10) { j += 2; jr.push(`the 6th lord ${sixthLord} (service) sits in the 10th house`); }
  const sat = houseOf('Saturn'); if (sat && [6, 10].includes(sat)) { j += 1; jr.push(`Saturn in the ${ord(sat)} house suits steady work inside an organisation`); }
  const sun = houseOf('Sun'); if (sun === 10) { j += 1; jr.push('the Sun in the 10th house suits a position of authority in an institution'); }
  const moon = houseOf('Moon'); if (moon === 6) { j += 1; jr.push('the Moon in the 6th house is at ease in service roles'); }
  const lean: CareerDirections['workStyle']['lean'] = b - j >= 2 ? 'business' : j - b >= 2 ? 'job' : 'either';
  return { fields, workStyle: { lean, reasons: lean === 'business' ? br : lean === 'job' ? jr : [...br, ...jr] } };
}
