/**
 * Dec 2026 — the paid "Complete Kundli Report" (item 4). Deterministic: every line comes
 * from the computed chart (house lords, Shadbala, Vimshottari periods, detected yogas) via
 * the same engines the free pages use — no LLM, so nothing in it can be invented.
 *
 * Free preview vs paid: `previewOf()` keeps the free chapters whole and, for each locked
 * chapter, only its title + one-line teaser. Locked text is never sent to a browser that
 * has not paid (the API calls previewOf on the server).
 *
 * Rules kept: honest, not sugar-coated (testing periods named with dates); no death/disease/certainty words,
 * remedies are free (linked, never locked), under-18s get no career/marriage timing.
 */
import type { BirthChartResult } from './calculateBirthChart';
import { buildLifeAreas } from './lifeAreas';
import { buildCareerReport } from './careerReport';
import { categoryTiming, yogaTimings, formatWindowRange, ageInYears, ADULT_TIMING_AGE, type ActivationWindow } from './yogaTiming';
import { computeSadeSati } from './sadeSati';
import { getSaturnSignIndex } from './engine/vedicEngine';
import { calendarYearForecast, monthForecast, lordPlacements, type NodePlacements, type MahaPeriod } from './periodForecast';
import { planetHi, signHi, nakHi, houseIn, HOUSE_NOM_HI, rangeHi, monYearHi, yogaHi, YOGA_GRADE_HI, GRADE_HI, REMEDIES_FREE_HI, type ReportLang } from './reportHi';

export interface ReportRow { label: string; value: string }
export interface ReportSection {
  id: string;
  title: string;
  free: boolean;
  /** One line shown on the locked card (always sent). */
  teaser: string;
  paragraphs?: string[];
  rows?: ReportRow[];
  /** True on a section whose body was removed for the preview. */
  locked?: boolean;
}
export interface KundliReport {
  version: 1;
  /** Dec 2026: the language the text is written in (absent = English). */
  lang?: ReportLang;
  generatedAt: string;
  summary: { lagna: string; moonSign: string; nakshatra: string; pada: number; mahadasha: string | null; antardasha: string | null };
  sections: ReportSection[];
}

const ord = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'}`;
const firstSentence = (s: string) => (s.match(/^.*?[.!?](\s|$)/)?.[0] ?? s).trim();
const HORIZON_MS = 10 * 365.25 * 86400_000;

function upcoming(ws: ActivationWindow[], now: Date): ActivationWindow[] {
  const lim = now.getTime() + HORIZON_MS;
  return ws.filter(w => w.status !== 'past' && Date.parse(w.start) <= lim);
}
function windowRows(ws: ActivationWindow[], lang: ReportLang = 'en'): ReportRow[] {
  if (lang === 'hi') return ws.slice(0, 6).map(w => ({
    label: `${planetHi(w.planet)} ${w.level === 'maha' ? 'महादशा' : `अंतर्दशा${w.withinMaha ? ` (${planetHi(w.withinMaha)} महादशा में)` : ''}`}`,
    value: `${rangeHi(w)}${w.status === 'current' ? ' · अभी चल रही है' : ''}${w.doubleActivation ? ' · सबसे प्रबल' : ''}`,
  }));
  return ws.slice(0, 6).map(w => ({
    label: `${w.planet} ${w.level === 'maha' ? 'Mahadasha' : `Antardasha${w.withinMaha ? ` (in ${w.withinMaha} Mahadasha)` : ''}`}`,
    value: `${formatWindowRange(w)}${w.status === 'current' ? ' · running now' : ''}${w.doubleActivation ? ' · strongest' : ''}`,
  }));
}

