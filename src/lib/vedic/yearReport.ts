/**
 * Dec 2026 — the paid "Year-Ahead Report": one person, one calendar year, from their own chart.
 *
 * Deterministic like the Complete Kundli Report (no LLM): every line comes from
 *   • the running Vimshottari periods month by month (periodForecast),
 *   • the slow-planet transits counted from the person's own Moon (rashifal / transits engine),
 *   • their Sade Sati / Dhaiya status (sadeSati),
 *   • the life-area timing windows of the natal chart (yogaTiming),
 *   • the Varshphal (Tajik annual chart) of the birthday that falls in the year,
 *   • the computed eclipses and Mercury retrogrades of the year.
 *
 * Same shape as KundliReport so the report page, preview and paywall are shared.
 * Rules kept: honest, not sugar-coated (testing months named with what to do); no death or
 * disease words, no certainty; remedies free; under-18s get no career/marriage timing.
 */
import type { BirthChartResult } from './calculateBirthChart';
import type { KundliReport, ReportSection, ReportRow } from './kundliReport';
import { monthForecast, calendarYearForecast, lordPlacements, type NodePlacements, type MahaPeriod, type ForecastPeriod } from './periodForecast';
import { categoryTiming, ageInYears, ADULT_TIMING_AGE, type ActivationWindow } from './yogaTiming';
import { readPlanetTransit, signSegments, RASHIS, type PlanetName } from './rashifal';
import { computeMercuryRetrogrades } from './transits';
import { eclipsesOfYear, indiaVisibilityNote } from './eclipses';
import { computeSadeSati } from './sadeSati';
import { getSaturnSignIndex } from './engine/vedicEngine';
import type { Outlook } from './varshphalOutlook';
import { nakHi as nakHiName, planetHi, signHi, dayMonHi, monYearHi, MONTH_HI, HOUSE_ORD_HI, HOUSE_SHORT_HI, REMEDIES_FREE_HI, type ReportLang } from './reportHi';

// ── Dec 2026: Hindi strings for the Year-Ahead Report and the monthly email (written natively).
const TIP_HI: Record<number, Record<'favourable' | 'mixed' | 'challenging', string>> = {
  1: { favourable: 'अपनी योजनाओं के साथ आगे बढ़ें — ऊर्जा और व्यक्तित्व आपके साथ हैं।', mixed: 'अपनी रफ़्तार संभालें और सेहत का ध्यान रखें।', challenging: 'अपने साथ नरमी बरतें — आराम करें, ठीक से खाएँ और तुरंत प्रतिक्रिया से बचें।' },
  2: { favourable: 'बचत बढ़ाने और अपनी बात साफ़ रखने का अच्छा समय।', mixed: 'खर्च सोच-समझकर करें और बोली मीठी रखें।', challenging: 'खर्च पर नज़र रखें और शब्द ध्यान से चुनें।' },
  3: { favourable: 'अपनी पहल पर भरोसा करें — हिम्मत और ईमानदारी से की गई कोशिश को साथ मिलता है।', mixed: 'काम करें, पर नया लेने से पहले पुराना पूरा करें।', challenging: 'ज़बरदस्ती न करें; मैसेज और छोटी यात्राएँ आसान और साफ़ रखें।' },
  4: { favourable: 'घर-परिवार का आनंद लें — घर के काम निपटाने का अच्छा समय।', mixed: 'घर की ज़िम्मेदारियों और अपने आराम में बैलेंस रखें।', challenging: 'घर का ध्यान रखें और अपने आराम की रक्षा करें।' },
  5: { favourable: 'खेल, प्रेम और पढ़ाई के लिए समय निकालें।', mixed: 'रचनात्मक समय का आनंद लें, पर सट्टे वाले जोखिम छोटे रखें।', challenging: 'प्यार और बच्चों के मामलों में नरमी रखें, और सट्टे से दूर रहें।' },
  6: { favourable: 'मुकाबले में आगे निकलने और आदतें सुधारने का अच्छा समय।', mixed: 'रोज़ का रूटीन ठीक रखें और सेहत की छोटी परेशानियों को जल्दी संभालें।', challenging: 'काम का दबाव काबू में रखें, विरोधियों से टकराव टालें और आराम न छोड़ें।' },
  7: { favourable: 'पार्टनरशिप और समझौतों का अच्छा समय — बीच का रास्ता निकालें।', mixed: 'आमने-सामने के रिश्ते और समझौते सोच-समझकर संभालें।', challenging: 'जीवनसाथी के साथ धैर्य रखें और हस्ताक्षर से पहले समझौते ध्यान से पढ़ें।' },
  8: { favourable: 'शोध और पर्दे के पीछे के शांत काम के लिए समय का उपयोग करें।', mixed: 'बदलाव की उम्मीद रखें — साझा पैसे और बड़े जोखिम में धीरे चलें।', challenging: 'बड़े रिस्क और किसी के साथ मिलकर नए पैसे के वादे टालें; प्लान लचीले रखें।' },
  9: { favourable: 'पढ़ाई, गुरुजनों और सोची-समझी यात्राओं को हाँ कहें।', mixed: 'पढ़ाई और यात्रा साफ़ प्लान के साथ बेहतर चलती हैं।', challenging: 'सिर्फ़ भाग्य पर न टिकें — यात्रा ध्यान से तय करें और अच्छी सलाह सुनें।' },
  10: { favourable: 'अपना सबसे अच्छा काम वहाँ रखें जहाँ वह दिखे।', mixed: 'काम में स्थिर रहें और श्रेय के लिए ज़ोर देने के बजाय नतीजों को बोलने दें।', challenging: 'दबाव में भी प्रोफ़ेशनल बने रहें और सीनियर्स से टकराव टालें।' },
  11: { favourable: 'आय, संपर्कों और पुराने लक्ष्यों पर काम आगे बढ़ाएँ।', mixed: 'फ़ायदा मेहनत से आता है — आगे बढ़ें, पर ज़्यादा वादे न करें।', challenging: 'कमाई की उम्मीदें असली रखें और एहसान सोच-समझकर करें।' },
  12: { favourable: 'आराम, अकेले में समय और दान का अच्छा समय।', mixed: 'खर्च का बजट रखें और नींद व शांत समय की रक्षा करें।', challenging: 'खर्च पर कड़ी नज़र रखें और नींद का ध्यान रखें।' },
};
const TONE_HI_SHORT = { favourable: 'शुभ', mixed: 'मिला-जुला', challenging: 'संभलकर चलने वाला' } as const;
const eclipseHi = (e: { body: string; type: string }) => {
  const kind: Record<string, string> = { Total: 'पूर्ण', Annular: 'वलयाकार', Partial: 'आंशिक', Penumbral: 'उपच्छाया', Hybrid: 'संकर' };
  return `${kind[e.type] ?? ''} ${e.body === 'solar' ? 'सूर्य ग्रहण' : 'चंद्र ग्रहण'}`.trim();
};
/** Hindi transit line for a slow planet from the Moon. */
const transitHi = (planet: string, house: number, tone: 'favourable' | 'mixed' | 'challenging') =>
  `${planetHi(planet)} आपकी चंद्र राशि से ${HOUSE_ORD_HI[house]} भाव (${HOUSE_SHORT_HI[house]}) में — ${TONE_HI_SHORT[tone]} असर। ${TIP_HI[house][tone]}`;
