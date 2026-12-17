/**
 * Dec 2026 — shared Hindi vocabulary for the paid reports (Complete Kundli, Year-Ahead,
 * Matching) and the monthly email. Written natively (not machine-translated); no engine
 * imports, so pages can use it too.
 */
import { NAKSHATRA_HI } from './panchangHindi';

export type ReportLang = 'en' | 'hi';

export const PLANET_HI: Record<string, string> = { Sun: 'सूर्य', Moon: 'चंद्र', Mars: 'मंगल', Mercury: 'बुध', Jupiter: 'गुरु', Venus: 'शुक्र', Saturn: 'शनि', Rahu: 'राहु', Ketu: 'केतु', Lagna: 'लग्न' };
export const planetHi = (p: string | null | undefined) => (p ? PLANET_HI[p] ?? p : '');

export const SIGN_HI = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'];
/** Transliterated names used by the engines (several spellings) → sign index. */
const SIGN_ALIASES: Record<string, number> = {
  mesha: 0, mesh: 0, aries: 0, vrisha: 1, vrishabha: 1, vrishabh: 1, taurus: 1, mithuna: 2, mithun: 2, gemini: 2,
  karka: 3, kark: 3, cancer: 3, simha: 4, leo: 4, kanya: 5, virgo: 5, tula: 6, libra: 6,
  vrischika: 7, vrishchika: 7, vrishchik: 7, scorpio: 7, dhanu: 8, sagittarius: 8, makara: 9, makar: 9, capricorn: 9,
  kumbha: 10, kumbh: 10, aquarius: 10, meena: 11, meen: 11, pisces: 11,
};
export const signIdxOf = (name: string | null | undefined): number => (name ? SIGN_ALIASES[name.trim().toLowerCase()] ?? -1 : -1);
export const signHi = (nameOrIdx: string | number | null | undefined): string => {
  const i = typeof nameOrIdx === 'number' ? nameOrIdx : signIdxOf(nameOrIdx);
  return i >= 0 ? SIGN_HI[((i % 12) + 12) % 12] : String(nameOrIdx ?? '—');
};
export const nakHi = (n: string | null | undefined) => (n ? NAKSHATRA_HI[n] ?? n : '');

/** "पहले", "दूसरे" … — for "आपके दसवें भाव में". */
export const HOUSE_ORD_HI = ['', 'पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे', 'सातवें', 'आठवें', 'नौवें', 'दसवें', 'ग्यारहवें', 'बारहवें'];
/** "पहला", "दूसरा" … — for "दसवाँ भाव". */
export const HOUSE_NOM_HI = ['', 'पहला', 'दूसरा', 'तीसरा', 'चौथा', 'पाँचवाँ', 'छठा', 'सातवाँ', 'आठवाँ', 'नौवाँ', 'दसवाँ', 'ग्यारहवाँ', 'बारहवाँ'];
export const houseIn = (h: number) => `${HOUSE_ORD_HI[h] ?? `${h}वें`} भाव`;

