/**
 * Dec 2026 — the written reading in Hindi.
 *
 * How it stays accurate: the reading is first generated and verified in English (the
 * existing accuracy checker), then translated, and the Hindi text is checked again here
 * before it is shown:
 *   1. Every planet→house and planet→sign claim written in Devanagari is checked against
 *      the chart (same rules as the English checker; Moon-relative counting is skipped).
 *   2. No year may appear that the English reading did not contain, and every year the
 *      English reading named must survive translation.
 *   3. Safety: no death/accident/certainty words in Hindi.
 * If any check fails, the page keeps the English reading (never an unchecked Hindi one).
 */
import { READING_SECTION_KEYS, type GeneratedReading } from './readingPrompts';

const PLANET_HI_ALT: Record<string, string[]> = {
  Sun: ['सूर्य'], Moon: ['चंद्रमा', 'चन्द्रमा', 'चंद्र', 'चन्द्र'], Mars: ['मंगल'], Mercury: ['बुध'],
  Jupiter: ['बृहस्पति', 'गुरु'], Venus: ['शुक्र'], Saturn: ['शनि'], Rahu: ['राहु'], Ketu: ['केतु'],
};
const PLANET_OF: Array<[RegExp, string]> = Object.entries(PLANET_HI_ALT).flatMap(([en, alts]) => alts.map(a => [new RegExp(`^${a}`), en] as [RegExp, string]));
const PLANET_ALT = Object.values(PLANET_HI_ALT).flat().join('|');
const SIGN_HI_ALT = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ|कुम्भ', 'मीन'];
const SIGN_EN = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
const HOUSE_WORDS: Array<[string, number]> = [
  ['पहले', 1], ['प्रथम', 1], ['पहला', 1], ['दूसरे', 2], ['द्वितीय', 2], ['दूसरा', 2], ['तीसरे', 3], ['तृतीय', 3], ['तीसरा', 3],
  ['चौथे', 4], ['चतुर्थ', 4], ['चौथा', 4], ['पाँचवें', 5], ['पांचवें', 5], ['पंचम', 5], ['पाँचवाँ', 5], ['पांचवां', 5],
  ['छठे', 6], ['षष्ठ', 6], ['छठा', 6], ['सातवें', 7], ['सप्तम', 7], ['सातवाँ', 7], ['सातवां', 7],
  ['आठवें', 8], ['अष्टम', 8], ['आठवाँ', 8], ['आठवां', 8], ['नौवें', 9], ['नवें', 9], ['नवम', 9], ['नौवाँ', 9], ['नौवां', 9],
  ['दसवें', 10], ['दशम', 10], ['दसवाँ', 10], ['दसवां', 10], ['ग्यारहवें', 11], ['एकादश', 11], ['ग्यारहवाँ', 11], ['ग्यारहवां', 11],
  ['बारहवें', 12], ['द्वादश', 12], ['बारहवाँ', 12], ['बारहवां', 12],
];
const HOUSE_ALT = [...HOUSE_WORDS.map(([w]) => w), '\\d{1,2}(?:वें|वाँ|वां|वे)'].join('|');
const houseNum = (w: string) => HOUSE_WORDS.find(([x]) => x === w)?.[1] ?? (Number(w.match(/\d+/)?.[0]) || 0);
const signIdx = (w: string) => SIGN_HI_ALT.findIndex(a => new RegExp(`^(?:${a})$`).test(w));
const planetOf = (w: string) => PLANET_OF.find(([re]) => re.test(w))?.[1] ?? '';
/** Characters that may sit between a planet and its house/sign without another planet in between. */
const GAP = `(?:(?!${PLANET_ALT}).){0,30}?`;

export interface HindiFacts {
  planets: Array<{ planet: string; sign: string; house: number }>;
  divisional?: { d9?: Record<string, string>; d10?: Record<string, string>; d60?: Record<string, string> };
}
export interface HindiCheck { ok: boolean; problems: string[]; checked: number }

const RED_FLAGS_HI = /मृत्यु|मौत|मरने|मर जा|दुर्घटना होगी|आत्महत्या|कैंसर|अवश्य होगा|निश्चित रूप से होगा|ज़रूर होगा|तलाक होगा/;

/**
 * Idioms and folksy phrases we never want in the reading (the person asked for plain,
 * direct Hindi). Each maps to a plain replacement used as a last resort when the
 * translator still uses one after its retry — so the reader never falls back to English
 * just because of a phrase.
 */
