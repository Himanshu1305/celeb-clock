/**
 * Deeper Career Analysis report (Part I.12, paid-depth feature).
 *
 * Extends the decisive-but-bounded method to career specifically, combining the
 * already-validated engines: 10th house + its lord's placement/strength, the
 * Dasamsa (D10) career varga, career-relevant Yogas (Part G: Raj Yoga, Budha-Aditya,
 * Pancha Mahapurusha), and career-timing windows (D-Fix3, generalised significators).
 * Fully DETERMINISTIC — no LLM — so every fact and date is exact by construction.
 */
import type { BirthChartResult } from './calculateBirthChart';
import { SIGN_LORDS } from './engine/sthanaBala';
import { shadbalaCategory } from './strengthScale';
import { categoryTiming, describeWindow, type ActivationWindow } from './yogaTiming';
import { planetHi, signHi, houseIn, rangeHi, yogaHi, YOGA_GRADE_HI, type ReportLang } from './reportHi';

const CAREER_YOGAS = ['Raj Yoga', 'Budha-Aditya', 'Ruchaka', 'Bhadra', 'Hamsa', 'Malavya', 'Sasa', 'Dhana'];
const strengthWord = (cat?: string) => (cat === 'strong' ? 'strong' : cat === 'weak' ? 'gentle' : 'moderately strong');

export interface CareerReport {
  tenthHouse: { sign: string; lord: string; lordSign: string; lordHouse: number; lordStrength: string; analysis: string };
  occupants: Array<{ planet: string; strength: string }>;
  dasamsa: { tenthLordD10: string; sunD10: string; lagnaD10: string | null; analysis: string };
  yogas: Array<{ name: string; grade: string; summary: string }>;
  timing: { significators: string[]; windows: Array<{ describe: string; range: string; status: string }>; next: string | null; note: string };
  verdict: string;
  methodology: string;
  disclaimer: string;
}

