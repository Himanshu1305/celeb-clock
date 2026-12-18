/**
 * Dec 2026 — real, chart-specific content for Chapters 7 (partnership) and 8 (home and family) of the
 * Complete Kundli Report, plus a one-line plain meaning for every timing row. English and Hindi.
 *
 * Deterministic (no AI): each sentence is picked from the chart — the sign and lord of the house, where
 * the lord sits, planet dignity and strength, Jupiter's touch, the Navamsa, Manglik status — so two
 * different charts do not read alike. Tone rules: honest, no "will marry on", no disease or death words.
 */
import type { BirthChartResult } from './calculateBirthChart';
import type { ActivationWindow } from './yogaTiming';
import { SIGN_LORDS, FRIENDS, ENEMIES } from './engine/sthanaBala';
import { shadbalaCategory } from './strengthScale';
import { planetHi, signHi, houseIn, HOUSE_NOM_HI, HOUSE_ORD_HI, type ReportLang } from './reportHi';

const SIGNS = ['Mesha', 'Vrisha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
const ord = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'}`;
const EXALT_SIGN: Record<string, number> = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };
const OWN: Record<string, number[]> = { Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5], Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10] };

type Dignity = 'exalted' | 'own' | 'friend' | 'neutral' | 'enemy' | 'debilitated';
export function dignityOf(planet: string, signIdx0: number): Dignity {
  if (EXALT_SIGN[planet] === signIdx0) return 'exalted';
  if ((EXALT_SIGN[planet] + 6) % 12 === signIdx0 && EXALT_SIGN[planet] !== undefined) return 'debilitated';
  if (OWN[planet]?.includes(signIdx0)) return 'own';
  const lord = SIGN_LORDS[signIdx0];
  if (FRIENDS[planet]?.includes(lord)) return 'friend';
  if (ENEMIES[planet]?.includes(lord)) return 'enemy';
  return 'neutral';
}
const DIGNITY_EN: Record<Dignity, string> = {
  exalted: 'exalted (at its strongest)', own: 'in its own sign (comfortable and strong)', friend: 'in a friendly sign (well supported)',
  neutral: 'in a neutral sign (steady, neither helped nor held back)', enemy: 'in an unfriendly sign (it works harder for results)', debilitated: 'in its weak sign (results come slower and need patience)',
};
const DIGNITY_HI: Record<Dignity, string> = {
  exalted: 'उच्च राशि में (सबसे ज़्यादा ताक़त में)', own: 'अपनी राशि में (सहज और मज़बूत)', friend: 'दोस्त की राशि में (अच्छा साथ मिलता है)',
  neutral: 'सम राशि में (न साथ, न रुकावट)', enemy: 'शत्रु की राशि में (नतीजों के लिए ज़्यादा मेहनत करता है)', debilitated: 'नीच राशि में (नतीजे देर से आते हैं और धैर्य माँगते हैं)',
};

function lordsOf(chart: BirthChartResult, planet: string): number[] {
  const l = chart.lagna.rashiIndex;
  const out: number[] = [];
  for (let h = 1; h <= 12; h++) if (SIGN_LORDS[(l + h - 1) % 12] === planet) out.push(h);
  return out;
}
const planetOf = (chart: BirthChartResult, n: string) => chart.planets.find(p => p.name === n);
const strengthOf = (chart: BirthChartResult, n: string): 'strong' | 'moderate' | 'weak' | undefined => {
  const s = chart.shadbala?.[n];
  return s ? (shadbalaCategory(n, s.total) as 'strong' | 'moderate' | 'weak') : undefined;
};

