/**
 * Dec 2026 — the paid Kundli Matching Report (item 2 of the 16 Dec list).
 *
 * The free /kundali-match/ page already gives the 36-guna score, every koota, Manglik for
 * both, Porutham and the shared marriage windows. This report adds what an astrologer
 * reads next — each partner's 7th house and Navamsa, how the two Lagnas and Moons sit
 * with each other, where each one's Moon falls in the other's chart, and a shared
 * year-by-year timeline. Deterministic, from the two computed charts; no LLM.
 *
 * Calm by rule: no fear words, no "this marriage will fail"; a low score is read as
 * areas to work on, never a verdict. Adults only (the API refuses a minor).
 */
import type { BirthChartResult } from './calculateBirthChart';
import { calculateGunaMilan, type PersonInput } from './matchmaking';
import { FRIENDS, ENEMIES, SIGN_LORDS } from './engine/sthanaBala';
import { calendarYearForecast, lordPlacements, type MahaPeriod, type NodePlacements } from './periodForecast';
import type { KundliReport, ReportSection, ReportRow } from './kundliReport';

const SIGNS = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
const ELEMENT = ['fire', 'earth', 'air', 'water'];
const ord = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'}`;
const rel = (a: string, b: string) => a === b ? 'the same planet' : FRIENDS[a]?.includes(b) ? 'friends' : ENEMIES[a]?.includes(b) ? 'natural rivals' : 'neutral to each other';
const idx0 = (signIndex1: number) => ((signIndex1 - 1) % 12 + 12) % 12;
const houseFrom = (fromIdx0: number, toIdx0: number) => ((toIdx0 - fromIdx0 + 12) % 12) + 1;

const ELEMENT_PAIR: Record<string, string> = {
  'fire|fire': 'two fiery natures — lots of energy and enthusiasm; take turns leading',
  'earth|earth': 'two grounded natures — steady, practical and loyal; plan some fun on purpose',
  'air|air': 'two talkers — ideas and conversation flow; make room for quiet and feeling',
  'water|water': 'two deeply feeling natures — strong intuition about each other; protect each other from moods',
  'air|fire': 'air feeds fire — one brings ideas, the other the drive; a lively, encouraging mix',
  'earth|water': 'water nourishes earth — care and stability support each other; a naturally nurturing pair',
  'earth|fire': 'fire and earth — one pushes ahead, one keeps things steady; agree on pace',
  'fire|water': 'fire and water — passion meets sensitivity; gentle words matter more than usual',
  'air|earth': 'air and earth — ideas meet practicality; let each other’s way of deciding be valid',
  'air|water': 'air and water — head meets heart; name feelings out loud, and listen fully',
};
const pairKey = (a: string, b: string) => [a, b].sort().join('|');

/** Where B's Moon falls counted from A's Lagna — what B "brings" into A's life (classical synastry reading). */
const MOON_IN_HOUSE: Record<number, string> = {
  1: 'deeply personal — they feel like part of you', 2: 'family and shared resources', 3: 'easy talk, courage and shared hobbies',
  4: 'home and emotional comfort', 5: 'romance, fun and creativity', 6: 'everyday help and routines (and the odd disagreement)',
  7: 'partnership itself — the classic marriage axis', 8: 'depth and intensity; trust is built slowly', 9: 'shared values, faith and good fortune',
  10: 'work, ambition and public life together', 11: 'friendship, shared goals and gains', 12: 'quiet devotion, travel and retreat',
};

interface PersonCtx { label: string; chart: BirthChartResult }

