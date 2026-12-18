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
import { planetHi, signHi, nakHi, houseIn, HOUSE_NOM_HI, type ReportLang } from './reportHi';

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

/** One plain line under each year of the shared timeline. */
function yearNote(a: string, b: string, gradeA: string, gradeB: string, both: boolean, hi: boolean): string {
  if (both) return hi ? 'साथ के बड़े कदमों के लिए अच्छा साल — घर, बड़ी ख़रीद या परिवार की प्लानिंग।' : 'A good year for shared steps — a move, a big purchase or family plans.';
  if (gradeA !== 'mild' && gradeB === 'mild') return hi ? `इस साल ${a} का समय ज़्यादा साथ दे रहा है — बड़े कामों में वे आगे रहें, ${b} आराम से साथ दें।` : `${a} has more support this year — let them lead the bigger tasks while ${b} takes an easier pace.`;
  if (gradeB !== 'mild' && gradeA === 'mild') return hi ? `इस साल ${b} का समय ज़्यादा साथ दे रहा है — बड़े कामों में वे आगे रहें, ${a} आराम से साथ दें।` : `${b} has more support this year — let them lead the bigger tasks while ${a} takes an easier pace.`;
  if (gradeA === 'mild' && gradeB === 'mild') return hi ? 'दोनों के लिए शांत साल — बचत करें, रूटीन ठीक रखें और अधूरे काम पूरे करें।' : 'A quieter year for both — save, keep routines steady and finish what is already started.';
  return hi ? 'दोनों के लिए ठीक-ठाक साल — सोचकर, एक-एक कदम आगे बढ़ें।' : 'A steady year for both — move ahead one planned step at a time.';
}

/** What a partner looks for, from the element of their 7th house sign. */
const NEED = ['encouragement, honesty and room to act', 'reliability and practical support', 'good conversation and a fair hearing', 'emotional closeness and reassurance'];
const NEED_HI = ['हौसला, साफ़ बात और अपने ढंग से काम करने की छूट', 'भरोसा और रोज़ के कामों में साथ', 'खुलकर बातचीत और अपनी बात सुनी जाना', 'अपनापन और यह भरोसा कि आप साथ हैं'];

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

export function buildMatchReport(chartA: BirthChartResult, chartB: BirthChartResult, now: Date = new Date(), opts: { nameA?: string; nameB?: string; groom?: 'A' | 'B'; lang?: ReportLang } = {}): KundliReport {
  if (opts.lang === 'hi') return buildMatchReportHi(chartA, chartB, now, opts);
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
    id: 'glance', title: 'Chapter 1 · Your match at a glance', free: true, terms: ['ashtakoota', 'koota'],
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
    id: 'cross', title: 'Chapter 5 · How your charts meet', free: false, terms: ['bhakoot', 'bhava'],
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
      rows: years.map((y, i) => ({ label: String(y), note: yearNote(A.label, B.label, ta[i].grade, tb[i].grade, both.includes(y), false), value: `${A.label}: ${ta[i].area} (${ta[i].antar ? `${ta[i].maha}–${ta[i].antar}` : ta[i].maha}) · ${B.label}: ${tb[i].area} (${tb[i].antar ? `${tb[i].maha}–${tb[i].antar}` : tb[i].maha})${both.includes(y) ? ' · supportive for both' : ''}` })),
      terms: ['dasha'],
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
  const best = [...gm.kootas].sort((x, y) => y.score / y.max - x.score / x.max || y.max - x.max)[0];
  const styles = rel(lagnaLordA, lagnaLordB);
  sections.push({
    id: 'together', title: 'Chapter 7 · Making it work together', free: false,
    teaser: `Practical steps from both charts, starting with your three lowest kootas (${weak.map(k => k.label).join(', ')}).`,
    terms: ['koota', 'bhava'],
    rows: [
      { label: `Your strength: ${best.label} (${best.score}/${best.max})`, value: 'This is where you already fit well. Lean on it when something else feels difficult.' },
      ...weak.map(k => ({ label: `${k.label} (${k.score}/${k.max})`, value: TIPS[k.key] ?? 'Talk openly and give each other time.' })),
      { label: `What ${A.label} looks for`, value: `From the 7th house (${SIGNS[(pa.lagnaIdx + 6) % 12]}): ${NEED[(pa.lagnaIdx + 6) % 4]}.` },
      { label: `What ${B.label} looks for`, value: `From the 7th house (${SIGNS[(pb.lagnaIdx + 6) % 12]}): ${NEED[(pb.lagnaIdx + 6) % 4]}.` },
      { label: 'Daily decisions', value: styles === 'natural rivals' ? 'You handle things differently. Divide the areas each of you decides, and ask before changing the other’s way.' : 'Your ways of doing things sit comfortably together. Still, agree once on money, family visits and chores.' },
    ],
  });

  // 8 — Remedies: always free.
  sections.push({
    id: 'remedies', title: 'Chapter 8 · Remedies', free: true, terms: ['nadi', 'gana', 'manglik'],
    teaser: 'Remedies stay free on the matching and Manglik pages.',
    paragraphs: ['Remedies for your match are listed on the free matching page — Manglik and Nadi remedies, simple ones first. Take up whichever suit your faith and routine. Before wearing any gemstone, have a good astrologer read both full charts.'],
  });

  return {
    version: 1,
    generatedAt: now.toISOString(),
    summary: { lagna: `${SIGNS[pa.lagnaIdx]} & ${SIGNS[pb.lagnaIdx]}`, moonSign: `${SIGNS[pa.moonIdx]} & ${SIGNS[pb.moonIdx]}`, nakshatra: `${chartA.nakshatra.nakshatra} & ${chartB.nakshatra.nakshatra}`, pada: 0, mahadasha: `${gm.total}/36`, antardasha: gm.compatibility },
    sections,
  };
}