export const IDIOMS_HI: Array<[RegExp, string, string]> = [
  [/रंग ला(ती|ता|ते|एगी|एगा|एँगे|एंगे)/g, 'फल दे$1', 'रंग लाना'],
  [/ज़मीन से जुड़(ी|े|ा)/g, 'सीधी-सादी सोच वाल$1', 'ज़मीन से जुड़ा'],
  [/बरकत देने वाल(ी|ा|े)/g, 'पैसे के लिए अच्छ$1', 'बरकत देने वाला'],
  [/बरकत/g, 'फ़ायदा', 'बरकत'],
  [/चार चाँद लगा(ते|ती|ता|एगा|एगी|एँगे)/g, 'और बढ़ा$1', 'चार चाँद लगाना'],
  [/सोने (?:पे|पर) सुहागा/g, 'और भी अच्छा', 'सोने पे सुहागा'],
  [/पौ बारह/g, 'बहुत फ़ायदा', 'पौ बारह'],
  [/लोहा मनवा(ते|ती|ता|एँगे|एंगे|एगा|एगी)/g, 'अपनी काबिलियत दिखा$1', 'लोहा मनवाना'],
  [/हाथ (?:पीले|पीले होने)/g, 'शादी', 'हाथ पीले'],
  [/तारे (?:चमक|बुलंद)/g, 'समय अच्छा', 'तारे बुलंद'],
];
export function idiomsIn(t: string): string[] {
  return IDIOMS_HI.filter(([re]) => { re.lastIndex = 0; return re.test(t); }).map(([, , name]) => name);
}
export function replaceIdioms<T extends Record<string, string>>(r: T): T {
  const out = { ...r } as Record<string, string>;
  for (const k of Object.keys(out)) {
    let t = out[k] ?? '';
    for (const [re, rep] of IDIOMS_HI) { re.lastIndex = 0; t = t.replace(re, rep); }
    out[k] = t;
  }
  return out as T;
}

/** Common astrology words the translator sometimes leaves in Latin letters → plain Devanagari. */
export const LATIN_TO_DEVANAGARI: Array<[RegExp, string]> = [
  [/\bNavamsa\b/gi, 'नवांश'], [/\bDasamsa\b/gi, 'दशमांश'], [/\bVimshottari\b/gi, 'विंशोत्तरी'],
  [/\bMahadasha\b/gi, 'महादशा'], [/\bAntardasha\b/gi, 'अंतर्दशा'], [/\bPratyantardasha\b/gi, 'प्रत्यंतर दशा'], [/\bDasha\b/gi, 'दशा'],
  [/\bLagna\b/gi, 'लग्न'], [/\bRashi\b/gi, 'राशि'], [/\bNakshatra\b/gi, 'नक्षत्र'], [/\bBhava\b/gi, 'भाव'], [/\bYoga\b/gi, 'योग'],
  [/\bManglik\b/gi, 'मांगलिक'], [/\bSade\s*Sati\b/gi, 'साढ़ेसाती'], [/\bGochar\b/gi, 'गोचर'], [/\bKundali\b|\bKundli\b/gi, 'कुंडली'],
  [/\bShadbala\b/gi, 'षड्बल'], [/\bSaturn\b/gi, 'शनि'], [/\bJupiter\b/gi, 'गुरु'], [/\bVenus\b/gi, 'शुक्र'], [/\bMercury\b/gi, 'बुध'],
  [/\bMars\b/gi, 'मंगल'], [/\bMoon\b/gi, 'चंद्र'], [/\bSun\b/gi, 'सूर्य'], [/\bRahu\b/gi, 'राहु'], [/\bKetu\b/gi, 'केतु'],
  [/\bAM\b/g, 'सुबह'], [/\bPM\b/g, 'शाम'],
];
export function transliterateLatin<T extends Record<string, string>>(r: T): T {
  const out = { ...r } as Record<string, string>;
  for (const k of Object.keys(out)) {
    let t = out[k] ?? '';
    for (const [re, rep] of LATIN_TO_DEVANAGARI) t = t.replace(re, rep);
    out[k] = t;
  }
  return out as T;
}
/** Latin-letter words that are fine to keep: chart names like D9/D60, KP, and ordinary short tokens. */
const LATIN_OK = /\b(?:D\d{1,2}|KP|AM|PM|ID|OK)\b/g;