const DHAIYA_HI = (t: string | null) => t?.startsWith('Kantaka') ? 'कंटक ढैय्या (चंद्र से चौथा)' : 'अष्टम ढैय्या (चंद्र से आठवाँ)';
const SADE_PHASE_HI = (p: string | null) => p?.startsWith('Rising') ? 'पहला चरण' : p?.startsWith('Peak') ? 'बीच का चरण' : 'आख़िरी चरण';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
const dayLabel = (iso: string) => { const [, m, d] = iso.slice(0, 10).split('-').map(Number); return `${d} ${MON[m - 1]}`; };
const gradeWord = (g: ForecastPeriod['grade']) => g === 'strong' ? 'strong support' : g === 'moderate' ? 'steady' : g === 'testing' ? 'testing — take care' : 'slower';
const HOUSE_SHORT = ['', 'self and health', 'money and family', 'effort and siblings', 'home and peace of mind', 'children, love and studies', 'work, competition and health routines', 'partner and partnerships', 'sudden changes and shared money', 'luck, teachers and travel', 'career and reputation', 'income and friends', 'expenses, rest and foreign matters'];
const stripLabel = (s: string) => s.replace(/^[^:]+:\s*/, '');

/** Areas each life category reads as supported in, when no natal timing window covers the month. */
const AREA_CATEGORY: Record<string, Array<'career' | 'money' | 'relationships' | 'travel' | 'home'>> = {
  'career & standing': ['career'], 'gains & networks': ['money', 'career'], 'wealth & family': ['money', 'home'],
  'effort & communication': ['career'], 'partnership': ['relationships'], 'creativity, children & learning': ['relationships'],
  'fortune, travel & higher learning': ['travel'], 'retreat, expenses & foreign lands': ['travel'], 'home & comfort': ['home'],
  'self & vitality': ['career'],
};
const CATEGORY_LABEL_HI = { career: 'करियर और काम', money: 'धन और बचत', relationships: 'प्रेम और रिश्ते', travel: 'यात्रा और पढ़ाई', home: 'घर और परिवार' } as const;
const CATEGORY_LABEL = { career: 'Career and work', money: 'Money and savings', relationships: 'Love and relationships', travel: 'Travel and learning', home: 'Home and family' } as const;
type Cat = keyof typeof CATEGORY_LABEL;

export interface YearReportOpts {
  birth?: Date; tzHours?: number;
  /** Varshphal outlook of the birthday in this year (computed by the caller; optional). */
  varshphal?: { outlook: Outlook; pravesh: string } | null;
  lang?: ReportLang;
}

function overlaps(w: ActivationWindow, s: number, e: number) { return Date.parse(w.start) < e && Date.parse(w.end) > s; }