// ── Dec 2026: the Kundli Matching Report in Hindi — same chapters and facts, written natively.
const KOOTA_HI: Record<string, string> = { varna: 'वर्ण', vashya: 'वश्य', tara: 'तारा', yoni: 'योनि', graha_maitri: 'ग्रह मैत्री', gana: 'गण', bhakoot: 'भकूट', nadi: 'नाड़ी' };
const COMPAT_HI: Record<string, string> = { Excellent: 'उत्तम', Good: 'अच्छा', Acceptable: 'चल जाएगा', Challenging: 'मुश्किल' };
const ELEMENT_HI = ['अग्नि', 'पृथ्वी', 'वायु', 'जल'];
const ELEMENT_PAIR_HI: Record<string, string> = {
  'fire|fire': 'दो जोशीले स्वभाव — भरपूर ऊर्जा और उत्साह; बारी-बारी से आगे रहें',
  'earth|earth': 'दो ज़मीन से जुड़े स्वभाव — स्थिर, व्यावहारिक और वफ़ादार; मौज-मस्ती के लिए जान-बूझकर समय निकालें',
  'air|air': 'दो बातूनी स्वभाव — विचार और बातचीत ख़ूब चलती है; शांति और भावनाओं के लिए भी जगह रखें',
  'water|water': 'दो गहरे भावुक स्वभाव — एक-दूसरे को सहज समझते हैं; एक-दूसरे को मूड से बचाएँ',
  'air|fire': 'वायु अग्नि को बढ़ाती है — एक विचार लाता है, दूसरा जोश; जीवंत और हौसला देने वाला मेल',
  'earth|water': 'जल पृथ्वी को सींचता है — देखभाल और ठहराव एक-दूसरे का सहारा; अपने-आप एक-दूसरे को सँभालने वाली जोड़ी',
  'earth|fire': 'अग्नि और पृथ्वी — एक आगे बढ़ाता है, एक स्थिर रखता है; रफ़्तार पर सहमति बनाएँ',
  'fire|water': 'अग्नि और जल — जोश और भावुकता का मेल; यहाँ प्यार से बोलना और भी ज़रूरी है',
  'air|earth': 'वायु और पृथ्वी — सोच और प्रैक्टिकल नज़रिया; एक-दूसरे के फ़ैसले लेने के तरीके को सही मानें',
  'air|water': 'वायु और जल — दिमाग़ और दिल का मेल; भावनाएँ खुलकर कहें और पूरा सुनें',
};
const MOON_IN_HOUSE_HI: Record<number, string> = {
  1: 'गहरा निजी जुड़ाव — वे आपके अपने हिस्से जैसे लगते हैं', 2: 'परिवार और साझा साधन', 3: 'आसान बातचीत, हिम्मत और एक जैसे शौक',
  4: 'घर और मन का सुकून', 5: 'प्यार, मौज-मस्ती और क्रिएटिविटी', 6: 'रोज़ की मदद और रूटीन (और कभी-कभार अनबन)',
  7: 'आप दोनों की पार्टनरशिप — शादी की असली धुरी', 8: 'गहराई और तेज़ी; भरोसा धीरे-धीरे बनता है', 9: 'एक जैसी सोच, आस्था और किस्मत',
  10: 'साथ मिलकर काम, आगे बढ़ने की चाह और समाज में पहचान', 11: 'दोस्ती, एक जैसे लक्ष्य और फ़ायदा', 12: 'शांत लगाव, यात्रा और अकेले का समय',
};
const TIPS_HI: Record<string, string> = {
  varna: 'काम और ज़िम्मेदारी को लेकर एक-दूसरे के तरीके की इज़्ज़त करें; कोई भी तरीका “बेहतर” नहीं है।',
  vashya: 'हर बात पर खींचतान की बजाय तय करें कि किस क्षेत्र में कौन आगे रहेगा।',
  tara: 'ज़रूरी साझा कदम ऐसे दिनों में उठाएँ जो दोनों को शांत लगें; बड़े फ़ैसलों में जल्दबाज़ी न करें।',
  yoni: 'स्नेह और निजी जगह की ज़रूरतें अलग होती हैं — इन पर खुलकर बात करें।',
  graha_maitri: 'दोस्ती ही नींव है: एक साझा शौक और सिर्फ़ आप दोनों का समय बनाए रखें।',
  gana: 'स्वभाव अलग हैं — बहस होने से पहले ही तय कर लें कि उसे कैसे संभालेंगे।',
  bhakoot: 'पैसे और परिवार के लक्ष्यों की साझा योजना जल्दी बनाएँ और हर साल उसकी समीक्षा करें।',
  nadi: 'एक-दूसरे की सेहत और रूटीन का ध्यान रखें; बहुत से परिवार नाड़ी का आसान उपाय भी करते हैं (मुफ़्त उपाय, उपाय वाले पेज पर हैं)।',
};

