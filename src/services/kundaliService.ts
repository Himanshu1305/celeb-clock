/**
 * Client-side Kundali service. The heavy sidereal computation runs server-side
 * (`/api/kundali`, Node + astronomy-engine, Lahiri sidereal); this wrapper fetches it
 * and builds a plain-language interpretation. ProKerala is a fallback only.
 */
import { NAKSHATRA_MEANINGS } from '@/lib/vedic/nakshatraMeanings';
import { glossInline } from '@/lib/vedic/termDefinitions';
import { birthQuery, type BirthPlaceLike } from '@/lib/timezone/clientBirth';
import type { BirthTimezone } from '@/lib/timezone/birthTimezone';
import { buildChartBasis, type ChartBasis } from '@/lib/vedic/chartBasis';
import type { BirthTimeEdge } from '@/lib/vedic/birthTimeEdgeNote';

/** B21: ayanamsa choices offered on /kundali (the server default is Lahiri). */
export type AyanamsaId = 'lahiri' | 'raman' | 'kp' | 'tropical';
export const AYANAMSA_OPTIONS: Array<{ id: AyanamsaId; label: string }> = [
  { id: 'lahiri', label: 'Lahiri (Chitrapaksha) — India’s standard' },
  { id: 'raman', label: 'B.V. Raman' },
  { id: 'kp', label: 'Krishnamurti (KP)' },
  { id: 'tropical', label: 'Sayana (tropical, Western zodiac)' },
];
export interface KundaliPlanet { name: string; sign: string; signIndex: number; house: number; longitude: number; retrograde: boolean; combust?: boolean }
export interface KundaliData {
  lagna: { sign: string; signIndex: number; degrees: number };
  planets: KundaliPlanet[];
  nakshatra: { nakshatra: string; nakshatra_devanagari: string; pada: number; confidence: string; is_boundary: boolean };
  rashi: string | null;
  rashi_devanagari: string | null;
  /** Dec 2026: Hindu month + Samvat at birth. */
  birthSamvat?: { vikramSamvat: number; shakaSamvat: number; amanta: string; purnimanta: string; paksha: 'Shukla' | 'Krishna' } | null;
  dasha: { mahadasha: string; antardasha: string } | null;
  /** Zone + offset the server applied for this birth (fix-timezone-accuracy). */
  birthTimezone?: BirthTimezone;
  /** Full-lifetime Vimshottari timeline (Maha level + nested Antar), from the engine.
   *  Used by DashaDeepDive to compute the deeper levels (Pratyantar/Sookshma/Prana) on demand. */
  dashaTimeline?: Array<{ lord: string; start: string; end: string; antardashas?: Array<{ lord: string; start: string; end: string }> }>;
  requires_birth_time: boolean;
  /** Engine warnings, e.g. POLAR_LATITUDE (K17: shown as a banner on the chart). */
  warnings?: Array<{ code: string; message?: string }>;
  /** K13: Navamsa (D9) and Dasamsa (D10) charts, same shape the chart component draws. */
  divisionalCharts?: {
    d9: { lagnaSignIndex: number; planets: Array<{ name: string; signIndex: number; house: number }> } | null;
    d10: { lagnaSignIndex: number; planets: Array<{ name: string; signIndex: number; house: number }> } | null;
  };
  /** Batch 7 W3: all sixteen divisional charts (D1…D60). `timeSensitive` lists the points
   *  (Lagna / planets) whose sign in that varga changes within ±5 minutes of the birth time. */
  shodashvarga?: Array<{
    key: string; division: number; lagnaSignIndex: number;
    planets: Array<{ name: string; signIndex: number; house: number }>;
    timeSensitive: string[];
    /** Dec 2026: points within 0°10′ of a sign edge in this varga (other software may differ). */
    nearEdge?: Array<{ point: string; arcmin: number; otherSign: number }>;
  }> | null;
  /** Batch 8: Lagna / Moon birth-time edges (see src/lib/vedic/engine/birthTimeEdge.ts). */
  birthTimeEdges?: BirthTimeEdge[] | null;
  /** Batch 10: Yogini Dasha (src/lib/vedic/engine/yoginiDasha.ts) — Mahadashas; Antardashas derived client-side. */
  yoginiDasha?: {
    nakshatraNumber: number; startYogini: string; fractionElapsed?: number; balanceYears: number; yearDays: number;
    mahadashas: Array<{ yogini: string; lord: string; years: number; start: string; end: string }>;
  } | null;
  /** Batch 10: Ashtakavarga — BAV per planet and SAV, both indexed by sign (0 = Aries). */
  ashtakavarga?: { bav: Record<string, number[]>; sav: number[]; lagnaSignIndex: number } | null;
  /** B21: present when a non-Lahiri ayanamsa was asked for. */
  ayanamsa?: { id: AyanamsaId; name: string; valueDeg: number };
  /** Dec 2026: 'true' when the true (osculating) Rahu/Ketu was asked for; absent = mean node. */
  nodeMethod?: NodeMethod;
  /** Dec 2026: Lahiri ayanamsa at birth (default-settings responses). */
  ayanamsaValueDeg?: number;
}

