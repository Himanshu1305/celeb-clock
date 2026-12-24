/**
 * Batch 8 — the evidence behind /accuracy ("How we check our accuracy").
 *
 * EVERY number here comes from a real, repeatable test — nothing is estimated. The
 * page (src/pages/AccuracyPage.tsx) renders only what is in this file, and
 * src/lib/accuracy/__tests__/accuracyEvidence.test.ts re-checks the numbers against
 * the reference fixtures on every test run, so the page cannot quietly go stale.
 *
 * Sources (all opened / run while writing this, 26 Oct 2026):
 *  - KUNDALI: /api/kundali on the 20 golden births + 2 extra couple births in
 *    src/lib/vedic/__tests__/golden/goldenCharts.json, compared with the fixture's Swiss
 *    Ephemeris values (pyswisseph 2.10.03). Run: scratchpad b8acc/bc.mts + cmp_charts.py
 *    (copies of strategy2/compute/*, pointed at this branch). Result: Lagna + 9 grahas,
 *    220/220 within 1 arc-minute (largest 32″, P7 Rahu); signs 220/220; nakshatra + pada
 *    22/22; current Mahadasha + Antardasha 22/22; Antardasha start within 7.9 h.
 *  - MATCHING / MANGLIK: goldenCharts.json couples (7, astrosageTotal) and charts with
 *    manglik.astrosageLevel (10) — entered by hand on astrosage.com, 17 Oct 2026
 *    (round2.txt "Matching and Manglik vs AstroSage"); same run: 7/7 totals, 10/10 levels.
 *  - PANCHANG: src/lib/vedic/__tests__/panchangDrik.test.ts (Drik day pages opened
 *    25 Oct 2026). Counted with scratchpad b8acc/pdcount.ts: 19 city-days, 32/32 names,
 *    340 clock times within 1 min, 28 Tithi/Nakshatra end times within 2 min.
 *  - INGRESS: src/lib/vedic/__tests__/ayanamsaDrik.test.ts DRIK_EVENTS (Drik pages
 *    fetched 23 Oct 2026): 19 moments; Sun/Rahu ±3 min, Jupiter ±8, Saturn ±10.
 *  - FESTIVALS: src/lib/vedic/__tests__/festivals.test.ts (Drik New Delhi Hindu
 *    calendar pages fetched 23 Oct 2026): 33 named festivals in each of 2026 and 2027;
 *    Ekadashi 24 + 25; Purnima 13 + 12; Sankranti 12 + 12. Eclipses 2026–2030: 24, NASA
 *    eclipse tables fetched 23 Oct 2026.
 *  - VARGAS: src/lib/vedic/__tests__/shodashvarga.test.ts + golden/shodashvargaSwiss.json
 *    (Swiss Ephemeris + independent BPHS ch. 6 implementation): 5 charts × 16 vargas ×
 *    10 points = 800, of which 28 lie within 36″ of a boundary and are not compared → 772.
 *  - DATE-ONLY MOON SIGN: every celebrity with a full birth date in
 *    src/data/celebrities.json (3,044 after the Batch 7 dedupe) — engine range
 *    (moonSignsForDate) vs Swiss Ephemeris (pyswisseph, SIDM_LAHIRI) at the start and end
 *    of the birth day. Run: scratchpad b8acc/celeb_dump.mts + celeb_cmp_signs.py
 *    (copies of b6moon/*): 3,044/3,044 same sign(s). Only four dates differ by more than
 *    60″, all before 1210 CE (largest 525″, Aryabhata 476 CE). Nakshatra lists differed
 *    on 7 boundary days, so the page claims Moon SIGNS only. Re-run 29 Oct 2026 (scratchpad
 *    b9b/celeb_dump.mts + cmp.py) after the SPB duplicate merge: 3,043/3,043 same sign(s),
 *    largest difference still 524.8″ (Aryabhata).
 *  - SADE SATI: goldenCharts.json sadeSatiAtRef (Saturn ingresses from Swiss Ephemeris),
 *    status at 24 Oct 2026: 22/22 in the same run.
 *  - WEEKLY CHECK: .github/workflows/weekly-drift.yml (Mondays ~03:00 IST; 20 births +
 *    7 couples on the code and on the live bornclock.com API).
 *
 * B14 re-run (17 Nov 2026): natal charts moved to TRUE Lahiri (AstroSage's convention;
 * vedicEngine.getNatalAyanamsa). goldenCharts.json regenerated with Swiss true Lahiri
 * (scripts/golden/generate_golden.py). KUNDALI: 220/220 within 1 arc-minute, largest
 * 30″ (G11 Rahu, mean node); nakshatra + pada 22/22; Mahadasha + Antardasha 22/22;
 * Antardasha start within 8.3 h (→ "within 9 hours"). MATCHING 7/7, MANGLIK 10/10,
 * SADE SATI 22/22 unchanged. DATE-ONLY MOON: 3,043/3,043 same sign(s) vs Swiss true
 * Lahiri; the same four pre-1210 dates exceed 60″, largest now 566.4″ (Aryabhata).
 * Panchang / ingress / festival rows are unchanged (they keep the Drik convention).
 *
 * B19 (23 Nov 2026): PORUTHAM / PAPASAMYAM — 12 couples (both born Ujjain) submitted through
 * ProKerala's own Tamil and Kerala porutham forms (fetched in the browser, 23 Nov 2026),
 * stored in vedic/__tests__/golden/prokeralaPorutham.json and re-checked by
 * prokeralaPorutham.test.ts: Tamil poruthams 106/120 same (Dina 7, Rasi Adhipathi 6, Rasi 1
 * differ); Papasamyam positions 288/288 and verdict 12/12. Against ProKerala's KERALA porutham
 * rules the agreement was 96/120 — the Malayalam page discloses that Kerala rules differ.
 */

