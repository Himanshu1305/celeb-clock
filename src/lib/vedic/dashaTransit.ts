/**
 * Dec 2026 — "Dasha + transit" timing (user feedback: keep improving the predictions).
 *
 * The Dasha says WHICH areas of life are switched on; the slow transits say WHEN they
 * fire. This module joins the two with the classical double-transit test popularised by
 * K.N. Rao: a house is "triggered" when both Jupiter and Saturn influence it by transit
 * (sitting in it, or aspecting it — Jupiter 5/7/9, Saturn 3/7/10) while the running
 * Maha or Antar lord rules or occupies it. It also reads Saturn and Jupiter from the
 * Moon (Gochar): Sade Sati, Ashtama/Kantaka Shani, and Jupiter's good houses 2/5/7/9/11.
 *
 * Pure and client-safe: the transit signs come from /api/kundali (`transits`), computed
 * by the engine. Guardrails as everywhere: no dates for marriage/illness/death, no named
 * diseases; hard phases are said plainly with what to do.
 */
import { SIGN_LORDS, activeChainAt, type MahaPeriod } from './whatsAhead';
import { AREA_HI, MONTH_HI, houseIn, planetHi } from './reportHi';

export interface TransitPoint { date: string; jupiter: number; saturn: number; rahu: number }
export type DTTone = 'good' | 'care' | 'neutral';
export interface DTItem { id: string; tone: DTTone; lead: string; reason: string; todo?: string }

type Lang = 'en' | 'hi';

const AREA_EN: Record<number, string> = {
  1: 'you, your health and energy', 2: 'money and family', 3: 'effort, courage and siblings', 4: 'home, property and peace of mind',
  5: 'children, studies and creativity', 6: 'work routine, competition and loans', 7: 'marriage and partnerships',
  8: 'sudden changes and joint money', 9: 'luck, elders, travel and higher studies', 10: 'career and reputation',
  11: 'income, gains and friends', 12: 'expenses, rest and foreign links',
};
const PRIORITY = [10, 7, 11, 2, 9, 5, 4, 1, 3, 6, 8, 12];
const DUSTHANA = new Set([6, 8, 12]);
const PLANET_EN = (p: string) => p;

const houseOf = (sign: number, lagna: number) => ((sign - lagna + 12) % 12) + 1;
const plus = (h: number, n: number) => ((h - 1 + n - 1) % 12) + 1;
const jupiterReach = (h: number) => [h, plus(h, 5), plus(h, 7), plus(h, 9)];
const saturnReach = (h: number) => [h, plus(h, 3), plus(h, 7), plus(h, 10)];

/** Houses influenced by both Jupiter and Saturn (counted from `ref` sign). */
export function doubleTransitHouses(t: TransitPoint, ref: number): number[] {
  const j = new Set(jupiterReach(houseOf(t.jupiter, ref)));
  return saturnReach(houseOf(t.saturn, ref)).filter(h => j.has(h));
}

/** Houses a Dasha lord switches on: the houses it rules, plus the one it sits in. */
export function lordHouses(lord: string, lagna: number, planets: Array<{ name: string; house: number }>): number[] {
  const hs = new Set<number>();
  SIGN_LORDS.forEach((l, i) => { if (l === lord) hs.add(houseOf(i + 1, lagna)); });
  const sits = planets.find(p => p.name === lord)?.house;
  if (sits) hs.add(sits);
  return [...hs];
}

const fmtMonth = (iso: string, lang: Lang) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return lang === 'hi' ? `${MONTH_HI[d.getUTCMonth()]} ${d.getUTCFullYear()}`
    : d.toLocaleString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
};
const area = (h: number, lang: Lang) => (lang === 'hi' ? AREA_HI[h] : AREA_EN[h]);
const pName = (p: string, lang: Lang) => (lang === 'hi' ? planetHi(p) : PLANET_EN(p));

function triggeredAt(t: TransitPoint, timeline: MahaPeriod[], lagna: number, planets: Array<{ name: string; house: number }>) {
  const chain = activeChainAt(timeline, Date.parse(`${t.date}T06:00:00Z`));
  const lords = [chain.maha, chain.antar].filter(Boolean) as string[];
  const dashaHs = new Set(lords.flatMap(l => lordHouses(l, lagna, planets)));
  const hs = doubleTransitHouses(t, lagna).filter(h => dashaHs.has(h));
  return { chain, hs: hs.sort((a, b) => PRIORITY.indexOf(a) - PRIORITY.indexOf(b)) };
}

