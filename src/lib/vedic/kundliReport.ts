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
import { planetHi, signHi, nakHi, houseIn, HOUSE_NOM_HI, rangeHi, monYearHi, yogaHi, YOGA_GRADE_HI, REMEDIES_INTRO_HI, REMEDIES_GEM_HI, type ReportLang } from './reportHi';
import { partnershipParagraphs, familyParagraphs, windowMeaning, remedyRows } from './kundliChapters';
import { buildMonthCards } from './yearReport';

export interface ReportRow { label: string; value: string; /** One plain line shown under the row (what the period means). */ note?: string; /** Dec 2026: labelled lines under the row (a month's work, money, relationships, wellbeing…). */ lines?: Array<{ label: string; text: string }> }
export interface ReportLink { label: string; href: string }
export interface ReportSection {
  id: string;
  title: string;
  free: boolean;
  /** One line shown on the locked card (always sent). */
  teaser: string;
  /** Dec 2026: on a locked chapter, ONE row shown in full in the free preview (e.g. one whole month), exactly as a buyer sees it. */
  sampleRow?: ReportRow;
  /** Dec 2026: on a locked chapter, the headline of every row (label + first sentence) — never the body. */
  outline?: string[];
  paragraphs?: string[];
  rows?: ReportRow[];
  /** Links shown under the chapter (e.g. to the full Year-Ahead report). */
  links?: ReportLink[];
  /** Technical terms used in this chapter (TermTip ids) — explained on the page. */
  terms?: string[];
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
type TimingCat = 'career' | 'wealth' | 'marriage' | 'family';
function windowRows(ws: ActivationWindow[], lang: ReportLang = 'en', chart?: BirthChartResult, cat?: TimingCat): ReportRow[] {
  const note = (w: ActivationWindow) => (chart && cat ? windowMeaning(w, cat, chart, lang) : undefined);
  if (lang === 'hi') return ws.slice(0, 6).map(w => ({
    label: `${planetHi(w.planet)} ${w.level === 'maha' ? 'महादशा' : `अंतर्दशा${w.withinMaha ? ` (${planetHi(w.withinMaha)} महादशा में)` : ''}`}`,
    value: `${rangeHi(w)}${w.status === 'current' ? ' · अभी चल रहा है' : ''}${w.doubleActivation ? ' · सबसे मज़बूत' : ''}`,
    note: note(w),
  }));
  return ws.slice(0, 6).map(w => ({
    label: `${w.planet} ${w.level === 'maha' ? 'Mahadasha' : `Antardasha${w.withinMaha ? ` (in ${w.withinMaha} Mahadasha)` : ''}`}`,
    value: `${formatWindowRange(w)}${w.status === 'current' ? ' · running now' : ''}${w.doubleActivation ? ' · strongest' : ''}`,
    note: note(w),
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
    rows: adult ? windowRows(upcoming(careerT.windows, now), 'en', chart, 'career') : [],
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
      rows: a.key === 'wealth' ? windowRows(upcoming(wealthT.windows, now), 'en', chart, 'wealth') : [],
    });
  }

  // 7 — Partnership (adults only): real content from the 7th house, its lord, Venus, Jupiter, D9 and Manglik.
  const h7 = ((lagnaIdx0 + 6) % 12);
  const SIGNS = ['Mesha', 'Vrisha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrischika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
  const marT = categoryTiming(chart, 'marriage', now);
  const lord7 = marT.significators[0];
  const lord7P = chart.planets.find(p => p.name === lord7);
  sections.push({
    id: 'partnership', title: 'Chapter 7 · Marriage and partnership', free: false,
    teaser: `Your 7th house is ${SIGNS[h7]}, ruled by ${lord7}${lord7P ? `, which sits in your ${ord(lord7P.house)} house` : ''}.`,
    paragraphs: adult ? [...partnershipParagraphs(chart, 'en'), marT.note ?? ''].filter(Boolean) : ['Partnership timing is not given for anyone under 18.'],
    rows: adult ? windowRows(upcoming(marT.windows, now), 'en', chart, 'marriage') : [],
    terms: ['bhava', 'navamsa', 'manglik'],
  });

  // 8 — Family: the 4th house, the Moon, the 9th and 2nd houses, property.
  const famT = categoryTiming(chart, 'family', now);
  sections.push({
    id: 'family', title: 'Chapter 8 · Home and family', free: false,
    teaser: famT.significators.length === 1 ? `Family periods follow ${famT.significators[0]}, the lord of both your 4th and 9th houses.` : `Family periods follow your 4th and 9th house lords (${famT.significators.join(' and ')}).`,
    paragraphs: [...familyParagraphs(chart, 'en'), famT.note ?? ''].filter(Boolean),
    rows: windowRows(upcoming(famT.windows, now), 'en', chart, 'family'),
    terms: ['bhava', 'rashi'],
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
    const cards = buildMonthCards(chart, y1, 'en');
    const ranked = [...cards].sort((a, b) => b.score - a.score || a.index - b.index);
    const best2 = ranked.filter(c => c.mood !== 'care').slice(0, 2).sort((a, b) => a.index - b.index);
    const care2 = [...cards].sort((a, b) => a.score - b.score || a.index - b.index).filter(c => c.mood === 'care' || c.score <= 0).slice(0, 2).sort((a, b) => a.index - b.index);
    sections.push({
      id: 'months', title: `Chapter 10 · ${y1} in brief: your best and careful months`, free: false,
      teaser: `The two best months of ${y1} for you and the two to go carefully in, with the reason.`,
      paragraphs: [
        `Best two months of ${y1}: ${best2.map(c => c.label).join(' and ') || 'none stands out — steady effort matters more'}. Go carefully in: ${care2.map(c => c.label).join(' and ') || 'no month stands out as testing'}.`,
        `These come from the period (Dasha) you are running and where the Sun and Mars move from your Moon in each month. This report reads your whole life and the next ten years; the month-by-month reading of ${y1} — work, money, relationships and wellbeing for every month — is the Year-Ahead Report.`,
      ],
      rows: [...best2, ...care2].map(c => ({ label: `${c.label} · ${c.moodLabel}`, value: `Why: ${c.why}`, note: `Tip: ${c.tip}` })),
      links: [{ label: 'All twelve months in detail: Year-Ahead Report →', href: '/year-ahead-report/' }],
      terms: ['dasha', 'gochar'],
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
        careful.push({ label: `Sade Sati ${mon(c.start)} – ${mon(c.end)}`, value: 'Saturn’s 7½-year transit over your Moon: heavier responsibilities, slower results and more tiredness, most of all in the middle phase. It also builds patience and lasting results — keep routines steady and don’t take shortcuts. Remedy in Vedic astrology: Hanuman Chalisa and Shani Tailabhishekam on Saturdays.' });
      }
    }
  } catch { /* Sade Sati is optional here */ }

  // 12 — Periods to be careful.
  sections.push({
    id: 'careful', title: 'Chapter 12 · Periods to be careful', free: false,
    teaser: careful.length ? `${careful.length} period${careful.length > 1 ? 's' : ''} in the next ten years ${careful.length > 1 ? 'need' : 'needs'} extra care — with dates and what to do.` : 'No testing period stands out in the next ten years; the chapter explains what to watch anyway.',
    paragraphs: careful.length
      ? ['These are the stretches your Dasha marks as testing — ruled mainly by your 6th, 8th or 12th house. They are said plainly so you can prepare: what tends to come under pressure, and a remedy for each. Free remedies first; a puja only if you wish.']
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

  // 14 — Remedies: the person's own, from the same engine as the free Kundli page.
  sections.push({
    id: 'remedies', title: 'Chapter 14 · Remedies', free: true,
    teaser: 'Your own mantras, daan and daily habits, from your chart.',
    paragraphs: [
      'Remedies based on your chart are listed below — mantra, daan (charity) and small daily habits. Take up whichever suit your faith and routine.',
      'Before wearing any gemstone, have a good astrologer read your full chart.',
    ],
    rows: remedyRows(chart, 'en'),
    links: [{ label: 'All remedies, temples and methods on your free Kundli page →', href: '/kundali/' }],
    terms: ['dasha'],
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
  return { ...r, sections: r.sections.map(s => s.free ? s : { id: s.id, title: s.title, free: false, teaser: s.teaser, locked: true, ...(s.sampleRow ? { sampleRow: s.sampleRow } : {}), ...(s.outline ? { outline: s.outline } : {}) }) };
}

// ── Dec 2026: the Complete Kundli Report in Hindi — same chapters, same facts, written natively.
const CAT_NOTE_HI: Record<string, string> = {
  wealth: 'पैसे का समय आपके दूसरे भाव के स्वामी (बचत), ग्यारहवें भाव के स्वामी (कमाई) और गुरु (पैसे के मुख्य ग्रह) की दशाओं से देखा जाता है।',
  career: 'करियर और नौकरी का समय आपके दसवें भाव के स्वामी (पेशा) और दसवें भाव में बैठे ग्रहों की दशाओं से देखा जाता है।',
  family: 'परिवार का समय आपके चौथे भाव के स्वामी (घर और माता) और नौवें भाव के स्वामी (पिता और भाग्य) की दशाओं से देखा जाता है।',
  marriage: 'शादी का समय आपके सातवें भाव के स्वामी (पार्टनरशिप), शुक्र (शादी का मुख्य ग्रह) और गुरु की दशाओं से देखा जाता है — लड़के-लड़की दोनों के लिए एक ही तरह।',
};
const PASSED_HI = ' इसके लिए आपका सबसे अच्छा समय निकल चुका है; अगला ऐसा समय हमारे हिसाब की सीमा से आगे है।';
const noteHi = (cat: string, t: { next: unknown; current?: unknown }) => CAT_NOTE_HI[cat] + (!t.next && !t.current ? PASSED_HI : '');
const firstSentenceHi = (s: string) => (s.match(/^.*?[।!?](\s|$)/)?.[0] ?? s).trim();
const PADA_HI = ['', 'पहले', 'दूसरे', 'तीसरे', 'चौथे'];
const SADE_SATI_HI = 'आपके चंद्र पर शनि का साढ़े सात साल का गोचर: ज़िम्मेदारियाँ भारी, नतीजे देर से और थकान ज़्यादा, सबसे ज़्यादा बीच के चरण में। यह धैर्य और पक्के नतीजे भी देता है — रोज़ का रूटीन एक-सा रखें और शॉर्टकट न लें। ज्योतिष में बताया गया उपाय: शनिवार को हनुमान चालीसा और शनि को तेल चढ़ाना।';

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
      adult ? noteHi('career', careerT) : '18 साल से कम उम्र के लिए करियर का समय नहीं बताया जाता।'],
    rows: adult ? windowRows(upcoming(careerT.windows, now), 'hi', chart, 'career') : [],
  });

  const areas = buildLifeAreas(chart, 'hi');
  const wealthT = categoryTiming(chart, 'wealth', now);
  const AREA_TITLE: Record<string, string> = { wealth: 'अध्याय 3 · धन और बचत', education: 'अध्याय 4 · पढ़ाई और शिक्षा', foreign: 'अध्याय 5 · यात्रा और विदेश', health: 'अध्याय 6 · सेहत और ऊर्जा' };
  for (const a of areas) {
    sections.push({
      id: a.key, title: AREA_TITLE[a.key] ?? a.label, free: false,
      teaser: a.lead,
      paragraphs: [a.lead, a.reason, a.meaning, ...(a.key === 'wealth' ? [noteHi('wealth', wealthT)] : [])],
      rows: a.key === 'wealth' ? windowRows(upcoming(wealthT.windows, now), 'hi', chart, 'wealth') : [],
    });
  }

  const h7 = (lagnaIdx0 + 6) % 12;
  const marT = categoryTiming(chart, 'marriage', now);
  const lord7 = marT.significators[0];
  const lord7P = chart.planets.find(p => p.name === lord7);
  sections.push({
    id: 'partnership', title: 'अध्याय 7 · शादी और पार्टनरशिप', free: false,
    teaser: `आपका सातवाँ भाव ${signHi(h7)} राशि है, जिसका स्वामी ${planetHi(lord7)} है${lord7P ? ` और वह आपके ${houseIn(lord7P.house)} में बैठा है` : ''}।`,
    paragraphs: adult ? [...partnershipParagraphs(chart, 'hi'), noteHi('marriage', marT)] : ['18 साल से कम उम्र के लिए शादी का समय नहीं बताया जाता।'],
    rows: adult ? windowRows(upcoming(marT.windows, now), 'hi', chart, 'marriage') : [],
    terms: ['bhava', 'navamsa', 'manglik'],
  });

  const famT = categoryTiming(chart, 'family', now);
  sections.push({
    id: 'family', title: 'अध्याय 8 · घर और परिवार', free: false,
    teaser: famT.significators.length === 1 ? `परिवार का समय आपके चौथे और नौवें भाव के स्वामी ${planetHi(famT.significators[0])} से चलता है।` : `परिवार का समय आपके चौथे और नौवें भाव के स्वामियों (${famT.significators.map(planetHi).join(' और ')}) से चलता है।`,
    paragraphs: [...familyParagraphs(chart, 'hi'), noteHi('family', famT)],
    rows: windowRows(upcoming(famT.windows, now), 'hi', chart, 'family'),
    terms: ['bhava', 'rashi'],
  });

  const y1 = now.getUTCFullYear() + (now.getUTCMonth() >= 10 ? 1 : 0);
  const [yr] = timeline.length ? calendarYearForecast(timeline, lagnaIdx0, [y1], nodes, 'hi') : [];
  if (yr) {
    sections.push({
      id: 'year', title: `अध्याय 9 · आपका ${y1} एक नज़र में`, free: true,
      teaser: yr.lead,
      paragraphs: [yr.lead, yr.reason, `मुख्य ध्यान: ${yr.areaLocal}।`],
    });
    const cards = buildMonthCards(chart, y1, 'hi');
    const ranked = [...cards].sort((a, b) => b.score - a.score || a.index - b.index);
    const best2 = ranked.filter(c => c.mood !== 'care').slice(0, 2).sort((a, b) => a.index - b.index);
    const care2 = [...cards].sort((a, b) => a.score - b.score || a.index - b.index).filter(c => c.mood === 'care' || c.score <= 0).slice(0, 2).sort((a, b) => a.index - b.index);
    sections.push({
      id: 'months', title: `अध्याय 10 · ${y1} संक्षेप में: आपके सबसे अच्छे और संभलकर चलने वाले महीने`, free: false,
      teaser: `${y1} के आपके दो सबसे अच्छे महीने और दो संभलकर चलने वाले महीने, वजह के साथ।`,
      paragraphs: [
        `${y1} के सबसे अच्छे 2 महीने: ${best2.map(c => c.label).join(' और ') || 'कोई अलग से नहीं दिखता — लगातार मेहनत ज़्यादा मायने रखती है'}। संभलकर चलने वाले 2 महीने: ${care2.map(c => c.label).join(' और ') || 'कोई महीना मुश्किल नहीं दिखता'}।`,
        `ये महीने आपकी चल रही दशा और उस महीने सूर्य व मंगल की चंद्र राशि से स्थिति से निकाले गए हैं। यह रिपोर्ट आपका पूरा जीवन और अगले दस साल पढ़ती है; ${y1} का महीने-दर-महीने पाठ — हर महीने काम, पैसा, रिश्ते और सेहत — सालाना रिपोर्ट में है।`,
      ],
      rows: [...best2, ...care2].map(c => ({ label: `${c.label} · ${c.moodLabel}`, value: `वजह: ${c.why}`, note: `सलाह: ${c.tip}` })),
      links: [{ label: 'सभी बारह महीने विस्तार से: सालाना रिपोर्ट →', href: '/hi/year-ahead-report/' }],
      terms: ['dasha', 'gochar'],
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
    id: 'careful', title: 'अध्याय 12 · संभलकर चलने वाला समय', free: false,
    teaser: careful.length ? `अगले दस सालों में ${careful.length === 1 ? 'एक अवधि' : `${careful.length} अवधियों`} में ज़्यादा ध्यान चाहिए — तारीख़ों और उपायों के साथ।` : 'अगले दस सालों में कोई मुश्किल समय अलग से नहीं दिखता; यह अध्याय बताता है कि फिर भी किस बात का ध्यान रखें।',
    paragraphs: careful.length
      ? ['ये वे समय हैं जिन्हें आपकी दशा मुश्किल बताती है — जब छठे, आठवें या बारहवें भाव का असर ज़्यादा है। इन्हें साफ़-साफ़ इसलिए बताया गया है ताकि आप पहले से तैयार रहें: किस बात पर दबाव आता है, और हर एक का उपाय। पहले मुफ़्त उपाय; पूजा सिर्फ़ तब, जब आप चाहें।']
      : ['आने वाले दस सालों में कोई भी समय छठे, आठवें या बारहवें भाव के असर में नहीं है, इसलिए कोई समय मुश्किल नहीं दिखता। फिर भी महीने-दर-महीने वाले अध्याय के धीमे महीनों में बड़े रिस्क टालना अच्छा है।'],
    rows: careful,
  });

  const yt = yogaTimings(chart, now).filter(t => t.next || t.current).slice(0, 8);
  sections.push({
    id: 'yogas', title: 'अध्याय 13 · आपके योग और वे कब असर दिखाते हैं', free: false,
    teaser: yt.length ? `आपकी कुंडली में ${yt.length} योग, हर एक के साथ वह समय जब वह असर दिखाता है।` : 'आपकी कुंडली के योगों का समय कैसे देखा जाता है।',
    rows: yt.map(t => ({ label: yogaHi(t.label), value: t.current ? `अभी असर में · ${rangeHi(t.current)}` : t.next ? `अगली: ${planetHi(t.next.planet)} ${t.next.level === 'maha' ? 'महादशा' : 'अंतर्दशा'}, ${rangeHi(t.next)}` : '—' })),
  });

  sections.push({
    id: 'remedies', title: 'अध्याय 14 · उपाय', free: true,
    teaser: 'आपकी कुंडली के अपने मंत्र, दान और रोज़ की आदतें।',
    paragraphs: [REMEDIES_INTRO_HI, REMEDIES_GEM_HI],
    rows: remedyRows(chart, 'hi'),
    links: [{ label: 'सारे उपाय, मंदिर और विधि मुफ़्त कुंडली पेज पर →', href: '/hi/kundali/' }],
    terms: ['dasha'],
  });

  return {
    version: 1, lang: 'hi',
    generatedAt: now.toISOString(),
    summary: { lagna: lagnaHi, moonSign: moonHi, nakshatra: nak, pada: chart.nakshatra.pada, mahadasha: cd?.mahadasha ? planetHi(cd.mahadasha) : null, antardasha: cd?.antardasha ? planetHi(cd.antardasha) : null },
    sections: sections.map(s => ({ ...s, paragraphs: s.paragraphs?.filter(Boolean) })),
  };
}
