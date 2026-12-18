/**
 * Life-area readings — Growth P2 (P2-4/P2-5, improvements GP2-LIFE-SECTIONS):
 * Wealth & finances, Education & learning, Foreign travel & settlement, and
 * Health & vitality. Each is a graded (strong/moderate/mild) indication built
 * from the real chart — the relevant house lords' Shadbala strength and the
 * benefic/malefic occupants — reasoned and attributed to the tradition (Rule 7).
 *
 * Audit K10 (calibration): grades used to come out "strong" for most charts (education
 * 89%, foreign 86%, health 77% on a 400-chart sample) because every planet at ≥300
 * virupas counted as strong. Planet strength now comes from the ONE shared scale
 * (strengthScale.ts: classical per-planet minimums; strong = ≥1.25× the minimum). The
 * area cut-offs below are unchanged. On the same 400-chart sample (seeded random births
 * 1950–2009, 8 cities) the share graded "strong" is now: wealth 19%, education 25%,
 * foreign 25%, health 16% (mild 37% / 22% / 26% / 43%).
 *
 * Audit K11 (BPHS Shadbala rework + Sun's classical minimum 390): re-checked on the same
 * 400-chart sample. Method: an area's cut-offs are re-fitted ONLY if a grade's share moved
 * by more than 10 percentage points; the new cut-offs are the discrete score steps whose
 * shares are closest (least squares) to the K10-calibrated shares. Before → after K11
 * (strong / moderate / mild): wealth 19/45/37 → 18/50/32, education 24/54/22 → 20/59/21,
 * foreign 26/49/26 → 26/53/22 (all within 10 points, unchanged); health 16/42/43 →
 * 8/35/57 with the old cuts, so health was re-fitted to strong ≥ 2.5, moderate ≥ 1
 * → 13/50/37.
 *
 * Health is strictly WELLBEING framing: "areas to care for", never a diagnosis,
 * never an illness or a date; always points to a doctor (Rule 7). No LLM.
 */
import type { BirthChartResult } from './calculateBirthChart';
import { SIGN_LORDS } from './engine/sthanaBala';
import { shadbalaCategory } from './strengthScale';
import { planetHi, houseIn, HOUSE_ORD_HI, type ReportLang } from './reportHi';

const BENEFIC = new Set(['Jupiter', 'Venus', 'Mercury', 'Moon']);
const MALEFIC = new Set(['Saturn', 'Mars', 'Rahu', 'Ketu', 'Sun']);

export type AreaGrade = 'strong' | 'moderate' | 'mild';

export interface LifeAreaReading {
  key: 'wealth' | 'education' | 'foreign' | 'health';
  label: string;
  grade: AreaGrade;
  lead: string;      // the clear answer first
  reason: string;    // the reason from the chart
  meaning: string;   // what it means / what to do or expect
}

function strengthCat(chart: BirthChartResult, planet: string): 'strong' | 'moderate' | 'weak' {
  // K9: the one shared scale (classical per-planet minimums), same as the AI reading.
  return shadbalaCategory(planet, chart.shadbala?.[planet]?.total);
}

/** Lord of a house (1-based) given the lagna. */
function houseLord(chart: BirthChartResult, house: number): string {
  const signIdx = (chart.lagna.rashiIndex + (house - 1)) % 12;
  return SIGN_LORDS[signIdx];
}

function occupantsOf(chart: BirthChartResult, house: number) {
  return chart.planets.filter(p => p.house === house).map(p => p.name);
}

/** Score a set of houses: lords' strength + benefic/malefic occupants → grade. */
function assess(chart: BirthChartResult, houses: number[], lang: ReportLang = 'en'): { grade: AreaGrade; score: number; lords: string[]; benefics: string[]; malefics: string[] } {
  let score = 0;
  const lords: string[] = [];
  const benefics: string[] = [];
  const malefics: string[] = [];
  for (const h of houses) {
    const lord = houseLord(chart, h);
    lords.push(lord);
    const cat = strengthCat(chart, lord);
    score += cat === 'strong' ? 2 : cat === 'moderate' ? 1 : 0;
    for (const occ of occupantsOf(chart, h)) {
      const at = lang === 'hi' ? `${HOUSE_ORD_HI[h]} भाव में ${planetHi(occ)}` : `${occ} in the ${ordinal(h)}`;
      if (BENEFIC.has(occ)) { score += 1; benefics.push(at); }
      else if (MALEFIC.has(occ)) { score -= 0.5; malefics.push(at); }
    }
  }
  const max = houses.length * 2 + 2; // rough ceiling
  const rel = score / Math.max(1, max);
  const grade: AreaGrade = rel >= 0.6 ? 'strong' : rel >= 0.3 ? 'moderate' : 'mild';
  return { grade, score, lords: [...new Set(lords)], benefics, malefics };
}