export function dashaTransitItems(input: {
  lagnaSignIndex: number; moonSignIndex: number;
  planets: Array<{ name: string; house: number }>;
  dashaTimeline: MahaPeriod[]; transits: TransitPoint[];
  now?: Date; lang?: Lang;
}): DTItem[] {
  const { lagnaSignIndex: lagna, moonSignIndex: moon, planets, dashaTimeline, transits } = input;
  const lang = input.lang ?? 'en', hi = lang === 'hi';
  const nowMs = (input.now ?? new Date()).getTime();
  const future = transits.filter(t => Date.parse(`${t.date}T23:59:59Z`) >= nowMs - 15 * 86_400_000);
  if (!future.length || !dashaTimeline.length) return [];
  const items: DTItem[] = [];
  const t0 = future[0];

  // 1) Right now: which Dasha area is fired by the double transit.
  const now = triggeredAt(t0, dashaTimeline, lagna, planets);
  const chainTxt = now.chain.maha ? (hi ? `${pName(now.chain.maha, lang)} महादशा${now.chain.antar ? ` में ${pName(now.chain.antar, lang)} अंतर्दशा` : ''}` : `${now.chain.maha} Mahadasha${now.chain.antar ? ` / ${now.chain.antar} Antardasha` : ''}`) : '';
  const good = now.hs.filter(h => !DUSTHANA.has(h)), hard = now.hs.filter(h => DUSTHANA.has(h));
  if (good.length) {
    const h = good[0];
    items.push({ id: 'now', tone: 'good',
      lead: hi ? `अभी ${area(h, lang)} के मामले सबसे ज़्यादा आगे बढ़ने वाले हैं।` : `Right now, ${area(h, lang)} is the area most ready to move forward.`,
      reason: hi ? `${chainTxt} आपके ${houseIn(h)} को जगाती है, और गुरु व शनि दोनों का गोचर भी इसी भाव पर है (दोहरा गोचर)।`
        : `Your ${chainTxt} switches on your ${ord(h)} house, and both Jupiter and Saturn are touching that house by transit (the double-transit test).`,
      todo: hi ? 'इस क्षेत्र के रुके हुए काम, बातचीत या फ़ैसले अभी आगे बढ़ाएँ।' : 'Push forward pending work, talks or decisions in this area now.' });
  } else if (hard.length) {
    const h = hard[0];
    items.push({ id: 'now', tone: 'care',
      lead: hi ? `अभी ${area(h, lang)} पर ज़्यादा ध्यान देने का समय है।` : `Right now, ${area(h, lang)} needs extra attention.`,
      reason: hi ? `${chainTxt} आपके ${houseIn(h)} को जगाती है और गुरु-शनि दोनों का गोचर भी इसी पर है।` : `Your ${chainTxt} switches on your ${ord(h)} house, and Jupiter and Saturn both touch it by transit.`,
      todo: hi ? (h === 6 ? 'सेहत का रूटीन, कर्ज़ और कामकाजी विवाद संभालकर रखें।' : h === 8 ? 'बड़े जोखिम और अचानक के फ़ैसलों से बचें; बचत बनाए रखें।' : 'खर्च पर नज़र रखें और आराम को समय दें।')
        : (h === 6 ? 'Keep your health routine, loans and work disputes in order.' : h === 8 ? 'Avoid big risks and sudden decisions; keep savings ready.' : 'Watch expenses and make time for rest.') });
  } else {
    items.push({ id: 'now', tone: 'neutral',
      lead: hi ? 'अभी कोई बड़ा दोहरा गोचर आपकी दशा के किसी क्षेत्र को नहीं जगा रहा — यह स्थिर, नींव बनाने का समय है।' : 'No major double transit is firing your Dasha areas right now — a steadier phase for building foundations.',
      reason: hi ? `${chainTxt} के भावों पर अभी गुरु और शनि का एक साथ गोचर नहीं है।` : `Jupiter and Saturn are not touching your ${chainTxt} houses together at the moment.` });
  }

  // 2) Next 12 months: when each Dasha area is triggered.
  const seen = new Set(now.hs);
  const windows: Array<{ h: number; from: string }> = [];
  for (const t of future.slice(1)) {
    for (const h of triggeredAt(t, dashaTimeline, lagna, planets).hs) {
      if (!seen.has(h)) { seen.add(h); windows.push({ h, from: t.date }); }
    }
  }
  for (const w of windows.slice(0, 4)) {
    const care = DUSTHANA.has(w.h);
    items.push({ id: `window-${w.h}`, tone: care ? 'care' : 'good',
      lead: hi ? `${fmtMonth(w.from, lang)} से: ${area(w.h, lang)}${care ? ' — सावधानी का समय' : ' — मौका खुलता है'}।` : `From ${fmtMonth(w.from, lang)}: ${area(w.h, lang)}${care ? ' — a time for care' : ' — a window opens'}.`,
      reason: hi ? `तब आपकी दशा और गुरु-शनि का दोहरा गोचर दोनों ${houseIn(w.h)} पर मिलते हैं।` : `Then your running Dasha and the Jupiter–Saturn double transit both meet on your ${ord(w.h)} house.` });
  }

  // 3) Saturn from the Moon (Gochar).
  const sH = houseOf(t0.saturn, moon);
  const sat = SAT_FROM_MOON[sH];
  if (sat) items.push({ id: 'saturn', tone: sat.tone, lead: hi ? sat.hi : sat.en,
    reason: hi ? `शनि अभी आपकी चंद्र राशि से ${houseIn(sH)} में गोचर कर रहे हैं।` : `Saturn is transiting the ${ord(sH)} house from your Moon sign.`,
    todo: sat.tone === 'care' ? (hi ? 'शनिवार को शनि मंत्र या हनुमान चालीसा, ज़रूरतमंदों की मदद, और धीरज — यही शनि के समय का सबसे अच्छा उपाय है।' : 'Patience, steady work, helping those in need, and a Saturday Shani mantra or Hanuman Chalisa are the classic remedies.') : undefined });

  // 4) Jupiter from the Moon, and its next sign change.
  const jH = houseOf(t0.jupiter, moon);
  const jGood = [2, 5, 7, 9, 11].includes(jH);
  const nextJ = future.find(t => t.jupiter !== t0.jupiter);
  const nextTxt = nextJ ? (hi ? ` ${fmtMonth(nextJ.date, lang)} के आसपास गुरु राशि बदलेंगे (आपकी चंद्र राशि से ${houseIn(houseOf(nextJ.jupiter, moon))} में)।` : ` Jupiter changes sign around ${fmtMonth(nextJ.date, lang)} (into your ${ord(houseOf(nextJ.jupiter, moon))} house from the Moon).`) : '';
  items.push({ id: 'jupiter', tone: jGood ? 'good' : 'neutral',
    lead: jGood ? (hi ? 'गुरु का गोचर अभी आपके पक्ष में है — मदद, सलाह और अच्छे मौके आसानी से मिलते हैं।' : 'Jupiter’s transit is on your side now — help, good advice and openings come more easily.')
      : (hi ? 'गुरु का गोचर अभी सामान्य है — मेहनत का फल मिलेगा, पर अपने आप कम।' : 'Jupiter’s transit is neutral now — effort pays, but less comes on its own.'),
    reason: (hi ? `गुरु अभी आपकी चंद्र राशि से ${houseIn(jH)} में हैं; 2, 5, 7, 9 और 11वाँ भाव शुभ माने जाते हैं।` : `Jupiter is in the ${ord(jH)} house from your Moon; the 2nd, 5th, 7th, 9th and 11th are the favourable ones.`) + nextTxt });

  return items;
}