// ── What the sign of the 7th house says about the partner and the relationship ─────────────────────
const PARTNER_EN = [
  'a direct, energetic partner who likes to take the lead; the relationship runs on honesty and activity, and needs room for both of you to speak up without it turning into an argument',
  'a steady, loyal, comfort-loving partner; the relationship grows slowly, values security and a settled home, and can be slow to change its mind',
  'a talkative, curious, youthful partner; the relationship lives on conversation and shared ideas, and suffers when you stop talking',
  'a caring, family-minded, emotional partner; the relationship needs warmth and reassurance, and moods can run high on both sides',
  'a proud, warm-hearted, generous partner who wants respect and appreciation; the relationship shines when both of you feel seen',
  'a practical, careful, helpful partner; love shows in small useful acts, and the relationship can get critical when small things pile up',
  'a gracious, fair-minded, sociable partner; the relationship values harmony and balance, and can put off hard decisions',
  'an intense, private, loyal partner; the relationship goes deep and needs trust, and jealousy or secrecy is best handled by open talk',
  'a free-spirited, honest, optimistic partner who loves learning and travel; the relationship needs shared goals and some freedom',
  'a serious, responsible, hard-working partner; the relationship grows with time and effort, and can feel reserved at first',
  'a friendly, independent, unconventional partner; the relationship works as a friendship first and needs personal space',
  'a gentle, imaginative, giving partner; the relationship is warm and loving, and needs clear talk about practical matters',
];
const PARTNER_HI = [
  'सीधे और ऊर्जा वाले पार्टनर, जो आगे रहना पसंद करते हैं; रिश्ता सच्चाई और सक्रियता पर चलता है, और दोनों को बिना बहस के अपनी बात कहने की जगह चाहिए',
  'स्थिर, वफ़ादार और आराम पसंद पार्टनर; रिश्ता धीरे-धीरे बढ़ता है, सुरक्षा और टिके हुए घर को अहमियत देता है, और राय बदलने में समय लगता है',
  'बातूनी, जिज्ञासु और जवान सोच वाले पार्टनर; रिश्ता बातचीत और साझा विचारों पर चलता है, और बात बंद होने पर बिगड़ता है',
  'देखभाल करने वाले, परिवार को मानने वाले और भावुक पार्टनर; रिश्ते को अपनापन और भरोसा चाहिए, और दोनों तरफ़ मूड ऊपर-नीचे हो सकता है',
  'स्वाभिमानी, बड़े दिल वाले और उदार पार्टनर, जिन्हें मान-सम्मान और तारीफ़ पसंद है; रिश्ता तब चमकता है जब दोनों को लगे कि उन्हें देखा जा रहा है',
  'व्यावहारिक, सावधान और मददगार पार्टनर; प्यार छोटे-छोटे काम के ज़रिए दिखता है, और छोटी बातें जमा होने पर रिश्ता टोका-टाकी वाला हो सकता है',
  'सलीके वाले, न्याय पसंद और मिलनसार पार्टनर; रिश्ता तालमेल और संतुलन को अहमियत देता है, और मुश्किल फ़ैसले टल सकते हैं',
  'गहरे, अपनी बात निजी रखने वाले और वफ़ादार पार्टनर; रिश्ता गहराई तक जाता है और भरोसा माँगता है, और शक या छुपाव की बात खुलकर करना ही ठीक रहता है',
  'आज़ाद सोच वाले, ईमानदार और आशावादी पार्टनर, जिन्हें सीखना और घूमना पसंद है; रिश्ते को साझा लक्ष्य और थोड़ी आज़ादी चाहिए',
  'गंभीर, ज़िम्मेदार और मेहनती पार्टनर; रिश्ता समय और मेहनत के साथ बढ़ता है, और शुरू में कुछ दूरी वाला लग सकता है',
  'दोस्ताना, स्वतंत्र और हटकर सोचने वाले पार्टनर; रिश्ता पहले दोस्ती की तरह चलता है और अपनी जगह माँगता है',
  'नरम, कल्पनाशील और देने वाले पार्टनर; रिश्ता प्यार भरा है, और व्यावहारिक बातों पर साफ़ बात करना ज़रूरी है',
];

// ── What it means that the lord of a house sits in house h ───────────────────────────────────────────
const PARTNER_LORD_EN: Record<number, string> = {
  1: 'Partnership shapes who you are — you tend to build your identity with someone beside you.',
  2: 'Partnership is tied to family and money; a partner often shares the household’s finances and values.',
  3: 'The relationship grows through effort, communication and short journeys; a partner may come through work, siblings or neighbours.',
  4: 'Partnership and home are tied together; peace at home matters a lot for the relationship, and a partner can feel like family.',
  5: 'Love comes with romance and creativity, and often children; the relationship tends to begin with friendship or attraction.',
  6: 'The relationship asks for service and adjustment; small daily friction needs patience, and health routines affect it.',
  7: 'The 7th lord sits in its own house, so partnership is central in your life and tends to last.',
  8: 'The relationship goes through deep changes and may involve shared money; it asks for trust and honesty.',
  9: 'A partner often comes through travel, study or a different background; shared beliefs help a great deal.',
  10: 'Partnership is tied to career; a partner may be met through work, or work can take time from the relationship.',
  11: 'A partner often comes through friends and networks; the relationship supports your goals and social life.',
  12: 'The relationship needs private time and clear boundaries; distance, travel or a partner from far away may feature.',
};
const PARTNER_LORD_HI: Record<number, string> = {
  1: 'पार्टनरशिप आपके व्यक्तित्व को आकार देती है — आप किसी के साथ रहकर अपनी पहचान बनाते हैं।',
  2: 'पार्टनरशिप का संबंध परिवार और पैसे से है; पार्टनर अक्सर घर के पैसे और सोच में साथ निभाते हैं।',
  3: 'रिश्ता मेहनत, बातचीत और छोटी यात्राओं से बढ़ता है; पार्टनर काम, भाई-बहन या पड़ोस के ज़रिए मिल सकते हैं।',
  4: 'पार्टनरशिप और घर आपस में जुड़े हैं; घर की शांति रिश्ते के लिए बहुत मायने रखती है, और पार्टनर परिवार जैसे लगते हैं।',
  5: 'प्यार रोमांस और रचनात्मकता के साथ आता है, अक्सर बच्चों के साथ भी; रिश्ता आमतौर पर दोस्ती या आकर्षण से शुरू होता है।',
  6: 'रिश्ता सेवा और तालमेल माँगता है; रोज़ की छोटी खटपट में धैर्य चाहिए, और सेहत का रूटीन रिश्ते पर असर डालता है।',
  7: 'सातवें भाव का स्वामी अपने ही भाव में है, इसलिए पार्टनरशिप आपकी ज़िंदगी में सबसे ऊपर है और टिकने वाली होती है।',
  8: 'रिश्ता गहरे बदलावों से गुज़रता है और साझा पैसे की बात आ सकती है; इसमें भरोसा और ईमानदारी चाहिए।',
  9: 'पार्टनर अक्सर यात्रा, पढ़ाई या अलग माहौल से मिलते हैं; साझा विश्वास बहुत काम आता है।',
  10: 'पार्टनरशिप करियर से जुड़ी है; पार्टनर काम के ज़रिए मिल सकते हैं, या काम रिश्ते से समय ले सकता है।',
  11: 'पार्टनर अक्सर दोस्तों और जान-पहचान के ज़रिए मिलते हैं; रिश्ता आपके लक्ष्यों और सोशल ज़िंदगी में साथ देता है।',
  12: 'रिश्ते को निजी समय और साफ़ सीमाएँ चाहिए; दूरी, यात्रा या दूर से आए पार्टनर की बात हो सकती है।',
};

