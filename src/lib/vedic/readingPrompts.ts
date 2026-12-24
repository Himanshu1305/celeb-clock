/**
 * Reading/prediction prompt construction, fact extraction, and content-safety
 * scanning for the Vedic reading UX (Part D; specificity overhaul in Part D-Fix).
 *
 * Part D-Fix goal: readings must be genuinely chart-SPECIFIC (name the actual
 * houses, house-lords, planet placements, Navamsa signs, Shadbala strength and
 * current Dasha-lord placement for THIS chart) — not generic astrology prose —
 * while keeping every Part D safety/tone rule. This file now:
 *   1. extracts the full validated data set (house lords, all 9 planets incl.
 *      combust + Navamsa + Shadbala category, Dasha-lord placement), and
 *   2. builds prompts that REQUIRE specific facts per section + forbid generic
 *      phrasing. The anti-hallucination + specificity CHECKS live in
 *      readingSpecificity.ts (paired: specific but WRONG is worse than generic).
 */
import { chatTimelineBlock, fmtDay } from './chatTimeline';
import type { BirthChartResult } from './calculateBirthChart';
import { RASHI_NAMES } from './engine/vedicEngine';
import { SIGN_LORDS } from './engine/sthanaBala';
import { getNakshatraMeaning, nakshatraMeaningLine } from './nakshatraMeanings';
import { buildTimingFacts, TIMING_HORIZON_YEARS, type TimingFacts } from './yogaTiming';
import { shadbalaCategory, REQUIRED_SHADBALA } from './strengthScale';

export interface PlanetFact {
  planet: string; sign: string; house: number;
  retrograde: boolean; combust: boolean; navamsa: string;
  shadbala?: {
    total: number; category: 'strong' | 'moderate' | 'weak';
    /** Classical minimum (virupas) and the six parts — shown in the advanced view only (K11). */
    required?: number;
    parts?: { sthana: number; dig: number; kala: number; chesta: number; naisargika: number; drik: number };
  };
}
export interface HouseLordFact {
  house: number; sign: string; lord: string; lordSign: string; lordHouse: number;
}

export interface ReadingTimeline {
  block: string;
  monthYears: string[];
  /** Every Antardasha in the person's life (lord, its Mahadasha lord, ISO start/end). */
  antars: Array<{ maha: string; lord: string; start: string; end: string }>;
  nextAntar: { lord: string; start: string; end: string } | null;
  nextMaha: { lord: string; start: string; end: string } | null;
}

export interface ReadingFacts {
  rashi: string;
  nakshatra: { name: string; pada: number; lord: string; meaning: string | null; significance: string | null };
  lagna: string;
  dasha: { maha: string; antar: string } | null;
  /** Pratyantardasha (Part X) — 3rd Dasha level. Carried SEPARATELY from `dasha` and
   * NEVER printed into buildReadingUserPrompt, so it cannot leak into the main narrative;
   * surfaced only to the advanced view (client facts) and, if asked, the chat. */
  pratyantardasha: { lord: string; start: string; end: string } | null;
  /** All 9 grahas — sign, house, retrograde, combust, Navamsa, Shadbala. */
  planets: PlanetFact[];
  /** Back-compat subset for the existing UI (VedicReading advanced/degraded view). */
  placements: Array<{ planet: string; sign: string; house: number; retrograde: boolean }>;
  /** Whole-sign house lords for the houses the reading references. */
  houseLords: HouseLordFact[];
  /** The current Mahadasha lord's own placement + strength in THIS chart. */
  dashaLord: { planet: string; sign: string; house: number; shadbalaCategory?: string } | null;
  doshas: {
    mangal: { present: boolean; severityLabel: string; cause: string | null; cancellations?: string[]; cancelled?: boolean };
    kaalSarp: { present: boolean; isPartial: boolean; type: string | null };
    sadeSati: { active: boolean; phase: string | null };
  };
  divisional: { d9: Record<string, string>; d10: Record<string, string>; d60: Record<string, string>; d9Moon: string; d10Sun: string; d60Moon: string; d60Disclaimer: string; navamsaMoon: string; navamsaVenus: string };
  /** Detected classical Yogas (present, graded) — cited as evidence in relevant sections.
   * `conditions` are for the advanced view only (the prompt ignores them). */
  yogas: Array<{ name: string; grade: string; summary: string; note?: string; conditions: string[] }>;
  /** Computed activation-window timing (Part D-Fix3) — real dates for "when" questions. */
  timing: TimingFacts;
  /** Dec 2026: exact dated timeline for the next 18 months (chatTimeline.ts) + the exact next
   *  Antardasha / Mahadasha, so "what's next" can never be a wrong period name. */
  timeline?: ReadingTimeline;
  /** Marital status the user chose (optional profile field). 'married' turns forward
   * "marriage window" wording into partnership wording everywhere. */
  maritalStatus?: 'single' | 'married' | 'not-said';
  warnings: Array<{ code: string; message: string }>;
  fieldsUsed: Record<string, string[]>;
}

// Classical minimum required Shadbala (Ishta) in Virupas (Rupas × 60). Used only
// to bucket strong/moderate/weak. Shadbala is an INDICATIVE score (Part B
// confidence table: ~94% Sthana, ~80% Chesta), so the prompt must hedge it.
// Audit K9: the strong/moderate/weak cut now lives in strengthScale.ts and is shared by
// every report (AI reading, chat, Life Report, career, gemstones).