const SAT_FROM_MOON: Record<number, { tone: DTTone; en: string; hi: string }> = {
  12: { tone: 'care', en: 'Sade Sati has begun (first phase): expenses and sleep need watching; slow, steady effort works best.', hi: 'साढ़ेसाती शुरू है (पहला चरण): खर्च और नींद पर ध्यान दें; धीमी, लगातार मेहनत सबसे अच्छी रहती है।' },
  1: { tone: 'care', en: 'You are in the peak of Sade Sati: responsibilities feel heavy and results come late, but what you build now lasts.', hi: 'आप साढ़ेसाती के बीच वाले चरण में हैं: ज़िम्मेदारियाँ भारी लगेंगी और फल देर से मिलेगा, पर अभी जो बनाएँगे वह टिकेगा।' },
  2: { tone: 'care', en: 'Sade Sati’s last phase: money and family matters need patience; relief builds steadily.', hi: 'साढ़ेसाती का आख़िरी चरण: धन और परिवार के मामलों में धीरज रखें; राहत धीरे-धीरे बढ़ेगी।' },
  4: { tone: 'care', en: 'Kantaka Shani (Saturn 4th from the Moon): home and peace of mind need care; avoid forcing property decisions.', hi: 'कंटक शनि (चंद्र से चौथे शनि): घर और मन की शांति पर ध्यान दें; ज़मीन-जायदाद के फ़ैसले जल्दबाज़ी में न करें।' },
  8: { tone: 'care', en: 'Ashtama Shani (Saturn 8th from the Moon): a testing phase — drive carefully, keep health check-ups regular and avoid big risks.', hi: 'अष्टम शनि (चंद्र से आठवें शनि): परीक्षा का समय — वाहन सावधानी से चलाएँ, सेहत की जाँच समय पर कराएँ और बड़े जोखिम न लें।' },
  3: { tone: 'good', en: 'Saturn is in a good house from your Moon (3rd): hard work turns into results.', hi: 'शनि आपकी चंद्र राशि से अच्छे भाव (तीसरे) में हैं: मेहनत का फल मिलता है।' },
  6: { tone: 'good', en: 'Saturn is in a good house from your Moon (6th): you get the better of rivals and pending problems.', hi: 'शनि आपकी चंद्र राशि से अच्छे भाव (छठे) में हैं: विरोधियों और अटकी परेशानियों पर आप भारी पड़ते हैं।' },
  11: { tone: 'good', en: 'Saturn is in a good house from your Moon (11th): steady gains and support from seniors.', hi: 'शनि आपकी चंद्र राशि से अच्छे भाव (ग्यारहवें) में हैं: लगातार लाभ और बड़ों का साथ मिलता है।' },
};

function ord(n: number) { const s = ['th', 'st', 'nd', 'rd']; const v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