// ── Home: what the sign of the 4th house says about the home atmosphere ─────────────────────────────
const HOME_EN = [
  'an active, busy home where decisions are quick; you feel at peace when you have your own space to move and build',
  'a comfortable, well-kept home with good food and familiar things; you feel at peace when life is settled and secure',
  'a lively home full of talk, books, phones and visitors; you feel at peace when there is something new to learn or discuss',
  'a warm, caring home with a strong bond to the mother and to roots; you feel at peace when the family is close',
  'a proud, generous home where family honour matters; you feel at peace when your home is something to be proud of',
  'a neat, organised, practical home; you feel at peace when things are in order and everyone helps',
  'a pleasant, well-decorated home that values harmony; you feel at peace when there is beauty and no quarrel',
  'a private, intense home where family matters stay inside the walls; you feel at peace when you trust the people at home',
  'a roomy, open-minded home with a love of travel and learning; you feel at peace when there is freedom and honesty',
  'a disciplined, traditional home built with effort over time; you feel at peace when duties are done and the base is solid',
  'an unconventional, friendly home with many friends coming and going; you feel at peace when you have both company and space',
  'a quiet, gentle home that is a place of rest; you feel at peace when you have time alone and a calm corner',
];
const HOME_HI = [
  'चलता-फिरता, व्यस्त घर जहाँ फ़ैसले जल्दी होते हैं; आपको तब सुकून मिलता है जब अपनी जगह हो और कुछ बनाने की आज़ादी हो',
  'आरामदेह, सजा-सँवरा घर, अच्छे खाने और जानी-पहचानी चीज़ों वाला; ज़िंदगी टिकी हुई और सुरक्षित हो तो मन को शांति मिलती है',
  'बातों, किताबों, फ़ोन और मेहमानों से भरा हँसता-बोलता घर; कुछ नया सीखने या बात करने को हो तो मन को शांति मिलती है',
  'अपनापन और देखभाल वाला घर, माँ और जड़ों से गहरा जुड़ाव; परिवार पास हो तो मन को शांति मिलती है',
  'स्वाभिमान और उदारता वाला घर जहाँ परिवार का मान मायने रखता है; घर पर गर्व हो सके तो मन को शांति मिलती है',
  'साफ़-सुथरा, व्यवस्थित और व्यावहारिक घर; हर चीज़ अपनी जगह हो और सब हाथ बँटाएँ तो मन को शांति मिलती है',
  'सुंदर, सजा हुआ घर जो तालमेल को अहमियत देता है; खूबसूरती हो और झगड़ा न हो तो मन को शांति मिलती है',
  'निजी और गहरा घर जहाँ परिवार की बातें घर के अंदर रहती हैं; घर के लोगों पर भरोसा हो तो मन को शांति मिलती है',
  'खुला, बड़ा घर जहाँ घूमने और सीखने का शौक है; आज़ादी और ईमानदारी हो तो मन को शांति मिलती है',
  'अनुशासन वाला, परंपरा मानने वाला घर जो समय और मेहनत से बनता है; ज़िम्मेदारियाँ पूरी हों और बुनियाद पक्की हो तो मन को शांति मिलती है',
  'अलग सोच वाला दोस्ताना घर जहाँ दोस्त आते-जाते रहते हैं; साथ भी हो और अपनी जगह भी तो मन को शांति मिलती है',
  'शांत, नरम घर जो आराम की जगह है; अकेले का समय और एक शांत कोना हो तो मन को शांति मिलती है',
];
const HOME_LORD_EN: Record<number, string> = {
  1: 'The 4th lord is in your 1st house, so home and mother shape your personality and you carry your sense of home with you.',
  2: 'The 4th lord is in the 2nd house, linking home with family money and values; the family home tends to be a shared asset.',
  3: 'The 4th lord is in the 3rd house: effort and short moves are part of home life, and siblings or neighbours matter.',
  4: 'The 4th lord sits in its own house — a strong sign for a settled home, inner peace and ties to the mother.',
  5: 'The 4th lord is in the 5th house, linking home with children, creativity and learning; the home is often a place of joy.',
  6: 'The 4th lord is in the 6th house, so home asks for effort — repairs, duties or disagreements need patience, and peace is earned.',
  7: 'The 4th lord is in the 7th house; partner and home are close, and settling with a partner brings a sense of home.',
  8: 'The 4th lord is in the 8th house: changes of home or sudden shifts in family matters are possible; keep savings for the home flexible.',
  9: 'The 4th lord is in the 9th house, a supportive place — blessings of elders, a home linked to values and good fortune.',
  10: 'The 4th lord is in the 10th house: home and work are linked, and a home office or working from the family base can feature.',
  11: 'The 4th lord is in the 11th house, a gain house — property and comforts tend to grow through your own earnings and contacts.',
  12: 'The 4th lord is in the 12th house: living away from the birthplace, or homes far from where you started, is common.',
};
const HOME_LORD_HI: Record<number, string> = {
  1: 'चौथे भाव का स्वामी आपके पहले भाव में है, इसलिए घर और माँ आपके व्यक्तित्व को बनाते हैं और घर का एहसास आप साथ लेकर चलते हैं।',
  2: 'चौथे भाव का स्वामी दूसरे भाव में है, जो घर को परिवार के पैसे और सोच से जोड़ता है; पारिवारिक घर साझा संपत्ति जैसा होता है।',
  3: 'चौथे भाव का स्वामी तीसरे भाव में है: घर की ज़िंदगी में मेहनत और छोटे-छोटे बदलाव रहते हैं, और भाई-बहन या पड़ोसी मायने रखते हैं।',
  4: 'चौथे भाव का स्वामी अपने ही भाव में है — टिके हुए घर, मन की शांति और माँ से जुड़ाव के लिए यह मज़बूत संकेत है।',
  5: 'चौथे भाव का स्वामी पाँचवें भाव में है, जो घर को बच्चों, रचनात्मकता और पढ़ाई से जोड़ता है; घर अक्सर खुशी की जगह होता है।',
  6: 'चौथे भाव का स्वामी छठे भाव में है, इसलिए घर मेहनत माँगता है — मरम्मत, ज़िम्मेदारियों या मतभेदों में धैर्य चाहिए, और शांति कमानी पड़ती है।',
  7: 'चौथे भाव का स्वामी सातवें भाव में है; पार्टनर और घर पास-पास हैं, और पार्टनर के साथ बसने से घर का एहसास मिलता है।',
  8: 'चौथे भाव का स्वामी आठवें भाव में है: घर बदलना या परिवार की बातों में अचानक बदलाव हो सकता है; घर के लिए बचत को लचीला रखें।',
  9: 'चौथे भाव का स्वामी नौवें भाव में है, जो अच्छी जगह है — बड़ों का आशीर्वाद, अच्छे संस्कारों और भाग्य से जुड़ा घर।',
  10: 'चौथे भाव का स्वामी दसवें भाव में है: घर और काम जुड़े हैं, और घर से काम करना या परिवार की जगह से काम चलाना हो सकता है।',
  11: 'चौथे भाव का स्वामी ग्यारहवें भाव में है, जो कमाई का भाव है — प्रॉपर्टी और सुख-सुविधाएँ आपकी अपनी कमाई और जान-पहचान से बढ़ती हैं।',
  12: 'चौथे भाव का स्वामी बारहवें भाव में है: जन्म की जगह से दूर रहना, या जहाँ से शुरू किया वहाँ से दूर घर होना आम है।',
};