export function buildYearReport(chart: BirthChartResult, year: number, now: Date = new Date(), opts: YearReportOpts = {}): KundliReport {
  const hi = opts.lang === 'hi';
  const L = hi ? 'hi' : 'en';
  const dl = (iso: string) => (hi ? dayMonHi(iso) : dayLabel(iso));
  const mName = (i: number) => (hi ? MONTH_HI[i] : MONTH_FULL[i]);
  const age = opts.birth ? ageInYears(opts.birth, new Date(Date.UTC(year, 6, 1)), opts.tzHours ?? 0) : 99;
  const adult = age >= ADULT_TIMING_AGE;
  const lagnaIdx0 = chart.lagna.rashiIndex;
  const moonP = chart.planets.find(p => p.name === 'Moon');
  const moonIdx0 = moonP ? moonP.signIndex - 1 : 0;
  const nodes: NodePlacements = {};
  for (const n of ['Rahu', 'Ketu'] as const) {
    const p = chart.planets.find(x => x.name === n);
    if (p) nodes[n] = { signIndex: p.signIndex - 1, house: p.house };
  }
  nodes._lords = lordPlacements(chart.planets);
  const timeline = (chart.dashaTimeline ?? []) as unknown as MahaPeriod[];
  const sections: ReportSection[] = [];
  const yStart = new Date(Date.UTC(year, 0, 1, 6)), yEnd = new Date(Date.UTC(year, 11, 31, 6));

  const [yr] = timeline.length ? calendarYearForecast(timeline, lagnaIdx0, [year], nodes, L) : [];
  const months = timeline.length ? monthForecast(timeline, lagnaIdx0, year, nodes, L) : [];

  // ── Slow-planet transits from the person's own Moon (sign changes inside the year included).
  const SLOW: PlanetName[] = ['Jupiter', 'Saturn', 'Rahu', 'Ketu'];
  const transitRows: ReportRow[] = [];
  const skyByMonth: string[][] = MON.map(() => []);
  for (const planet of SLOW) {
    const segs = signSegments(planet, yStart, yEnd);
    segs.forEach((sg, i) => {
      const reading = readPlanetTransit(planet, moonIdx0, new Date((sg.startMs + sg.endMs) / 2));
      if (hi) {
        const span = segs.length === 1 ? `पूरे ${year}` : `${i === 0 ? '1 जनवरी' : dl(sg.fromISO)} – ${i === segs.length - 1 ? '31 दिसंबर' : dl(sg.toISO)}`;
        transitRows.push({ label: `${planetHi(planet)} ${signHi(sg.signIndex)} में (${span})`, value: transitHi(planet, reading.house, reading.tone) });
        if (i > 0) skyByMonth[Number(sg.fromISO.slice(5, 7)) - 1].push(`${dl(sg.fromISO)} को ${planetHi(planet)} आपकी चंद्र राशि से ${HOUSE_ORD_HI[reading.house]} भाव में प्रवेश करता है`);
        return;
      }
      const span = segs.length === 1 ? `all of ${year}` : `${i === 0 ? '1 Jan' : dayLabel(sg.fromISO)} – ${i === segs.length - 1 ? '31 Dec' : dayLabel(sg.toISO)}`;
      transitRows.push({ label: `${planet} in ${RASHIS[sg.signIndex].sanskrit} (${span})`, value: reading.text });
      if (i > 0) {
        const m = Number(sg.fromISO.slice(5, 7)) - 1;
        skyByMonth[m].push(`${planet} moves into your ${ORD[reading.house]} house from the Moon on ${dayLabel(sg.fromISO)}`);
      }
    });
  }

  // ── Mercury retrogrades and eclipses of the year (computed), placed by month.
  for (const r of computeMercuryRetrogrades(year)) {
    const m = Number(r.startISO.slice(5, 7)) - 1;
    if (r.startISO.slice(0, 4) === String(year)) skyByMonth[m].push(hi ? `बुध वक्री ${dl(r.startISO)} – ${dl(r.endISO)}: काग़ज़ात और मैसेज दोबारा जाँचें` : `Mercury retrograde ${dayLabel(r.startISO)} – ${dayLabel(r.endISO)}: double-check papers and messages`);
  }
  const eclipses = eclipsesOfYear(year);
  for (const e of eclipses) {
    const m = Number(e.istDate.slice(5, 7)) - 1;
    skyByMonth[m].push(hi ? `${dl(e.istDate)} को ${eclipseHi(e)}${` (${indiaVisibilityNote(e, 'hi')})`}` : `${e.name} on ${dayLabel(e.istDate)}${` (${indiaVisibilityNote(e, 'en')})`}`);
  }

  // ── Sade Sati / Dhaiya during the year.
  let sadeLine = '';
  try {
    const mid = new Date(Date.UTC(year, 6, 1));
    const ss = computeSadeSati(moonIdx0, mid, getSaturnSignIndex, opts.birth);
    const cyc = [ss.currentCycle, ss.nextCycle].find(c => c && Date.parse(c.start) < yEnd.getTime() && Date.parse(c.end) > yStart.getTime());
    const mon = (iso: string) => `${MON[new Date(iso).getUTCMonth()]} ${new Date(iso).getUTCFullYear()}`;
    if (hi) {
      if (cyc) sadeLine = `${Date.parse(cyc.start) >= yStart.getTime() ? `आपकी साढ़े साती ${monYearHi(cyc.start)} में शुरू होती है` : `${year} में आपकी साढ़े साती चल रही है`} (पूरा चक्र ${monYearHi(cyc.start)} – ${monYearHi(cyc.end)})। चंद्र पर शनि ज़िम्मेदारियाँ भारी, नतीजे देर से और थकान ज़्यादा लाता है; साथ ही धैर्य और पक्के नतीजे भी देता है। रोज़ का रूटीन एक-सा रखें और शॉर्टकट न लें। ज्योतिष में बताया गया उपाय (चाहें तो): शनिवार को हनुमान चालीसा और शनि को तेल चढ़ाना।`;
      else if (ss.dhaiya.active) sadeLine = `${year} में आपकी शनि की ${DHAIYA_HI(ss.dhaiya.type)} चल रही है: घर या बदलावों में थोड़ा ज़्यादा दबाव का समय। एक-सा रूटीन और धैर्य मदद करते हैं; ज्योतिष में बताया गया उपाय (चाहें तो): शनिवार को शनि मंत्र।`;
      else sadeLine = `${year} में आपके लिए न साढ़े साती है, न ढैय्या।`;
    } else if (cyc) sadeLine = `${Date.parse(cyc.start) >= yStart.getTime() ? `Sade Sati begins for you in ${mon(cyc.start)}` : `Sade Sati is running for you in ${year}`} (the full cycle runs ${mon(cyc.start)} – ${mon(cyc.end)}). Saturn over your Moon brings heavier responsibility, slower results and more tiredness; it also builds patience and lasting results. Keep routines steady and avoid shortcuts. Traditional remedy: Hanuman Chalisa and Shani Tailabhishekam on Saturdays (optional).`;
    else if (ss.dhaiya.active) sadeLine = `Saturn’s Dhaiya (${ss.dhaiya.type}) is running for you in ${year}: a stretch of extra pressure at home or in changes. Steady routines and patience help; Shani mantra on Saturdays is the traditional remedy (optional).`;
    else sadeLine = `No Sade Sati or Dhaiya for you in ${year}.`;
  } catch { /* optional */ }

  // ── Chapter 1 — the year at a glance (free).
  sections.push({
    id: 'glance', title: hi ? `अध्याय 1 · आपका ${year} एक नज़र में` : `Chapter 1 · Your ${year} at a glance`, free: true,
    teaser: yr ? yr.lead : hi ? `आपकी कुंडली से ${year}।` : `${year} from your chart.`,
    paragraphs: [
      yr ? yr.lead : '',
      yr ? yr.reason : '',
      sadeLine,
      hi ? `यह रिपोर्ट ${year} को आपकी अपनी कुंडली से पढ़ती है: हर महीने चल रही दशा, आपकी चंद्र राशि से गुरु, शनि, राहु और केतु का गोचर, और आपका वर्षफल। ये विषय और समय हैं — कभी तय घटनाएँ नहीं।`
        : `This report reads ${year} from your own chart: the planetary periods (Dasha) you are running each month, where Jupiter, Saturn, Rahu and Ketu move from your Moon, and your birthday-year chart (Varshphal). Themes and timing — never fixed events.`,
    ].filter(Boolean),
  });

  // ── Chapter 2 — key sky dates of the year (free; the same for everyone, placed from your Moon in the paid chapters).
  const skyRows: ReportRow[] = [];
  MON.forEach((m, i) => { for (const line of skyByMonth[i]) skyRows.push({ label: mName(i), value: line }); });
  sections.push({
    id: 'sky', title: hi ? `अध्याय 2 · ${year} की ख़ास खगोलीय तारीख़ें` : `Chapter 2 · Key sky dates of ${year}`, free: true,
    teaser: hi ? `${year} के ${eclipses.length} ग्रहण, हर बार बुध का वक्री होना, और गुरु, शनि, राहु व केतु का हर राशि बदलना।` : `${eclipses.length} eclipses, every Mercury retrograde and every sign change of Jupiter, Saturn, Rahu and Ketu in ${year}.`,
    paragraphs: [hi ? 'ग्रहों की असली स्थिति से हिसाब। भाव आपकी अपनी चंद्र राशि से गिने गए हैं।' : 'Computed from real planetary positions. The house numbers are counted from your own Moon sign.'],
    rows: skyRows,
  });

  // ── Chapter 3 — the big transits for you (locked).
  sections.push({
    id: 'transits', title: hi ? `अध्याय 3 · ${year} में आपके लिए गुरु, शनि, राहु और केतु` : `Chapter 3 · Jupiter, Saturn, Rahu and Ketu for you in ${year}`, free: false,
    teaser: hi ? `${year} में चार धीमे ग्रह आपकी ${signHi(moonIdx0)} चंद्र राशि से कहाँ चलते हैं, और हर एक क्या लाता है।` : `Where the four slow planets move from your ${RASHIS[moonIdx0].sanskrit} Moon through ${year}, and what each brings.`,
    paragraphs: [hi ? `आपकी चंद्र राशि ${signHi(moonIdx0)} है। धीमे ग्रह पूरे साल का माहौल तय करते हैं: गुरु दिखाता है कि बढ़त कहाँ आसानी से आती है, शनि कहाँ मेहनत माँगता है, और राहु-केतु कहाँ बेचैनी और छोड़ना दिखाते हैं।` : `Your Moon sign is ${RASHIS[moonIdx0].sanskrit}. Slow planets set the background of the year: Jupiter shows where growth comes easily, Saturn where effort is asked for, Rahu and Ketu where restlessness and release show up.`],
    rows: transitRows,
  });

  // ── Per-month gochar of the fast planets from the Moon (Sun ~1 sign a month, Mars ~1½ months):
  // the classical monthly reading. Combined with the month's Dasha grade into one plain tone,
  // so months inside the same sub-period still read differently, from real positions.
  const TONE_PTS = { favourable: 1, mixed: 0, challenging: -1 } as const;
  const DASHA_PTS = { strong: 2, moderate: 1, mild: 0, testing: -2 } as const;
  const monthInfo = months.map((m, i) => {
    const mid = new Date(Date.UTC(year, i, 15, 6));
    const sun = readPlanetTransit('Sun' as PlanetName, moonIdx0, mid);
    const mars = readPlanetTransit('Mars' as PlanetName, moonIdx0, mid);
    const jup = readPlanetTransit('Jupiter', moonIdx0, mid);
    const sat = readPlanetTransit('Saturn', moonIdx0, mid);
    const score = DASHA_PTS[m.grade] + TONE_PTS[sun.tone] + TONE_PTS[mars.tone];
    const tone: 'good' | 'mixed' | 'care' = m.grade === 'testing' || score <= -1 ? 'care' : score >= 2 ? 'good' : 'mixed';
    return { m, i, sun, mars, jup, sat, score, tone };
  });
  const TONE_WORD = { good: 'A good month', mixed: 'A mixed month', care: 'A month to take care' } as const;
  const tipOf = (t: { text: string }) => t.text.split('. ').slice(-1)[0];
  const TONE_WORD_HI = { good: 'अच्छा महीना', mixed: 'मिला-जुला महीना', care: 'संभलकर चलने का महीना' } as const;
  const GRADE_WORD_HI = { strong: 'बहुत अच्छा', moderate: 'स्थिर', mild: 'धीमा', testing: 'कठिन' } as const;
  const MARS_HI = (t: string) => (t === 'favourable' ? 'ऊर्जा आपके साथ' : t === 'challenging' ? 'ग़ुस्सा काबू में रखें और ध्यान से गाड़ी चलाएँ' : 'काम करें, पर जल्दबाज़ी नहीं');
  const monthRows: ReportRow[] = hi ? monthInfo.map(({ m, i, sun, mars, tone }) => ({
    label: MONTH_HI[i],
    value: `${TONE_WORD_HI[tone]}। दशा: ${[m.maha, m.antar, m.pratyantar].filter(Boolean).map(planetHi).join('–')} (${GRADE_WORD_HI[m.grade]}, सबसे ज़्यादा असर ${m.areaLocal} पर)। `
      + `ध्यान: सूर्य आपकी चंद्र राशि से ${HOUSE_ORD_HI[sun.house]} भाव में है — ${HOUSE_SHORT_HI[sun.house]}। ${TIP_HI[sun.house][sun.tone]} `
      + `मंगल ${HOUSE_ORD_HI[mars.house]} भाव में है — ${HOUSE_SHORT_HI[mars.house]} (${MARS_HI(mars.tone)})।`
      + `${skyByMonth[i].length ? ` खगोलीय: ${skyByMonth[i].join('; ')}।` : ''}`,
  })) : monthInfo.map(({ m, i, sun, mars, tone }) => ({
    label: MONTH_FULL[i],
    value: `${TONE_WORD[tone]}. Period: ${[m.maha, m.antar, m.pratyantar].filter(Boolean).join('–')} (${gradeWord(m.grade)}, most active in ${m.area}). `
      + `Focus: the Sun moves through your ${ORD[sun.house]} house from the Moon — ${HOUSE_SHORT[sun.house]}. ${tipOf(sun)} `
      + `Mars is in your ${ORD[mars.house]} house — ${HOUSE_SHORT[mars.house]} (${mars.tone === 'favourable' ? 'energy on your side' : mars.tone === 'challenging' ? 'keep your temper and drive carefully' : 'act, but don’t rush'}).`
      + `${skyByMonth[i].length ? ` Sky: ${skyByMonth[i].join('; ')}.` : ''}`,
  }));
  sections.push({
    id: 'months', title: hi ? `अध्याय 4 · ${year} महीने-दर-महीने` : `Chapter 4 · ${year} month by month`, free: false,
    teaser: hi ? `${year} के सभी बारह महीने: हर महीना आपके लिए अच्छा, मिला-जुला या संभलकर चलने वाला, उसका मुख्य ध्यान, और उस महीने की खगोलीय घटनाएँ।` : `All twelve months of ${year}: whether each is a good, mixed or careful month for you, what it focuses on, and the sky events of that month.`,
    paragraphs: [hi ? 'हर महीना आपकी कुंडली की दो बातों को जोड़ता है: चल रही विंशोत्तरी दशा (महादशा–अंतर्दशा–प्रत्यंतर) और उस महीने सूर्य व मंगल आपकी चंद्र राशि से कहाँ हैं — मासिक फल पढ़ने का ज्योतिष का तरीका। मिला-जुला महीना साधारण है, बुरा नहीं।' : 'Each month combines two readings from your chart: the Vimshottari period you are running (Mahadasha–Antardasha–Pratyantar) and where the Sun and Mars move from your Moon that month — the classical way a monthly forecast is read. A mixed month is ordinary, not bad.'],
    rows: monthRows,
  });

  // ── Chapter 5 — best months for each area (locked).
  const CAT_HOUSES: Record<Cat, number[]> = { career: [10, 11, 1], money: [2, 11], relationships: [7, 5], travel: [9, 12, 3], home: [4] };
  const catWin: Partial<Record<Cat, ActivationWindow[]>> = {};
  if (adult) {
    catWin.career = categoryTiming(chart, 'career', now).windows;
    catWin.money = categoryTiming(chart, 'wealth', now).windows;
    catWin.relationships = categoryTiming(chart, 'marriage', now).windows;
  }
  catWin.home = categoryTiming(chart, 'family', now).windows;
  const cats = (Object.keys(CAT_HOUSES) as Cat[]).filter(c => adult || (c !== 'career' && c !== 'relationships' && c !== 'money'));
  const bestRows: ReportRow[] = cats.map(c => {
    const scored = monthInfo.filter(x => x.tone !== 'care').map(x => {
      const s = Date.UTC(year, x.i, 1), e = Date.UTC(year, x.i + 1, 1);
      let pts = 0;
      if ((catWin[c] ?? []).some(w => overlaps(w, s, e))) pts += 1;
      if (CAT_HOUSES[c].includes(x.sun.house)) pts += 2;
      if (CAT_HOUSES[c].includes(x.jup.house) && x.jup.tone !== 'challenging') pts += 1;
      if ((AREA_CATEGORY[x.m.area] ?? []).includes(c)) pts += 1;
      return { x, pts: pts + x.score * 0.5 };
    }).filter(y => y.pts >= 2.5).sort((a, b) => b.pts - a.pts).slice(0, 3).sort((a, b) => a.x.i - b.x.i);
    if (hi) return { label: CATEGORY_LABEL_HI[c], value: scored.length ? scored.map(y => MONTH_HI[y.x.i]).join(', ') : `${year} में कोई महीना अलग से नहीं दिखता; यहाँ समय से ज़्यादा पूरे साल की लगातार मेहनत मायने रखती है।` };
    return { label: CATEGORY_LABEL[c], value: scored.length ? scored.map(y => MONTH_FULL[y.x.i]).join(', ') : `No month stands out in ${year}; steady effort through the year counts more than timing.` };
  });
  sections.push({
    id: 'best', title: hi ? `अध्याय 5 · जीवन के हर क्षेत्र के लिए ${year} के सबसे अच्छे महीने` : `Chapter 5 · Best months of ${year} for each part of life`, free: false,
    teaser: hi ? 'करियर, धन, रिश्ते, यात्रा और घर — हर एक के लिए तीन तक महीने, ताकि आप बड़े कदमों की योजना बना सकें।' : 'Up to three months each for career, money, relationships, travel and home — so you can plan big steps.',
    paragraphs: hi ? [
      'कोई महीना तब चुना जाता है जब सूर्य (और गुरु) आपकी चंद्र राशि से कुंडली के उस हिस्से को रोशन करते हैं, उस क्षेत्र की आपकी अपनी समय-खिड़की खुली हो, और महीना संभलकर चलने वाला न हो। ये ज़रूरी कदमों के लिए अच्छा समय हैं, ऐसी तारीख़ें नहीं जिन पर कुछ होना ही हो।',
      ...(adult ? [] : ['18 साल से कम उम्र के लिए करियर, पैसे और रिश्तों का समय नहीं बताया जाता।']),
    ] : [
      'A month is picked when the Sun (and Jupiter) light up that part of your chart counted from your Moon, your own timing window for it is open, and the month is not a careful one. Good windows for important steps, not dates on which something must happen.',
      ...(adult ? [] : ['Career, money and relationship timing is not given for anyone under 18.']),
    ],
    rows: bestRows,
  });

  // ── Chapter 6 — months to be careful (locked; said plainly).
  const careful: ReportRow[] = monthInfo.filter(x => x.tone === 'care').map(x => {
    const why: string[] = [];
    if (hi) {
      if (x.m.grade === 'testing') why.push(stripLabel(x.m.lead));
      if (x.sun.tone === 'challenging') why.push(`सूर्य आपकी चंद्र राशि से ${HOUSE_ORD_HI[x.sun.house]} भाव (${HOUSE_SHORT_HI[x.sun.house]}) में: ${TIP_HI[x.sun.house].challenging}`);
      if (x.mars.tone === 'challenging') why.push(`मंगल ${HOUSE_ORD_HI[x.mars.house]} भाव (${HOUSE_SHORT_HI[x.mars.house]}) में: ग़ुस्सा काबू में रखें, जोखिम भरी ड्राइविंग और पैसों के जल्दबाज़ फ़ैसलों से बचें।`);
      return { label: MONTH_HI[x.i], value: why.join(' ') };
    }
    if (x.m.grade === 'testing') why.push(stripLabel(x.m.lead));
    if (x.sun.tone === 'challenging') why.push(`The Sun in your ${ORD[x.sun.house]} house from the Moon (${HOUSE_SHORT[x.sun.house]}): ${tipOf(x.sun)}`);
    if (x.mars.tone === 'challenging') why.push(`Mars in your ${ORD[x.mars.house]} house (${HOUSE_SHORT[x.mars.house]}): keep your temper, avoid risky driving and quick decisions about money.`);
    return { label: MONTH_FULL[x.i], value: why.join(' ') };
  });
  sections.push({
    id: 'careful', title: hi ? `अध्याय 6 · ${year} में संभलकर चलने वाले महीने` : `Chapter 6 · Months to be careful in ${year}`, free: false,
    teaser: hi
      ? (careful.length ? `${year} के ${careful.length === 1 ? 'एक महीने' : `${careful.length} महीनों`} में ज़्यादा ध्यान चाहिए — नाम, कारण और क्या करें के साथ।` : `${year} का कोई महीना आपके लिए कठिन के रूप में अलग नहीं दिखता; यह अध्याय बताता है कि फिर भी किस बात का ध्यान रखें।`)
      : careful.length ? `${careful.length} month${careful.length > 1 ? 's' : ''} of ${year} need extra care — named, with why and what to do.` : `No month of ${year} stands out as testing for you; the chapter explains what to watch anyway.`,
    paragraphs: hi ? (careful.length
      ? ['ये वे महीने हैं जिनमें आपकी चल रही दशा और महीने के ग्रह, दोनों मुश्किल की ओर इशारा करते हैं। इन्हें साफ़-साफ़ इसलिए बताया गया है ताकि आप पहले से तैयार रहें: बड़े रिस्क और नया कर्ज़ टालें, सेहत का रूटीन और काग़ज़ात ठीक रखें, और परिवार में बातचीत शांत रखें। पहले मुफ़्त उपाय (मंगलवार और शनिवार को हनुमान चालीसा, ग्रह के दिन दान); पूजा आप अपनी श्रद्धा से करा सकते हैं।']
      : ['किसी महीने में कठिन दशा और कठिन मासिक गोचर एक साथ नहीं हैं। मिले-जुले महीने भी बड़ी नई शुरुआत से ज़्यादा काम पूरे करने के लिए बेहतर हैं।'])
    : careful.length
      ? ['These are the months where your running period and the monthly planets point the same hard way. They are said plainly so you can prepare: avoid big risks and new loans, keep health routines and paperwork tight, and keep family conversations calm. Free remedies first (Hanuman Chalisa on Tuesdays and Saturdays, daan on the day of the planet); a puja only if you wish.']
      : ['No month combines a testing period with hard monthly transits. Mixed months are still better for finishing work than for starting big new things.'],
    rows: careful,
  });

  // ── Chapter 7 — the birthday-year chart (Varshphal) (locked).
  if (opts.varshphal) {
    const fixOrd = (t: string) => (hi ? t.replace(/(\d+)वें भाव/g, (_, n) => `${HOUSE_ORD_HI[Number(n)] ?? `${n}वें`} भाव`) : t);
    const raw = opts.varshphal.outlook;
    const o = { ...raw, headline: fixOrd(raw.headline), blocks: raw.blocks.map(b => ({ ...b, impact: fixOrd(b.impact), todo: fixOrd(b.todo) })) };
    sections.push({
      id: 'varshphal', title: hi ? `अध्याय 7 · आपका जन्मदिन-वर्ष (वर्षफल), ${dl(opts.varshphal.pravesh)} ${year} से` : `Chapter 7 · Your birthday year (Varshphal) from ${dayLabel(opts.varshphal.pravesh)} ${year}`, free: false,
      teaser: o.headline,
      paragraphs: [o.headline, hi ? 'वर्षफल वह कुंडली है जो हर साल उस पल बनती है जब सूर्य अपनी जन्म वाली जगह पर लौटता है (ताजिक तरीका)। इसे आपकी दशा के साथ, उसी साल को देखने के दूसरे नज़रिए की तरह पढ़ा जाता है।' : 'The Varshphal is the chart cast for the moment the Sun returns to its birth position each year (Tajik system). It is read alongside your Dasha, as a second view of the same year.'],
      rows: [
        ...o.blocks.filter(b => adult || (b.key !== 'career' && b.key !== 'relationships')).map(b => ({ label: b.title, value: `${b.impact} ${b.todo}` })),
        ...o.bestWindows.slice(0, 4).map(w => ({ label: hi ? `अच्छा समय: ${planetHi(w.lord)}` : `Good window: ${w.lord}`, value: `${dl(w.start)} ${w.start.slice(0, 4)} – ${dl(w.end)} ${w.end.slice(0, 4)} · ${w.goodFor}` })),
      ],
    });
  }

  // ── Remedies (free, always).
  sections.push({
    id: 'remedies', title: hi ? 'उपाय' : 'Remedies', free: true,
    teaser: hi ? 'हर उपाय आपके कुंडली पेज पर मुफ़्त रहता है।' : 'Every remedy stays free on your Kundli page.',
    paragraphs: [hi ? REMEDIES_FREE_HI : 'Remedies based on your chart are listed on your free Kundli page — mantra, daan (charity) and small daily habits. Take up whichever suit your faith and routine. Before wearing any gemstone, have a good astrologer read your full chart.'],
  });

  const cd = chart.currentDasha;
  return {
    version: 1, ...(hi ? { lang: 'hi' as const } : {}),
    generatedAt: now.toISOString(),
    summary: hi
      ? { lagna: signHi(lagnaIdx0), moonSign: signHi(chart.rashi), nakshatra: nakHiName(chart.nakshatra.nakshatra), pada: chart.nakshatra.pada, mahadasha: cd?.mahadasha ? planetHi(cd.mahadasha) : null, antardasha: cd?.antardasha ? planetHi(cd.antardasha) : null }
      : { lagna: chart.lagna.sign, moonSign: chart.rashi, nakshatra: chart.nakshatra.nakshatra, pada: chart.nakshatra.pada, mahadasha: cd?.mahadasha ?? null, antardasha: cd?.antardasha ?? null },
    sections: sections.map(s => ({ ...s, paragraphs: s.paragraphs?.filter(Boolean) })),
  };
}