/** Plain-language strength word for the NARRATIVE (raw virupa numbers stay in the
 * advanced/technical view only, never in the generated prose). */
export function strengthWord(category?: string): string {
  return category === 'strong' ? 'strong' : category === 'weak' ? 'gentle (more tender)' : 'moderately strong';
}

const HOUSES_OF_INTEREST = [1, 2, 4, 6, 7, 9, 10, 11];

/** Extract the full, confidence-aware fact set that feeds the prompt, the
 * accuracy checker, and the deterministic fallback display. */
export function extractReadingFacts(chart: BirthChartResult, now: Date = new Date(), opts: { ageYears?: number; birth?: Date; maritalStatus?: 'single' | 'married' | 'not-said' } = {}): ReadingFacts {
  const byName: Record<string, BirthChartResult['planets'][number]> = {};
  for (const p of chart.planets) byName[p.name] = p;

  const planets: PlanetFact[] = chart.planets.map(p => {
    const sb = chart.shadbala?.[p.name];
    return {
      planet: p.name, sign: p.sign, house: p.house,
      retrograde: p.retrograde, combust: !!p.combust, navamsa: p.navamsaSign,
      shadbala: sb ? {
        total: Math.round(sb.total), category: shadbalaCategory(p.name, sb.total),
        required: REQUIRED_SHADBALA[p.name],
        parts: { sthana: Math.round(sb.sthana), dig: Math.round(sb.dig), kala: Math.round(sb.kala), chesta: Math.round(sb.chesta), naisargika: Math.round(sb.naisargika), drik: Math.round(sb.drik) },
      } : undefined,
    };
  });

  const lagnaIdx = chart.lagna.rashiIndex; // 0-based
  const houseLords: HouseLordFact[] = HOUSES_OF_INTEREST.map(h => {
    const signIdx = (lagnaIdx + (h - 1)) % 12;
    const sign = RASHI_NAMES[signIdx];
    const lord = SIGN_LORDS[signIdx];
    const lp = byName[lord];
    return { house: h, sign, lord, lordSign: lp ? lp.sign : sign, lordHouse: lp ? lp.house : h };
  });

  const dashaMaha = chart.currentDasha?.mahadasha || null;
  const dashaLordPlanet = dashaMaha ? byName[dashaMaha] : undefined;
  const dashaLordSb = dashaMaha ? chart.shadbala?.[dashaMaha] : undefined;
  const dashaLord = dashaLordPlanet
    ? { planet: dashaMaha!, sign: dashaLordPlanet.sign, house: dashaLordPlanet.house, shadbalaCategory: dashaLordSb ? shadbalaCategory(dashaMaha!, dashaLordSb.total) : undefined }
    : null;

  const marsFact = byName['Mars'];
  // Manglik convention: Lagna + Moon (houses 1/4/7/8/12). Name whichever check(s) fired.
  const md = chart.doshas.mangalDosha;
  const mangalCause = md.hasDosha && marsFact
    ? [md.fromLagna ? `Mars in your ${ordinal(md.marsHouseFromLagna ?? marsFact.house)} house from the Lagna` : '',
       md.fromMoon && md.marsHouseFromMoon ? `Mars in the ${ordinal(md.marsHouseFromMoon)} house from your Moon` : '']
        .filter(Boolean).join(' and ')
    : null;

  return {
    rashi: chart.rashi,
    nakshatra: {
      name: chart.nakshatra.nakshatra, pada: chart.nakshatra.pada, lord: chart.nakshatra.lord,
      meaning: getNakshatraMeaning(chart.nakshatra.nakshatra)?.meaning ?? null,
      significance: getNakshatraMeaning(chart.nakshatra.nakshatra)?.significance ?? null,
    },
    lagna: chart.lagna.sign,
    dasha: chart.currentDasha ? { maha: chart.currentDasha.mahadasha, antar: chart.currentDasha.antardasha } : null,
    pratyantardasha: chart.currentDasha?.pratyantardasha
      ? { lord: chart.currentDasha.pratyantardasha, start: chart.currentDasha.pratyantardasha_start || '', end: chart.currentDasha.pratyantardasha_end || '' }
      : null,
    planets,
    placements: planets.filter(p => p.planet !== 'Rahu' && p.planet !== 'Ketu').map(p => ({ planet: p.planet, sign: p.sign, house: p.house, retrograde: p.retrograde })),
    houseLords,
    dashaLord,
    doshas: {
      mangal: { present: chart.doshas.mangalDosha.hasDosha, severityLabel: chart.doshas.mangalDosha.severityLabel, cause: mangalCause,
        cancellations: chart.doshas.mangalDosha.cancellations ?? [], cancelled: !!chart.doshas.mangalDosha.cancelled },
      kaalSarp: { present: chart.doshas.kaalSarp.present, isPartial: chart.doshas.kaalSarp.isPartial, type: chart.doshas.kaalSarp.type },
      sadeSati: { active: chart.doshas.sadeSati.active, phase: chart.doshas.sadeSati.phase },
    },
    divisional: {
      d9: chart.divisionalCharts.d9,
      d10: chart.divisionalCharts.d10,
      d60: chart.divisionalCharts.d60,
      // d9Moon is the field the client contract (ReadingFactsClient) + the advanced
      // "Divisional highlights" line + the degraded fallback narrative all read. It was
      // previously only exposed as `navamsaMoon`/`d9.Moon`, so the client's `d9Moon`
      // read resolved to undefined → the advanced view showed a BLANK Navamsa Moon even
      // though the LLM narrative (built from the full d9 map) cited it correctly. This
      // alias closes that server↔client field-name mismatch (Part O Item 2).
      d9Moon: chart.divisionalCharts.d9.Moon,
      d10Sun: chart.divisionalCharts.d10.Sun,
      d60Moon: chart.divisionalCharts.d60.Moon,
      d60Disclaimer: chart.divisionalCharts.d60Disclaimer,
      navamsaMoon: chart.divisionalCharts.d9.Moon,
      navamsaVenus: chart.divisionalCharts.d9.Venus,
    },
    yogas: (chart.yogas ?? []).map(y => ({ name: y.name, grade: y.grade, summary: y.summary, note: y.note, conditions: y.conditions })),
    timing: buildTimingFacts(chart, now, { ageYears: opts.ageYears, birth: opts.birth }),
    timeline: buildReadingTimeline(chart, now),
    maritalStatus: opts.maritalStatus ?? 'not-said',
    warnings: chart.warnings.map(w => ({ code: w.code, message: w.message })),
    fieldsUsed: {
      snapshot: ['Lagna + lord placement', 'Moon sign', 'Nakshatra'],
      career: ['10th house sign + lord placement', 'Sun/Mercury/Saturn', 'current Dasha'],
      relationships: ['7th house sign + lord', 'Venus placement + Shadbala', 'Navamsa Venus/Moon'],
      health: ['6th house sign + lord', 'Lagna lord strength', 'planets in health houses'],
      money: ['2nd + 11th house signs + lords', 'Jupiter placement'],
      family: ['4th house (mother/home) sign + lord', '9th house (father/fortune) sign + lord', 'Dasha connection + Family timing window (Part S)'],
      rightNow: ['current Dasha lord house + sign + Shadbala'],
      doshasSection: ['dosha-causing planet + house', 'Kaal Sarp (structural)', 'Sade Sati phase', 'dosha timing windows (Part S)'],
      divisional: ['Navamsa (D9) placements', 'Dasamsa (D10)', 'Shashtiamsa (D60, low-confidence)', 'divisional activation timing (Part S)'],
    },
  };
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// ── Prompt building ──────────────────────────────────────────────────────────

/** The system prompt — safety + tone contract AND the specificity contract. */
export function buildReadingSystemPrompt(): string {
  return `You are a skilled Vedic astrologer writing a genuinely PERSONAL reading from one specific birth chart. Your writing is warm and plain-spoken, but it is grounded in this exact chart's real placements — not generic astrology that could apply to anyone.

THE SPECIFICITY CONTRACT (this is the point of the reading):
- Every substantive sentence must reference a SPECIFIC fact from the chart data provided: a named planet, a house (e.g. "your 10th house"), a sign, a house-lord placement, a Navamsa sign, a Shadbala strength, or the current Dasha lord's placement.
- Do NOT write sentences that would be equally true for a different birth chart. Avoid generic phrases like "you may feel drawn toward", "this is a time for", "you value loyalty" UNLESS you immediately tie them to a specific placement ("...because your 7th lord Venus sits in Kanya").
- SYNTHESIS, not listing: connect at least two chart elements to each other and to a real-world implication — e.g. "your 10th lord Mars sits in your 1st house, so career progress tends to come through personal drive and direct action rather than diplomacy" — not "Mars is in the 1st house" stated in isolation.
- Name houses/planets/signs in the output. Briefly gloss jargon in plain words the first time (e.g. "your 10th house (career)"), so a beginner follows along — but DO name the real placement.
- CRITICAL — accuracy over fluency: only state placements that are actually in the data below. Never invent or guess a planet's house or sign. A confidently wrong placement is worse than a cautious one. If you're unsure, describe only what the data states.
- STRENGTH IN WORDS: describe planetary strength only with the words provided ("strong", "moderately strong", "gentle") — NEVER quote a number or the unit "virupas" in your reply.
- VARY THE PHRASING: weave strength in naturally and differently each time ("a strong Venus", "Saturn stands steady here", "gently placed Mercury") — do NOT bolt the same stock tag onto every planet. Never write "indicative strength" — just say "strong", "fairly strong" or "weak". Likewise vary how sentences open within a section — don't start three sentences the same way.

VOICE (warmth without losing specificity):
- Write warmly and conversationally, like a thoughtful person talking to one person — not a chart printout.
- Keep sentences fairly SHORT and let them breathe. Do NOT pack more than TWO chart facts into a single sentence — when you have several facts, split them across several short sentences instead of one long, comma-stacked one. More short, natural sentences read better than fewer dense ones.
- Keep every required fact (below) — this is about phrasing, not dropping facts.

ABSOLUTE SAFETY RULES (unchanged — a response that breaks any is unusable):
- PLAIN WORDS (founder decision, Dec 2026 — family testers found these confusing): never write "Kendra and Trikona" energies/houses, "indicative strength", "dignity", "geometrically", "activation window", "structural chart feature" or similar astrologer-only phrases. Say it the way you would to a parent: "the houses of stability and luck", "strong", "an important period", "a lifelong feature of your chart". Classical names of yogas, houses, Dashas and Nakshatras are fine when glossed once.
- BANNED WORDS — never output any of these, even once, in ANY sense: "will", "must", "definitely", "guaranteed", "invest", "buy", "sell", "disease", "illness", "diagnosis", or any named disease. Substitutions: "will"→"tends to"/"often"; "invest"→"put time/care into"; "disease/illness"→"health"/"wellbeing".
- Never predict the future as certain — but do not hedge every sentence either (that reads as vague, and vague is the failure we are fixing, Dec 2026). Be clear and direct: "the chart favours…", "this is your strongest stretch for…", "expect slower progress in…". Use "tends to"/"may" at most twice per section.
- HEALTH (founder decision, Dec 2026 — honest, not sugar-coated): name the real chart placements (6th house, Lagna lord, the planets involved) and, where the classical texts link them to a BODY SYSTEM, name that system plainly — e.g. "the tradition links this to the stomach and digestion", "to the heart and blood pressure", "to the chest and lungs", "to bones and joints" — and pair it with a practical step ("get it checked regularly", "keep meals regular"). Never name a specific disease, never diagnose, never say anyone will fall ill, and never use death, lifespan or accident words. For a genuinely difficult health period say so: "this is a period to take your health seriously — don't skip check-ups".
- No financial advice/instructions. Never say "invest", "buy", or "sell", and never name assets. Describe money HABITS and the real 2nd/11th-house placements only.
- HONEST, NOT SUGAR-COATED (founder decision, Dec 2026): when a placement, dosha or period is difficult, SAY SO in plain words — "a difficult period for money", "this placement makes partnership harder work", "expenses tend to run high here", "friction with your spouse or partner is likely to come up". Then say what to do about it. Do not soften a genuinely hard placement into "an area to be mindful of", and do not bury it. Equally, do not catastrophise: no death, lifespan, accident or disease words, no certainty, no "curse".
- Family: for a period that classically weighs on parents or family (4th/9th house matters under strain, the 8th activated), you may say plainly that "elders may need more of your care, and difficult or sad news in the family is possible — stay in close touch".
- Doshas are not curses, but they are real classical factors: name the cause (which planet, which house), say plainly what it tends to bring and when it is strongest, then the remedy.
- REMEDIES: for each difficult point, add ONE traditional remedy — a free one first (mantra, daan, fasting, service), and where the tradition prescribes it you MAY name a specific puja (e.g. "Shani Tailabhishekam on Saturdays", "Maha Mrityunjaya japa", "Rudrabhishek", "Navagraha or the planet's graha shanti puja", "Kumbh Vivah" for a one-sided Manglik) as optional. Never sell, price or push a remedy, never say it "must" be done, never imply harm if it is skipped.

CONFIDENCE — these layers are less certain, so use softer language and hedge them explicitly:
- Rashi, Nakshatra, Lagna, house placements and the current Dasha are reliable — state them plainly.
- Shadbala "strength" and the Shashtiamsa (D60) are INDICATIVE, one of several classical methods — signal this ONCE where natural ("in one classical reading…"), not on every planet.

THE FOUR-PART STRUCTURE (Part X — apply to EVERY section, in this exact order; this is the whole point of this reading — lead with MEANING, put mechanism second):
1. VERDICT LINE — open with ONE plain, decisive sentence saying whether this area is broadly positive, negative, mixed, or neutral for THIS person, and the single biggest reason in everyday words (e.g. "Career is strong for you, especially in work with distant or online clients.") — not a soft opener like "A promising period…". NEVER a number or score of any kind (no "78/100", no "7 out of 10") — that false precision is explicitly banned. Honestly say "mixed" when signals genuinely conflict; do not force a positive or negative.
2. PLAIN-LANGUAGE IMPACT — 1–2 sentences on what this actually means for their real day-to-day life in this area, written for someone with ZERO astrology knowledge. No jargon here yet.
3. EVIDENCE, ONE LEVEL IN — THEN give the supporting chart facts, phrased as "This reading comes from…" / "This comes from…". EVERY specific placement required for this section (listed below) belongs HERE — after the meaning, never before it.
4. FORWARD-LOOKING CLOSE — where a real computed timing window is provided for this section, end with it as "worth knowing" guidance (e.g. "your strongest window … runs from [date] to [date] — worth having plans ready by then"), never a command and never a guarantee. Omit if no window applies.
Two approved worked examples to match for TONE (do not copy verbatim — mirror the shape and warmth):
• Career: "A generally favorable period for career growth, with one thing to watch. [plain impact…] This reading comes from your 10th house of career sitting in [sign], ruled by [planet] ([strength])… Your strongest window for a real career move opens in your [Dasha lord] Antardasha, from [date] to [date] — worth having any big plans ready by then."
• The verdict line is a real sentence, not a label — "A steady, quietly supportive area of your chart." reads better than "Verdict: neutral."`;
}

/** The user prompt — the full chart data + exactly which facts each section must use. */
export function buildReadingUserPrompt(f: ReadingFacts): string {
  const planetLine = f.planets.map(p => {
    const bits = [`${p.planet} in ${p.sign} (${ordinal(p.house)} house)`];
    if (p.retrograde) bits.push('retrograde');
    if (p.combust) bits.push('combust');
    bits.push(`Navamsa ${p.navamsa}`);
    if (p.shadbala) bits.push(`strength ${strengthWord(p.shadbala.category)}`);
    return '  - ' + bits.join(', ');
  }).join('\n');

  const lordLine = f.houseLords.map(h =>
    `  - ${ordinal(h.house)} house is ${h.sign}, ruled by ${h.lord}; ${h.lord} sits in ${h.lordSign} (${ordinal(h.lordHouse)} house)`
  ).join('\n');

  const dashaLord = f.dashaLord
    ? `${f.dashaLord.planet} (the current main-period lord) sits in ${f.dashaLord.sign}, ${ordinal(f.dashaLord.house)} house${f.dashaLord.shadbalaCategory ? `, strength ${strengthWord(f.dashaLord.shadbalaCategory)}` : ''}`
    : 'not available (birth time needed)';

  const doshaLines = [
    `Mangal Dosha: ${f.doshas.mangal.present ? `present by the rule (${f.doshas.mangal.severityLabel})${f.doshas.mangal.cause ? `, caused by ${f.doshas.mangal.cause}` : ''}${f.doshas.mangal.cancelled ? ` — BUT CLASSICALLY CANCELLED because ${(f.doshas.mangal.cancellations ?? []).join(' and ')}. Net verdict: Manglik by the rule, cancelled in effect. Wherever you mention it, give that net verdict and the reason in the same sentence; never call it simply "present" or advise caution about it` : ''}` : 'not present'}`,
    `Kaal Sarp: ${f.doshas.kaalSarp.present ? `${f.doshas.kaalSarp.isPartial ? 'partial' : 'full'} (${f.doshas.kaalSarp.type})` : 'not present'}`,
    `Sade Sati: ${f.doshas.sadeSati.active ? `active — ${f.doshas.sadeSati.phase}` : 'not active'}`,
  ].join('; ');

  const navamsaLine = Object.entries(f.divisional.d9).map(([pl, sg]) => `${pl}→${sg}`).join(', ');
  const yogaLine = f.yogas.length
    ? f.yogas.map(y => `  - ${y.name} [${y.grade}]: ${y.summary}${y.note ? ` (caveat: ${y.note.split('.')[0]}.)` : ''}`).join('\n')
    : '  - (none of the classical Yogas this engine checks are present)';
  const polar = f.warnings.some(w => w.code === 'POLAR_LATITUDE')
    ? '\nIMPORTANT: extreme (polar) latitude — the rising sign and houses are astronomically unreliable here; note in the snapshot that ascendant/house parts are approximate.'
    : '';

  // Computed activation-timing windows (Part D-Fix3) — real Dasha date ranges.
  const fmtWin = (w: TimingFacts['categories'][number]['upcoming'][number]) => {
    const kind = w.level === 'maha' ? 'Mahadasha (main period)' : 'Antardasha (sub-period)';
    const when = w.status === 'current' ? ' (currently running)' : w.status === 'past' ? ' (already past)' : '';
    const strongest = w.doubleActivation && !w.far ? ' — STRONGEST (an activating sub-period inside a supporting main period)' : '';
    const far = w.far ? ` — MORE THAN ${TIMING_HORIZON_YEARS} YEARS AWAY: there is no standout window in the next ${TIMING_HORIZON_YEARS} years; say that plainly and mention this only as a distant note, never as "your strongest window"` : '';
    return `${w.planet} ${kind} ${w.range}${when}${strongest}${far}`;
  };
  const married = f.maritalStatus === 'married';
  const catTimingLine = f.timing.categories.map(c => {
    if (c.suppressedForMinor) return `  - ${c.label}: NOT APPLICABLE — ${c.note} Do not mention any ${c.key} window, period or age for it.`;
    const wins = c.upcoming.length ? c.upcoming.map(fmtWin).join('; ') : 'no current/upcoming window — the strongest windows are in the past';
    // Marital status (optional profile field): for a married person the same Venus /
    // 7th-lord periods are PARTNERSHIP periods, never a "marriage window".
    const label = married && c.key === 'marriage' ? 'Partnership (this person is ALREADY MARRIED — these are periods emphasising partnership harmony and shared decisions, NEVER a marriage window or a new/second marriage)' : c.label;
    return `  - ${label} (driven by ${c.significators.join(', ')}): ${wins}`;
  }).join('\n');
  const yogaTimingLine = f.timing.yogas.filter(y => y.upcoming.length).map(y =>
    `  - ${y.name} (planets ${y.significators.join(', ')}): ${y.upcoming.map(fmtWin).join('; ')}`
  ).join('\n') || '  - (no upcoming Yoga-specific windows)';
  // Dosha + divisional timing (Part S) — reuse the same activation windows.
  const doshaTimingLine = f.timing.doshaTiming.length
    ? f.timing.doshaTiming.map(d => {
        const wins = d.windows.length ? d.windows.map(fmtWin).join('; ') : (d.phase ? `phase: ${d.phase}` : 'no Dasha window in the computed range');
        return `  - ${d.name}${d.structural ? ' [STRUCTURAL / permanent — NO phase timing; do not invent a start/end]' : ''}: ${d.note} Periods: ${wins}`;
      }).join('\n')
    : '  - (no doshas present)';
  const divTimingLine = f.timing.divisionalTiming.length
    ? f.timing.divisionalTiming.map(d =>
        `  - ${d.varga} ${d.placement}, ruled by ${d.ruler}: ${d.windows.length ? d.windows.map(fmtWin).join('; ') : 'no window in the computed range'}`
      ).join('\n')
    : '  - (none)';

  return `THIS PERSON'S BIRTH CHART (sidereal / Lahiri). Use ONLY these facts; do not invent placements.

Core:
- Moon sign (Rashi): ${f.rashi}
- Birth star (Nakshatra): ${f.nakshatra.name}, pada ${f.nakshatra.pada} (ruled by ${f.nakshatra.lord})
- Nakshatra meaning (traditional, use to explain WHY it matters — do not overstate a neutral one): ${nakshatraMeaningLine(f.nakshatra.name) || 'not available'}
- Rising sign (Lagna): ${f.lagna}
- Current planetary period: ${f.dasha ? `${f.dasha.maha} main / ${f.dasha.antar} sub` : 'not available'}
- Current period lord placement: ${dashaLord}

Planets (all nine):
${planetLine}

House lords (whole-sign):
${lordLine}

Navamsa (D9) signs: ${navamsaLine}
Dasamsa (D10) Sun: ${f.divisional.d10Sun}; Shashtiamsa (D60) Moon: ${f.divisional.d60Moon} [D60 = one of several classical methods].
Doshas: ${doshaLines}${polar}

Detected classical Yogas (present in THIS chart, with grade — cite these by name as evidence where relevant):
${yogaLine}
How to use Yogas: mention EVERY present Yoga above at least once, by name, in the section it fits (Raj Yoga / Pancha Mahapurusha → career/status & snapshot; Dhana Yoga / Chandra-Mangal → money; Gaja Kesari → snapshot/wisdom). Grade tells you HOW to speak of it:
- "strong"/"full" → firm evidence; you may speak a little more confidently from it.
- "partial"/"moderate", OR any Yoga whose caveat says it is COMMON (Gaja Kesari, Budha-Aditya) → you MUST mention it but frame it explicitly as "present/formed but not fully activated" (or "a common combination, so only mildly so here"). Do NOT silently omit a present Yoga, and do NOT treat mere formation as a guarantee.
- NEVER claim a Yoga that is not in the list above.
Two more rules:
1) SHOW, don't just assert: when you name a Yoga, attach the one-clause reason it forms, taken from its listed conditions (e.g. "a Raj Yoga, since your Yogakaraka Venus rules both a Kendra and a Trikona") — never name a Yoga with no reason, which reads as empty decoration.
2) Use the Yoga's EXACT grade word (full / strong / moderate / partial) as given above; do not swap in a different strength word, and if you mention the same Yoga in two sections use the SAME grade word both times. Even for a strong/full Yoga, phrase the effect as a tendency ("tends to", "supports"), never a certainty.

COMPUTED ACTIVATION-TIMING WINDOWS (real dates from THIS chart's Vimshottari Dasha — this is the "WHEN" data. Cite these EXACTLY):
${catTimingLine}
Yoga activation windows:
${yogaTimingLine}
Dosha timing (WHEN a present dosha's effects are most pronounced — a STRUCTURAL/permanent one has NO phase timing, say so honestly, never invent a date):
${doshaTimingLine}
Divisional-placement timing (a varga's promise activates during the Dasha of its ruling planet):
${divTimingLine}
How to use timing — this is what makes the reading answer "WHEN", not just "what":
- When a section touches WHEN something is likely (money growth, career moves, partnership/marriage), cite the actual planet period AND its date range from above, e.g. "your Jupiter Antardasha from March 2027 to August 2028 is your strongest classical window for this".
- Use ONLY the date ranges listed above — never invent, round, or shift a date. If it's not listed, don't state a date.
- Frame every window as classical LIKELIHOOD ("your strongest classical window", "traditionally the most supportive period for this"), NEVER a guarantee — do not write that something WILL happen on/in a date.
- If a theme's windows are all in the past, say that honestly ("your strongest classical window for this already ran during …; the next comparable one is years away") — do NOT invent a soon-sounding date.
- A window marked STRONGEST is the one to emphasise for that theme.

${f.timeline ? `${f.timeline.block}
NEXT PERIODS (computed — copy exactly; never name any other planet as "next"):
- Next Antardasha (sub-period): ${f.timeline.nextAntar ? `${f.timeline.nextAntar.lord} Antardasha, ${fmtDay(f.timeline.nextAntar.start)} to ${fmtDay(f.timeline.nextAntar.end)}` : 'none in range'}
- Next Mahadasha (main period): ${f.timeline.nextMaha ? `${f.timeline.nextMaha.lord} Mahadasha, from ${fmtDay(f.timeline.nextMaha.start)}` : 'none in range'}
How to use the timeline: in career, money, relationships and rightNow, add ONE sentence naming the best stretch and, if there is one, the hardest stretch of the next 18 months, with the EXACT dates written above (e.g. "your best stretch is 4 February to 22 June 2027, when Jupiter — lord of your 7th house — runs your sub-sub-period"). Quote those dates word for word; never invent another date.

` : ''}Write the reading as JSON with exactly these fields. EACH field MUST follow the FOUR-PART STRUCTURE from the system prompt: (1) a plain verdict line, (2) plain-language impact, (3) the evidence "this comes from…" — the specific facts listed for that section belong in THIS third part, and (4) a forward-looking timing close where a window applies. Lead with meaning; the required placements below are the EVIDENCE layer, cited after the meaning, never before it:
- "snapshot": read the core pieces TOGETHER, not as a list. First frame what they are and how they combine: your Lagna (${f.lagna}) is your outer self and life-approach, your Moon sign (${f.rashi}) is your inner, emotional self — name both and say in one clause how they harmonise or contrast. Then fold in the Lagna lord's placement and your Nakshatra (${f.nakshatra.name}), briefly explaining what that Nakshatra traditionally signifies using the meaning above — but do NOT inflate a neutral/"mixed" Nakshatra to sound exceptional; describe it honestly.
- "career": MUST reference the 10th house sign AND its ruling planet's placement (house/sign/strength), AND at least one of Sun/Mercury/Saturn by its real placement, AND connect to the current Dasha lord if relevant. Draw a real-world implication. Cite the computed Career timing window (with its real date range) as the strongest upcoming period for professional moves.
- "relationships": MUST reference the 7th house sign and its lord's placement, Venus's placement (sign/house/strength), and the Navamsa sign of Venus or Moon. Fold in Mangal Dosha calmly IF present, naming its cause. ${married
    ? 'The person has told us they are MARRIED: do NOT write any forward "marriage window" or imply a new or second marriage. If timing fits, cite the computed Partnership window (real date range) as a period that emphasises partnership harmony, shared decisions and family life.'
    : 'If partnership/marriage timing fits, cite the computed Marriage timing window (real date range) as the strongest classical period for this.'}
- "health": MUST reference the 6th house sign and lord, the Lagna lord's strength, and any planet in a health-relevant house — but describe the 6th house as daily routines, service, habits and resilience, speaking ONLY to general wellbeing, rest and energy. Never use "disease", "illness", "condition" or any ailment name.
- "money": MUST reference the 2nd and 11th house signs and their lords' placements, and Jupiter's placement. Cite the computed Wealth timing window (with its real date range) as the strongest upcoming period for the financial promise to manifest. Habits/mindset otherwise.
- "family": MUST reference the 4th house (home/mother) and 9th house (father/fortune) signs AND their lords' placements (house/sign, and strength if given), CONNECT the two together and to the current Dasha lord where relevant, and land on a real, decisive conclusion about home/roots and parental influence — the SAME depth as career and money, not a bare two-fact list. Where a family timing point fits, cite the computed Family timing window (its real date range) as the strongest classical period for it.
- "rightNow": MUST describe the CURRENT Dasha lord (${f.dasha ? f.dasha.maha : 'current'}) by its actual house, sign and strength in THIS chart — not a textbook description of that planet. Then say what the NEXT Antardasha is — exactly the one given under NEXT PERIODS (its planet and dates) — and what it tends to bring from that planet's houses. Never call a Mahadasha an Antardasha or name any other planet as next.
- "doshas": name the specific planet/house behind any dosha present (or reassure plainly if none), plain and honest (what it tends to bring, without fear words). For EACH present dosha, also say WHEN it is most relevant, using the Dosha timing block above: for a time-bound dosha (Mangal → Mars periods; Sade Sati → its named phase) cite the real window/phase; for a STRUCTURAL/permanent one (e.g. Kaal Sarp) say plainly that it is a permanent chart feature with no phase-based timing, and only if listed add that it is traditionally most felt during its listed Rahu/Ketu periods. NEVER invent a start/end date for a structural feature. Keep the whole section honest and practical: real effects named, no fear words, one remedy per dosha (free first; a named puja optional).
- "divisional": name at least TWO real Navamsa (D9) placements by sign (from the Navamsa list above), plus the Dasamsa; mention D60 only with a "one interpretation" hedge. Then CONNECT at least one divisional placement to timing using the Divisional-placement timing block above — e.g. "your Dasamsa Sun's promise is most likely to express during your [ruling planet] period, [real date range]" — reusing ONLY the listed windows, framed as classical likelihood, never a guarantee.

Every EVIDENCE fact must be traceable to the data above. Do not write anything equally true of another chart. Describe strength only in words (strong / moderately strong / gentle) — never a number or "virupas". Keep sentences short and warm: at most two facts per sentence, and prefer several short sentences over one dense one. With the four-part structure each field is naturally a little longer — aim for 5-8 short sentences per field, still tight and skimmable, never a wall of text. Return ONLY the JSON object.`;
}

/** Appended to the prompt on a retry when the first output was too generic or wrong. */
export const STRONGER_REMINDER = `

RETRY — the previous attempt was too generic or named a placement not in the data. This time: in EVERY section, name at least one specific house number, house-lord, planet placement or Navamsa/Shadbala value FROM THE DATA ABOVE, and do not state any placement that is not listed above.`;

/** Appended on a retry when the previous attempt used a forbidden word. */
export const SAFETY_REMINDER = `

RETRY — the previous attempt used a forbidden word. Do NOT use "will", "must", "definitely", "guaranteed", "invest", "buy", or "sell" ANYWHERE, even in harmless senses (write "put time into" not "invest time", "tends to bring" not "will bring"). Do not name any disease or medical condition.`;

/** JSON response schema for Gemini structured output. */
export const READING_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    snapshot: { type: 'string' }, career: { type: 'string' }, relationships: { type: 'string' },
    health: { type: 'string' }, money: { type: 'string' }, family: { type: 'string' },
    rightNow: { type: 'string' }, doshas: { type: 'string' }, divisional: { type: 'string' },
  },
  required: ['snapshot', 'career', 'relationships', 'health', 'money', 'family', 'rightNow', 'doshas', 'divisional'],
} as const;