function personRows(p: PersonCtx): { lagnaIdx: number; moonIdx: number; seventh: ReportRow[]; d9: ReportRow[]; seventhText: string; d9Text: string } {
  const c = p.chart;
  const lagnaIdx = c.lagna.rashiIndex;
  const moon = c.planets.find(x => x.name === 'Moon')!;
  const venus = c.planets.find(x => x.name === 'Venus')!;
  const jup = c.planets.find(x => x.name === 'Jupiter')!;
  const h7 = (lagnaIdx + 6) % 12;
  const lord7 = SIGN_LORDS[h7];
  const l7 = c.planets.find(x => x.name === lord7);
  const in7 = c.planets.filter(x => x.house === 7 && x.name !== lord7).map(x => x.name);
  const d9 = c.divisionalCharts?.d9 ?? {};
  const seventhText = `${p.label}'s 7th house of partnership is ${SIGNS[h7]}, ruled by ${lord7}${l7 ? `, placed in the ${ord(l7.house)} house (${SIGNS[idx0(l7.signIndex)]})` : ''}.${in7.length ? ` ${in7.join(' and ')} ${in7.length > 1 ? 'sit' : 'sits'} in the 7th house itself, colouring how ${p.label} partners.` : ''} ${lord7 === 'Venus' ? 'Venus is also the natural significator of love, so it carries this house twice over' : `Venus, the natural significator of love, is in the ${ord(venus.house)} house`}; Jupiter, the significator of blessing and commitment, in the ${ord(jup.house)}.`;
  const d9Text = d9.Lagna ? `In the Navamsa (D9), the chart classically read for marriage, ${p.label}'s Navamsa Lagna is ${d9.Lagna}${d9.Venus ? `, Venus is in ${d9.Venus}` : ''}${d9[lord7] && lord7 !== 'Venus' ? ` and the 7th lord ${lord7} is in ${d9[lord7]}` : ''}.` : '';
  return {
    lagnaIdx, moonIdx: idx0(moon.signIndex), seventhText, d9Text,
    seventh: [
      { label: '7th house', value: `${SIGNS[h7]} · lord ${lord7}${l7 ? ` in ${ord(l7.house)}` : ''}` },
      { label: 'Venus', value: `${SIGNS[idx0(venus.signIndex)]} · ${ord(venus.house)} house` },
      { label: 'Jupiter', value: `${SIGNS[idx0(jup.signIndex)]} · ${ord(jup.house)} house` },
    ],
    d9: d9.Lagna ? [{ label: 'Navamsa Lagna', value: d9.Lagna }, ...(d9.Venus ? [{ label: 'Navamsa Venus', value: d9.Venus }] : []), ...(d9[lord7] && lord7 !== 'Venus' ? [{ label: `Navamsa ${lord7} (7th lord)`, value: d9[lord7] }] : [])] : [],
  };
}

function personInput(c: BirthChartResult): PersonInput {
  const moon = c.planets.find(p => p.name === 'Moon');
  return { nakshatra: c.nakshatra.nakshatra, pada: c.nakshatra.pada, rashiIndex: moon ? idx0(moon.signIndex) : 0, moonLongitude: moon?.longitude };
}
function nodesOf(c: BirthChartResult): NodePlacements {
  const n: NodePlacements = {};
  for (const k of ['Rahu', 'Ketu'] as const) { const p = c.planets.find(x => x.name === k); if (p) n[k] = { signIndex: idx0(p.signIndex), house: p.house }; }
  n._lords = lordPlacements(c.planets);
  return n;
}