export type NodeMethod = 'mean' | 'true';

export const hasProkeralaKey = (): boolean =>
  !!(import.meta as any)?.env?.VITE_PROKERALA_CLIENT_ID && !!(import.meta as any)?.env?.VITE_PROKERALA_CLIENT_SECRET;

export async function fetchKundali(
  dob: string, time: string, loc: BirthPlaceLike & { tz?: number }, ayanamsa: AyanamsaId = 'lahiri', node: NodeMethod = 'mean',
): Promise<KundaliData> {
  // fix-timezone-accuracy: shared birth params (zone from the birthplace, DST-correct).
  const params = new URLSearchParams(birthQuery(dob, time, loc));
  if (ayanamsa !== 'lahiri') params.set('ayanamsa', ayanamsa); // B21
  if (node === 'true') params.set('node', 'true'); // Dec 2026
  // Dec 2026: the API can be cut off by the Worker's CPU limit (503). fetch() already retries
  // (src/lib/apiRetry.ts); if it still fails, the same engine computes the chart on the device.
  try {
    const res = await fetch(`/api/kundali?${params.toString()}`);
    if (res.status === 400) throw Object.assign(new Error('Kundali service unavailable'), { noFallback: true });
    if (!res.ok) throw new Error('Kundali service unavailable');
    const data = await res.json();
    if (!data?.lagna?.sign) throw new Error('Incomplete Kundali data');
    return data as KundaliData;
  } catch (e) {
    if ((e as { noFallback?: boolean }).noFallback) throw e;
    const { computeKundaliLocally } = await import('./kundaliLocal');
    const data = await computeKundaliLocally(params, ayanamsa, node);
    if (!data?.lagna?.sign) throw new Error('Incomplete Kundali data');
    return data;
  }
}

/** 'Birth data used' summary for a /api/kundali result (legacy JSON: lagna.degrees = 0-360). */
export function kundaliBasis(k: KundaliData): ChartBasis | null {
  if (!k.birthTimezone) return null;
  const moon = k.planets.find(p => p.name === 'Moon');
  return buildChartBasis({
    birthTimezone: k.birthTimezone, rashi: k.rashi ?? '—', nakshatra: k.nakshatra?.nakshatra ?? '—',
    pada: k.nakshatra?.pada ?? 0, lagna: k.lagna.sign, moonLongitude: moon?.longitude, lagnaLongitude: k.lagna.degrees,
    // Batch 8: the Kundali page shows the edge notes beside the Lagna; here they only
    // replace the generic degree-based notes.
    edges: Array.isArray(k.birthTimeEdges) ? k.birthTimeEdges : null, edgeNotesShownElsewhere: true,
  });
}