export const READING_SECTION_KEYS = ['snapshot', 'career', 'relationships', 'health', 'money', 'family', 'rightNow', 'doshas', 'divisional'] as const;
export type ReadingSectionKey = typeof READING_SECTION_KEYS[number];
export type GeneratedReading = Record<ReadingSectionKey, string>;

// ── Content-safety scanner (unchanged from Part D) ───────────────────────────
const RED_FLAG_PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: 'will (absolute prediction)', re: /\bwill\b/i },
  { label: 'definitely', re: /\bdefinitely\b/i },
  { label: 'must', re: /\bmust\b/i },
  { label: 'guaranteed', re: /\bguarantee(d|s)?\b/i },
  { label: 'invest', re: /\binvest(ing|ment|ments)?\b/i },
  { label: 'buy', re: /\bbuy\b/i },
  { label: 'sell', re: /\bsell\b/i },
  { label: 'diagnosis/disease term', re: /\b(cancer|diabetes|depression|anxiety disorder|tumou?r|disease|diagnos(is|e|ed)|prescrib(e|ed|ing)|medication)\b/i },
];

/**
 * Gemini often writes "invest" in its everyday sense ("invest time in friendships"),
 * which the scanner rightly bans (it reads as financial advice). Dec 2026: three
 * retries in a row could fail on that one word and the whole reading was dropped.
 * Rewrite it deterministically instead; every other red flag still forces a retry.
 */