/** One month for the free "Your month ahead" email: period, grade, sky events, transits that month. */
export interface MonthAhead {
  monthLabel: string; grade: ForecastPeriod['grade']; area: string; period: string; lead: string; reason: string;
  sky: string[]; transits: Array<{ planet: string; house: number; text: string }>; sadeSati: string;
  /** Dec 2026: the month's mood, why and one tip (same card as the Kundli report). */
  card?: { moodLabel: string; why: string; tip: string };
}
export function buildMonthAhead(chart: BirthChartResult, year: number, monthIdx: number, birth?: Date, lang: ReportLang = 'en'): MonthAhead {
  const hi = lang === 'hi';
  const lagnaIdx0 = chart.lagna.rashiIndex;
  const moonP = chart.planets.find(p => p.name === 'Moon');
  const moonIdx0 = moonP ? moonP.signIndex - 1 : 0;
  const nodes: NodePlacements = {};
  for (const n of ['Rahu', 'Ketu'] as const) { const p = chart.planets.find(x => x.name === n); if (p) nodes[n] = { signIndex: p.signIndex - 1, house: p.house }; }
  nodes._lords = lordPlacements(chart.planets);
  const timeline = (chart.dashaTimeline ?? []) as unknown as MahaPeriod[];
  const m = monthForecast(timeline, lagnaIdx0, year, nodes, lang)[monthIdx];
  const s = new Date(Date.UTC(year, monthIdx, 1, 6)), e = new Date(Date.UTC(year, monthIdx + 1, 0, 6));
  const mid = new Date((s.getTime() + e.getTime()) / 2);
  const sky: string[] = [];
  for (const planet of ['Jupiter', 'Saturn', 'Rahu', 'Ketu'] as PlanetName[]) {
    const segs = signSegments(planet, s, e);
    for (const sg of segs.slice(1)) {
      const h = readPlanetTransit(planet, moonIdx0, new Date(sg.startMs + 864e5)).house;
      sky.push(hi ? `${dayMonHi(sg.fromISO)} को ${planetHi(planet)} राशि बदलता है — आपकी चंद्र राशि से ${HOUSE_ORD_HI[h]} भाव में` : `${planet} changes sign on ${dayLabel(sg.fromISO)} — into your ${ORD[h]} house from the Moon`);
    }
  }
  for (const r of computeMercuryRetrogrades(year)) if (Number(r.startISO.slice(5, 7)) - 1 === monthIdx && r.startISO.startsWith(String(year))) sky.push(hi ? `बुध वक्री ${dayMonHi(r.startISO)} – ${dayMonHi(r.endISO)}: काग़ज़ात और मैसेज दोबारा जाँचें` : `Mercury retrograde ${dayLabel(r.startISO)} – ${dayLabel(r.endISO)}: double-check papers and messages`);
  for (const ec of eclipsesOfYear(year)) if (Number(ec.istDate.slice(5, 7)) - 1 === monthIdx) sky.push(hi ? `${dayMonHi(ec.istDate)} को ${eclipseHi(ec)}${indiaVisibilityNote(ec, 'hi', false) ? ` (${indiaVisibilityNote(ec, 'hi', false)})` : ''}` : `${ec.name} on ${dayLabel(ec.istDate)}${indiaVisibilityNote(ec, 'en', false) ? ` (${indiaVisibilityNote(ec, 'en', false)})` : ''}`);
  const transits = (['Jupiter', 'Saturn'] as PlanetName[]).map(p => { const r = readPlanetTransit(p, moonIdx0, mid); return { planet: p, house: r.house, text: hi ? transitHi(p, r.house, r.tone) : r.text }; });
  let sadeSati = '';
  try {
    const ss = computeSadeSati(moonIdx0, mid, getSaturnSignIndex, birth);
    sadeSati = hi
      ? (ss.active ? `साढ़े साती चल रही है (${SADE_PHASE_HI(ss.phase)})। रोज़ का रूटीन एक-सा रखें; शनिवार को हनुमान चालीसा इसका बताया गया उपाय है।` : ss.dhaiya.active ? `शनि की ${DHAIYA_HI(ss.dhaiya.type)} चल रही है — घर और बदलावों में धैर्य रखें।` : '')
      : (ss.active ? `Sade Sati is running (${ss.phase}). Keep routines steady; Hanuman Chalisa on Saturdays is the remedy given for it.` : ss.dhaiya.active ? `Saturn’s Dhaiya (${ss.dhaiya.type}) is running — patience at home and in changes.` : '');
  } catch { /* optional */ }
  const card = buildMonthCards(chart, year, lang)[monthIdx];
  return {
    ...(card ? { card: { moodLabel: card.moodLabel, why: card.why, tip: card.tip } } : {}),
    monthLabel: hi ? `${MONTH_HI[monthIdx]} ${year}` : `${MONTH_FULL[monthIdx]} ${year}`, grade: m.grade, area: hi ? (m.areaLocal ?? m.area) : m.area,
    period: [m.maha, m.antar, m.pratyantar].filter(Boolean).map(x => (hi ? planetHi(x) : x)).join('–'), lead: stripLabel(m.lead), reason: m.reason, sky, transits, sadeSati,
  };
}