// ── Canonical reference layers (Part O Item 1.1) ─────────────────────────────
// These are standard classical definitions — the "what it is / why it matters"
// dimensions the four-dimension structure needs. Every PERSON-SPECIFIC statement
// below stays tied to the real computed placement; only these general definitions
// are reference data. Sign names are the engine's Sanskrit Rashi names.
const SIGN_NATURE: Record<string, { element: string; mode: string; gist: string }> = {
  Mesha:     { element: 'fire',  mode: 'cardinal', gist: 'initiating, direct and energetic' },
  Vrishabha: { element: 'earth', mode: 'fixed',    gist: 'steady, sensual and security-seeking' },
  Mithuna:   { element: 'air',   mode: 'dual',     gist: 'curious, communicative and adaptable' },
  Karka:     { element: 'water', mode: 'cardinal', gist: 'nurturing, protective and emotionally attuned' },
  Simha:     { element: 'fire',  mode: 'fixed',    gist: 'warm, expressive and naturally leading' },
  Kanya:     { element: 'earth', mode: 'dual',     gist: 'analytical, precise and service-minded' },
  Tula:      { element: 'air',   mode: 'cardinal', gist: 'relational, fair-minded and harmony-seeking' },
  Vrischika: { element: 'water', mode: 'fixed',    gist: 'intense, private and deeply transformative' },
  Dhanu:     { element: 'fire',  mode: 'dual',     gist: 'philosophical, optimistic and freedom-loving' },
  Makara:    { element: 'earth', mode: 'cardinal', gist: 'disciplined, ambitious and enduring' },
  Kumbha:    { element: 'air',   mode: 'fixed',    gist: 'independent, humanitarian and unconventional' },
  Meena:     { element: 'water', mode: 'dual',     gist: 'compassionate, imaginative and boundary-dissolving' },
};
/** K17: /api/kundali spells Taurus "Vrisha" (legacy short form) while this table uses
 *  "Vrishabha" — the miss left Taurus charts with a truncated "Yours is Vrisha.". */
const signNature = (sign: string) => SIGN_NATURE[sign === 'Vrisha' ? 'Vrishabha' : sign];
const HOUSE_THEME: Record<number, string> = {
  1: 'the self, body and life direction', 2: 'wealth, speech and family values',
  3: 'courage, effort and siblings', 4: 'home, mother and inner emotional security',
  5: 'creativity, intellect and children', 6: 'health, daily work and overcoming obstacles',
  7: 'partnership, marriage and one-to-one relationships', 8: 'depth, transformation and shared resources',
  9: 'fortune, higher learning and life philosophy', 10: 'career, status and public standing',
  11: 'gains, goals and networks', 12: 'retreat, letting-go and the inner/spiritual life',
};
const PLANET_KARAKA: Record<string, string> = {
  Sun: 'vitality, core identity and authority', Moon: 'the mind, emotions and instinct',
  Mars: 'energy, drive and courage', Mercury: 'intellect, communication and commerce',
  Jupiter: 'wisdom, growth, fortune and guidance', Venus: 'love, comfort, art and relationships',
  Saturn: 'discipline, patience, responsibility and time', Rahu: 'ambition and worldly desire',
  Ketu: 'detachment, insight and spiritual release',
};

export interface InterpretationBlock { title: string; body: string; /** TermTip ids for the technical words in this block (first mention only). */ terms?: string[] }

/** Dec 2026: which technical words a block uses, so the page can offer a tap-to-open explainer for each. */
function termsForBlock(title: string): string[] | undefined {
  const t = title.toLowerCase();
  const out: string[] = [];
  if (/lagna|लग्न/.test(t)) out.push('lagna');
  if (/moon|चंद्र/.test(t)) out.push('rashi');
  if (/nakshatra|नक्षत्र/.test(t)) out.push('nakshatra');
  if (/house|भाव/.test(t)) out.push('bhava');
  if (/dasha|दशा/.test(t)) out.push('vimshottari', 'mahadasha', 'antardasha');
  if (/yoga|योग/.test(t)) out.push('yoga');
  if (/navamsa|नवांश/.test(t)) out.push('navamsa');
  return out.length ? out : undefined;
}

/**
 * Deterministic "Your chart, interpreted" summary (Part O Item 1.1). Each concept is
 * explained across four dimensions — WHAT it is, WHY it matters, what it means for
 * THIS chart (real computed placement), and HOW it connects to another placement —
 * rather than a single naming sentence. 100% deterministic, so accuracy is guaranteed
 * by construction. Reuses Part G's Nakshatra meanings for the birth-star depth.
 */