// ── Small helpers for the one-line facts ─────────────────────────────────────────────────────────────
const JUP_TOUCH = (jh: number | undefined, target: number) => {
  if (!jh) return false;
  const diff = ((target - jh + 12) % 12) + 1; // house of `target` counted from Jupiter
  return diff === 1 || diff === 5 || diff === 7 || diff === 9;
};
const MALEFIC = ['Saturn', 'Mars', 'Rahu', 'Ketu', 'Sun'];

export function partnershipParagraphs(chart: BirthChartResult, lang: ReportLang = 'en'): string[] {
  const hi = lang === 'hi';
  const l = chart.lagna.rashiIndex;
  const s7 = (l + 6) % 12;
  const lord7 = SIGN_LORDS[s7];
  const lord7P = planetOf(chart, lord7);
  const venus = planetOf(chart, 'Venus');
  const jup = planetOf(chart, 'Jupiter');
  const d9 = chart.divisionalCharts?.d9 ?? {};
  const out: string[] = [];

  // 1 — the 7th house sign: what kind of partner and relationship.
  out.push(hi
    ? `आपका सातवाँ भाव ${signHi(s7)} राशि है। इससे इन बातों का पता चलता है: ${PARTNER_HI[s7]}।`
    : `Your 7th house is ${SIGNS[s7]}. It points to ${PARTNER_EN[s7]}.`);

  // 2 — the 7th lord: where it sits and how strong it is.
  if (lord7P) {
    const dig = dignityOf(lord7, lord7P.signIndex - 1);
    const st = strengthOf(chart, lord7);
    out.push(hi
      ? `सातवें भाव के स्वामी ${planetHi(lord7)} आपके ${houseIn(lord7P.house)} में ${signHi(lord7P.sign)} राशि में हैं, ${DIGNITY_HI[dig]}${st ? `; ग्रह-बल ${st === 'strong' ? 'अच्छा' : st === 'moderate' ? 'ठीक-ठाक' : 'कम'} है` : ''}। ${PARTNER_LORD_HI[lord7P.house]}`
      : `The lord of your 7th house, ${lord7}, sits in your ${ord(lord7P.house)} house in ${lord7P.sign}, ${DIGNITY_EN[dig]}${st ? `; its overall strength is ${st}` : ''}. ${PARTNER_LORD_EN[lord7P.house]}`);
  }

  // 3 — Venus and Jupiter.
  if (venus) {
    const dig = dignityOf('Venus', venus.signIndex - 1);
    const jTouch = jup ? (jup.house === 7 || JUP_TOUCH(jup.house, 7)) : false;
    const extra = (venus.combust ? (hi ? ' शुक्र सूर्य के बहुत पास (अस्त) है, इसलिए प्यार जताने में संकोच हो सकता है।' : ' Venus is very close to the Sun (combust), so showing affection can feel held back.') : '')
      + (venus.retrograde ? (hi ? ' शुक्र वक्री है, यानी रिश्तों को आप गहराई से और बार-बार सोचकर निभाते हैं।' : ' Venus is retrograde, so you think about relationships deeply and revisit them.') : '');
    out.push(hi
      ? `प्यार और शादी के मुख्य ग्रह शुक्र ${signHi(venus.sign)} राशि में आपके ${houseIn(venus.house)} में हैं, ${DIGNITY_HI[dig]}।${extra} ${jup ? (jTouch ? `गुरु ${houseIn(jup.house)} से आपके सातवें भाव को देखते हैं या वहाँ बैठे हैं, जो रिश्ते को समझदारी और साथ देता है।` : `गुरु आपके ${houseIn(jup.house)} में हैं और सीधे सातवें भाव को नहीं छूते, इसलिए इनका साथ अपनी दशा में मिलता है।`) : ''}`.trim()
      : `Venus, the main planet of love and marriage, is in ${venus.sign} in your ${ord(venus.house)} house, ${DIGNITY_EN[dig]}.${extra} ${jup ? (jTouch ? `Jupiter, from your ${ord(jup.house)} house, looks at or sits in the 7th, which adds good sense and support to the relationship.` : `Jupiter is in your ${ord(jup.house)} house and does not touch the 7th directly, so its help comes mainly in its own periods.`) : ''}`.trim());
  }

  // 4 — Navamsa (D9): the deeper, long-term side of marriage.
  const d9Lagna = d9.Lagna, d9Venus = d9.Venus;
  if (d9Lagna || d9Venus) {
    const vargottama = venus && d9Venus && d9Venus.toLowerCase() === venus.sign.toLowerCase();
    out.push(hi
      ? `नवांश (D9) कुंडली शादी के गहरे और लंबे पहलू को दिखाती है। इसमें आपका लग्न ${d9Lagna ? signHi(d9Lagna) : '—'} है और शुक्र ${d9Venus ? signHi(d9Venus) : '—'} राशि में है${vargottama ? ' — दोनों कुंडलियों में शुक्र एक ही राशि में है, जो उसे और ताक़त देता है' : ''}।`
      : `Your Navamsa (D9) chart shows the deeper, long-term side of marriage. In it your rising sign is ${d9Lagna ?? '—'} and Venus is in ${d9Venus ?? '—'}${vargottama ? ' — the same sign as in your main chart, which adds strength to Venus' : ''}.`);
  }

  // 5 — Manglik in one plain line.
  const md = chart.doshas?.mangalDosha;
  if (md) {
    out.push(hi
      ? (!md.hasDosha ? 'आपकी कुंडली में मांगलिक दोष नहीं है।'
        : md.cancelled ? `मांगलिक दोष बनता है, पर कुंडली की दूसरी बातों से कट जाता है, इसलिए इसका असर बहुत कम है।`
        : 'आपकी कुंडली में मांगलिक दोष है। यह रिश्ते में ग़ुस्से और जल्दबाज़ी की बात है, डरने की नहीं; धैर्य, बातचीत और आसान उपाय से इसे सँभाला जाता है।')
      : (!md.hasDosha ? 'Your chart has no Manglik (Mangal) dosha.'
        : md.cancelled ? `Manglik dosha is formed but cancelled (${md.cancellations.slice(0, 2).join('; ') || 'by other factors in the chart'}), so it carries little weight.`
        : 'Your chart has Manglik dosha. It is about temper and haste in close relationships, not something to fear; patience, open talk and simple remedies keep it in check.'));
  }

  // 6 — strengths and watch-outs, from the chart.
  const strengths: string[] = [], watch: string[] = [];
  const st7 = strengthOf(chart, lord7);
  if (st7 === 'strong') strengths.push(hi ? 'सातवें भाव का स्वामी मज़बूत है' : 'a strong 7th lord');
  if (venus && ['exalted', 'own', 'friend'].includes(dignityOf('Venus', venus.signIndex - 1))) strengths.push(hi ? 'शुक्र को अच्छा साथ मिला है' : 'a well-placed Venus');
  if (jup && (jup.house === 7 || JUP_TOUCH(jup.house, 7))) strengths.push(hi ? 'गुरु का साथ सातवें भाव को मिलता है' : 'Jupiter’s support for the 7th house');
  if (lord7P && [1, 2, 4, 5, 7, 9, 10, 11].includes(lord7P.house)) strengths.push(hi ? 'सातवें भाव का स्वामी अच्छे भाव में है' : 'the 7th lord in a supportive house');
  const in7 = chart.planets.filter(p => p.house === 7 && MALEFIC.includes(p.name)).map(p => p.name);
  if (in7.length) watch.push(hi ? `सातवें भाव में ${in7.map(planetHi).join(' और ')} हैं, जो रिश्ते में गर्मी या दूरी ला सकते हैं — बातचीत साफ़ रखें` : `${in7.join(' and ')} in the 7th house can bring heat or distance — keep talk clear and calm`);
  if (lord7P && [6, 8, 12].includes(lord7P.house)) watch.push(hi ? 'सातवें भाव का स्वामी कठिन भाव में है, इसलिए रिश्ते में धैर्य और तालमेल ज़्यादा चाहिए' : 'the 7th lord is in a harder house, so the relationship asks for more patience and adjustment');
  if (venus && ['enemy', 'debilitated'].includes(dignityOf('Venus', venus.signIndex - 1))) watch.push(hi ? 'शुक्र को ज़्यादा मेहनत करनी पड़ती है, इसलिए प्यार जताने और माँगने की आदत डालें' : 'Venus works harder here, so make a habit of saying what you feel and need');
  if (st7 === 'weak') watch.push(hi ? 'सातवें भाव के स्वामी का बल कम है, इसलिए फ़ैसले जल्दबाज़ी में न लें' : 'the 7th lord’s strength is on the lower side, so avoid rushing big decisions');
  if (!strengths.length) strengths.push(hi ? `${signHi(s7)} राशि की खूबी — ${PARTNER_HI[s7].split(';')[0]}` : `the qualities of ${SIGNS[s7]} in the partner`);
  if (!watch.length) watch.push(hi ? 'कोई बड़ी रुकावट नहीं दिखती; छोटी बातों पर साफ़ बात करने की आदत रिश्ते को मज़बूत रखती है' : 'no major hindrance stands out; the habit of talking about small things early keeps a relationship strong');
  out.push(hi
    ? `रिश्ते की ताक़त: ${strengths.slice(0, 3).join('; ')}। ध्यान रखने की बात: ${watch.slice(0, 2).join('; ')}।`
    : `Strengths for a relationship: ${strengths.slice(0, 3).join('; ')}. To watch: ${watch.slice(0, 2).join('; ')}.`);

  out.push(hi
    ? 'ये बातें रिश्ते का स्वभाव और क्वालिटी बताती हैं — चाहे आप अभी साथी ढूँढ रहे हों या शादीशुदा हों। नीचे वे समय हैं जब पार्टनरशिप के लिए ग्रहों का साथ ज़्यादा रहता है; ये मौके हैं, ऐसी तारीख़ें नहीं जिन पर कुछ होना ही हो।'
    : 'These points describe the style and quality of the relationship — whether you are looking for a partner or are already married. Below are the periods when the planets support partnership more; they are windows, not dates on which something must happen.');
  return out;
}