export function buildKundliReport(chart: BirthChartResult, now: Date = new Date(), opts: { birth?: Date; tzHours?: number; lang?: ReportLang } = {}): KundliReport {
  if (opts.lang === 'hi') return buildKundliReportHi(chart, now, opts);
  const cd = chart.currentDasha;
  const age = opts.birth ? ageInYears(opts.birth, now, opts.tzHours ?? 0) : 99;
  const adult = age >= ADULT_TIMING_AGE;
  const sections: ReportSection[] = [];
  const lagnaIdx0 = chart.lagna.rashiIndex;
  const nodes: NodePlacements = {};
  for (const n of ['Rahu', 'Ketu'] as const) {
    const p = chart.planets.find(x => x.name === n);
    if (p) nodes[n] = { signIndex: p.signIndex - 1, house: p.house };
  }
  nodes._lords = lordPlacements(chart.planets);
  const timeline = (chart.dashaTimeline ?? []) as unknown as MahaPeriod[];

  // 1 — Who you are (free).
  sections.push({
    id: 'who', title: 'Chapter 1 · Who you are', free: true,
    teaser: `${chart.lagna.sign} Lagna, ${chart.rashi} Moon, ${chart.nakshatra.nakshatra} Nakshatra.`,
    paragraphs: [
      `Your rising sign (Lagna) is ${chart.lagna.sign} — the lens through which every house in your chart is counted. Your Moon sits in ${chart.rashi} in the ${chart.nakshatra.nakshatra} Nakshatra, pada ${chart.nakshatra.pada}, ruled by ${chart.nakshatra.lord}; that is the starting point of your Vimshottari Dasha.`,
      cd ? `You are now in the ${cd.mahadasha} Mahadasha${cd.mahadasha_end ? ` (until ${cd.mahadasha_end.slice(0, 7)})` : ''}, ${cd.antardasha} Antardasha${cd.antardasha_end ? ` until ${cd.antardasha_end.slice(0, 7)}` : ''}. The chapters below read each life area from your chart and then place it in time.` : 'The chapters below read each life area from your chart and then place it in time.',
    ],
    rows: chart.planets.map(p => ({ label: p.name, value: `${p.sign} · ${ord(p.house)} house · ${p.nakshatra} ${p.pada}${p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu' ? ' · retrograde' : ''}${p.combust ? ' · combust' : ''}` })),
  });

  // 2 — Career.
  const career = buildCareerReport(chart, now);
  const careerT = categoryTiming(chart, 'career', now);
  sections.push({
    id: 'career', title: 'Chapter 2 · Career and work', free: false,
    teaser: firstSentence(career.verdict),
    paragraphs: [career.verdict, career.tenthHouse.analysis, career.dasamsa.analysis,
      ...(career.yogas.length ? [`Career yogas in your chart: ${career.yogas.map(y => `${y.name} (${y.grade})`).join(', ')}.`] : []),
      adult ? (careerT.note ?? '') : 'Career timing is not given for anyone under 18.'].filter(Boolean),
    rows: adult ? windowRows(upcoming(careerT.windows, now)) : [],
  });

  // 3–6 — the four life areas (wealth, education, foreign, wellbeing).
  const areas = buildLifeAreas(chart);
  const wealthT = categoryTiming(chart, 'wealth', now);
  const AREA_TITLE: Record<string, string> = { wealth: 'Chapter 3 · Money and savings', education: 'Chapter 4 · Learning and education', foreign: 'Chapter 5 · Travel and life abroad', health: 'Chapter 6 · Wellbeing and energy' };
  for (const a of areas) {
    sections.push({
      id: a.key, title: AREA_TITLE[a.key] ?? a.label, free: false,
      teaser: a.lead,
      paragraphs: [a.lead, a.reason, a.meaning, ...(a.key === 'wealth' ? [wealthT.note ?? ''] : [])].filter(Boolean),
      rows: a.key === 'wealth' ? windowRows(upcoming(wealthT.windows, now)) : [],
    });
  }

  // 7 — Partnership (adults only).
  const h7 = ((lagnaIdx0 + 6) % 12);
  const SIGNS = ['Mesha', 'Vrisha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
  const marT = categoryTiming(chart, 'marriage', now);
  const venus = chart.planets.find(p => p.name === 'Venus');
  const lord7 = marT.significators[0];
  const lord7P = chart.planets.find(p => p.name === lord7);
  sections.push({
    id: 'partnership', title: 'Chapter 7 · Marriage and partnership', free: false,
    teaser: `Your 7th house is ${SIGNS[h7]}, ruled by ${lord7}${lord7P ? `, which sits in your ${ord(lord7P.house)} house` : ''}.`,
    paragraphs: adult ? [
      `Your 7th house of partnership is ${SIGNS[h7]}, ruled by ${lord7}${lord7P ? ` placed in your ${ord(lord7P.house)} house in ${lord7P.sign}` : ''}.${lord7 === 'Venus' ? ' Venus is also the natural significator of love and marriage, so it carries this house twice over.' : ` Venus, the natural significator of love and marriage, is in your ${venus ? `${ord(venus.house)} house in ${venus.sign}` : 'chart'}.`}`,
      'The periods below are the ones the tradition reads as supportive for commitment, important conversations and partnership steps — windows, not dates on which something must happen. If you are already married, read them as good periods for the relationship.',
      marT.note ?? '',
    ].filter(Boolean) : ['Partnership timing is not given for anyone under 18.'],
    rows: adult ? windowRows(upcoming(marT.windows, now)) : [],
  });

  // 8 — Family.
  const famT = categoryTiming(chart, 'family', now);
  sections.push({
    id: 'family', title: 'Chapter 8 · Home and family', free: false,
    teaser: `Family periods follow your 4th and 9th house lords (${famT.significators.join(' and ')}).`,
    paragraphs: [famT.note ?? '', 'These are periods when home, parents and family matters come forward — good times to plan a move, family events or simply more time together.'].filter(Boolean),
    rows: windowRows(upcoming(famT.windows, now)),
  });

  // 9 — The year ahead: free summary of next calendar year, month-by-month locked.
  const y1 = now.getUTCFullYear() + (now.getUTCMonth() >= 10 ? 1 : 0);
  const [yr] = timeline.length ? calendarYearForecast(timeline, lagnaIdx0, [y1], nodes) : [];
  if (yr) {
    sections.push({
      id: 'year', title: `Chapter 9 · Your ${y1} at a glance`, free: true,
      teaser: yr.lead,
      paragraphs: [yr.lead, yr.reason, `Main focus: ${yr.area}.`],
    });
    const months = monthForecast(timeline, lagnaIdx0, y1, nodes);
    sections.push({
      id: 'months', title: `Chapter 10 · ${y1} month by month`, free: false,
      teaser: `Twelve months of ${y1}, each with its running period and the life area it activates.`,
      rows: months.map(m => ({ label: m.label, value: `${m.antar ? `${m.maha}–${m.antar}` : m.maha ?? ''}${m.pratyantar ? `–${m.pratyantar}` : ''} · ${m.area} · ${m.grade === 'strong' ? 'strong support' : m.grade === 'moderate' ? 'steady' : m.grade === 'testing' ? 'testing — take care' : 'slower'}` })),
    });
  }

  // 11 — Ten-year timeline (years shown on the teaser; detail locked).
  let careful: ReportRow[] = [];
  if (timeline.length) {
    const years = Array.from({ length: 9 }, (_, i) => y1 + 1 + i);
    const ys = calendarYearForecast(timeline, lagnaIdx0, years, nodes);
    sections.push({
      id: 'decade', title: `Chapter 11 · Your next ten years (${years[0]}–${years[years.length - 1]})`, free: false,
      teaser: ys.slice(0, 3).map(y => `${y.label}: ${y.area}`).join(' · ') + ' …',
      rows: ys.map(y => ({ label: y.label, value: `${y.maha ?? ''}${y.antar ? `–${y.antar}` : ''} · ${y.area} — ${y.lead}` })),
    });
    // Dec 2026 (founder decision: no sugar-coating): every testing month of the coming year
    // and testing year of the decade, said plainly, each with what to do.
    const tMonths = monthForecast(timeline, lagnaIdx0, y1, nodes).filter(m => m.grade === 'testing');
    careful = [
      ...tMonths.map(m => ({ label: m.label, value: m.lead.replace(/^[^:]+:\s*/, '') })),
      ...ys.filter(y => y.grade === 'testing').map(y => ({ label: y.label, value: y.lead.replace(/^[^:]+:\s*/, '') })),
    ];
  }

  // Sade Sati (current or next cycle) inside the ten-year horizon.
  try {
    const moonP = chart.planets.find(p => p.name === 'Moon');
    if (moonP) {
      const ss = computeSadeSati(moonP.signIndex - 1, now, getSaturnSignIndex, opts.birth);
      const lim = now.getTime() + HORIZON_MS;
      const mon = (iso: string) => { const d = new Date(iso); return `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
      for (const c of [ss.currentCycle, ss.nextCycle]) {
        if (!c || Date.parse(c.start) > lim || Date.parse(c.end) < now.getTime()) continue;
        careful.push({ label: `Sade Sati ${mon(c.start)} – ${mon(c.end)}`, value: 'Saturn’s 7½-year transit over your Moon: heavier responsibilities, slower results and more tiredness, most of all in the middle phase. It also builds patience and lasting results — keep routines steady and don’t take shortcuts. Traditional remedy: Hanuman Chalisa and Shani Tailabhishekam on Saturdays.' });
      }
    }
  } catch { /* Sade Sati is optional here */ }

  // 12 — Periods to be careful.
  sections.push({
    id: 'careful', title: 'Chapter 12 · Periods to be careful', free: false,
    teaser: careful.length ? `${careful.length} period${careful.length > 1 ? 's' : ''} in the next ten years need extra care — with dates and what to do.` : 'No testing period stands out in the next ten years; the chapter explains what to watch anyway.',
    paragraphs: careful.length
      ? ['These are the stretches your Dasha marks as testing — ruled mainly by your 6th, 8th or 12th house. They are said plainly so you can prepare: what tends to come under pressure, and a traditional remedy for each. Free remedies first; any puja is optional.']
      : ['None of the coming ten years is ruled mainly by your 6th, 8th or 12th house, so no period stands out as testing. Slower stretches in the month-by-month chapter are still good times to avoid big risks.'],
    rows: careful,
  });

  // 12 — Yogas and when they come alive.
  const yt = yogaTimings(chart, now).filter(t => t.next || t.current).slice(0, 8);
  sections.push({
    id: 'yogas', title: 'Chapter 13 · Your yogas and when they activate', free: false,
    teaser: yt.length ? `${yt.length} yoga${yt.length === 1 ? '' : 's'} in your chart, each with the period that brings it forward.` : 'How the yogas in your chart are timed.',
    rows: yt.map(t => ({ label: t.label, value: t.current ? `active now · ${formatWindowRange(t.current)}` : t.next ? `next: ${t.next.planet} ${t.next.level === 'maha' ? 'Mahadasha' : 'Antardasha'}, ${formatWindowRange(t.next)}` : '—' })),
  });

  // 13 — Remedies: always free.
  sections.push({
    id: 'remedies', title: 'Chapter 14 · Remedies', free: true,
    teaser: 'Every remedy stays free on your Kundli page.',
    paragraphs: ['Remedies are never part of what you pay for. Your free Kundli page lists every finding in your chart with optional traditional remedies — simple, free ones first (mantra, daan, routine). Nothing is required, and we never sell pujas or gemstones.'],
  });

  return {
    version: 1,
    generatedAt: now.toISOString(),
    summary: { lagna: chart.lagna.sign, moonSign: chart.rashi, nakshatra: chart.nakshatra.nakshatra, pada: chart.nakshatra.pada, mahadasha: cd?.mahadasha ?? null, antardasha: cd?.antardasha ?? null },
    sections: sections.map(s => ({ ...s, paragraphs: s.paragraphs?.filter(Boolean) })),
  };
}

/** The free preview: free chapters whole; locked chapters keep only title + teaser. */
export function previewOf(r: KundliReport): KundliReport {
  return { ...r, sections: r.sections.map(s => s.free ? s : { id: s.id, title: s.title, free: false, teaser: s.teaser, locked: true }) };
}

// ── Dec 2026: the Complete Kundli Report in Hindi — same chapters, same facts, written natively.
const CAT_NOTE_HI: Record<string, string> = {
  wealth: 'धन का समय आपके दूसरे भाव के स्वामी (बचत), ग्यारहवें भाव के स्वामी (लाभ) और गुरु (धन के स्वाभाविक कारक) की दशाओं से देखा जाता है।',
  career: 'करियर और नौकरी का समय आपके दसवें भाव के स्वामी (पेशा) और दसवें भाव में बैठे ग्रहों की दशाओं से देखा जाता है।',
  family: 'परिवार का समय आपके चौथे भाव के स्वामी (घर और माता) और नौवें भाव के स्वामी (पिता और भाग्य) की दशाओं से देखा जाता है।',
  marriage: 'विवाह का समय आपके सातवें भाव के स्वामी (साझेदारी), शुक्र (विवाह का स्वाभाविक कारक) और गुरु की दशाओं से देखा जाता है — स्त्री-पुरुष दोनों के लिए एक ही तरह।',
};
const PASSED_HI = ' इसके लिए आपकी सबसे मज़बूत परंपरागत अवधियाँ बीत चुकी हैं; अगली ऐसी अवधि गणना की सीमा से आगे है।';
const noteHi = (cat: string, t: { next: unknown; current?: unknown }) => CAT_NOTE_HI[cat] + (!t.next && !t.current ? PASSED_HI : '');
const firstSentenceHi = (s: string) => (s.match(/^.*?[।!?](\s|$)/)?.[0] ?? s).trim();
const PADA_HI = ['', 'पहले', 'दूसरे', 'तीसरे', 'चौथे'];
const SADE_SATI_HI = 'आपके चंद्र पर शनि का साढ़े सात साल का गोचर: ज़िम्मेदारियाँ भारी, नतीजे धीमे और थकान ज़्यादा, सबसे अधिक बीच के चरण में। यह धैर्य और टिकाऊ नतीजे भी देता है — दिनचर्या स्थिर रखें और शॉर्टकट न लें। पारंपरिक उपाय: शनिवार को हनुमान चालीसा और शनि तैलाभिषेक।';

function buildKundliReportHi(chart: BirthChartResult, now: Date, opts: { birth?: Date; tzHours?: number }): KundliReport {
  const cd = chart.currentDasha;
  const age = opts.birth ? ageInYears(opts.birth, now, opts.tzHours ?? 0) : 99;
  const adult = age >= ADULT_TIMING_AGE;
  const sections: ReportSection[] = [];
  const lagnaIdx0 = chart.lagna.rashiIndex;
  const nodes: NodePlacements = {};
  for (const n of ['Rahu', 'Ketu'] as const) {
    const p = chart.planets.find(x => x.name === n);
    if (p) nodes[n] = { signIndex: p.signIndex - 1, house: p.house };
  }
  nodes._lords = lordPlacements(chart.planets);
  const timeline = (chart.dashaTimeline ?? []) as unknown as MahaPeriod[];
  const lagnaHi = signHi(lagnaIdx0), moonHi = signHi(chart.rashi), nak = nakHi(chart.nakshatra.nakshatra);

  sections.push({
    id: 'who', title: 'अध्याय 1 · आप कौन हैं', free: true,
    teaser: `${lagnaHi} लग्न, ${moonHi} राशि, ${nak} नक्षत्र।`,
    paragraphs: [
      `आपका लग्न ${lagnaHi} है — कुंडली के हर भाव की गिनती इसी से होती है। आपका चंद्र ${moonHi} राशि में ${nak} नक्षत्र के ${PADA_HI[chart.nakshatra.pada] ?? chart.nakshatra.pada} चरण में है, जिसका स्वामी ${planetHi(chart.nakshatra.lord)} है; यहीं से आपकी विंशोत्तरी दशा शुरू होती है।`,
      cd ? `अभी आपकी ${planetHi(cd.mahadasha)} महादशा चल रही है${cd.mahadasha_end ? ` (${monYearHi(cd.mahadasha_end)} तक)` : ''}, और ${planetHi(cd.antardasha)} अंतर्दशा${cd.antardasha_end ? ` ${monYearHi(cd.antardasha_end)} तक` : ''}। आगे के अध्याय आपकी कुंडली से जीवन का हर क्षेत्र पढ़ते हैं और फिर उसे समय में रखते हैं।` : 'आगे के अध्याय आपकी कुंडली से जीवन का हर क्षेत्र पढ़ते हैं और फिर उसे समय में रखते हैं।',
    ],
    rows: chart.planets.map(p => ({ label: planetHi(p.name), value: `${signHi(p.sign)} · ${HOUSE_NOM_HI[p.house]} भाव · ${nakHi(p.nakshatra)} ${p.pada}${p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu' ? ' · वक्री' : ''}${p.combust ? ' · अस्त' : ''}` })),
  });

  const career = buildCareerReport(chart, now, 'hi');
  const careerT = categoryTiming(chart, 'career', now);
  sections.push({
    id: 'career', title: 'अध्याय 2 · करियर और काम', free: false,
    teaser: firstSentenceHi(career.verdict),
    paragraphs: [career.verdict, career.tenthHouse.analysis, career.dasamsa.analysis,
      ...(career.yogas.length ? [`आपकी कुंडली में करियर के योग: ${career.yogas.map(y => `${yogaHi(y.name)} (${YOGA_GRADE_HI[y.grade] ?? y.grade})`).join(', ')}।`] : []),
      adult ? noteHi('career', careerT) : '18 वर्ष से कम आयु के व्यक्ति के लिए करियर का समय नहीं बताया जाता।'],
    rows: adult ? windowRows(upcoming(careerT.windows, now), 'hi') : [],
  });

  const areas = buildLifeAreas(chart, 'hi');
  const wealthT = categoryTiming(chart, 'wealth', now);
  const AREA_TITLE: Record<string, string> = { wealth: 'अध्याय 3 · धन और बचत', education: 'अध्याय 4 · पढ़ाई और शिक्षा', foreign: 'अध्याय 5 · यात्रा और विदेश', health: 'अध्याय 6 · सेहत और ऊर्जा' };
  for (const a of areas) {
    sections.push({
      id: a.key, title: AREA_TITLE[a.key] ?? a.label, free: false,
      teaser: a.lead,
      paragraphs: [a.lead, a.reason, a.meaning, ...(a.key === 'wealth' ? [noteHi('wealth', wealthT)] : [])],
      rows: a.key === 'wealth' ? windowRows(upcoming(wealthT.windows, now), 'hi') : [],
    });
  }

  const h7 = (lagnaIdx0 + 6) % 12;
  const marT = categoryTiming(chart, 'marriage', now);
  const venus = chart.planets.find(p => p.name === 'Venus');
  const lord7 = marT.significators[0];
  const lord7P = chart.planets.find(p => p.name === lord7);
  sections.push({
    id: 'partnership', title: 'अध्याय 7 · विवाह और साझेदारी', free: false,
    teaser: `आपका सातवाँ भाव ${signHi(h7)} राशि है, जिसका स्वामी ${planetHi(lord7)} है${lord7P ? ` और वह आपके ${houseIn(lord7P.house)} में बैठा है` : ''}।`,
    paragraphs: adult ? [
      `साझेदारी का आपका सातवाँ भाव ${signHi(h7)} राशि है, जिसका स्वामी ${planetHi(lord7)}${lord7P ? ` आपके ${houseIn(lord7P.house)} में ${signHi(lord7P.sign)} राशि में है` : ' है'}।${lord7 === 'Venus' ? ' शुक्र प्रेम और विवाह का स्वाभाविक कारक भी है, इसलिए यह इस भाव का दोहरा वाहक है।' : ` प्रेम और विवाह का स्वाभाविक कारक शुक्र ${venus ? `आपके ${houseIn(venus.house)} में ${signHi(venus.sign)} राशि में` : 'आपकी कुंडली में'} है।`}`,
      'नीचे की अवधियाँ वे हैं जिन्हें परंपरा प्रतिबद्धता, ज़रूरी बातचीत और साझेदारी के कदमों के लिए सहायक मानती है — ये समय-खिड़कियाँ हैं, ऐसी तारीख़ें नहीं जिन पर कुछ होना ही हो। अगर आप विवाहित हैं, तो इन्हें रिश्ते के लिए अच्छे समय की तरह पढ़ें।',
      noteHi('marriage', marT),
    ] : ['18 वर्ष से कम आयु के व्यक्ति के लिए साझेदारी का समय नहीं बताया जाता।'],
    rows: adult ? windowRows(upcoming(marT.windows, now), 'hi') : [],
  });

  const famT = categoryTiming(chart, 'family', now);
  sections.push({
    id: 'family', title: 'अध्याय 8 · घर और परिवार', free: false,
    teaser: `परिवार की अवधियाँ आपके चौथे और नौवें भाव के स्वामियों (${famT.significators.map(planetHi).join(' और ')}) से चलती हैं।`,
    paragraphs: [noteHi('family', famT), 'ये वे अवधियाँ हैं जब घर, माता-पिता और परिवार के मामले सामने आते हैं — घर बदलने, पारिवारिक आयोजनों या बस साथ ज़्यादा समय बिताने की योजना के लिए अच्छा समय।'],
    rows: windowRows(upcoming(famT.windows, now), 'hi'),
  });

  const y1 = now.getUTCFullYear() + (now.getUTCMonth() >= 10 ? 1 : 0);
  const [yr] = timeline.length ? calendarYearForecast(timeline, lagnaIdx0, [y1], nodes, 'hi') : [];
  if (yr) {
    sections.push({
      id: 'year', title: `अध्याय 9 · आपका ${y1} एक नज़र में`, free: true,
      teaser: yr.lead,
      paragraphs: [yr.lead, yr.reason, `मुख्य ध्यान: ${yr.areaLocal}।`],
    });
    const months = monthForecast(timeline, lagnaIdx0, y1, nodes, 'hi');
    sections.push({
      id: 'months', title: `अध्याय 10 · ${y1} महीने-दर-महीने`, free: false,
      teaser: `${y1} के बारह महीने, हर एक में चल रही दशा और वह जीवन का कौन-सा क्षेत्र सक्रिय करती है।`,
      rows: months.map(m => ({ label: m.label, value: `${[m.maha, m.antar, m.pratyantar].filter(Boolean).map(planetHi).join('–')} · ${m.areaLocal} · ${GRADE_HI[m.grade]}` })),
    });
  }

  let careful: ReportRow[] = [];
  if (timeline.length) {
    const years = Array.from({ length: 9 }, (_, i) => y1 + 1 + i);
    const ys = calendarYearForecast(timeline, lagnaIdx0, years, nodes, 'hi');
    sections.push({
      id: 'decade', title: `अध्याय 11 · आपके अगले दस साल (${years[0]}–${years[years.length - 1]})`, free: false,
      teaser: ys.slice(0, 3).map(y => `${y.label}: ${y.areaLocal}`).join(' · ') + ' …',
      rows: ys.map(y => ({ label: y.label, value: `${[y.maha, y.antar].filter(Boolean).map(planetHi).join('–')} · ${y.areaLocal} — ${y.lead}` })),
    });
    const tMonths = monthForecast(timeline, lagnaIdx0, y1, nodes, 'hi').filter(m => m.grade === 'testing');
    careful = [
      ...tMonths.map(m => ({ label: m.label, value: m.lead.replace(/^[^:]+:\s*/, '') })),
      ...ys.filter(y => y.grade === 'testing').map(y => ({ label: y.label, value: y.lead.replace(/^[^:]+:\s*/, '') })),
    ];
  }
  try {
    const moonP = chart.planets.find(p => p.name === 'Moon');
    if (moonP) {
      const ss = computeSadeSati(moonP.signIndex - 1, now, getSaturnSignIndex, opts.birth);
      const lim = now.getTime() + HORIZON_MS;
      for (const c of [ss.currentCycle, ss.nextCycle]) {
        if (!c || Date.parse(c.start) > lim || Date.parse(c.end) < now.getTime()) continue;
        careful.push({ label: `साढ़े साती ${monYearHi(c.start)} – ${monYearHi(c.end)}`, value: SADE_SATI_HI });
      }
    }
  } catch { /* optional */ }
  sections.push({
    id: 'careful', title: 'अध्याय 12 · सावधानी वाली अवधियाँ', free: false,
    teaser: careful.length ? `अगले दस वर्षों में ${careful.length === 1 ? 'एक अवधि' : `${careful.length} अवधियों`} में ज़्यादा सावधानी चाहिए — तारीख़ों और उपायों के साथ।` : 'अगले दस वर्षों में कोई कठिन अवधि अलग से नहीं दिखती; यह अध्याय बताता है कि फिर भी किस बात का ध्यान रखें।',
    paragraphs: careful.length
      ? ['ये वे अवधियाँ हैं जिन्हें आपकी दशा कठिन बताती है — जिन पर मुख्य रूप से आपके छठे, आठवें या बारहवें भाव का असर है। इन्हें साफ़-साफ़ इसलिए बताया गया है ताकि आप तैयारी कर सकें: किस पर दबाव आता है, और हर एक का पारंपरिक उपाय। पहले मुफ़्त उपाय; कोई भी पूजा वैकल्पिक है।']
      : ['आने वाले दस वर्षों में से कोई भी मुख्य रूप से आपके छठे, आठवें या बारहवें भाव के अधीन नहीं है, इसलिए कोई अवधि कठिन के रूप में अलग नहीं दिखती। महीने-दर-महीने अध्याय की धीमी अवधियों में भी बड़े जोखिम टालना अच्छा है।'],
    rows: careful,
  });

  const yt = yogaTimings(chart, now).filter(t => t.next || t.current).slice(0, 8);
  sections.push({
    id: 'yogas', title: 'अध्याय 13 · आपके योग और वे कब सक्रिय होते हैं', free: false,
    teaser: yt.length ? `आपकी कुंडली में ${yt.length} योग, हर एक के साथ वह अवधि जो उसे आगे लाती है।` : 'आपकी कुंडली के योगों का समय कैसे देखा जाता है।',
    rows: yt.map(t => ({ label: yogaHi(t.label), value: t.current ? `अभी सक्रिय · ${rangeHi(t.current)}` : t.next ? `अगली: ${planetHi(t.next.planet)} ${t.next.level === 'maha' ? 'महादशा' : 'अंतर्दशा'}, ${rangeHi(t.next)}` : '—' })),
  });

  sections.push({
    id: 'remedies', title: 'अध्याय 14 · उपाय', free: true,
    teaser: 'हर उपाय आपके कुंडली पेज पर मुफ़्त रहता है।',
    paragraphs: [REMEDIES_FREE_HI],
  });

  return {
    version: 1, lang: 'hi',
    generatedAt: now.toISOString(),
    summary: { lagna: lagnaHi, moonSign: moonHi, nakshatra: nak, pada: chart.nakshatra.pada, mahadasha: cd?.mahadasha ? planetHi(cd.mahadasha) : null, antardasha: cd?.antardasha ? planetHi(cd.antardasha) : null },
    sections: sections.map(s => ({ ...s, paragraphs: s.paragraphs?.filter(Boolean) })),
  };
}