export function buildInterpretationBlocks(k: KundaliData, lang: 'en' | 'hi' = 'en'): InterpretationBlock[] {
  return (lang === 'hi' ? buildInterpretationBlocksHi(k) : buildInterpretationBlocksEn(k)).map(b => ({ ...b, terms: termsForBlock(b.title) }));
}
function buildInterpretationBlocksEn(k: KundaliData): InterpretationBlock[] {
  const blocks: InterpretationBlock[] = [];
  const an = (w: string) => (/^[aeiou]/i.test(w) ? 'an' : 'a') + ' ' + w; // "an air", "a fire"
  const moon = k.planets.find(p => p.name === 'Moon');
  const sun = k.planets.find(p => p.name === 'Sun');
  const lagNat = signNature(k.lagna.sign);
  const rashiNat = k.rashi ? signNature(k.rashi) : undefined;

  // 1) Lagna (rising sign) — and its connection to the Moon sign (outer vs inner self).
  blocks.push({
    title: `Lagna (rising sign): ${k.lagna.sign}`,
    body: `The Lagna is the sign that was rising on the eastern horizon at your birth; it governs your outward personality, physical presence and overall approach to life — the "you" the world meets first. Yours is ${k.lagna.sign}, ${lagNat ? `${an(lagNat.element)} sign of ${lagNat.mode} temperament, so your outer style tends to be ${lagNat.gist}` : 'which colours how you present yourself'}.${k.rashi ? ` Read this together with your Moon sign (${k.rashi}): the Lagna is your outer self and life-approach, while the Moon is your inner, emotional self — the two are meant to be read as a pair, and any contrast between them (${k.lagna.sign} outward, ${k.rashi} within) is part of your particular balance.` : ''}`,
  });

  // 2) Rashi + Nakshatra (the Moon) — reuse Part G nakshatra meanings.
  if (k.rashi) {
    const nak = k.nakshatra?.nakshatra ? NAKSHATRA_MEANINGS[k.nakshatra.nakshatra] : undefined;
    let body = `Your Moon sign (Rashi) is where the Moon sits, and it shapes your emotional nature, instincts and inner life — in Vedic astrology the Moon-sign matters at least as much as the Sun-sign. Yours is ${k.rashi}${rashiNat ? `, ${an(rashiNat.element)} sign that inclines your inner world to be ${rashiNat.gist}` : ''}.`;
    if (k.nakshatra?.nakshatra) {
      body += ` Within ${k.rashi}, the Moon occupies the ${k.nakshatra.nakshatra} Nakshatra (lunar mansion), pada ${k.nakshatra.pada}.`;
      if (nak) body += ` ${k.nakshatra.nakshatra}'s presiding deity is ${nak.deity} and its classical "shakti" (special power) is ${nak.shakti} — ${nak.meaning}`;
    }
    blocks.push({ title: `Moon sign & birth star: ${k.rashi}${k.nakshatra?.nakshatra ? ` · ${k.nakshatra.nakshatra}` : ''}`, body });
  }

  // 3) Sun placement — identity/vitality by house.
  if (sun) {
    blocks.push({
      title: `The Sun — house ${sun.house}`,
      body: `The Sun is the significator of ${PLANET_KARAKA.Sun}. In your chart it sits in house ${sun.house}${sun.sign ? ` (in ${sun.sign})` : ''}, which governs ${HOUSE_THEME[sun.house] || 'a specific area of life'} — so this is the arena where your core identity and vitality most naturally seek to express and be recognised.`,
    });
  }

  // 4) Moon placement by house — where you are emotionally invested.
  if (moon) {
    blocks.push({
      title: `The Moon — house ${moon.house}`,
      body: `Beyond its sign, the Moon's house placement shows where you invest emotionally. Yours falls in house ${moon.house}, the area of ${HOUSE_THEME[moon.house] || 'a specific part of life'} — this tends to be where your feelings, comfort and sense of belonging are most engaged.`,
    });
  }

  // 5) Dasha — the active period, with the WHY (which planet, what it governs).
  if (k.dasha?.mahadasha && k.dasha?.antardasha) {
    const mahaK = PLANET_KARAKA[k.dasha.mahadasha];
    const antarK = PLANET_KARAKA[k.dasha.antardasha];
    blocks.push({
      title: `Current period (Vimshottari Dasha): ${k.dasha.mahadasha} / ${k.dasha.antardasha}`,
      body: `The Vimshottari Dasha is the timing system that divides life into planetary periods, each colouring the chapter it rules. You are in your ${k.dasha.mahadasha} Mahadasha (the broad chapter)${mahaK ? `, so themes of ${mahaK} are the background current of this era of your life` : ''}, with a ${k.dasha.antardasha} Antardasha (the sub-chapter within it)${antarK ? ` bringing ${antarK} more sharply into focus right now` : ''}. What a period tends to bring follows from what its planet governs and where that planet sits in your chart.`,
    });
  }

  blocks.push({
    title: 'How to read this',
    body: `This is a computed sidereal (Lahiri ayanamsa) reading — ${glossInline('ayanamsa')}. These layers are meant to be read together — Lagna with Moon sign, planets with the houses they occupy, and all of it through the lens of your current Dasha. A full consultation would additionally weigh aspects, Yogas and the divisional charts shown in your personal reading below.`,
  });

  return blocks;
}