export function familyParagraphs(chart: BirthChartResult, lang: ReportLang = 'en'): string[] {
  const hi = lang === 'hi';
  const l = chart.lagna.rashiIndex;
  const s4 = (l + 3) % 12, s9 = (l + 8) % 12, s2 = (l + 1) % 12;
  const lord4 = SIGN_LORDS[s4], lord9 = SIGN_LORDS[s9], lord2 = SIGN_LORDS[s2];
  const lord4P = planetOf(chart, lord4), lord9P = planetOf(chart, lord9), lord2P = planetOf(chart, lord2);
  const moon = planetOf(chart, 'Moon');
  const out: string[] = [];

  const in4 = chart.planets.filter(p => p.house === 4).map(p => p.name);
  out.push(hi
    ? `आपका चौथा भाव (घर, माँ, प्रॉपर्टी, मन की शांति) ${signHi(s4)} राशि है, जिसका स्वामी ${planetHi(lord4)} है। इससे इन बातों का पता चलता है: ${HOME_HI[s4]}।${in4.length ? ` चौथे भाव में ${in4.map(planetHi).join(' और ')} बैठे हैं, जो घर के माहौल में अपना रंग जोड़ते हैं।` : ''}`
    : `Your 4th house (home, mother, property, peace of mind) is ${SIGNS[s4]}, ruled by ${lord4}. It points to ${HOME_EN[s4]}.${in4.length ? ` ${in4.join(' and ')} sit${in4.length === 1 ? 's' : ''} in the 4th, adding ${in4.length === 1 ? 'its' : 'their'} tone to the atmosphere at home.` : ''}`);
  if (lord4P) {
    const dig = dignityOf(lord4, lord4P.signIndex - 1);
    out.push(hi
      ? `${planetHi(lord4)} ${signHi(lord4P.sign)} राशि में ${DIGNITY_HI[dig]} है। ${HOME_LORD_HI[lord4P.house]}`
      : `${lord4} is in ${lord4P.sign}, ${DIGNITY_EN[dig]}. ${HOME_LORD_EN[lord4P.house]}`);
  }
  if (moon) {
    const dig = dignityOf('Moon', moon.signIndex - 1);
    const st = strengthOf(chart, 'Moon');
    out.push(hi
      ? `मन और माँ का ग्रह चंद्र ${signHi(moon.sign)} राशि में आपके ${houseIn(moon.house)} में है, ${DIGNITY_HI[dig]}${st ? `; इसका बल ${st === 'strong' ? 'अच्छा' : st === 'moderate' ? 'ठीक-ठाक' : 'कम'} है` : ''}। ${st === 'weak' || dig === 'debilitated' ? 'मन की शांति के लिए रोज़ की नींद, शांत समय और माँ या घर के बड़ों से बातचीत सबसे ज़्यादा काम आती है।' : 'मन आमतौर पर अपने आप संभल जाता है, और घर के लोगों का साथ आपको ताक़त देता है।'}`
      : `The Moon, planet of mind and mother, is in ${moon.sign} in your ${ord(moon.house)} house, ${DIGNITY_EN[dig]}${st ? `; its strength is ${st}` : ''}. ${st === 'weak' || dig === 'debilitated' ? 'For peace of mind, regular sleep, quiet time and talking with your mother or family elders help the most.' : 'Your mind usually steadies itself, and the company of people at home gives you strength.'}`);
  }
  if (lord9P) {
    out.push(hi
      ? `नौवाँ भाव (पिता, आशीर्वाद, भाग्य) ${signHi(s9)} राशि है; स्वामी ${planetHi(lord9)} आपके ${houseIn(lord9P.house)} में है — ${[1, 5, 9, 10, 11].includes(lord9P.house) ? 'बड़ों का आशीर्वाद और पिता से अच्छा साथ मिलने का संकेत' : [6, 8, 12].includes(lord9P.house) ? 'पिता या बड़ों के साथ तालमेल में थोड़ा धैर्य चाहिए, और भाग्य मेहनत के बाद खुलता है' : 'पिता और बड़ों से सामान्य, स्थिर रिश्ता'}।`
      : `The 9th house (father, blessings, fortune) is ${SIGNS[s9]}; its lord ${lord9} is in your ${ord(lord9P.house)} house — ${[1, 5, 9, 10, 11].includes(lord9P.house) ? 'a sign of elders’ blessings and a good bond with your father' : [6, 8, 12].includes(lord9P.house) ? 'some patience is needed with your father or elders, and luck opens after effort' : 'a steady, ordinary bond with your father and elders'}.`);
  }
  if (lord2P) {
    out.push(hi
      ? `दूसरा भाव (परिवार के संस्कार, बोली) ${signHi(s2)} राशि है; स्वामी ${planetHi(lord2)} आपके ${houseIn(lord2P.house)} में है — ${[6, 8, 12].includes(lord2P.house) ? 'बोली में नरमी रखना और परिवार के पैसे की बातें साफ़ रखना फ़ायदेमंद है' : 'परिवार में आपकी बात का वज़न है और घर की सोच आपका साथ देती है'}।`
      : `The 2nd house (family values, speech) is ${SIGNS[s2]}; its lord ${lord2} is in your ${ord(lord2P.house)} house — ${[6, 8, 12].includes(lord2P.house) ? 'gentle speech and clear talk about family money pay off' : 'your word carries weight in the family and the family’s values support you'}.`);
  }

  // Property and vehicles.
  const venus = planetOf(chart, 'Venus'), mars = planetOf(chart, 'Mars');
  const st4 = strengthOf(chart, lord4);
  const good4 = lord4P && [1, 2, 4, 5, 7, 9, 10, 11].includes(lord4P.house) && st4 !== 'weak';
  const vehOk = venus && ['exalted', 'own', 'friend'].includes(dignityOf('Venus', venus.signIndex - 1));
  out.push(hi
    ? `प्रॉपर्टी और गाड़ी: ${good4 ? 'चौथे भाव का स्वामी अच्छी हालत में है, इसलिए अपना घर लेने का संकेत है, जो टिककर की गई कोशिश से बनता है' : 'चौथे भाव का स्वामी थोड़ा मुश्किल जगह है, इसलिए प्रॉपर्टी के फ़ैसले जल्दबाज़ी में न लें और काग़ज़ात ध्यान से देखें'}। ${vehOk ? 'शुक्र की अच्छी स्थिति से गाड़ी और घर की सुख-सुविधाओं में साथ मिलता है।' : mars && [4, 8, 12].includes(mars.house) ? 'मंगल के कारण गाड़ी चलाते समय और घर की मरम्मत में थोड़ा ध्यान रखें।' : 'गाड़ी और सुख-सुविधाएँ अपनी कमाई से धीरे-धीरे जुड़ती हैं।'}`
    : `Property and vehicles: ${good4 ? 'the 4th lord is in good shape, which supports owning a home, built through steady effort' : 'the 4th lord sits in a harder place, so avoid hurried property decisions and read papers carefully'}. ${vehOk ? 'A well-placed Venus helps with vehicles and home comforts.' : mars && [4, 8, 12].includes(mars.house) ? 'Mars asks for some care while driving and in home repairs.' : 'Vehicles and comforts come gradually from your own earnings.'}`);

  // Family strength and one watch-out.
  const fs: string[] = [], wo: string[] = [];
  if (lord4P && [1, 4, 5, 9, 10, 11].includes(lord4P.house)) fs.push(hi ? 'घर और मन की शांति के लिए अच्छा आधार' : 'a good base for home and peace of mind');
  if (moon && ['exalted', 'own', 'friend'].includes(dignityOf('Moon', moon.signIndex - 1))) fs.push(hi ? 'मन की स्थिरता और माँ से अच्छा रिश्ता' : 'a steady mind and a good bond with your mother');
  if (lord9P && [1, 5, 9, 10, 11].includes(lord9P.house)) fs.push(hi ? 'बड़ों का आशीर्वाद' : 'the blessings of elders');
  if (!fs.length) fs.push(hi ? 'अपने घर को खुद बनाने की ताक़त' : 'the strength to build your own home step by step');
  if (lord4P && [6, 8, 12].includes(lord4P.house)) wo.push(hi ? 'घर की बातों में धैर्य रखें और बड़े बदलाव सोच-समझकर करें' : 'be patient with home matters and make big changes after thought');
  else if (in4.some(p => MALEFIC.includes(p))) wo.push(hi ? 'घर में बातचीत नरम रखें, गर्मी बढ़ने न दें' : 'keep talk at home gentle so that heat does not build');
  else wo.push(hi ? 'काम की भागदौड़ में घर के लोगों के लिए रोज़ थोड़ा समय निकालें' : 'make a little time for the people at home every day, even in a busy week');
  out.push(hi ? `परिवार की ताक़त: ${fs.slice(0, 3).join('; ')}। एक बात का ध्यान: ${wo[0]}।` : `Family strengths: ${fs.slice(0, 3).join('; ')}. One thing to watch: ${wo[0]}.`);
  out.push(hi
    ? 'नीचे वे समय हैं जब घर, माता-पिता और परिवार की बातें सामने आती हैं — घर बदलने, परिवार के किसी फ़ंक्शन या बस साथ ज़्यादा समय बिताने के लिए अच्छा समय।'
    : 'Below are the periods when home, parents and family matters come forward — good times to plan a move, family events or simply more time together.');
  return out;
}