export function buildCareerReport(chart: BirthChartResult, now: Date = new Date(), lang: ReportLang = 'en'): CareerReport {
  const lagnaIdx = chart.lagna.rashiIndex;
  const RASHI = ['Mesha', 'Vrisha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
  const tenthSignIdx = (lagnaIdx + 9) % 12;
  const tenthSign = RASHI[tenthSignIdx];
  const lord = SIGN_LORDS[tenthSignIdx];
  const byName: Record<string, BirthChartResult['planets'][number]> = {};
  for (const p of chart.planets) byName[p.name] = p;
  const lordP = byName[lord];
  const lordStrengthCat = chart.shadbala?.[lord] ? shadbalaCategory(lord, chart.shadbala[lord].total) : undefined; // K9: shared scale
  const lordStrength = strengthWord(lordStrengthCat);

  const occupants = chart.planets.filter(p => p.house === 10).map(p => ({
    planet: p.name, strength: strengthWord(chart.shadbala?.[p.name] ? shadbalaCategory(p.name, chart.shadbala[p.name].total) : undefined),
  }));

  const tenthAnalysis = `Your 10th house of career and public standing is ${tenthSign}, ruled by ${lord}. ${lord} sits in your ${ordinal(lordP?.house ?? 10)} house in ${lordP?.sign ?? tenthSign} with ${lordStrength} strength — so your professional direction is shaped most by where ${lord} operates${occupants.length ? `, with ${occupants.map(o => o.planet).join(' and ')} placed directly in the 10th adding ${occupants.length > 1 ? 'their' : 'its'} tone.` : '.'}`;

  const d10 = chart.divisionalCharts.d10 || {};
  const dasamsa = {
    tenthLordD10: d10[lord] || '—', sunD10: d10.Sun || '—', lagnaD10: d10.Lagna || null,
    analysis: `In the Dasamsa (D10), the dedicated career chart, your 10th lord ${lord} falls in ${d10[lord] || '—'} and the Sun (the natural significator of career and authority) in ${d10.Sun || '—'}. The D10 refines the career promise of the main chart and is weighed as one classical layer, not the whole verdict.`,
  };

  const yogas = (chart.yogas || []).filter(y => CAREER_YOGAS.some(c => y.name.includes(c))).map(y => ({ name: y.name, grade: y.grade, summary: y.summary }));

  const t = categoryTiming(chart, 'career', now);
  const up = t.windows.filter(w => w.status !== 'past').slice(0, 3);
  const timing = {
    significators: t.significators,
    windows: up.map(w => ({ describe: describeWindow(w), range: fmtRange(w), status: w.status })),
    next: t.next ? describeWindow(t.next) : null,
    note: 'Career-timing windows are the classical activation periods (10th-house lord and any planet in the 10th) from your Vimshottari Dasha — real date ranges framed as likelihood, never a guarantee.',
  };

  // Decisive-but-bounded verdict synthesised from the real data.
  const strongYoga = yogas.find(y => y.grade === 'full' || y.grade === 'strong');
  const verdict = [
    `Reading these together: with a ${lordStrength} 10th lord ${lord} in your ${ordinal(lordP?.house ?? 10)} house${occupants.length ? ` and ${occupants.map(o => o.planet).join('/')} in the 10th` : ''}, your chart leans toward ${careerLean(lord, lordP?.house ?? 10)}.`,
    strongYoga ? `The ${strongYoga.name} (${strongYoga.grade}) is genuine supporting evidence for rise in standing.` : yogas.length ? `Career-relevant Yogas are present but at a moderate/partial grade, so treat them as support rather than a promise.` : `No strong career-specific Yoga stands out, so steady effort matters more than a single chart promise here.`,
    t.next ? `Your strongest upcoming professional window is your ${describeWindow(t.next)} — the classically most supported period for a move.` : `Your strongest career windows are not in the near future; steady consolidation suits the current period.`,
  ].join(' ');

  // Methodology note (Item 2) — generated from the REAL factors used, in plain words.
  const methodology = `Here's what this report is actually built from: your 10th house of career (${tenthSign}) and the planet that rules it, ${lord} — placed in your ${ordinal(lordP?.house ?? 10)} house and ${lordStrength} right now (by the classical Shadbala strength measure); the Dasamsa (D10), the dedicated "career" sub-chart; ${yogas.length ? `your career-relevant Yoga${yogas.length > 1 ? 's' : ''} (${yogas.map(y => `${y.name} [${y.grade}]`).join(', ')})` : `the fact that no single career-specific Yoga stands out in your chart`}; and the real timing windows from your Vimshottari Dasha (the ${t.significators.join(', ')} periods). We didn't use a generic template — every line above comes from these specific placements.`;

  if (lang === 'hi') {
    // Dec 2026: Hindi for the paid report — the same facts, written natively.
    const SW: Record<string, string> = { strong: 'बलवान', gentle: 'हल्के बल वाला', 'moderately strong': 'मध्यम बली' };
    const lh = lordP?.house ?? 10;
    const occ = occupants.map(o => planetHi(o.planet)).join(' और ');
    const tenthHi = `करियर और प्रतिष्ठा का आपका दसवाँ भाव ${signHi(tenthSign)} राशि है, जिसका स्वामी ${planetHi(lord)} है। ${planetHi(lord)} आपके ${houseIn(lh)} में ${signHi(lordP?.sign ?? tenthSign)} राशि में ${SW[lordStrength]} है — इसलिए आपके काम की दिशा सबसे ज़्यादा इसी से तय होती है कि ${planetHi(lord)} कहाँ काम कर रहा है${occupants.length ? `, और दसवें भाव में बैठे ${occ} अपना रंग जोड़ते हैं।` : '।'}`;
    const d10Hi = `करियर की विशेष कुंडली दशमांश (D10) में आपका दशमेश ${planetHi(lord)} ${signHi(d10[lord])} में है और सूर्य (करियर और अधिकार का स्वाभाविक कारक) ${signHi(d10.Sun)} में। D10 मुख्य कुंडली के करियर संकेत को और साफ़ करता है और इसे पूरे निष्कर्ष की बजाय एक परंपरागत परत की तरह तौला जाता है।`;
    const nextHi = (w: ActivationWindow) => `${planetHi(w.planet)} ${w.level === 'maha' ? 'महादशा' : 'अंतर्दशा'} (${rangeHi(w)})`;
    const verdictHi = [
      `इन सबको साथ पढ़ें तो: ${SW[lordStrength]} दशमेश ${planetHi(lord)} आपके ${houseIn(lh)} में${occupants.length ? ` और दसवें भाव में ${occ}` : ''} होने से आपकी कुंडली ${CAREER_LEAN_HI[lord] ?? 'अपने स्वाभाविक क्षेत्रों'}${HOUSE_LEAN_HI[lh] ? ` की ओर, ${HOUSE_LEAN_HI[lh]} के ज़रिए,` : ' की ओर'} झुकती है।`,
      strongYoga ? `${yogaHi(strongYoga.name)} (${YOGA_GRADE_HI[strongYoga.grade] ?? strongYoga.grade}) पद में उन्नति का वास्तविक सहायक प्रमाण है।` : yogas.length ? 'करियर से जुड़े योग हैं, पर मध्यम या आंशिक स्तर के — उन्हें वादा नहीं, सहारा समझें।' : 'करियर का कोई विशेष प्रबल योग नहीं दिखता, इसलिए यहाँ किसी एक संकेत से ज़्यादा लगातार मेहनत मायने रखती है।',
      t.next ? `आपकी अगली सबसे मज़बूत पेशेवर अवधि ${nextHi(t.next)} है — बदलाव के लिए परंपरा के अनुसार सबसे सहायक समय।` : 'करियर की सबसे मज़बूत अवधियाँ निकट भविष्य में नहीं हैं; अभी स्थिरता और मज़बूती लाने का समय है।',
    ].join(' ');
    return {
      tenthHouse: { sign: tenthSign, lord, lordSign: lordP?.sign ?? tenthSign, lordHouse: lh, lordStrength, analysis: tenthHi },
      occupants, dasamsa: { ...dasamsa, analysis: d10Hi }, yogas, timing, verdict: verdictHi, methodology,
      disclaimer: 'यह करियर की प्रवृत्तियों और समय की परंपरागत पढ़ाई है — निर्णय में मदद, कोई गारंटी नहीं।',
    };
  }

  return {
    tenthHouse: { sign: tenthSign, lord, lordSign: lordP?.sign ?? tenthSign, lordHouse: lordP?.house ?? 10, lordStrength, analysis: tenthAnalysis },
    occupants, dasamsa, yogas, timing, verdict, methodology,
    disclaimer: 'This is a classical, evidence-based reading of career tendencies and timing — a decision-support layer, not a guarantee or a substitute for your own judgement. Dates are real computed Dasha windows describing when classical support is highest, not fixed outcomes.',
  };
}

function ordinal(n: number): string { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
function fmtRange(w: ActivationWindow): string { const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; const f = (iso: string) => { const d = new Date(iso); return `${M[d.getUTCMonth()]} ${d.getUTCFullYear()}`; }; return `${f(w.start)} – ${f(w.end)}`; }
function careerLean(lord: string, house: number): string {
  const byLord: Record<string, string> = { Sun: 'authority, government or leadership roles', Moon: 'public-facing, caring or fluid roles', Mars: 'engineering, defence, surgery or driven independent work', Mercury: 'communication, analysis, commerce or writing', Jupiter: 'teaching, advisory, law or finance', Venus: 'creative, relational, design or luxury fields', Saturn: 'structured, service, labour or long-haul institutional work' };
  const byHouse: Record<number, string> = { 1: 'self-driven, front-line work', 3: 'communication and self-effort', 6: 'service, competition and problem-solving', 7: 'partnership and client-facing work', 9: 'ethics, teaching and long-distance connections', 10: 'visible authority and status', 11: 'networks and large organisations' };
  return `${byLord[lord] || 'its natural fields'}${byHouse[house] ? `, expressed through ${byHouse[house]}` : ''}`;
}

const CAREER_LEAN_HI: Record<string, string> = { Sun: 'अधिकार, सरकारी या नेतृत्व वाली भूमिकाओं', Moon: 'लोगों से जुड़े, देखभाल वाले या बदलते रहने वाले कामों', Mars: 'इंजीनियरिंग, रक्षा, सर्जरी या जोश वाले स्वतंत्र काम', Mercury: 'संवाद, विश्लेषण, व्यापार या लेखन', Jupiter: 'शिक्षण, सलाह, क़ानून या वित्त', Venus: 'रचनात्मक, संबंधों वाले, डिज़ाइन या विलासिता के क्षेत्रों', Saturn: 'व्यवस्थित, सेवा, श्रम या लंबे संस्थागत काम' };
const HOUSE_LEAN_HI: Record<number, string> = { 1: 'ख़ुद आगे बढ़कर किए गए काम', 3: 'संवाद और अपने प्रयास', 6: 'सेवा, प्रतिस्पर्धा और समस्या-समाधान', 7: 'साझेदारी और ग्राहकों से जुड़ा काम', 9: 'नैतिकता, शिक्षण और दूर के संबंधों', 10: 'दिखने वाले अधिकार और पद', 11: 'संपर्कों और बड़ी संस्थाओं' };