export const TESTED_MONTH = 'November 2026';
export const PAGE_UPDATED_ISO = '2026-12-24';
export const PAGE_UPDATED = '24 December 2026';

export interface EvidenceRow {
  id: string;
  what: string;
  reference: string;
  howMany: string;
  result: string;
  date: string;
}

/** Raw counts — asserted against the fixtures by accuracyEvidence.test.ts. */
export const COUNTS = {
  kundaliBirths: 22,
  goldenBirths: 20,
  kundaliPositions: 220, // 22 births × (Lagna + Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu)
  kundaliMaxArcsec: 30, // B14 re-run 17 Nov 2026 (G11 Rahu)
  dashaMaxHours: 9, // B14 re-run 17 Nov 2026: worst 8.26 h
  couples: 7,
  // Dec 2026: 31 more couples (30 random + the /best-kundli-matching-site test couple), every one of
  // the 8 kootas compared — fixture src/lib/vedic/__tests__/fixtures/astrosageCouplesDec2026.json.
  couplesDec: 31,
  yoniCombos: 196,
  manglikCharts: 10,
  panchangCityDays: 19,
  panchangCities: 5,
  panchangNames: 32,
  panchangTimes: 340,
  panchangEndTimes: 28,
  ingressEvents: 19,
  festivals2026: 33,
  festivals2027: 33,
  ekadashi2026: 24,
  ekadashi2027: 25,
  eclipses: 24,
  vargaCharts: 5,
  vargas: 16,
  vargaPlacements: 772,
  vargaSkipped: 28,
  celebrities: 3043, // Batch 9b: 3,044 → 3,043 after the S. P. Balasubrahmanyam duplicate merged; re-run 29 Oct 2026, 3,043/3,043 same sign(s)
  // Batch 9b: the "very old dates" caveat on /accuracy, moved here from the page text.
  // Re-checked by accuracyEvidence.test.ts against __tests__/ancientMoonSwiss.json
  // (pyswisseph 2.10.03, SIDM_LAHIRI, regenerated 29 Oct 2026): the only celebrity dates
  // whose date-only Moon range differs from the Swiss Ephemeris by more than 60″.
  kaalSarpCharts: 2,
  ancientMoonDates: 4,
  ancientMoonBeforeYear: 1210,
  // B19 (23 Nov 2026): 12 couples through ProKerala's Tamil + Kerala porutham calculators —
  // golden/prokeralaPorutham.json, checked by vedic/__tests__/prokeralaPorutham.test.ts.
  poruthamCouples: 12,
  poruthamChecks: 120,
  poruthamAgree: 106,
  poruthamDiffs: { Dina: 7, Rasi: 1, Rasiyathipathi: 6 } as Record<string, number>,
  papaPositions: 288,
  // B20 — Kerala porutham vs ProKerala's Kerala calculator (poruthamKerala.test.ts).
  keralaChecks: 120,
  keralaAgree: 120,
  keralaSweepPairs: 223,
  keralaSweepChecks: 2230,
  keralaSweepAgree: 2230,
  // B21 — Raman / KP / tropical positions vs Swiss (ayanamsaChoice.test.ts): 22 births × 3 × (8 + Lagna, Tromsø Lagna skipped).
  ayanamsaChecks: 591,
  ayanamsaMaxArcsec: 19, // worst 18.1″ (27 Nov 2026)
  // B21 — Prastarashtakavarga vs PyJHora (prastara.test.ts): 10 charts × 7 × 8 × 12.
  prastaraCells: 6720,
  // B21 — Avkahada Chakra vs FuturePoint (avakahada.test.ts).
  avakahadaCharts: 80,
  avakahadaChecks: 1120,
  avakahadaSame: 1115, // the 5 others: Vashya for a Moon in the 2nd half of Sagittarius or 1st half of Capricorn (we split those signs, as in Guna Milan; FuturePoint uses the whole sign)
  avakahadaVashyaSplit: 5,
  // Deep Vimshottari (levels 3–5) vs PyJHora (dashaDeepJHora.test.ts).
  dashaDeepPeriods: 792,        // 22 births × 4 levels × 9 sub-periods, each within 1 s of PyJHora
  dashaDeepSookshmaSame: 21,    // current Sookshma lord at the reference date, of 22
  dashaDeepPranaSame: 15,       // current Prana lord, of 22 (Prana lasts hours to days)
  dashaDeepChainSame: 15,       // all five levels the same
  dashaDeepMaxHours: 14,        // worst start gap 13.8 h (G16, born 1943), inherited from the Mahadasha
  // B20 — Panchang 2027 (New Delhi) vs Swiss Ephemeris (panchangSwiss.test.ts).
  panchangSwissTimes: 2190,
  panchangSwissWithin1: 2190,
  panchangSwissWithin2: 2190,
  panchangSwissMaxMin: 1,
  // B20 — Varshphal vs Swiss Ephemeris (varshphal.test.ts + fixtures/varshphalSwiss.json).
  varshphalCharts: 24,
  varshphalRows: 48,
  varshphalMaxSeconds: 1, // worst 0.98 s (27 Nov 2026)
  ancientMoonMaxArcsec: 566, // Aryabhata, 476 CE (566.4″ ≈ 9.4 arc-minutes; B14 re-run vs Swiss true Lahiri)
} as const;