function personRowsHi(label: string, c: BirthChartResult) {
  const lagnaIdx = c.lagna.rashiIndex;
  const moon = c.planets.find(x => x.name === 'Moon')!;
  const venus = c.planets.find(x => x.name === 'Venus')!;
  const jup = c.planets.find(x => x.name === 'Jupiter')!;
  const h7 = (lagnaIdx + 6) % 12;
  const lord7 = SIGN_LORDS[h7];
  const l7 = c.planets.find(x => x.name === lord7);
  const in7 = c.planets.filter(x => x.house === 7 && x.name !== lord7).map(x => planetHi(x.name));
  const d9 = c.divisionalCharts?.d9 ?? {};
  const seventhText = `${label} का शादी वाला सातवाँ भाव ${signHi(h7)} राशि है, जिसका स्वामी ${planetHi(lord7)}${l7 ? ` ${houseIn(l7.house)} (${signHi(idx0(l7.signIndex))}) में है` : ' है'}।${in7.length ? ` सातवें भाव में ही ${in7.join(' और ')} ${in7.length > 1 ? 'बैठे हैं' : 'बैठा है'}, जो ${label} के साथी बनने के ढंग को रंग ${in7.length > 1 ? 'देते हैं' : 'देता है'}।` : ''} ${lord7 === 'Venus' ? 'शुक्र प्यार का मुख्य ग्रह भी है, इसलिए यह इस भाव के लिए दोगुना अहम है' : `प्यार का मुख्य ग्रह शुक्र ${houseIn(venus.house)} में है`}; आशीर्वाद और रिश्ता निभाने का ग्रह गुरु ${houseIn(jup.house)} में।`;
  const d9Text = d9.Lagna ? `नवांश (D9) में, जो शादी के लिए देखी जाने वाली कुंडली है, ${label} का नवांश लग्न ${signHi(d9.Lagna)} है${d9.Venus ? `, शुक्र ${signHi(d9.Venus)} में है` : ''}${d9[lord7] && lord7 !== 'Venus' ? ` और सप्तमेश ${planetHi(lord7)} ${signHi(d9[lord7])} में है` : ''}।` : '';
  return {
    lagnaIdx, moonIdx: idx0(moon.signIndex), seventhText, d9Text,
    rows: [
      { label: 'सातवाँ भाव', value: `${signHi(h7)} · स्वामी ${planetHi(lord7)}${l7 ? `, ${houseIn(l7.house)} में` : ''}` },
      { label: 'शुक्र', value: `${signHi(idx0(venus.signIndex))} · ${HOUSE_NOM_HI[venus.house]} भाव` },
      { label: 'गुरु', value: `${signHi(idx0(jup.signIndex))} · ${HOUSE_NOM_HI[jup.house]} भाव` },
      ...(d9.Lagna ? [{ label: 'नवांश लग्न', value: signHi(d9.Lagna) }] : []),
      ...(d9.Venus ? [{ label: 'नवांश शुक्र', value: signHi(d9.Venus) }] : []),
      ...(d9[lord7] && lord7 !== 'Venus' ? [{ label: `नवांश ${planetHi(lord7)} (सप्तमेश)`, value: signHi(d9[lord7]) }] : []),
    ] as ReportRow[],
  };
}