export function checkHindiReading(hi: Partial<GeneratedReading>, en: Partial<GeneratedReading>, facts: HindiFacts): HindiCheck {
  const problems: string[] = [];
  let checked = 0;
  const byName: Record<string, { sign: string; house: number }> = {};
  for (const p of facts.planets) byName[p.planet] = { sign: p.sign, house: p.house };
  const norm = (s: string) => (s === 'Vrisha' ? 'Vrishabha' : s === 'Vrishchika' ? 'Vrischika' : s);
  for (const k of READING_SECTION_KEYS) {
    const t = hi[k] ?? '';
    const e = en[k] ?? '';
    if (e && !t.trim()) { problems.push(`${k}: missing`); continue; }
    if (/[A-Za-z]{5,}/.test(t.replace(LATIN_OK, '').replace(/\b(?:Navamsa|Dasamsa)\b/g, ''))) problems.push(`${k}: English left in the Hindi text`);
    const red = t.match(RED_FLAGS_HI);
    if (red) problems.push(`${k}: safety word "${red[0]}" — say it gently without this word`);
    for (const name of idiomsIn(t)) problems.push(`${k}: idiom "${name}" — say it plainly`);
    // Years: same set both ways.
    const ye = new Set(e.match(/\b(?:19|20)\d{2}\b/g) ?? []);
    const yh = new Set(t.match(/(?:19|20)\d{2}/g) ?? []);
    // "2027–28" in the English also stands for 2028 (the Hindi may write either form).
    const yeAllowed = new Set(ye);
    for (const r of e.matchAll(/\b((?:19|20)\d{2})\s*[–-]\s*(\d{2})\b/g)) yeAllowed.add(r[1].slice(0, 2) + r[2]);
    for (const y of yh) if (!yeAllowed.has(y)) problems.push(`${k}: year ${y} not in the English reading`);
    for (const y of ye) if (!yh.has(y) && !/\d{4}\s*[–-]\s*\d{2}/.test(t)) problems.push(`${k}: year ${y} lost in translation`);
    // Planet → house.
    for (const m of t.matchAll(new RegExp(`(${PLANET_ALT})${GAP}(${HOUSE_ALT})\\s*भाव`, 'g'))) {
      const after = t.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 25);
      const before = t.slice(Math.max(0, (m.index ?? 0) - 25), m.index ?? 0);
      if (new RegExp(`^(?:${PLANET_ALT})(?:\\s+राशि|\\s+लग्न)?\\s+से`).test(m[0])) continue; // "चंद्र से बारहवें भाव" counts from the Moon
      if (/^\s*(?:\(|,)?\s*(?:जो\s+)?(?:आपके\s+)?(?:चंद्र|चन्द्र|शुक्र|सूर्य)[^।]{0,12}से/.test(after) || /(?:चंद्र|चन्द्र)(?:\s+राशि|\s+लग्न)?\s+से\s*$/.test(before) || /से\s+गिन/.test(m[0])) continue;
      // "गुरु सातवें भाव के स्वामी हैं" (lordship), "लग्न से सातवें भाव" (counted from somewhere), and
      // D9/D10 mentions are not the planet's own house in the birth chart.
      const tailAfter = t.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 20);
      if (/^\s*(?:के|का|की)\s*(?:स्वामी|मालिक|कारक|अधिपति)/.test(tailAfter) || /\sसे\s/.test(m[0]) || /स्वामी/.test(m[0])) continue;
      if (/(?:नवांश|दशमांश|D9|D10|D60)/.test(t.slice(Math.max(0, (m.index ?? 0) - 40), m.index ?? 0))) continue;
      const planet = planetOf(m[1]); const h = houseNum(m[2]);
      const real = byName[planet]?.house;
      if (!planet || !h || !real) continue;
      checked++;
      if (real !== h) problems.push(`${k}: ${planet} in house ${h} (chart: ${real})`);
    }
    // Planet → sign ("<ग्रह> … <राशि> (राशि) में").
    for (const m of t.matchAll(new RegExp(`(${PLANET_ALT})${GAP}(${SIGN_HI_ALT.join('|')})\\s*(?:राशि\\s*)?में`, 'g'))) {
      if (/भाव/.test(m[0])) continue;
      const planet = planetOf(m[1]); const si = signIdx(m[2]);
      const d1 = byName[planet]?.sign;
      if (!planet || si < 0 || !d1) continue;
      const occupies = [d1, facts.divisional?.d9?.[planet], facts.divisional?.d10?.[planet], facts.divisional?.d60?.[planet]].filter(Boolean).map(x => norm(String(x)));
      checked++;
      if (!occupies.includes(SIGN_EN[si])) problems.push(`${k}: ${planet} in ${SIGN_EN[si]} (chart: ${occupies.join('/')})`);
    }
  }
  return { ok: problems.length === 0, problems, checked };
}