/** "about N arc-minutes" for the very-old-dates caveat, derived from COUNTS. */
export const ANCIENT_MOON_MAX_ARCMIN = Math.round(COUNTS.ancientMoonMaxArcsec / 60);

export const EVIDENCE: EvidenceRow[] = [
  {
    id: 'kundali',
    what: 'Kundali: Lagna and all 9 planet positions',
    reference: 'Swiss Ephemeris (astronomical library)',
    howMany: `${COUNTS.kundaliBirths} test births, ${COUNTS.kundaliPositions} positions`,
    result: `All ${COUNTS.kundaliPositions} within 1 arc-minute (largest gap ${COUNTS.kundaliMaxArcsec}″); same sign every time`,
    date: '17 Nov 2026',
  },
  {
    id: 'nakshatra-dasha',
    what: 'Moon Nakshatra and pada; current Dasha',
    reference: 'Swiss Ephemeris + the classical Vimshottari rules',
    howMany: `${COUNTS.kundaliBirths} test births`,
    result: `${COUNTS.kundaliBirths} of ${COUNTS.kundaliBirths} same Nakshatra and pada; ${COUNTS.kundaliBirths} of ${COUNTS.kundaliBirths} same Mahadasha and Antardasha`,
    date: '17 Nov 2026',
  },
  {
    id: 'vargas',
    what: 'All 16 divisional charts (D1–D60)',
    reference: 'Swiss Ephemeris + the Parashari rules (BPHS ch. 6), coded separately',
    howMany: `${COUNTS.vargaCharts} charts, ${COUNTS.vargaPlacements} placements`,
    result: `${COUNTS.vargaPlacements} of ${COUNTS.vargaPlacements} same sign`,
    date: 'Oct 2026',
  },
  {
    id: 'matching',
    what: 'Kundali matching: Guna Milan total (out of 36)',
    reference: 'AstroSage (entered by hand)',
    howMany: `${COUNTS.couples} couples`,
    result: `${COUNTS.couples} of ${COUNTS.couples} same total`,
    date: '17 Oct 2026',
  },
  {
    id: 'matching-kootas',
    what: 'Kundali matching: all 8 koota scores, not just the total',
    reference: 'AstroSage (entered on its free matching page)',
    howMany: `${COUNTS.couplesDec} couples (${COUNTS.couplesDec * 8} koota scores), plus all ${COUNTS.yoniCombos} groom × bride Yoni animal pairs`,
    result: `${COUNTS.couplesDec} of ${COUNTS.couplesDec} same total and same score in every koota`,
    date: '24 Dec 2026',
  },
  {
    id: 'porutham',
    what: '10 Porutham (Tamil): each porutham agrees or not',
    reference: 'ProKerala Tamil porutham calculator',
    howMany: `${COUNTS.poruthamCouples} couples, ${COUNTS.poruthamChecks} poruthams`,
    result: `${COUNTS.poruthamAgree} of ${COUNTS.poruthamChecks} same. Differences: Dina (${COUNTS.poruthamDiffs.Dina}) — we use the published count list (2, 4, 6, 8, 9, 11, 13, 15, 18, 20, 24, 26), which ProKerala’s own Dina article gives but its calculator does not follow; Rasi Adhipathi (${COUNTS.poruthamDiffs.Rasiyathipathi}) — ProKerala gives half a point where one lord is neutral and the other unfriendly, we count it as not agreeing; Rasi (${COUNTS.poruthamDiffs.Rasi}) — the 4th sign, which sources disagree on`,
    date: '23 Nov 2026',
  },
  {
    id: 'porutham-kerala',
    what: '10 Porutham (Kerala): each porutham scored 1, ½ or 0',
    reference: 'ProKerala Kerala porutham calculator',
    howMany: `${COUNTS.poruthamCouples} couples plus ${COUNTS.keralaSweepPairs} test pairs covering every star and sign, ${COUNTS.keralaChecks + COUNTS.keralaSweepChecks} scores`,
    result: `${COUNTS.keralaAgree + COUNTS.keralaSweepAgree} of ${COUNTS.keralaChecks + COUNTS.keralaSweepChecks} same score, including every half point`,
    date: '27 Nov 2026',
  },
  {
    id: 'papasamyam',
    what: 'Papasamyam (Kerala): malefic positions and verdict',
    reference: 'ProKerala Kerala porutham calculator',
    howMany: `${COUNTS.poruthamCouples} couples, ${COUNTS.papaPositions} planet positions`,
    result: `${COUNTS.papaPositions} of ${COUNTS.papaPositions} same house from Lagna, Moon and Venus; ${COUNTS.poruthamCouples} of ${COUNTS.poruthamCouples} same verdict (who carries more dosha)`,
    date: '23 Nov 2026',
  },
  {
    id: 'manglik',
    what: 'Manglik (Mangal Dosha) level',
    reference: 'AstroSage (entered by hand)',
    howMany: `${COUNTS.manglikCharts} charts`,
    result: `${COUNTS.manglikCharts} of ${COUNTS.manglikCharts} same level`,
    date: '17 Oct 2026',
  },
  {
    // Batch 9b: backs the Kaal Sarp row on /how-it-works. Source: manglikKaalSarp.test.ts
    // (added 23 Oct 2026, commit af6b16e): chart P3 (Delhi, 15 Jan 1990) — Drik Panchang
    // shows no Kaal Sarp; chart P9 — all 7 planets inside the Ketu→Rahu arc by degree
    // (Swiss Ephemeris, Lahiri, mean node). Re-run by accuracyEvidence.test.ts.
    id: 'kaal-sarp',
    what: 'Kaal Sarp (reported only when the pattern is full, by exact degree)',
    reference: 'Drik Panchang (1 chart); Swiss Ephemeris planet and node degrees (1 chart)',
    howMany: `${COUNTS.kaalSarpCharts} test charts`,
    result: 'Same as Drik Panchang on the checked chart (no Kaal Sarp); the full-pattern chart has all 7 planets inside the Rahu–Ketu arc by degree',
    date: '23 Oct 2026',
  },
  {
    id: 'panchang',
    what: 'Panchang: Tithi and Nakshatra names, sunrise, Rahu Kaal and other times',
    reference: 'Drik Panchang day pages',
    howMany: `${COUNTS.panchangCityDays} city-days (${COUNTS.panchangCities} cities)`,
    result: `${COUNTS.panchangNames} of ${COUNTS.panchangNames} names; ${COUNTS.panchangTimes} times within 1 minute; ${COUNTS.panchangEndTimes} Tithi/Nakshatra end times within 2 minutes`,
    date: '25 Oct 2026',
  },
  {
    id: 'dasha-deep',
    what: 'Dasha to 5 levels: Pratyantardasha, Sookshma and Prana',
    reference: 'PyJHora (open-source Jyotish library on Swiss Ephemeris, Lahiri)',
    howMany: `${COUNTS.kundaliBirths} test births; ${COUNTS.dashaDeepPeriods} sub-periods`,
    result: `${COUNTS.dashaDeepPeriods} of ${COUNTS.dashaDeepPeriods} sub-periods identical (same lord, same start and end within 1 second). Current period on the test date: Pratyantardasha ${COUNTS.kundaliBirths} of ${COUNTS.kundaliBirths}, Sookshma ${COUNTS.dashaDeepSookshmaSame} of ${COUNTS.kundaliBirths}, Prana ${COUNTS.dashaDeepPranaSame} of ${COUNTS.kundaliBirths} — start times within ${COUNTS.dashaDeepMaxHours} hours, because a Dasha year of 365.25 days vs the sidereal year shifts the whole timeline by a few hours, and a Prana lasts only hours to days`,
    date: '27 Nov 2026',
  },
  {
    id: 'avakahada',
    what: 'Avkahada Chakra (birth summary): Nakshatra and pada, Yoga, Karana, Gana, Yoni, Nadi, Varna, Vashya, Varga, Yunja, Hansak, Paya',
    reference: 'FuturePoint’s published Avkahada tables (Leostar software)',
    howMany: `${COUNTS.avakahadaCharts} charts × 14 fields = ${COUNTS.avakahadaChecks} values`,
    result: `${COUNTS.avakahadaSame} of ${COUNTS.avakahadaChecks} the same. The other ${COUNTS.avakahadaVashyaSplit} are all Vashya for a Moon in the second half of Sagittarius or the first half of Capricorn: we split those two signs, as in Guna Milan matching, while FuturePoint uses the whole sign`,
    date: '27 Nov 2026',
  },
  {
    id: 'prastara',
    what: 'Prastarashtakavarga (which planet gives each Ashtakavarga point)',
    reference: 'PyJHora (open-source Jyotish library), Parashara readings',
    howMany: `10 charts × 7 planets × 8 givers × 12 signs = ${COUNTS.prastaraCells} cells`,
    result: `${COUNTS.prastaraCells} of ${COUNTS.prastaraCells} identical`,
    date: '27 Nov 2026',
  },
  {
    id: 'ayanamsa-choice',
    what: 'Kundli in Raman, Krishnamurti (KP) and Sayana (tropical) ayanamsa',
    reference: 'Swiss Ephemeris (astronomical library), same ayanamsa definitions',
    howMany: `${COUNTS.kundaliBirths} test births × 3 ayanamsas: Sun to Saturn, Rahu and the Lagna — ${COUNTS.ayanamsaChecks} positions`,
    result: `All ${COUNTS.ayanamsaChecks} within 1 arc-minute (largest gap ${COUNTS.ayanamsaMaxArcsec}″)`,
    date: '27 Nov 2026',
  },
  {
    id: 'panchang-swiss',
    what: 'Panchang for a whole year: sunrise, sunset and when the Tithi, Nakshatra, Yoga and Karana end',
    reference: 'Swiss Ephemeris (astronomical library)',
    howMany: `New Delhi, every day of 2027 — ${COUNTS.panchangSwissTimes} times`,
    result: `${COUNTS.panchangSwissWithin1} of ${COUNTS.panchangSwissTimes} within 1 minute`,
    date: '27 Nov 2026',
  },
  {
    id: 'ingress',
    what: 'When planets change sign or Nakshatra',
    reference: 'Drik Panchang transit pages',
    howMany: `${COUNTS.ingressEvents} moments`,
    result: 'Sun and Rahu within 3 minutes; Jupiter within 8; Saturn within 10',
    date: '23 Oct 2026',
  },
  {
    id: 'festivals',
    what: 'Festival, Ekadashi, Purnima and Sankranti dates (2026 and 2027)',
    reference: 'Drik Panchang Hindu calendar (New Delhi)',
    howMany: `${COUNTS.festivals2026} festivals in each year (${COUNTS.festivals2026 + COUNTS.festivals2027} dates), ${COUNTS.ekadashi2026 + COUNTS.ekadashi2027} Ekadashis`,
    result: 'Every date the same',
    date: '23 Oct 2026',
  },
  {
    id: 'eclipses',
    what: 'Solar and lunar eclipses 2026–2030',
    reference: 'NASA eclipse tables',
    howMany: `${COUNTS.eclipses} eclipses`,
    result: `${COUNTS.eclipses} of ${COUNTS.eclipses} same date and type`,
    date: '23 Oct 2026',
  },
  {
    id: 'moon-sign',
    what: 'Moon sign from a birth date only (celebrity pages)',
    reference: 'Swiss Ephemeris',
    howMany: `${COUNTS.celebrities.toLocaleString('en-IN')} people`,
    result: `${COUNTS.celebrities.toLocaleString('en-IN')} of ${COUNTS.celebrities.toLocaleString('en-IN')} same sign (or same two signs on change days)`,
    date: '17 Nov 2026',
  },
  {
    id: 'varshphal',
    what: 'Varshphal (yearly chart): the moment the year starts, the yearly Lagna and Muntha',
    reference: 'Swiss Ephemeris (astronomical library)',
    howMany: `${COUNTS.varshphalCharts} test births × 2026 and 2027 — ${COUNTS.varshphalRows} yearly charts`,
    result: `${COUNTS.varshphalRows} of ${COUNTS.varshphalRows} same yearly Lagna and Muntha; the year’s start within ${COUNTS.varshphalMaxSeconds} second`,
    date: '27 Nov 2026',
  },
  {
    id: 'sade-sati',
    what: 'Sade Sati status',
    reference: 'Saturn positions from Swiss Ephemeris',
    howMany: `${COUNTS.kundaliBirths} test births`,
    result: `${COUNTS.kundaliBirths} of ${COUNTS.kundaliBirths} same status`,
    date: '17 Nov 2026',
  },
];