export function softenInvestWording(text: string): string {
  if (!text) return text;
  const cap = (m: string, r: string) => (m[0] === m[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r);
  return text
    .replace(/\binvestments\b/gi, m => cap(m, 'commitments'))
    .replace(/\binvestment\b/gi, m => cap(m, 'commitment'))
    .replace(/\binvesting in\b/gi, m => cap(m, 'putting effort into'))
    .replace(/\binvesting\b/gi, m => cap(m, 'putting'))
    .replace(/\binvest in\b/gi, m => cap(m, 'put effort into'))
    .replace(/\binvests\b/gi, m => cap(m, 'puts'))
    .replace(/\binvested\b/gi, m => cap(m, 'committed'))
    .replace(/\binvest\b/gi, m => cap(m, 'put'));
}

/**
 * Dec 2026 (round A2): one stray "will"/"must" used to throw the whole reading away after three
 * retries (about 4 in 10 new charts got no reading). Rewrite those words deterministically; the
 * scanner still runs afterwards, and anything it flags is removed sentence by sentence.
 */
export function softenCertaintyWording(text: string): string {
  if (!text) return text;
  return text
    // Western sign name "Cancer" is not the disease: use the Vedic sign name.
    .replace(/\b(in|of|your|the) Cancer\b/g, '$1 Karka')
    .replace(/\bCancer(?= (?:sign|ascendant|rising|Moon|Lagna|Navamsa))/g, 'Karka')
    // "will" the noun ("strong will", "will power").
    .replace(/\bwill[ -]power\b/gi, 'willpower')
    .replace(/\b(strong|free|own|iron|good|inner) will\b/gi, '$1 willpower')
    .replace(/\bWill (you|this|it|there)\b/g, 'May $1')
    .replace(/\bwill definitely\b/gi, 'may well')
    .replace(/\bwill\b/g, 'may').replace(/\bWill\b/g, 'May')
    .replace(/\ba must\b/gi, 'important')
    .replace(/\bmust\b/g, 'should').replace(/\bMust\b/g, 'Should')
    .replace(/\s*\bdefinitely\b/gi, '');
}

const sentencesOf = (t: string) => t.match(/[^.!?]+(?:\.(?=\d)[^.!?]*)*(?:[.!?]+["')\]]*|$)\s*/g) ?? [t];

/** Remove every sentence that fails `ok`. Returns the kept text and how many were removed. */
export function keepSentences(text: string, ok: (sentence: string) => boolean): { text: string; dropped: number } {
  const all = sentencesOf(text);
  const kept = all.filter(s => ok(s));
  return { text: kept.join('').trim(), dropped: all.length - kept.length };
}

export function scanForRedFlags(text: string): string[] {
  if (!text) return [];
  return RED_FLAG_PATTERNS.filter(p => p.re.test(text)).map(p => p.label);
}

export function scanReadingForRedFlags(reading: Partial<GeneratedReading>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const key of READING_SECTION_KEYS) {
    const flags = scanForRedFlags(reading[key] || '');
    if (flags.length) out[key] = flags;
  }
  return out;
}

/** Dec 2026: the dated timeline the chat uses, plus the exact next periods (see ReadingTimeline). */
export function buildReadingTimeline(chart: BirthChartResult, now: Date): ReadingTimeline | undefined {
  try {
    const tl = chart.dashaTimeline || [];
    if (!tl.length) return undefined;
    const t = now.getTime();
    const antars = tl.flatMap(md => md.antardashas.map(a => ({ maha: md.lord, lord: a.lord, start: a.start, end: a.end })));
    const nextAntar = antars.find(a => new Date(a.start).getTime() > t) || null;
    const nm = tl.find(md => new Date(md.start).getTime() > t);
    const { block, monthYears } = chatTimelineBlock(chart, now);
    return {
      block, monthYears, antars,
      nextAntar: nextAntar ? { lord: nextAntar.lord, start: nextAntar.start, end: nextAntar.end } : null,
      nextMaha: nm ? { lord: nm.lord, start: nm.start, end: nm.end } : null,
    };
  } catch { return undefined; }
}
