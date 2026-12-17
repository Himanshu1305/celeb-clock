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
import { eclipsesOfYear } from './eclipses';
import { computeSadeSati } from './sadeSati';
import { getSaturnSignIndex } from './engine/vedicEngine';
import type { Outlook } from './varshphalOutlook';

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
const CATEGORY_LABEL = { career: 'Career and work', money: 'Money and savings', relationships: 'Love and relationships', travel: 'Travel and learning', home: 'Home and family' } as const;
type Cat = keyof typeof CATEGORY_LABEL;

export interface YearReportOpts {
  birth?: Date; tzHours?: number;
  /** Varshphal outlook of the birthday in this year (computed by the caller; optional). */
  varshphal?: { outlook: Outlook; pravesh: string } | null;
}

function overlaps(w: ActivationWindow, s: number, e: number) { return Date.parse(w.start) < e && Date.parse(w.end) > s; }

export function buildYearReport(chart: BirthChartResult, year: number, now: Date = new Date(), opts: YearReportOpts = {}): KundliReport {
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

  const [yr] = timeline.length ? calendarYearForecast(timeline, lagnaIdx0, [year], nodes) : [];
  const months = timeline.length ? monthForecast(timeline, lagnaIdx0, year, nodes) : [];

  // ── Slow-planet transits from the person's own Moon (sign changes inside the year included).
  const SLOW: PlanetName[] = ['Jupiter', 'Saturn', 'Rahu', 'Ketu'];
  const transitRows: ReportRow[] = [];
  const skyByMonth: string[][] = MON.map(() => []);
  for (const planet of SLOW) {
    const segs = signSegments(planet, yStart, yEnd);
    segs.forEach((sg, i) => {
      const reading = readPlanetTransit(planet, moonIdx0, new Date((sg.startMs + sg.endMs) / 2));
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
    if (r.startISO.slice(0, 4) === String(year)) skyByMonth[m].push(`Mercury retrograde ${dayLabel(r.startISO)} – ${dayLabel(r.endISO)}: double-check papers and messages`);
  }
  const eclipses = eclipsesOfYear(year);
  for (const e of eclipses) {
    const m = Number(e.istDate.slice(5, 7)) - 1;
    skyByMonth[m].push(`${e.name} on ${dayLabel(e.istDate)}${e.india ? ' (visible from India)' : ' (not visible from India)'}`);
  }

  // ── Sade Sati / Dhaiya during the year.
  let sadeLine = '';
  try {
    const mid = new Date(Date.UTC(year, 6, 1));
    const ss = computeSadeSati(moonIdx0, mid, getSaturnSignIndex, opts.birth);
    const cyc = [ss.currentCycle, ss.nextCycle].find(c => c && Date.parse(c.start) < yEnd.getTime() && Date.parse(c.end) > yStart.getTime());
    const mon = (iso: string) => `${MON[new Date(iso).getUTCMonth()]} ${new Date(iso).getUTCFullYear()}`;
    if (cyc) sadeLine = `${Date.parse(cyc.start) >= yStart.getTime() ? `Sade Sati begins for you in ${mon(cyc.start)}` : `Sade Sati is running for you in ${year}`} (the full cycle runs ${mon(cyc.start)} – ${mon(cyc.end)}). Saturn over your Moon brings heavier responsibility, slower results and more tiredness; it also builds patience and lasting results. Keep routines steady and avoid shortcuts. Traditional remedy: Hanuman Chalisa and Shani Tailabhishekam on Saturdays (optional).`;
    else if (ss.dhaiya.active) sadeLine = `Saturn’s Dhaiya (${ss.dhaiya.type}) is running for you in ${year}: a stretch of extra pressure at home or in changes. Steady routines and patience help; Shani mantra on Saturdays is the traditional remedy (optional).`;
    else sadeLine = `No Sade Sati or Dhaiya for you in ${year}.`;
  } catch { /* optional */ }

  // ── Chapter 1 — the year at a glance (free).
  sections.push({
    id: 'glance', title: `Chapter 1 · Your ${year} at a glance`, free: true,
    teaser: yr ? yr.lead : `${year} from your chart.`,
    paragraphs: [
      yr ? yr.lead : '',
      yr ? yr.reason : '',
      sadeLine,
      `This report reads ${year} from your own chart: the planetary periods (Dasha) you are running each month, where Jupiter, Saturn, Rahu and Ketu move from your Moon, and your birthday-year chart (Varshphal). Themes and timing — never fixed events.`,
    ].filter(Boolean),
  });

  // ── Chapter 2 — key sky dates of the year (free; the same for everyone, placed from your Moon in the paid chapters).
  const skyRows: ReportRow[] = [];
  MON.forEach((m, i) => { for (const line of skyByMonth[i]) skyRows.push({ label: `${MONTH_FULL[i]}`, value: line }); });
  sections.push({
    id: 'sky', title: `Chapter 2 · Key sky dates of ${year}`, free: true,
    teaser: `${eclipses.length} eclipses, every Mercury retrograde and every sign change of Jupiter, Saturn, Rahu and Ketu in ${year}.`,
    paragraphs: ['Computed from real planetary positions. The house numbers are counted from your own Moon sign.'],
    rows: skyRows,
  });

  // ── Chapter 3 — the big transits for you (locked).
  sections.push({
    id: 'transits', title: `Chapter 3 · Jupiter, Saturn, Rahu and Ketu for you in ${year}`, free: false,
    teaser: `Where the four slow planets move from your ${RASHIS[moonIdx0].sanskrit} Moon through ${year}, and what each brings.`,
    paragraphs: [`Your Moon sign is ${RASHIS[moonIdx0].sanskrit}. Slow planets set the background of the year: Jupiter shows where growth comes easily, Saturn where effort is asked for, Rahu and Ketu where restlessness and release show up.`],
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
  const monthRows: ReportRow[] = monthInfo.map(({ m, i, sun, mars, tone }) => ({
    label: MONTH_FULL[i],
    value: `${TONE_WORD[tone]}. Period: ${[m.maha, m.antar, m.pratyantar].filter(Boolean).join('–')} (${gradeWord(m.grade)}, most active in ${m.area}). `
      + `Focus: the Sun moves through your ${ORD[sun.house]} house from the Moon — ${HOUSE_SHORT[sun.house]}. ${tipOf(sun)} `
      + `Mars is in your ${ORD[mars.house]} house — ${HOUSE_SHORT[mars.house]} (${mars.tone === 'favourable' ? 'energy on your side' : mars.tone === 'challenging' ? 'keep your temper and drive carefully' : 'act, but don’t rush'}).`
      + `${skyByMonth[i].length ? ` Sky: ${skyByMonth[i].join('; ')}.` : ''}`,
  }));
  sections.push({
    id: 'months', title: `Chapter 4 · ${year} month by month`, free: false,
    teaser: `All twelve months of ${year}: whether each is a good, mixed or careful month for you, what it focuses on, and the sky events of that month.`,
    paragraphs: ['Each month combines two readings from your chart: the Vimshottari period you are running (Mahadasha–Antardasha–Pratyantar) and where the Sun and Mars move from your Moon that month — the classical way a monthly forecast is read. A mixed month is ordinary, not bad.'],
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
    return { label: CATEGORY_LABEL[c], value: scored.length ? scored.map(y => MONTH_FULL[y.x.i]).join(', ') : `No month stands out in ${year}; steady effort through the year counts more than timing.` };
  });
  sections.push({
    id: 'best', title: `Chapter 5 · Best months of ${year} for each part of life`, free: false,
    teaser: 'Up to three months each for career, money, relationships, travel and home — so you can plan big steps.',
    paragraphs: [
      'A month is picked when the Sun (and Jupiter) light up that part of your chart counted from your Moon, your own timing window for it is open, and the month is not a careful one. Good windows for important steps, not dates on which something must happen.',
      ...(adult ? [] : ['Career, money and relationship timing is not given for anyone under 18.']),
    ],
    rows: bestRows,
  });

  // ── Chapter 6 — months to be careful (locked; said plainly).
  const careful: ReportRow[] = monthInfo.filter(x => x.tone === 'care').map(x => {
    const why: string[] = [];
    if (x.m.grade === 'testing') why.push(stripLabel(x.m.lead));
    if (x.sun.tone === 'challenging') why.push(`The Sun in your ${ORD[x.sun.house]} house from the Moon (${HOUSE_SHORT[x.sun.house]}): ${tipOf(x.sun)}`);
    if (x.mars.tone === 'challenging') why.push(`Mars in your ${ORD[x.mars.house]} house (${HOUSE_SHORT[x.mars.house]}): keep your temper, avoid risky driving and quick decisions about money.`);
    return { label: MONTH_FULL[x.i], value: why.join(' ') };
  });
  sections.push({
    id: 'careful', title: `Chapter 6 · Months to be careful in ${year}`, free: false,
    teaser: careful.length ? `${careful.length} month${careful.length > 1 ? 's' : ''} of ${year} need extra care — named, with why and what to do.` : `No month of ${year} stands out as testing for you; the chapter explains what to watch anyway.`,
    paragraphs: careful.length
      ? ['These are the months where your running period and the monthly planets point the same hard way. They are said plainly so you can prepare: avoid big risks and new loans, keep health routines and paperwork tight, and keep family conversations calm. Free remedies first (Hanuman Chalisa on Tuesdays and Saturdays, daan on the day of the planet); any puja is optional.']
      : ['No month combines a testing period with hard monthly transits. Mixed months are still better for finishing work than for starting big new things.'],
    rows: careful,
  });

  // ── Chapter 7 — the birthday-year chart (Varshphal) (locked).
  if (opts.varshphal) {
    const o = opts.varshphal.outlook;
    sections.push({
      id: 'varshphal', title: `Chapter 7 · Your birthday year (Varshphal) from ${dayLabel(opts.varshphal.pravesh)} ${year}`, free: false,
      teaser: o.headline,
      paragraphs: [o.headline, 'The Varshphal is the chart cast for the moment the Sun returns to its birth position each year (Tajik system). It is read alongside your Dasha, as a second view of the same year.'],
      rows: [
        ...o.blocks.filter(b => adult || (b.key !== 'career' && b.key !== 'relationships')).map(b => ({ label: b.title, value: `${b.impact} ${b.todo}` })),
        ...o.bestWindows.slice(0, 4).map(w => ({ label: `Good window: ${w.lord}`, value: `${dayLabel(w.start)} ${w.start.slice(0, 4)} – ${dayLabel(w.end)} ${w.end.slice(0, 4)} · ${w.goodFor}` })),
      ],
    });
  }

  // ── Remedies (free, always).
  sections.push({
    id: 'remedies', title: 'Remedies', free: true,
    teaser: 'Every remedy stays free on your Kundli page.',
    paragraphs: ['Remedies are never part of what you pay for. Your free Kundli page lists every finding in your chart with optional traditional remedies — simple, free ones first (mantra, daan, routine). Nothing is required, and we never sell pujas or gemstones.'],
  });

  const cd = chart.currentDasha;
  return {
    version: 1,
    generatedAt: now.toISOString(),
    summary: { lagna: chart.lagna.sign, moonSign: chart.rashi, nakshatra: chart.nakshatra.nakshatra, pada: chart.nakshatra.pada, mahadasha: cd?.mahadasha ?? null, antardasha: cd?.antardasha ?? null },
    sections: sections.map(s => ({ ...s, paragraphs: s.paragraphs?.filter(Boolean) })),
  };
}

/** One month for the free "Your month ahead" email: period, grade, sky events, transits that month. */
export interface MonthAhead {
  monthLabel: string; grade: ForecastPeriod['grade']; area: string; period: string; lead: string; reason: string;
  sky: string[]; transits: Array<{ planet: string; house: number; text: string }>; sadeSati: string;
}
export function buildMonthAhead(chart: BirthChartResult, year: number, monthIdx: number, birth?: Date): MonthAhead {
  const lagnaIdx0 = chart.lagna.rashiIndex;
  const moonP = chart.planets.find(p => p.name === 'Moon');
  const moonIdx0 = moonP ? moonP.signIndex - 1 : 0;
  const nodes: NodePlacements = {};
  for (const n of ['Rahu', 'Ketu'] as const) { const p = chart.planets.find(x => x.name === n); if (p) nodes[n] = { signIndex: p.signIndex - 1, house: p.house }; }
  nodes._lords = lordPlacements(chart.planets);
  const timeline = (chart.dashaTimeline ?? []) as unknown as MahaPeriod[];
  const m = monthForecast(timeline, lagnaIdx0, year, nodes)[monthIdx];
  const s = new Date(Date.UTC(year, monthIdx, 1, 6)), e = new Date(Date.UTC(year, monthIdx + 1, 0, 6));
  const mid = new Date((s.getTime() + e.getTime()) / 2);
  const sky: string[] = [];
  for (const planet of ['Jupiter', 'Saturn', 'Rahu', 'Ketu'] as PlanetName[]) {
    const segs = signSegments(planet, s, e);
    for (const sg of segs.slice(1)) sky.push(`${planet} changes sign on ${dayLabel(sg.fromISO)} — into your ${ORD[readPlanetTransit(planet, moonIdx0, new Date(sg.startMs + 864e5)).house]} house from the Moon`);
  }
  for (const r of computeMercuryRetrogrades(year)) if (Number(r.startISO.slice(5, 7)) - 1 === monthIdx && r.startISO.startsWith(String(year))) sky.push(`Mercury retrograde ${dayLabel(r.startISO)} – ${dayLabel(r.endISO)}: double-check papers and messages`);
  for (const ec of eclipsesOfYear(year)) if (Number(ec.istDate.slice(5, 7)) - 1 === monthIdx) sky.push(`${ec.name} on ${dayLabel(ec.istDate)}${ec.india ? ' (visible from India)' : ''}`);
  const transits = (['Jupiter', 'Saturn'] as PlanetName[]).map(p => { const r = readPlanetTransit(p, moonIdx0, mid); return { planet: p, house: r.house, text: r.text }; });
  let sadeSati = '';
  try {
    const ss = computeSadeSati(moonIdx0, mid, getSaturnSignIndex, birth);
    sadeSati = ss.active ? `Sade Sati is running (${ss.phase}). Keep routines steady; Hanuman Chalisa on Saturdays is the traditional remedy.` : ss.dhaiya.active ? `Saturn’s Dhaiya (${ss.dhaiya.type}) is running — patience at home and in changes.` : '';
  } catch { /* optional */ }
  return {
    monthLabel: `${MONTH_FULL[monthIdx]} ${year}`, grade: m.grade, area: m.area,
    period: [m.maha, m.antar, m.pratyantar].filter(Boolean).join('–'), lead: stripLabel(m.lead), reason: m.reason, sky, transits, sadeSati,
  };
}