// ── One-line plain meaning for every timing row ──────────────────────────────────────────────────────
type Cat = 'career' | 'wealth' | 'marriage' | 'family';
const CAT_GOOD_EN: Record<Cat, string> = {
  career: 'job, work changes and being seen for your effort', wealth: 'earning, saving and money decisions',
  marriage: 'relationship and partnership steps', family: 'home, property and family decisions',
};
const CAT_GOOD_HI: Record<Cat, string> = {
  career: 'नौकरी, काम में बदलाव और मेहनत के दिखने', wealth: 'कमाई, बचत और पैसे के फ़ैसलों',
  marriage: 'रिश्ते और पार्टनरशिप के कदमों', family: 'घर, प्रॉपर्टी और परिवार के फ़ैसलों',
};

/** One plain line for a timing row: what the period is good for, from the planet's houses, strength and level. */
export function windowMeaning(w: ActivationWindow, cat: Cat, chart: BirthChartResult, lang: ReportLang = 'en'): string {
  const hi = lang === 'hi';
  const houses = lordsOf(chart, w.planet);
  const p = planetOf(chart, w.planet);
  const st = strengthOf(chart, w.planet);
  const hard = houses.length > 0 && houses.every(h => [6, 8, 12].includes(h));
  const mixed = !hard && houses.some(h => [6, 8, 12].includes(h));
  const lvl = w.level === 'maha';
  const strongest = !!w.doubleActivation;
  if (hi) {
    const base = `${lvl ? 'लंबा दौर' : 'छोटा दौर'}: ${CAT_GOOD_HI[cat]} के लिए ${strongest ? 'सबसे अच्छा समय' : hard ? 'थोड़ा धीमा समय' : st === 'strong' ? 'अच्छा समय' : 'ठीक-ठाक समय'}`;
    const why = `${planetHi(w.planet)}${houses.length ? ` ${houses.map(h => HOUSE_ORD_HI[h]).join(' और ')} भाव के स्वामी हैं` : ''}${p ? ` और आपके ${houseIn(p.house)} में हैं` : ''}`;
    const tail = hard ? ' — नतीजों के लिए ज़्यादा धैर्य रखें और बड़े जोखिम न लें।' : mixed ? ' — साथ मिलता है, पर बीच-बीच में रुकावट भी आ सकती है।' : st === 'weak' ? ' — नतीजे देर से आ सकते हैं।' : '।';
    return `${base} (${why})${tail}`;
  }
  const base = `${lvl ? 'A longer period' : 'A shorter period'}: ${strongest ? 'the best kind of window' : hard ? 'a slower window' : st === 'strong' ? 'a good window' : 'a fair window'} for ${CAT_GOOD_EN[cat]}`;
  const why = `${w.planet}${houses.length ? ` rules your ${houses.map(ord).join(' and ')} house${houses.length > 1 ? 's' : ''}` : ''}${p ? ` and sits in your ${ord(p.house)}` : ''}`;
  const tail = hard ? ' — expect to wait longer for results and avoid big risks.' : mixed ? ' — support comes, with some bumps along the way.' : st === 'weak' ? ' — results may come slowly.' : '.';
  return `${base} (${why})${tail}`;
}