export const MONTH_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
export const monYearHi = (isoOrMs: string | number) => { const d = new Date(isoOrMs); return `${MONTH_HI[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
export const dayMonHi = (iso: string) => { const [, m, d] = iso.slice(0, 10).split('-').map(Number); return `${d} ${MONTH_HI[m - 1]}`; };
export const rangeHi = (w: { start: string; end: string }) => `${monYearHi(w.start)} – ${monYearHi(w.end)}`;

/** Life area by house — the Hindi counterpart of periodForecast's AREA_BY_HOUSE. */
export const AREA_HI: Record<number, string> = {
  1: 'स्वयं और ऊर्जा', 2: 'धन और परिवार', 3: 'प्रयास और संवाद', 4: 'घर और सुख',
  5: 'रचनात्मकता, संतान और पढ़ाई', 6: 'काम, सेवा और सेहत के मामले', 7: 'साझेदारी',
  8: 'बदलाव और साझा धन', 9: 'भाग्य, यात्रा और उच्च शिक्षा', 10: 'करियर और प्रतिष्ठा',
  11: 'लाभ और संपर्क', 12: 'एकांत, खर्च और विदेश',
};
/** Short themes of each house from the Moon (Sun/Mars monthly gochar). */
export const HOUSE_SHORT_HI = ['', 'स्वयं और सेहत', 'धन और परिवार', 'प्रयास और भाई-बहन', 'घर और मन की शांति', 'संतान, प्रेम और पढ़ाई', 'काम, प्रतिस्पर्धा और सेहत की दिनचर्या', 'जीवनसाथी और साझेदारी', 'अचानक बदलाव और साझा धन', 'भाग्य, गुरु और यात्रा', 'करियर और प्रतिष्ठा', 'आय और मित्र', 'खर्च, विश्राम और विदेश'];

const YOGA_BASE_HI: Record<string, string> = {
  'Budha-Aditya Yoga': 'बुधादित्य योग', 'Chandra-Mangal Yoga': 'चंद्र-मंगल योग', 'Dhana Yoga': 'धन योग',
  'Gaja Kesari Yoga': 'गजकेसरी योग', 'Raj Yoga': 'राजयोग',
};
const MAHAPURUSHA_HI: Record<string, string> = { Ruchaka: 'रुचक', Bhadra: 'भद्र', Hamsa: 'हंस', Malavya: 'मालव्य', Sasa: 'शश', Shasha: 'शश' };
export function yogaHi(name: string): string {
  if (YOGA_BASE_HI[name]) return YOGA_BASE_HI[name];
  const mp = name.match(/^(\w+) Yoga \(Pancha Mahapurusha\)$/);
  if (mp) return `${MAHAPURUSHA_HI[mp[1]] ?? mp[1]} योग (पंच महापुरुष)`;
  const nb = name.match(/^Neecha Bhanga Raja Yoga \((\w+)\)$/);
  if (nb) return `नीचभंग राजयोग (${planetHi(nb[1])})`;
  for (const [en, hi] of Object.entries(YOGA_BASE_HI)) if (name.startsWith(en)) return hi + name.slice(en.length);
  return name;
}
export const YOGA_GRADE_HI: Record<string, string> = { full: 'पूर्ण', strong: 'प्रबल', moderate: 'मध्यम', partial: 'आंशिक', weak: 'हल्का', mild: 'हल्का' };

export const GRADE_HI = { strong: 'प्रबल सहयोग', moderate: 'स्थिर', mild: 'धीमा', testing: 'कठिन — सावधानी रखें' } as const;

/** Optional traditional remedy per period lord, in Hindi (free first; the puja is optional). */
export const PERIOD_REMEDY_HI: Record<string, string> = {
  Sun: 'सूर्योदय पर सूर्य को अर्घ्य और आदित्य हृदय स्तोत्र; चाहें तो सूर्य ग्रह शांति',
  Moon: 'ॐ नमः शिवाय और सोमवार को शिव अभिषेक; चाहें तो चंद्र ग्रह शांति',
  Mars: 'मंगलवार को हनुमान चालीसा; चाहें तो मंगल ग्रह शांति',
  Mercury: 'बुधवार को गणेश पूजा; चाहें तो बुध ग्रह शांति',
  Jupiter: 'गुरुवार को गुरु मंत्र और शिक्षकों का सम्मान; चाहें तो गुरु ग्रह शांति',
  Venus: 'शुक्रवार को लक्ष्मी पूजा; चाहें तो शुक्र ग्रह शांति',
  Saturn: 'शनिवार को हनुमान चालीसा और शनि तैलाभिषेक; चाहें तो शनि ग्रह शांति',
  Rahu: 'दुर्गा सप्तशती या दुर्गा पूजा; चाहें तो राहु ग्रह शांति',
  Ketu: 'गणेश पूजा; चाहें तो केतु ग्रह शांति',
};
export const CAUTION_BY_HOUSE_HI: Record<number, string> = {
  6: 'सेहत की दिनचर्या, कर्ज़ और विवादों पर ध्यान दें — नया कर्ज़ और झगड़े टालें, और जाँच-पड़ताल न छोड़ें।',
  8: 'अचानक बदलाव और साझा धन में सावधानी रखें; अपनी और परिवार की सेहत को गंभीरता से लें, और परिवार में कोई कठिन या दुखद समाचार भी संभव है — बड़ों के संपर्क में रहें।',
  12: 'खर्च आय से आगे निकल सकता है और आराम कम हो सकता है — बचत का सहारा रखें, बड़े खर्च टालें और नींद का ध्यान रखें।',
};

/** One shared footer line for every Hindi report. */
export const REMEDIES_FREE_HI = 'उपाय कभी भी उस चीज़ का हिस्सा नहीं हैं जिसके लिए आप भुगतान करते हैं। आपके मुफ़्त कुंडली पेज पर कुंडली की हर बात के साथ वैकल्पिक पारंपरिक उपाय दिए हैं — पहले सरल, मुफ़्त उपाय (मंत्र, दान, दिनचर्या)। कुछ भी अनिवार्य नहीं है, और हम कभी पूजा या रत्न नहीं बेचते।';