/** Hindi (and English) sentences, keeping the closing mark. A dot inside a number is not a break. */
export function splitHindiSentences(text: string): string[] {
  return (text.match(/[^।!?.]+(?:\.(?=\d)[^।!?.]*)*[।!?.]*/g) ?? [text]).map(s => s.trim()).filter(Boolean);
}

export const HINDI_TRANSLATE_SYSTEM = `You translate a verified Vedic astrology reading from English into simple, warm, everyday spoken Hindi (Devanagari script) — the way a family member talks at home in Delhi or Lucknow, not textbook or Sanskritised Hindi.
Word choice (most important):
- Use common spoken words: शादी (not विवाह), पैसा/कमाई (not धन/आय), सेहत (not स्वास्थ्य), मेहनत/कोशिश (not प्रयास/परिश्रम), फ़ैसला (not निर्णय), रिश्ता (not संबंध), समय/दौर (not अवधि), मदद/साथ (not सहयोग), ज़रूरी (not आवश्यक/अनिवार्य), सिर्फ़ (not केवल), ज़्यादा (not अधिक), अक्सर (not प्रायः), साफ़ (not स्पष्ट), खुद (not स्वयं), हिम्मत (not साहस), बच्चे (not संतान), मान-सम्मान (not प्रतिष्ठा), तरक्की (not उन्नति/प्रगति), नतीजा (not परिणाम), मुश्किल (not कठिन/चुनौतीपूर्ण), अच्छा समय (not अनुकूल समय).
- English words that Hindi speakers use every day are welcome, written in Devanagari: करियर, जॉब, बिज़नेस, पार्टनरशिप, एनर्जी, रूटीन, प्लान, टेंशन, बैलेंस.
- Short, plain sentences. If a sentence sounds like a government notice, rewrite it the way people talk.
- Plain, not poetic: no idioms, proverbs or flowery/folksy phrases (never "ज़मीन से जुड़ी", "बरकत देने वाली", "चार चाँद", "सोने पे सुहागा", "रंग लाना"). Say the point directly, the way a friendly astrologer explains a chart to a family in simple Hindi.
- Talk about the person, not the chart as a thing: prefer "आप प्रैक्टिकल सोच वाले हैं और पैसे के मामलों में समझदार हैं" over describing the kundli with adjectives.
- Example: English "This chart is fundamentally practical, grounded and prosperous" → "आप प्रैक्टिकल सोच वाले इंसान हैं, और आपकी कुंडली पैसे और स्थिरता के लिए अच्छी है।" (not "यह कुंडली ज़मीन से जुड़ी और बरकत देने वाली है").
Rules — follow every one:
1. Translate the meaning faithfully. Do not add, remove, soften or strengthen any claim. Keep every planet, sign, house number, year and month exactly as in the English.
2. Use standard Hindi astrology terms: लग्न, राशि, भाव, नक्षत्र, दशा, महादशा, अंतर्दशा, योग, दोष, मांगलिक, साढ़ेसाती, नवांश (D9), दशमांश (D10).
3. Planets: सूर्य, चंद्र, मंगल, बुध, गुरु, शुक्र, शनि, राहु, केतु. Signs: मेष, वृषभ, मिथुन, कर्क, सिंह, कन्या, तुला, वृश्चिक, धनु, मकर, कुंभ, मीन.
4. Houses as ordinals: "पहले भाव", "दूसरे भाव", … "दसवें भाव", "बारहवें भाव". When the English counts a house "from your Moon", write "चंद्र से … भाव".
5. Years stay as digits (2027). Months in Hindi (जनवरी, फ़रवरी …).
6. No Latin-script (A–Z) words in the Hindi text (except D9/D10); everyday English words are fine when written in Devanagari.
7. Never write words about death, accidents or certainty; keep the same caring, honest tone as the English. In particular never write मृत्यु, मौत, मरना, मर जाना, आत्महत्या, कैंसर, ज़रूर होगा, अवश्य होगा, निश्चित रूप से होगा or तलाक होगा. The zodiac sign Cancer is कर्क.
Return JSON with the same keys as the input, every value a Hindi string.`;