function buildMatchReportHi(chartA: BirthChartResult, chartB: BirthChartResult, now: Date, opts: { nameA?: string; nameB?: string; groom?: 'A' | 'B' }): KundliReport {
  const nA = opts.nameA || 'पहला व्यक्ति', nB = opts.nameB || 'दूसरा व्यक्ति';
  const groom = opts.groom === 'B' ? 'B' : 'A';
  const [g, b] = groom === 'A' ? [chartA, chartB] : [chartB, chartA];
  const gm = calculateGunaMilan(personInput(g), personInput(b), groom === 'A' ? { groom: nA, bride: nB } : { groom: nB, bride: nA });
  const pa = personRowsHi(nA, chartA), pb = personRowsHi(nB, chartB);
  const sections: ReportSection[] = [];
  const kHi = (k: { key: string; label: string }) => KOOTA_HI[k.key] ?? k.label;

  const strong = gm.kootas.filter(k => k.score >= k.max * 0.75).map(kHi);
  const work = gm.kootas.filter(k => k.score <= k.max * 0.25 && k.max >= 3).map(kHi);
  const compat = COMPAT_HI[gm.compatibility] ?? gm.compatibility;
  sections.push({
    id: 'glance', title: 'अध्याय 1 · आपका मिलान एक नज़र में', free: true, terms: ['ashtakoota', 'koota'],
    teaser: `36 में से ${gm.total} गुण — ${compat}।`,
    paragraphs: [
      `${nA} और ${nB} के 36 में से ${gm.total} गुण मिलते हैं (${compat})।${strong.length ? ` सबसे मज़बूत: ${strong.join(', ')}।` : ''}${work.length ? ` साथ मिलकर जिन पर काम करना है: ${work.join(', ')}।` : ''}`,
      'गुण मिलान सिर्फ़ पहली परत है। आगे के अध्याय दोनों की पूरी कुंडलियाँ पढ़ते हैं — सातवाँ भाव, नवांश, आपके लग्न और चंद्र का आपसी संबंध, और आपकी दशाएँ कहाँ मिलती हैं — यही ज्योतिषी गुण के बाद देखते हैं।',
    ],
  });

  const eA = ELEMENT[pa.moonIdx % 4], eB = ELEMENT[pb.moonIdx % 4];
  const lA = SIGN_LORDS[pa.lagnaIdx], lB = SIGN_LORDS[pb.lagnaIdx];
  const r = rel(lA, lB);
  sections.push({
    id: 'temperament', title: 'अध्याय 2 · दो स्वभाव', free: false,
    teaser: `${signHi(pa.moonIdx)} राशि के साथ ${signHi(pb.moonIdx)} राशि।`,
    paragraphs: [
      `मन से (चंद्र राशि): ${nA} ${signHi(pa.moonIdx)} (${ELEMENT_HI[pa.moonIdx % 4]} तत्व) हैं, ${nB} ${signHi(pb.moonIdx)} (${ELEMENT_HI[pb.moonIdx % 4]} तत्व) — ${ELEMENT_PAIR_HI[pairKey(eA, eB)] ?? 'एक-दूसरे को पूरा करने वाला मेल'}।`,
      `नज़रिया (लग्न): ${nA} का लग्न ${signHi(pa.lagnaIdx)} (स्वामी ${planetHi(lA)}) है; ${nB} का ${signHi(pb.lagnaIdx)} (स्वामी ${planetHi(lB)})। ${r === 'friends' || r === 'the same planet' ? `दोनों लग्नेश ${r === 'friends' ? 'दोस्त' : 'एक ही ग्रह'} हैं, इसलिए आपके रोज़ के तरीके ज्योतिष के हिसाब से बिना ज़्यादा मेहनत के मेल खाते हैं।` : r === 'natural rivals' ? 'पुरानी तालिकाओं में दोनों लग्नेश एक-दूसरे के विरोधी हैं, इसलिए आपका रोज़ का तरीका अलग है — काम बाँट लें तो यही ताक़त है, टकराव सिर्फ़ होड़ में होता है।' : 'दोनों लग्नेश एक-दूसरे के लिए न दोस्त न दुश्मन हैं: आपके तरीके न टकराते हैं, न एक जैसे हैं — इन्हें आप साथ मिलकर ढालेंगे।'}`,
    ],
  });

  for (const [name, rr, id, n] of [[nA, pa, 'seventhA', 3], [nB, pb, 'seventhB', 4]] as const) {
    sections.push({
      id, title: `अध्याय ${n} · ${name}: कुंडली में शादी और साथ`, free: false,
      teaser: `${name} का सातवाँ भाव, उसका स्वामी, शुक्र, गुरु और नवांश।`,
      paragraphs: [rr.seventhText, rr.d9Text].filter(Boolean),
      rows: rr.rows,
    });
  }

  const bMoonInA = houseFrom(pa.lagnaIdx, pb.moonIdx), aMoonInB = houseFrom(pb.lagnaIdx, pa.moonIdx);
  const moonDist = houseFrom(pa.moonIdx, pb.moonIdx);
  const back = ((12 - moonDist + 2) % 12) || 12;
  sections.push({
    id: 'cross', title: 'अध्याय 5 · आपकी कुंडलियाँ कैसे मिलती हैं', free: false, terms: ['bhakoot', 'bhava'],
    teaser: `${nB} का चंद्र ${nA} के ${houseIn(bMoonInA)} में पड़ता है; ${nA} का ${nB} के ${houseIn(aMoonInB)} में।`,
    paragraphs: [
      `${nB} का चंद्र ${nA} के ${houseIn(bMoonInA)} में पड़ता है — ज्योतिष के हिसाब से ${nB} के साथ से ${nA} को मिलता है: ${MOON_IN_HOUSE_HI[bMoonInA]}।`,
      `${nA} का चंद्र ${nB} के ${houseIn(aMoonInB)} में पड़ता है — ${nA} के साथ से ${nB} को मिलता है: ${MOON_IN_HOUSE_HI[aMoonInB]}।`,
      `आपके चंद्र ${moonDist === 1 ? 'एक ही राशि में हैं' : `एक-दूसरे से ${moonDist === back ? moonDist : `${moonDist} और ${back}`} राशि की दूरी पर हैं`} (भकूट)। ${[6, 8].includes(moonDist) || [6, 8].includes(back) ? 'यह षडाष्टक (6–8) स्थिति है, जिसे परंपरा धैर्य से संभालने को कहती है — दोनों राशियों के स्वामी दोस्त हों तो इसका असर अक्सर कम हो जाता है, और गुण तालिका बताती है कि यह आप पर लागू होता है या नहीं।' : [2, 12].includes(moonDist) ? 'द्विर्द्वादश (2–12) स्थिति: ज्योतिष इसे पैसे की आदतों से जोड़ती है — शुरू में ही मिलकर बजट तय कर लें।' : 'पुराने नियमों के हिसाब से एक आसान स्थिति।'}`,
    ],
  });

  const y0 = now.getUTCFullYear() + (now.getUTCMonth() >= 10 ? 1 : 0);
  const years = Array.from({ length: 6 }, (_, i) => y0 + i);
  const ta = chartA.dashaTimeline?.length ? calendarYearForecast(chartA.dashaTimeline as unknown as MahaPeriod[], pa.lagnaIdx, years, nodesOf(chartA), 'hi') : [];
  const tb = chartB.dashaTimeline?.length ? calendarYearForecast(chartB.dashaTimeline as unknown as MahaPeriod[], pb.lagnaIdx, years, nodesOf(chartB), 'hi') : [];
  if (ta.length && tb.length) {
    const both = years.filter((_, i) => ta[i].grade !== 'mild' && (ta[i].grade === 'strong' || tb[i].grade === 'strong') && tb[i].grade !== 'mild');
    const chain = (f: { maha: string | null; antar: string | null }) => [f.maha, f.antar].filter(Boolean).map(planetHi).join('–');
    sections.push({
      id: 'timeline', title: `अध्याय 6 · आपकी साझा समय-रेखा, ${years[0]}–${years[years.length - 1]}`, free: false,
      teaser: both.length ? both.length === 1 ? '1 साल ऐसा है जिसमें आप दोनों का समय अच्छा है।' : `${both.length} साल ऐसे हैं जिनमें आप दोनों का समय अच्छा है।` : 'साल-दर-साल, साथ-साथ।',
      paragraphs: ['साल-दर-साल दोनों की चल रही दशा और वह ज़िंदगी के किस हिस्से पर असर डालती है। जिन सालों को दोनों के लिए अच्छा बताया गया है, वे साथ के बड़े कदमों के लिए सही हैं — घर बदलना, कोई बड़ी ख़रीद, परिवार की प्लानिंग।'],
      rows: years.map((y, i) => ({ label: String(y), note: yearNote(nA, nB, ta[i].grade, tb[i].grade, both.includes(y), true), value: `${nA}: ${ta[i].areaLocal} (${chain(ta[i])}) · ${nB}: ${tb[i].areaLocal} (${chain(tb[i])})${both.includes(y) ? ' · दोनों के लिए अच्छा' : ''}` })),
      terms: ['dasha'],
    });
  }

  const weak = [...gm.kootas].sort((x, y) => x.score / x.max - y.score / y.max).slice(0, 3);
  const best = [...gm.kootas].sort((x, y) => y.score / y.max - x.score / x.max || y.max - x.max)[0];
  sections.push({
    id: 'together', title: 'अध्याय 7 · साथ मिलकर रिश्ते को मज़बूत बनाना', free: false,
    teaser: `दोनों कुंडलियों से आसान कदम, पहले आपके तीन सबसे कम कूट (${weak.map(kHi).join(', ')})।`,
    terms: ['koota', 'bhava'],
    rows: [
      { label: `आपकी ताक़त: ${kHi(best)} (${best.score}/${best.max})`, value: 'इस बात में आप दोनों का मेल पहले से अच्छा है। कोई और बात मुश्किल लगे तो इसी का सहारा लें।' },
      ...weak.map(k => ({ label: `${kHi(k)} (${k.score}/${k.max})`, value: TIPS_HI[k.key] ?? 'खुलकर बात करें और एक-दूसरे को समय दें।' })),
      { label: `${nA} को साथी से क्या चाहिए`, value: `सातवें भाव (${signHi((pa.lagnaIdx + 6) % 12)}) के हिसाब से: ${NEED_HI[(pa.lagnaIdx + 6) % 4]}।` },
      { label: `${nB} को साथी से क्या चाहिए`, value: `सातवें भाव (${signHi((pb.lagnaIdx + 6) % 12)}) के हिसाब से: ${NEED_HI[(pb.lagnaIdx + 6) % 4]}।` },
      { label: 'रोज़ के फ़ैसले', value: r === 'natural rivals' ? 'आप दोनों के काम करने के तरीके अलग हैं। तय कर लें कि किस बात का फ़ैसला कौन लेगा, और दूसरे का तरीका बदलने से पहले पूछें।' : 'आप दोनों के तरीके आपस में आराम से चलते हैं। फिर भी पैसे, मायके-ससुराल और घर के कामों पर एक बार साथ बैठकर तय कर लें।' },
    ],
  });

  sections.push({
    id: 'remedies', title: 'अध्याय 8 · उपाय', free: true, terms: ['nadi', 'gana', 'manglik'],
    teaser: 'उपाय मिलान और मांगलिक पेजों पर दिए गए हैं।',
    paragraphs: ['आपके मिलान के उपाय मुफ़्त मिलान पेज पर दिए गए हैं — मांगलिक और नाड़ी के उपाय, पहले आसान वाले। आप अपनी श्रद्धा और सुविधा के अनुसार इन्हें अपना सकते हैं। रत्न पहनने से पहले किसी अच्छे ज्योतिषी से दोनों की पूरी कुंडली ज़रूर दिखाएँ।'],
  });

  return {
    version: 1, lang: 'hi',
    generatedAt: now.toISOString(),
    summary: { lagna: `${signHi(pa.lagnaIdx)} और ${signHi(pb.lagnaIdx)}`, moonSign: `${signHi(pa.moonIdx)} और ${signHi(pb.moonIdx)}`, nakshatra: `${nakHi(chartA.nakshatra.nakshatra)} और ${nakHi(chartB.nakshatra.nakshatra)}`, pada: 0, mahadasha: `${gm.total}/36`, antardasha: compat },
    sections,
  };
}