function ordinal(n: number): string { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
const gradeWord = (g: AreaGrade) => g === 'strong' ? 'a strong' : g === 'moderate' ? 'a moderate' : 'a mild';

export function buildLifeAreas(chart: BirthChartResult, lang: ReportLang = 'en'): LifeAreaReading[] {
  if (lang === 'hi') return buildLifeAreasHi(chart);
  const out: LifeAreaReading[] = [];

  // Wealth & finances — 2nd (savings) + 11th (gains).
  {
    const a = assess(chart, [2, 11]);
    out.push({
      key: 'wealth', label: 'Wealth & finances', grade: a.grade,
      lead: `Vedic astrology reads ${gradeWord(a.grade)} indication for wealth-building in your chart.`,
      reason: `Your 2nd house of accumulated wealth (lord ${houseLord(chart, 2)}) and 11th house of gains (lord ${houseLord(chart, 11)}) carry ${a.grade} support${a.benefics.length ? `, helped by ${a.benefics.join(' and ')}` : ''}${a.malefics.length ? `; ${a.malefics.join(' and ')} ${a.malefics.length > 1 ? 'ask' : 'asks'} for discipline` : ''}.`,
      meaning: a.grade === 'strong'
        ? 'The tradition reads this as a natural capacity to earn and hold wealth — the work is to channel it with a plan, not to chase it.'
        : a.grade === 'moderate'
          ? 'Steady, planned saving suits your chart better than speculation; wealth tends to build through consistent effort rather than windfalls.'
          : 'This is the area that rewards the most conscious habit-building — budgeting and steady saving matter more here than any single opportunity. Not a limit, a cue.',
    });
  }

  // Education & learning — 4th (foundation) + 5th (intelligence) + 9th (higher learning).
  {
    const a = assess(chart, [4, 5, 9]);
    const mercury = strengthCat(chart, 'Mercury'), jupiter = strengthCat(chart, 'Jupiter');
    out.push({
      key: 'education', label: 'Education & learning', grade: a.grade,
      lead: `Vedic astrology reads ${gradeWord(a.grade)} indication for education and learning.`,
      reason: `Your 4th (foundation), 5th (intelligence) and 9th (higher learning) houses carry ${a.grade} support; Mercury (analysis) is ${mercury} and Jupiter (wisdom) is ${jupiter}${a.benefics.length ? `, with ${a.benefics.join(' and ')}` : ''}.`,
      meaning: a.grade === 'strong'
        ? 'A naturally supportive chart for study — formal qualifications and continued learning tend to come well; lean into it.'
        : a.grade === 'moderate'
          ? 'Learning goes best with structure and a clear goal; your chart supports steady academic progress, especially in your stronger-planet subjects.'
          : 'Learning rewards patience and a method that fits you; don\'t read a mild indication as a ceiling — many thrive academically with the right support and persistence.',
    });
  }

  // Foreign travel & settlement — 12th (foreign lands) + 9th (long journeys) + 3rd (movement).
  {
    const a = assess(chart, [12, 9, 3]);
    const rahu = chart.planets.find(p => p.name === 'Rahu');
    const rahuForeign = rahu && [12, 9, 3, 7].includes(rahu.house);
    out.push({
      key: 'foreign', label: 'Foreign travel & settlement', grade: a.grade,
      lead: `Vedic astrology reads ${gradeWord(a.grade)} indication for foreign travel or settlement.`,
      reason: `Your 12th (distant lands), 9th (long journeys) and 3rd (movement) houses carry ${a.grade} support${rahuForeign ? `, and Rahu — the classical significator of foreign connection — sits in your ${ordinal(rahu!.house)} house, which strengthens the pull abroad` : ''}.`,
      meaning: a.grade === 'strong'
        ? 'The tradition reads clear promise of meaningful time abroad — study, work or settlement overseas are well supported if you pursue them.'
        : a.grade === 'moderate'
          ? 'Travel and periods abroad are supported, often tied to work or study; the door opens with effort rather than on its own.'
          : 'Foreign ties are a milder theme — travel is of course still open to you; it simply isn\'t one of the chart\'s headline pulls.',
    });
  }

  // Health & vitality — 1st (body) + Sun (vitality) + Moon (mind). Wellbeing only.
  {
    const lagnaLord = houseLord(chart, 1);
    const lagnaCat = strengthCat(chart, lagnaLord);
    const sunCat = strengthCat(chart, 'Sun'), moonCat = strengthCat(chart, 'Moon');
    const sixth = occupantsOf(chart, 6), eighth = occupantsOf(chart, 8);
    const careAreas = [...sixth, ...eighth].filter(p => MALEFIC.has(p));
    const score = (lagnaCat === 'strong' ? 2 : lagnaCat === 'moderate' ? 1 : 0) + (sunCat === 'strong' ? 1 : 0) + (moonCat === 'strong' ? 1 : 0) - careAreas.length * 0.5;
    // K11 re-fit (see header): strong ≥ 2.5, moderate ≥ 1 (was 3 / 1.5).
    const grade: AreaGrade = score >= 2.5 ? 'strong' : score >= 1 ? 'moderate' : 'mild';
    out.push({
      key: 'health', label: 'Health & vitality (wellbeing)', grade,
      lead: `Vedic astrology reads ${gradeWord(grade)} indication for natural vitality.`,
      reason: `Your 1st house of the body (lord ${lagnaLord}, ${lagnaCat}), the Sun (vitality, ${sunCat}) and the Moon (mind and rest, ${moonCat}) set the tone${careAreas.length ? `; the tradition would simply note gentle care around the themes of your ${careAreas.join(' and ')} placement` : ''}.`,
      meaning: `This is a wellbeing reading, never a diagnosis. ${grade === 'strong' ? 'Your chart suggests robust natural energy — the classic advice is simply to not take it for granted: keep good routines.' : grade === 'moderate' ? 'Steady routines of sleep, food and movement suit your chart well.' : 'Your chart gently suggests prioritising rest, routine and stress management.'} Nothing here predicts any illness or event, and it must never influence a medical decision — for anything health-related, please see a qualified doctor.`,
    });
  }

  return out;
}

// ── Dec 2026: Hindi, written natively for the paid reports (same grades and facts as above).
const GRADE_HI: Record<AreaGrade, string> = { strong: 'मज़बूत', moderate: 'मध्यम', mild: 'हल्का' };
const CAT_HI = { strong: 'बलवान', moderate: 'मध्यम', weak: 'कमज़ोर' } as const;
function buildLifeAreasHi(chart: BirthChartResult): LifeAreaReading[] {
  const out: LifeAreaReading[] = [];
  const joinHi = (xs: string[]) => xs.join(' और ');
  {
    const a = assess(chart, [2, 11], 'hi');
    out.push({
      key: 'wealth', label: 'पैसा और कमाई', grade: a.grade,
      lead: `वैदिक ज्योतिष के हिसाब से आपकी कुंडली में पैसा जोड़ने का ${GRADE_HI[a.grade]} इशारा है।`,
      reason: `जमा पैसे का दूसरा भाव (स्वामी ${planetHi(houseLord(chart, 2))}) और कमाई का ग्यारहवाँ भाव (स्वामी ${planetHi(houseLord(chart, 11))}) ${GRADE_HI[a.grade]} साथ देते हैं${a.benefics.length ? `; ${joinHi(a.benefics)} से मदद मिलती है` : ''}${a.malefics.length ? `; ${joinHi(a.malefics)} अनुशासन माँगते हैं` : ''}।`,
      meaning: a.grade === 'strong'
        ? 'ज्योतिष इसे कमाने और पैसा टिकाए रखने की कुदरती काबिलियत मानती है — बस इसे प्लानिंग से सही दिशा देनी है, इसके पीछे भागना नहीं।'
        : a.grade === 'moderate'
          ? 'सट्टे की बजाय प्लान के साथ, हर महीने की बचत आपकी कुंडली को सूट करती है; पैसा अचानक फ़ायदे से नहीं, लगातार मेहनत से बनता है।'
          : 'इस मामले में सोच-समझकर बनाई आदतें सबसे ज़्यादा फल देती हैं — किसी एक मौके से ज़्यादा बजट और नियमित बचत मायने रखते हैं। यह कोई रोक नहीं, बस एक इशारा है।',
    });
  }
  {
    const a = assess(chart, [4, 5, 9], 'hi');
    const mercury = strengthCat(chart, 'Mercury'), jupiter = strengthCat(chart, 'Jupiter');
    out.push({
      key: 'education', label: 'शिक्षा और पढ़ाई', grade: a.grade,
      lead: `वैदिक ज्योतिष के हिसाब से आपकी कुंडली में पढ़ाई-लिखाई का ${GRADE_HI[a.grade]} इशारा है।`,
      reason: `चौथा (नींव), पाँचवाँ (समझ) और नौवाँ (बड़ी पढ़ाई) भाव ${GRADE_HI[a.grade]} साथ देते हैं; बुध (सोचने-समझने की ताक़त) ${CAT_HI[mercury]} है और गुरु (ज्ञान) ${CAT_HI[jupiter]} है${a.benefics.length ? `, साथ में ${joinHi(a.benefics)}` : ''}।`,
      meaning: a.grade === 'strong'
        ? 'पढ़ाई के लिए अच्छी कुंडली — डिग्री और आगे की पढ़ाई आसानी से आती है; इसका पूरा फ़ायदा उठाएँ।'
        : a.grade === 'moderate'
          ? 'पढ़ाई सही तरीके और साफ़ लक्ष्य के साथ सबसे अच्छी चलती है; आपकी कुंडली लगातार आगे बढ़ने में साथ देती है, ख़ासकर उन विषयों में जिनके ग्रह मज़बूत हैं।'
          : 'पढ़ाई धैर्य और अपने तरीके से फल देती है; हल्के इशारे को रुकावट न समझें — सही मदद और लगन से बहुत लोग पढ़ाई में आगे बढ़ते हैं।',
    });
  }
  {
    const a = assess(chart, [12, 9, 3], 'hi');
    const rahu = chart.planets.find(p => p.name === 'Rahu');
    const rahuForeign = rahu && [12, 9, 3, 7].includes(rahu.house);
    out.push({
      key: 'foreign', label: 'विदेश यात्रा और बसना', grade: a.grade,
      lead: `वैदिक ज्योतिष के हिसाब से आपकी कुंडली में विदेश यात्रा या विदेश में बसने का ${GRADE_HI[a.grade]} इशारा है।`,
      reason: `बारहवाँ (दूर देश), नौवाँ (लंबी यात्राएँ) और तीसरा (आना-जाना) भाव ${GRADE_HI[a.grade]} साथ देते हैं${rahuForeign ? `, और विदेश से जुड़ा ग्रह राहु आपके ${houseIn(rahu!.house)} में है, जो विदेश की ओर खिंचाव बढ़ाता है` : ''}।`,
      meaning: a.grade === 'strong'
        ? 'ज्योतिष के हिसाब से विदेश में अच्छा समय बिताने का साफ़ इशारा है — अगर आप चाहें तो विदेश में पढ़ाई, काम या बसने का अच्छा साथ है।'
        : a.grade === 'moderate'
          ? 'यात्रा और विदेश में समय का साथ है, अक्सर काम या पढ़ाई से जुड़ा; रास्ता अपने-आप नहीं, कोशिश से खुलता है।'
          : 'विदेश संबंध हल्का विषय है — यात्रा तो खुली ही है; बस यह कुंडली के मुख्य संकेतों में से नहीं है।',
    });
  }
  {
    const lagnaLord = houseLord(chart, 1);
    const lagnaCat = strengthCat(chart, lagnaLord);
    const sunCat = strengthCat(chart, 'Sun'), moonCat = strengthCat(chart, 'Moon');
    const careAreas = [...occupantsOf(chart, 6), ...occupantsOf(chart, 8)].filter(p => MALEFIC.has(p));
    const score = (lagnaCat === 'strong' ? 2 : lagnaCat === 'moderate' ? 1 : 0) + (sunCat === 'strong' ? 1 : 0) + (moonCat === 'strong' ? 1 : 0) - careAreas.length * 0.5;
    const grade: AreaGrade = score >= 2.5 ? 'strong' : score >= 1 ? 'moderate' : 'mild';
    out.push({
      key: 'health', label: 'सेहत और ऊर्जा', grade,
      lead: `वैदिक ज्योतिष के हिसाब से आपकी कुदरती एनर्जी का ${GRADE_HI[grade]} इशारा है।`,
      reason: `शरीर का पहला भाव (स्वामी ${planetHi(lagnaLord)}, ${CAT_HI[lagnaCat]}), सूर्य (एनर्जी, ${CAT_HI[sunCat]}) और चंद्र (मन और आराम, ${CAT_HI[moonCat]}) इसका हाल तय करते हैं${careAreas.length ? `; परंपरा बस ${joinHi(careAreas.map(planetHi))} की स्थिति से जुड़े विषयों में थोड़ी देखभाल की बात कहती है` : ''}।`,
      meaning: `यह सेहत का ध्यान रखने की बात है, कोई जाँच या इलाज नहीं। ${grade === 'strong' ? 'आपकी कुंडली अच्छी कुदरती एनर्जी दिखाती है — सलाह बस इतनी है कि इसे हल्के में न लें: अच्छा रूटीन बनाए रखें।' : grade === 'moderate' ? 'नींद, खाने और कसरत का नियमित रूटीन आपकी कुंडली को सूट करता है।' : 'आपकी कुंडली आराम, रूटीन और तनाव संभालने को पहले रखने की बात कहती है।'} इसमें किसी बीमारी या घटना की भविष्यवाणी नहीं है, और इलाज का कोई भी फ़ैसला इसके भरोसे न लें — सेहत की किसी भी बात के लिए डॉक्टर से मिलें।`,
    });
  }
  return out;
}