/** Back-compat: the flat single-string interpretation (kept for any string consumer). */
export function buildInterpretation(k: KundaliData): string {
  return buildInterpretationBlocks(k).map(b => b.body).join(' ');
}

// ── Dec 2026: the same summary in Hindi, written natively (/hi/kundali/).
const SIGN_NATURE_HI: Record<string, { element: string; mode: string; gist: string }> = {
  Mesha: { element: 'अग्नि', mode: 'चर', gist: 'हिम्मती, सीधे और पहल करने वाले' },
  Vrishabha: { element: 'पृथ्वी', mode: 'स्थिर', gist: 'स्थिर, धैर्यवान और सुख-सुविधा पसंद' },
  Mithuna: { element: 'वायु', mode: 'द्विस्वभाव', gist: 'जानने के शौकीन, बातूनी और कई काम करने वाले' },
  Karka: { element: 'जल', mode: 'चर', gist: 'ख़याल रखने वाले, बचाने वाले और दिल से भावुक' },
  Simha: { element: 'अग्नि', mode: 'स्थिर', gist: 'गर्मजोशी वाले, खुलकर बोलने वाले और नेता जैसे' },
  Kanya: { element: 'पृथ्वी', mode: 'द्विस्वभाव', gist: 'बारीकी से सोचने वाले, सही-सटीक और सेवा करने वाले' },
  Tula: { element: 'वायु', mode: 'चर', gist: 'रिश्तों को अहमियत देने वाले, इंसाफ़ पसंद और तालमेल चाहने वाले' },
  Vrischika: { element: 'जल', mode: 'स्थिर', gist: 'गहरे, निजी और अंदर से बदलाव लाने वाले' },
  Dhanu: { element: 'अग्नि', mode: 'द्विस्वभाव', gist: 'दार्शनिक, आशावादी और स्वतंत्रता-प्रिय' },
  Makara: { element: 'पृथ्वी', mode: 'चर', gist: 'अनुशासित, महत्वाकांक्षी और टिकाऊ' },
  Kumbha: { element: 'वायु', mode: 'स्थिर', gist: 'आज़ाद ख़याल, सबकी भलाई सोचने वाले और लीक से हटकर सोचने वाले' },
  Meena: { element: 'जल', mode: 'द्विस्वभाव', gist: 'करुणामय, कल्पनाशील और सीमाओं से परे सोचने वाले' },
};
const HOUSE_THEME_HI: Record<number, string> = {
  1: 'आप ख़ुद, शरीर और ज़िंदगी की दिशा', 2: 'पैसा, बोली और परिवार के संस्कार', 3: 'हिम्मत, मेहनत और भाई-बहन', 4: 'घर, माँ और मन का सुकून',
  5: 'क्रिएटिविटी, समझ और बच्चे', 6: 'सेहत, रोज़ का काम और रुकावटों पर जीत', 7: 'पार्टनरशिप, शादी और आमने-सामने के रिश्ते', 8: 'गहराई, बड़े बदलाव और साझा पैसा',
  9: 'किस्मत, बड़ी पढ़ाई और ज़िंदगी की सोच', 10: 'करियर, पद और समाज में नाम', 11: 'कमाई, लक्ष्य और जान-पहचान', 12: 'अकेलापन, त्याग और अंदर की/आध्यात्मिक ज़िंदगी',
};
const PLANET_KARAKA_HI: Record<string, string> = {
  Sun: 'एनर्जी, असली पहचान और रुतबा', Moon: 'मन, भावनाएँ और अंदर की समझ', Mars: 'एनर्जी, जोश और हिम्मत', Mercury: 'समझ, बातचीत और बिज़नेस',
  Jupiter: 'ज्ञान, तरक्की, किस्मत और सही राह', Venus: 'प्रेम, सुख, कला और रिश्ते', Saturn: 'अनुशासन, धैर्य, ज़िम्मेदारी और समय', Rahu: 'बड़े सपने और दुनियादारी की चाह', Ketu: 'मोह से दूरी, अंदर की समझ और आध्यात्मिक मुक्ति',
};
const P_HI: Record<string, string> = { Sun: 'सूर्य', Moon: 'चंद्र', Mars: 'मंगल', Mercury: 'बुध', Jupiter: 'गुरु', Venus: 'शुक्र', Saturn: 'शनि', Rahu: 'राहु', Ketu: 'केतु' };
const S_HI: Record<string, string> = { Mesha: 'मेष', Vrisha: 'वृषभ', Vrishabha: 'वृषभ', Mithuna: 'मिथुन', Karka: 'कर्क', Simha: 'सिंह', Kanya: 'कन्या', Tula: 'तुला', Vrischika: 'वृश्चिक', Vrishchika: 'वृश्चिक', Dhanu: 'धनु', Makara: 'मकर', Kumbha: 'कुंभ', Meena: 'मीन' };
const N_HI: Record<string, string> = { Ashwini: 'अश्विनी', Bharani: 'भरणी', Krittika: 'कृत्तिका', Rohini: 'रोहिणी', Mrigashira: 'मृगशिरा', Ardra: 'आर्द्रा', Punarvasu: 'पुनर्वसु', Pushya: 'पुष्य', Ashlesha: 'आश्लेषा', Magha: 'मघा', 'Purva Phalguni': 'पूर्वा फाल्गुनी', 'Uttara Phalguni': 'उत्तरा फाल्गुनी', Hasta: 'हस्त', Chitra: 'चित्रा', Swati: 'स्वाती', Vishakha: 'विशाखा', Anuradha: 'अनुराधा', Jyeshtha: 'ज्येष्ठा', Mula: 'मूल', 'Purva Ashadha': 'पूर्वाषाढ़ा', 'Uttara Ashadha': 'उत्तराषाढ़ा', Shravana: 'श्रवण', Dhanishtha: 'धनिष्ठा', Shatabhisha: 'शतभिषा', 'Purva Bhadrapada': 'पूर्वा भाद्रपद', 'Uttara Bhadrapada': 'उत्तरा भाद्रपद', Revati: 'रेवती' };
const HOUSE_ORD_HI = ['', 'पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे', 'सातवें', 'आठवें', 'नौवें', 'दसवें', 'ग्यारहवें', 'बारहवें'];