// ── Dec 2026: month cards (mood, why, tip, key dates) — shared by the Kundli report's Chapter 10. ──
export interface MonthCard {
  label: string; mood: 'good' | 'steady' | 'care'; moodLabel: string; why: string; tip: string; dates: string[]; score: number; index: number;
}
const MOOD_LABEL = { en: { good: 'Good', steady: 'Steady', care: 'Go carefully' }, hi: { good: 'अच्छा', steady: 'ठीक', care: 'संभलकर' } } as const;
export function buildMonthCards(chart: BirthChartResult, year: number, lang: ReportLang = 'en'): MonthCard[] {
  const hi = lang === 'hi';
  const L = hi ? 'hi' : 'en';
  const lagnaIdx0 = chart.lagna.rashiIndex;
  const moonP = chart.planets.find(p => p.name === 'Moon');
  const moonIdx0 = moonP ? moonP.signIndex - 1 : 0;
  const nodes: NodePlacements = {};
  for (const n of ['Rahu', 'Ketu'] as const) { const p = chart.planets.find(x => x.name === n); if (p) nodes[n] = { signIndex: p.signIndex - 1, house: p.house }; }
  nodes._lords = lordPlacements(chart.planets);
  const timeline = (chart.dashaTimeline ?? []) as unknown as MahaPeriod[];
  if (!timeline.length) return [];
  const months = monthForecast(timeline, lagnaIdx0, year, nodes, L);
  const retros = computeMercuryRetrogrades(year);
  const eclipses = eclipsesOfYear(year);
  const TONE_PTS = { favourable: 1, mixed: 0, challenging: -1 } as const;
  const DASHA_PTS = { strong: 2, moderate: 1, mild: 0, testing: -2 } as const;
  return months.map((m, i) => {
    const mid = new Date(Date.UTC(year, i, 15, 6));
    const sun = readPlanetTransit('Sun' as PlanetName, moonIdx0, mid);
    const mars = readPlanetTransit('Mars' as PlanetName, moonIdx0, mid);
    const score = DASHA_PTS[m.grade] + TONE_PTS[sun.tone] + TONE_PTS[mars.tone];
    const mood: MonthCard['mood'] = m.grade === 'testing' || score <= -1 ? 'care' : score >= 2 ? 'good' : 'steady';
    const periods = [m.maha, m.antar].filter(Boolean) as string[];
    const dates: string[] = [];
    for (const r of retros) if (r.startISO.startsWith(String(year)) && Number(r.startISO.slice(5, 7)) - 1 === i) dates.push(hi ? `बुध वक्री ${dayMonHi(r.startISO)} – ${dayMonHi(r.endISO)}: काग़ज़ात और मैसेज दोबारा जाँचें` : `Mercury retrograde ${dayLabel(r.startISO)} – ${dayLabel(r.endISO)}: double-check papers and messages`);
    for (const ec of eclipses) if (Number(ec.istDate.slice(5, 7)) - 1 === i) dates.push(hi ? `${dayMonHi(ec.istDate)} को ${eclipseHi(ec)}${indiaVisibilityNote(ec, 'hi', false) ? ` (${indiaVisibilityNote(ec, 'hi', false)})` : ''}` : `${ec.name} on ${dayLabel(ec.istDate)}${indiaVisibilityNote(ec, 'en', false) ? ` (${indiaVisibilityNote(ec, 'en', false)})` : ''}`);
    const marsWarn = mars.tone === 'challenging';
    const why = hi
      ? `${periods.map(planetHi).join('–')} दशा चल रही है (${m.areaLocal ?? m.area}); सूर्य आपकी चंद्र राशि से ${HOUSE_ORD_HI[sun.house]} भाव में है (${HOUSE_SHORT_HI[sun.house]})।`
      : `Running ${periods.join('–')} (${m.area}); the Sun is in your ${ORD[sun.house]} house from the Moon (${HOUSE_SHORT[sun.house]}).`;
    const tip = hi
      ? `${TIP_HI[sun.house][sun.tone]}${marsWarn ? ' मंगल के कारण ग़ुस्सा काबू में रखें और ध्यान से गाड़ी चलाएँ।' : ''}`
      : `${sun.text.split('. ').slice(-1)[0].replace(/\.?$/, '.')}${marsWarn ? ' With Mars testing you, keep your temper and drive carefully.' : ''}`;
    return { label: hi ? MONTH_HI[i] : MONTH_FULL[i], mood, moodLabel: MOOD_LABEL[L][mood], why, tip, dates, score, index: i };
  });
}