// ── Chapter 14: the person's own remedies, from the same engine as the free Kundli page ─────────────
import { findingsFromKundali, type KundaliLike } from './remedies/findings';
import { remedyByKey } from './remedies/catalog';
import type { ReportRow } from './kundliReport';

export function remedyRows(chart: BirthChartResult, lang: ReportLang = 'en'): ReportRow[] {
  const hi = lang === 'hi';
  const data = { ...chart, dasha: chart.currentDasha } as unknown as KundaliLike;
  const findings = findingsFromKundali(data).slice(0, 5);
  const rows: ReportRow[] = [];
  for (const f of findings) {
    const e = remedyByKey(f.key);
    if (!e) continue;
    const m = e.free.mantras[0];
    const d = e.daan[0];
    const h = e.free.lifestyle[0] ?? e.free.prayers[0];
    const parts: string[] = [];
    // Keep the mantra text, except where its words are about death (name only, no translation of those words).
    const grim = /mrityu|मृत्यु/i.test(`${m?.transliteration} ${m?.devanagari}`);
    if (m) parts.push(hi ? `मंत्र: ${grim ? m.name.hi : m.devanagari} — ${m.count.hi}` : `Mantra: ${grim ? m.name.en : m.transliteration} — ${m.count.en}`);
    if (d) parts.push(hi ? `दान: ${d.what.hi}, ${d.day.hi}` : `Daan: ${d.what.en}, ${d.day.en}`);
    if (h) parts.push(hi ? `रोज़ की आदत: ${h.text.hi}` : `Daily habit: ${h.text.en}`);
    if (!parts.length) continue;
    rows.push({ label: (hi ? f.label.hi : f.label.en).replace(/\bCancer\b/g, 'Karka'), value: parts.join(' · ') });
  }
  return rows;
}