function buildInterpretationBlocksHi(k: KundaliData): InterpretationBlock[] {
  const blocks: InterpretationBlock[] = [];
  const sh = (x: string) => S_HI[x] ?? x;
  const moon = k.planets.find(p => p.name === 'Moon');
  const sun = k.planets.find(p => p.name === 'Sun');
  const lagNat = SIGN_NATURE_HI[k.lagna.sign === 'Vrisha' ? 'Vrishabha' : k.lagna.sign];
  const rashiNat = k.rashi ? SIGN_NATURE_HI[k.rashi === 'Vrisha' ? 'Vrishabha' : k.rashi] : undefined;
  blocks.push({
    title: `लग्न: ${sh(k.lagna.sign)}`,
    body: `लग्न वह राशि है जो आपके जन्म के समय पूर्वी क्षितिज पर उदय हो रही थी; यह आपके बाहरी व्यक्तित्व, शरीर और जीवन के प्रति पूरे नज़रिए को दिखाता है — वह "आप" जिससे दुनिया पहले मिलती है। आपका लग्न ${sh(k.lagna.sign)} है${lagNat ? `, ${lagNat.element} तत्व और ${lagNat.mode} स्वभाव की राशि, इसलिए आपका बाहरी अंदाज़ अक्सर ${lagNat.gist} होता है` : ''}।${k.rashi ? ` इसे अपनी चंद्र राशि (${sh(k.rashi)}) के साथ पढ़ें: लग्न आपका बाहरी रूप है और चंद्र आपका अंदर का, मन वाला रूप — दोनों को जोड़ी के रूप में पढ़ा जाता है, और उनके बीच का अंतर (बाहर ${sh(k.lagna.sign)}, भीतर ${sh(k.rashi)}) आपके ख़ास संतुलन का हिस्सा है।` : ''}`,
  });
  if (k.rashi) {
    let body = `चंद्र राशि वह राशि है जिसमें चंद्रमा बैठा है; यह आपके मन, आदतों और अंदर की दुनिया को आकार देती है — वैदिक ज्योतिष में चंद्र राशि कम से कम सूर्य राशि जितनी ही अहम है। आपकी चंद्र राशि ${sh(k.rashi)} है${rashiNat ? `, ${rashiNat.element} तत्व की राशि, जो आपके भीतरी संसार को ${rashiNat.gist} बनाती है` : ''}।`;
    if (k.nakshatra?.nakshatra) body += ` ${sh(k.rashi)} के अंदर चंद्र ${N_HI[k.nakshatra.nakshatra] ?? k.nakshatra.nakshatra} नक्षत्र के ${k.nakshatra.pada} चरण में है।`;
    blocks.push({ title: `चंद्र राशि और जन्म नक्षत्र: ${sh(k.rashi)}${k.nakshatra?.nakshatra ? ` · ${N_HI[k.nakshatra.nakshatra] ?? k.nakshatra.nakshatra}` : ''}`, body });
  }
  if (sun) {
    blocks.push({
      title: `सूर्य — ${HOUSE_ORD_HI[sun.house]} भाव में`,
      body: `सूर्य ${PLANET_KARAKA_HI.Sun} का ग्रह है। आपकी कुंडली में यह ${HOUSE_ORD_HI[sun.house]} भाव में${sun.sign ? ` (${sh(sun.sign)} राशि में)` : ''} है, जो ${HOUSE_THEME_HI[sun.house] ?? 'ज़िंदगी के एक ख़ास हिस्से'} का भाव है — यहीं आपकी असली पहचान और एनर्जी सबसे खुलकर सामने आती है और पहचानी जाना चाहती है।`,
    });
  }
  if (moon) {
    blocks.push({
      title: `चंद्र — ${HOUSE_ORD_HI[moon.house]} भाव में`,
      body: `राशि के अलावा, चंद्र का भाव दिखाता है कि आपका मन कहाँ लगता है। आपका चंद्र ${HOUSE_ORD_HI[moon.house]} भाव में है, जो ${HOUSE_THEME_HI[moon.house] ?? 'ज़िंदगी के एक ख़ास हिस्से'} का भाव है — यहीं आपकी भावनाएँ, सुकून और अपनापन सबसे ज़्यादा जुड़ते हैं।`,
    });
  }
  if (k.dasha?.mahadasha && k.dasha?.antardasha) {
    const ma = k.dasha.mahadasha, an = k.dasha.antardasha;
    blocks.push({
      title: `चल रही दशा (विंशोत्तरी): ${P_HI[ma] ?? ma} / ${P_HI[an] ?? an}`,
      body: `विंशोत्तरी दशा समय का वह तरीका है जो ज़िंदगी को ग्रहों के दौर में बाँटता है, और हर दौर अपने हिस्से को अपना रंग देता है। आपकी ${P_HI[ma] ?? ma} महादशा (बड़ा दौर) चल रही है${PLANET_KARAKA_HI[ma] ? `, इसलिए ${PLANET_KARAKA_HI[ma]} के विषय जीवन के इस दौर की पृष्ठभूमि हैं` : ''}, और इसके अंदर ${P_HI[an] ?? an} अंतर्दशा (छोटा दौर)${PLANET_KARAKA_HI[an] ? ` अभी ${PLANET_KARAKA_HI[an]} को और साफ़ सामने लाती है` : ''}। कोई दौर क्या लाता है, यह इस पर निर्भर है कि उसका ग्रह किन बातों का स्वामी है और आपकी कुंडली में कहाँ बैठा है।`,
    });
  }
  blocks.push({
    title: 'इसे कैसे पढ़ें',
    body: 'यह निरयण (लाहिड़ी अयनांश) हिसाब है — भारत का आम तरीका, जो तारों के हिसाब से राशियाँ गिनता है, इसलिए आपकी वैदिक राशि पश्चिमी राशि से अलग हो सकती है। इन सब बातों को साथ में पढ़ा जाता है — लग्न के साथ चंद्र राशि, ग्रहों के साथ उनके भाव, और सब कुछ आपकी चल रही दशा के हिसाब से। पूरी कुंडली देखने में दृष्टियाँ, योग और वर्ग कुंडलियाँ भी देखी जाती हैं, जो नीचे आपके फल में दिखाई गई हैं।',
  });
  return blocks;
}