export interface FaqItem { q: string; a: string }

export const ACCURACY_FAQ: FaqItem[] = [
  {
    q: 'How does BornClock check that its Kundali is calculated correctly?',
    a: `We run the same code the website uses on ${COUNTS.kundaliBirths} test births and compare every result with the Swiss Ephemeris, an independent astronomical library. In our tests (${TESTED_MONTH}) all ${COUNTS.kundaliPositions} Lagna and planet positions were within 1 arc-minute, and the Nakshatra, pada and current Dasha were the same for all ${COUNTS.kundaliBirths} births.`,
  },
  {
    q: 'Which Kundali matching method does BornClock follow?',
    a: `Guna Milan follows AstroSage's tables and conventions. We entered ${COUNTS.couples} couples on AstroSage on 17 October 2026 and ${COUNTS.couplesDec} more on 24 December 2026; in our tests BornClock gave the same total for all ${COUNTS.couples + COUNTS.couplesDec}, and for the December couples the same score in each of the 8 kootas too. The Manglik level was the same on all ${COUNTS.manglikCharts} test charts.`,
  },
  {
    q: 'Why can a Tithi or Nakshatra end time differ by a minute or two from another Panchang?',
    a: `Those end times depend only on the Moon, and tiny differences between astronomical methods move them by seconds. After rounding to the minute, our end times were within 2 minutes of Drik Panchang in our tests (${TESTED_MONTH}); sunrise, sunset, Rahu Kaal and the other clock times were within 1 minute.`,
  },
  {
    q: 'Why does a celebrity page show two Moon signs?',
    a: 'When only the birth date is known, the Moon can change sign during that day. If it does, we show both signs and say it depends on the birth time, rather than guessing one.',
  },
  {
    q: 'How often are these checks repeated?',
    a: 'Every Monday morning (India time) an automatic check runs the stored reference births and couples against both the current code and the live bornclock.com website. Any difference opens an alert for us to fix. The same reference tests also run before every release of the website, and a failure stops the release.',
  },
  {
    q: 'Do these tests prove that astrology predictions come true?',
    a: 'No. These tests check the calculations — planet positions, Panchang timings, dates and scores — against standard references. Astrology readings are a tradition of interpretation, and we present them as guidance, not certainty.',
  },
];