export function buildMatchReport(chartA: BirthChartResult, chartB: BirthChartResult, now: Date = new Date(), opts: { nameA?: string; nameB?: string; groom?: 'A' | 'B' } = {}): KundliReport {
  const A: PersonCtx = { label: opts.nameA || 'Person A', chart: chartA };
  const B: PersonCtx = { label: opts.nameB || 'Person B', chart: chartB };
  const groom = opts.groom === 'B' ? 'B' : 'A';
  const [g, b] = groom === 'A' ? [chartA, chartB] : [chartB, chartA];
  const gm = calculateGunaMilan(personInput(g), personInput(b), groom === 'A' ? { groom: A.label, bride: B.label } : { groom: B.label, bride: A.label });
  const pa = personRows(A), pb = personRows(B);
  const sections: ReportSection[] = [];

  // 1 — At a glance (free).
  const strong = gm.kootas.filter(k => k.score >= k.max * 0.75).map(k => k.label);
  const work = gm.kootas.filter(k => k.score <= k.max * 0.25 && k.max >= 3).map(k => k.label);
  sections.push({
    id: 'glance', title: 'Chapter 1 · Your match at a glance', free: true,
    teaser: `${gm.total} of 36 gunas — ${gm.compatibility}.`,
    paragraphs: [
      `${A.label} and ${B.label} score ${gm.total} of 36 gunas (${gm.compatibility}).${strong.length ? ` Strongest: ${strong.join(', ')}.` : ''}${work.length ? ` Areas to work on together: ${work.join(', ')}.` : ''}`,
      'The guna score is only the first layer. The chapters below read both full charts — the 7th house, the Navamsa, how your Lagnas and Moons relate and where your periods meet — which is what an astrologer looks at after the score.',
    ],
  });

  // 2 — Temperaments.
  const eA = ELEMENT[pa.moonIdx % 4], eB = ELEMENT[pb.moonIdx % 4];
  const lagnaLordA = SIGN_LORDS[pa.lagnaIdx], lagnaLordB = SIGN_LORDS[pb.lagnaIdx];
  sections.push({
    id: 'temperament', title: 'Chapter 2 · Two temperaments', free: false,
    teaser: `${SIGNS[pa.moonIdx]} Moon with ${SIGNS[pb.moonIdx]} Moon.`,
    paragraphs: [
      `Emotionally (Moon signs): ${A.label} is ${SIGNS[pa.moonIdx]} (${eA}), ${B.label} is ${SIGNS[pb.moonIdx]} (${eB}) — ${ELEMENT_PAIR[pairKey(eA, eB)] ?? 'a complementary mix'}.`,
      `Outlook (Lagnas): ${A.label} has ${SIGNS[pa.lagnaIdx]} rising (lord ${lagnaLordA}); ${B.label} has ${SIGNS[pb.lagnaIdx]} rising (lord ${lagnaLordB}). ${(() => { const r = rel(lagnaLordA, lagnaLordB); return r === 'friends' || r === 'the same planet' ? `The two Lagna lords are ${r}, so your day-to-day approaches classically fit with little effort.` : r === 'natural rivals' ? 'The two Lagna lords are natural rivals in the classical tables, so your everyday styles differ — that is a strength when you divide roles, and a friction point only when you compete.' : 'The two Lagna lords are neutral to each other: your everyday styles neither clash nor mirror — you will shape them together.'; })()}`,
    ],
  });

  // 3 & 4 — each partner's 7th house + Navamsa.
  for (const [p, r, id, n] of [[A, pa, 'seventhA', 3], [B, pb, 'seventhB', 4]] as const) {
    sections.push({
      id, title: `Chapter ${n} · ${p.label}: partnership in the chart`, free: false,
      teaser: `${p.label}'s 7th house, its lord, Venus, Jupiter and the Navamsa.`,
      paragraphs: [r.seventhText, r.d9Text].filter(Boolean),
      rows: [...r.seventh, ...r.d9],
    });
  }

  // 5 — Cross-chart.
  const bMoonInA = houseFrom(pa.lagnaIdx, pb.moonIdx), aMoonInB = houseFrom(pb.lagnaIdx, pa.moonIdx);
  const moonDist = houseFrom(pa.moonIdx, pb.moonIdx);
  sections.push({
    id: 'cross', title: 'Chapter 5 · How your charts meet', free: false,
    teaser: `${B.label}'s Moon falls in ${A.label}'s ${ord(bMoonInA)} house; ${A.label}'s in ${B.label}'s ${ord(aMoonInB)}.`,
    paragraphs: [
      `${B.label}'s Moon falls in ${A.label}'s ${ord(bMoonInA)} house — classically, ${B.label} brings ${MOON_IN_HOUSE[bMoonInA]}.`,
      `${A.label}'s Moon falls in ${B.label}'s ${ord(aMoonInB)} house — ${A.label} brings ${MOON_IN_HOUSE[aMoonInB]}.`,
      `Your Moons are ${moonDist === 1 ? 'in the same sign' : `${moonDist} and ${((12 - moonDist + 2) % 12) || 12} signs apart`} (the Bhakoot relationship). ${[6, 8].includes(moonDist) || [6, 8].includes(((12 - moonDist + 2) % 12) || 12) ? 'This 6–8 placement is the one the tradition asks couples to handle with patience — it is often softened when the two Moon-sign lords are friends, and the guna table shows whether that applies to you.' : [2, 12].includes(moonDist) ? 'A 2–12 placement: the tradition links it to money habits — agree on a shared budget early.' : 'A comfortable placement by the classical rules.'}`,
    ],
  });

  // 6 — Shared timeline (next 6 years).
  const y0 = now.getUTCFullYear() + (now.getUTCMonth() >= 10 ? 1 : 0);
  const years = Array.from({ length: 6 }, (_, i) => y0 + i);
  const ta = chartA.dashaTimeline?.length ? calendarYearForecast(chartA.dashaTimeline as unknown as MahaPeriod[], pa.lagnaIdx, years, nodesOf(chartA)) : [];
  const tb = chartB.dashaTimeline?.length ? calendarYearForecast(chartB.dashaTimeline as unknown as MahaPeriod[], pb.lagnaIdx, years, nodesOf(chartB)) : [];
  if (ta.length && tb.length) {
    const both = years.filter((_, i) => ta[i].grade !== 'mild' && (ta[i].grade === 'strong' || tb[i].grade === 'strong') && tb[i].grade !== 'mild');
    sections.push({
      id: 'timeline', title: `Chapter 6 · Your shared timeline, ${years[0]}–${years[years.length - 1]}`, free: false,
      teaser: both.length ? `${both.length} year${both.length > 1 ? 's' : ''} where both of you are well supported.` : 'Year by year, side by side.',
      paragraphs: ['Each partner’s running period and the life area it brings forward, year by year. Years marked as supportive for both are good for shared steps — a move, a big purchase, family plans.'],
      rows: years.map((y, i) => ({ label: String(y), value: `${A.label}: ${ta[i].area} (${ta[i].antar ? `${ta[i].maha}–${ta[i].antar}` : ta[i].maha}) · ${B.label}: ${tb[i].area} (${tb[i].antar ? `${tb[i].maha}–${tb[i].antar}` : tb[i].maha})${both.includes(y) ? ' · supportive for both' : ''}` })),
    });
  }

  // 7 — Making it work (practical, from the weakest kootas).
  const TIPS: Record<string, string> = {
    varna: 'Respect each other’s approach to duty and work; neither way is “higher”.',
    vashya: 'Decide together who leads in which area, instead of tugging over everything.',
    tara: 'Plan important joint steps on days that feel calm for both; don’t rush big decisions.',
    yoni: 'Physical affection and personal space needs differ — talk about them openly.',
    graha_maitri: 'Friendship is the base: keep a shared hobby and time that is just for the two of you.',
    gana: 'Temperaments differ — agree on how you’ll handle an argument before one happens.',
    bhakoot: 'Build a shared plan for money and family goals early, and review it yearly.',
    nadi: 'Look after each other’s health routines; many families also do a simple Nadi remedy (free ones are on the Remedies page).',
  };
  const weak = [...gm.kootas].sort((x, y) => x.score / x.max - y.score / y.max).slice(0, 3);
  sections.push({
    id: 'together', title: 'Chapter 7 · Making it work together', free: false,
    teaser: `Practical steps for your three lowest kootas (${weak.map(k => k.label).join(', ')}).`,
    rows: weak.map(k => ({ label: `${k.label} (${k.score}/${k.max})`, value: TIPS[k.key] ?? 'Talk openly and give each other time.' })),
  });

  // 8 — Remedies: always free.
  sections.push({
    id: 'remedies', title: 'Chapter 8 · Remedies', free: true,
    teaser: 'Remedies stay free on the matching and Manglik pages.',
    paragraphs: ['Remedies are never part of what you pay for. The free matching page lists Manglik and Nadi remedies — simple, free ones first. Nothing is required, and we never sell pujas or gemstones.'],
  });

  return {
    version: 1,
    generatedAt: now.toISOString(),
    summary: { lagna: `${SIGNS[pa.lagnaIdx]} & ${SIGNS[pb.lagnaIdx]}`, moonSign: `${SIGNS[pa.moonIdx]} & ${SIGNS[pb.moonIdx]}`, nakshatra: `${chartA.nakshatra.nakshatra} & ${chartB.nakshatra.nakshatra}`, pada: 0, mahadasha: `${gm.total}/36`, antardasha: gm.compatibility },
    sections,
  };
}
