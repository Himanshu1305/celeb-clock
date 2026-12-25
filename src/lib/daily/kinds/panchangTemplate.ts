/**
 * W7 — pure templates for the Panchang / Rahu Kaal / Choghadiya pages (English) and the
 * Hindi Panchang page, built from compact per-day DATA (the "data + render" variant of the
 * shared daily mechanism, see ../registry.ts DailyPageDef.data).
 *
 * The build stores one small PanchangDayData per city per day (times as minutes since
 * local midnight, ids for the Tithi / Nakshatra / Yoga / Karana); these functions turn it
 * into the page text. They are the ONLY text builders: the Worker (injection), the browser
 * (precomputed JSON, other dates, searched places) and the tests all call them, so the
 * words are always identical for the same data. No engine imports here (Worker-safe).
 */
import type { DailyEntry, DailyItem, DailySection, DailyFaq } from '../types';
import { formatDateEn, formatLongDateEn, formatDateHi, formatLongDateHi, addDaysISO, weekdayOf, WEEKDAYS_EN } from '../dates';
import type { DayPanchang, TimeWindow } from '../../vedic/panchangDay';
import { karanaName, PANCHANG_TABLES } from '../../vedic/panchang';
import { pageAnswer, pageMeta, indexMeta, windowText, windowsText, cityContrast, goodDaySlots, type PanchangPageKind } from '../../vedic/panchangText';
import { TITHI_HI, PAKSHA_HI, NAKSHATRA_HI, YOGA_HI, KARANA_HI, CHOGH_HI, WEEKDAY_HI, cityHi, hiEnd } from '../../vedic/panchangHindi';
import panchangCities from '../../../data/panchangCities.json';
import { gowriSlots, goodTarabalam, goodChandrabalam, ashtamaChandraSign, GOWRI_MEANING, GOWRI_TAMIL, RASHI_NAMES, type GowriSlot } from '../../vedic/gowriTara';
import { VRAT_NAMES, VRAT_SLUG_SET, vratPath, type VratSlug } from '../../vedic/vrats/meta';
import { SPECIAL_YOGA_INFO, PANCHAKA_INFO, type SpecialYogaKey, type PanchakaKind } from '../../vedic/panchangExtrasInfo';

export const PANCHANG_INDEX_SLUG = 'index';
export interface PlaceRef { name: string; slug?: string }

const T = PANCHANG_TABLES;
const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

/**
 * Compact per-day data for one place. Times are whole minutes since local midnight of
 * the date (≥ 1440 = after the next midnight, < 0 = before this midnight).
 */
export interface PanchangDayData {
  /** sunrise, sunset */
  r: number; s: number;
  /** daylight length (min) */
  dl: number;
  /** [index, end] — Tithi 0..29 (Shukla 1 = 0), Nakshatra 0..26, Yoga 0..26, Karana 1..60 */
  t: [number, number]; n: [number, number]; y: [number, number]; k: [number, number];
  /** Rahu, Gulika, Yamaganda, Abhijit, Brahma Muhurta — [start, end] × 5 */
  w: number[];
  /** Dur Muhurtam, Varjyam, Amrit Kalam — flat [start, end, …] */
  du: number[]; v: number[]; a: number[];
  /** Choghadiya boundaries: 8 day starts, sunset, 7 night starts, next sunrise (17) */
  c: number[];
  /** Next 7 days: [rahuS, rahuE, gulS, gulE, yamaS, yamaE] × 7 */
  wk: number[];
  /** Delhi's sunrise / sunset that day (for the city comparison line; not on Delhi itself) */
  dz?: [number, number];
  /** Batch 10: Nakshatra spans sunrise → next sunrise, flat [index, end, …] (Tarabalam). */
  ns?: number[];
  /** Batch 10: Moon-sign spans sunrise → next sunrise, flat [sign 0..11, end, …] (Chandrabalam). */
  ms?: number[];
  /** Batch 10: vrat pages for this date (src/lib/vedic/vrats — New Delhi festival dates + weekday vrats) */
  vr?: string[];
  /** B14 F5: polar day / night at this place — every clock time above is a placeholder and is not shown. */
  pl?: 'day' | 'night';
  /** B14 F5: indexes (0..6) of the `wk` days that are polar (no sunrise or no sunset). */
  wkp?: number[];
  /** Dec 2026 (Drik-parity): Hindu month + Samvat + Moon + twilights.
   *  am = Amanta month 0..11 (Chaitra = 0), ad = Adhik (1), pm = Purnimanta month 0..11,
   *  vs = Vikram Samvat, mr / mo = moonrise / moonset minutes (≥ 1440 = next day, -1 = none),
   *  ps / ss / ni = Pratah Sandhya, Sayahna Sandhya, Nishita [start, end]. */
  x?: { am: number; ad: 0 | 1; pm: number; vs: number; mr: number; mo: number; ps: [number, number]; ss: [number, number]; ni: [number, number];
    /** Dec 2026: special yogas / Panchaka Rahita / Udaya Lagna as flat [code, start, end, …]; Godhuli [start, end]. */
    sy?: number[]; pk?: number[]; ul?: number[]; gd?: [number, number] };
}
export const SPECIAL_YOGA_KEYS = ['sarvarthaSiddhi', 'amritSiddhi', 'guruPushya', 'raviPushya', 'dwipushkar', 'tripushkar', 'raviYoga'] as const;
export const PANCHAKA_KEYS = ['good', 'mrityu', 'agni', 'raja', 'chora', 'roga'] as const;
export const UDAYA_SIGNS_EN = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
const UDAYA_SIGNS_HI = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'];
const triples = (a: number[] | undefined, names: readonly string[], q: (code: number) => TimeWindow['quality']): TimeWindow[] => {
  const out: TimeWindow[] = [];
  if (!a) return out;
  for (let i = 0; i + 2 < a.length; i += 3) out.push(win(names[a[i]] ?? '', a[i + 1], a[i + 2], q(a[i])));
  return out;
};
export const LUNAR_MONTHS_EN = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwina', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'];
export const LUNAR_MONTHS_HI = ['चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन'];
const DISHA_SHOOL_EN = ['West', 'East', 'North', 'North', 'South', 'West', 'East'];
const DISHA_HI: Record<string, string> = { West: 'पश्चिम', East: 'पूर्व', North: 'उत्तर', South: 'दक्षिण' };

const pad = (n: number) => String(n).padStart(2, '0');
/** "HH:MM" of a minute count (wrapping past midnight). */
export const hhmm = (m: number) => { const x = ((m % 1440) + 1440) % 1440; return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; };
const endText = (m: number) => hhmm(m) + (m >= 1440 ? ' (next day)' : '');
const win = (name: string, s: number, e: number, quality: TimeWindow['quality']): TimeWindow => {
  const x: TimeWindow = { name, start: hhmm(s), end: hhmm(e), quality };
  if (s >= 1440) x.startNextDay = true;
  if (e >= 1440) x.endNextDay = true;
  return x;
};
const pairs = (a: number[], name: string, q: TimeWindow['quality']) => {
  const out: TimeWindow[] = [];
  for (let i = 0; i + 1 < a.length; i += 2) out.push(win(name, a[i], a[i + 1], q));
  return out;
};

/** Rebuild the page-facing day (same fields and strings as computeDayPanchang) from data. */
export function expandPanchangDay(date: string, d: PanchangDayData, city: string): DayPanchang {
  const wd = weekdayOf(date);
  const ti = d.t[0];
  const paksha = ti < 15 ? 'Shukla' : 'Krishna';
  const within = ti % 15;
  const tithiName = within === 14 ? (paksha === 'Shukla' ? 'Purnima' : 'Amavasya') : T.TITHI_NAMES[within];
  const dayStart = T.DAY_START_IDX[wd];
  const nightStart = (dayStart + 5) % 7;
  const chog = (start: number, step: number, from: number) => Array.from({ length: 8 }, (_, i) => {
    const name = T.CHOGH_CYCLE[(start + i * step) % 7];
    return { name, start: hhmm(d.c[from + i]), end: hhmm(d.c[from + i + 1]), quality: T.CHOGH_QUALITY[name] } as TimeWindow;
  });
  return {
    date, weekday: T.WEEKDAYS[wd],
    tithi: within + 1, tithiName, paksha,
    nakshatra: T.NAKSHATRAS[d.n[0]], nakshatraIndex: d.n[0],
    yoga: T.YOGAS[d.y[0]], karana: d.k[0],
    rahuKalam: { start: hhmm(d.w[0]), end: hhmm(d.w[1]) },
    city,
    sunrise: hhmm(d.r), sunset: endText(d.s), // F6: "00:04 (next day)"
    rahuKaal: win('Rahu Kaal', d.w[0], d.w[1], 'bad'),
    gulikaKaal: win('Gulika Kaal', d.w[2], d.w[3], 'bad'),
    yamaganda: win('Yamaganda', d.w[4], d.w[5], 'bad'),
    dayChoghadiya: chog(dayStart, 1, 0),
    nightChoghadiya: chog(nightStart, 5, 8),
    tithiEnd: endText(d.t[1]), nakshatraEnd: endText(d.n[1]), yogaEnd: endText(d.y[1]), karanaEnd: endText(d.k[1]),
    abhijit: win('Abhijit Muhurta', d.w[6], d.w[7], 'good'),
    abhijitApplies: wd !== 3,
    brahmaMuhurta: win('Brahma Muhurta', d.w[8], d.w[9], 'good'),
    durMuhurtam: pairs(d.du, 'Dur Muhurtam', 'bad'),
    varjyam: pairs(d.v, 'Varjyam', 'bad'),
    amritKalam: pairs(d.a, 'Amrit Kalam', 'good'),
    dayLengthMin: d.dl,
    ...(d.x ? {
      lunarMonthAmanta: (d.x.ad ? 'Adhik ' : '') + LUNAR_MONTHS_EN[d.x.am],
      lunarMonthPurnimanta: (d.x.ad ? 'Adhik ' : '') + LUNAR_MONTHS_EN[d.x.pm],
      vikramSamvat: d.x.vs, shakaSamvat: d.x.vs - 135,
      moonrise: d.x.mr < 0 ? null : endText(d.x.mr), moonset: d.x.mo < 0 ? null : endText(d.x.mo),
      dishaShool: DISHA_SHOOL_EN[wd],
      pratahSandhya: win('Pratah Sandhya', d.x.ps[0], d.x.ps[1], 'good'),
      sayahnaSandhya: win('Sayahna Sandhya', d.x.ss[0], d.x.ss[1], 'good'),
      nishita: win('Nishita Muhurta', d.x.ni[0], d.x.ni[1], 'good'),
      ...(d.x.sy ? { specialYogas: triples(d.x.sy, SPECIAL_YOGA_KEYS, () => 'good') } : {}),
      ...(d.x.pk ? { panchakaRahita: triples(d.x.pk, PANCHAKA_KEYS, c => (c === 0 ? 'good' : 'bad')) } : {}),
      ...(d.x.ul ? { udayaLagna: triples(d.x.ul, UDAYA_SIGNS_EN, () => 'neutral') } : {}),
      ...(d.x.gd ? { godhuli: win('Godhuli Muhurta', d.x.gd[0], d.x.gd[1], 'good') } : {}),
    } : {}),
    ...(d.pl ? { polar: d.pl } : {}),
  };
}

/**
 * B14 F5 — polar day / night. With no sunrise (or no sunset) there is no Panchang day to
 * divide, so we show NO clock times derived from it: only a clear note and the five limbs
 * read at 06:00 local time (their end times are real instants).
 */
function polarNote(place: string, pl: 'day' | 'night', hi = false): string {
  if (hi) return pl === 'day'
    ? `${place} में आज ध्रुवीय दिन है — सूर्य अस्त नहीं होता। इसलिए आज सूर्योदय-सूर्यास्त नहीं है, और उनसे बनने वाले समय (राहु काल, चौघड़िया, अभिजित आदि) लागू नहीं होते। नीचे के पंचांग अंग स्थानीय समय 06:00 पर पढ़े गए हैं।`
    : `${place} में आज ध्रुवीय रात है — सूर्य उदय नहीं होता। इसलिए आज सूर्योदय-सूर्यास्त नहीं है, और उनसे बनने वाले समय (राहु काल, चौघड़िया, अभिजित आदि) लागू नहीं होते। नीचे के पंचांग अंग स्थानीय समय 06:00 पर पढ़े गए हैं।`;
  return pl === 'day'
    ? `${place} has polar day on this date — the Sun does not set. There is no sunrise or sunset, so the times measured from them (Rahu Kaal, Gulika, Yamaganda, Choghadiya, Abhijit, Brahma Muhurta and the rest) do not apply today. The five limbs below are read at 06:00 local time.`
    : `${place} has polar night on this date — the Sun does not rise. There is no sunrise or sunset, so the times measured from them (Rahu Kaal, Gulika, Yamaganda, Choghadiya, Abhijit, Brahma Muhurta and the rest) do not apply today. The five limbs below are read at 06:00 local time.`;
}

function renderPolarEntry(kind: PanchangPageKind, place: PlaceRef, date: string, p: DayPanchang, pl: 'day' | 'night', index: boolean): DailyEntry {
  const meta = pageMeta(kind, place.name);
  const im = index ? indexMeta(kind) : null;
  const note = polarNote(place.name, pl);
  const limbs = limbsSection(p);
  return {
    date, lang: 'en',
    title: (im ?? meta).title.replace(' | BornClock', ` (${formatDateEn(date)}) | BornClock`),
    description: `${place.name}, ${formatDateEn(date)}: polar ${pl} — no sunrise or sunset, so Rahu Kaal and the other day-based windows do not apply. Tithi ${p.paksha} ${p.tithiName}, ${p.nakshatra} Nakshatra.`,
    h1: im ? im.h1 : meta.h1,
    dateLabel: formatLongDateEn(date),
    answer: note,
    why: [{ label: `Polar ${pl} in ${place.name}`, text: 'Above the polar circles the Sun can stay above (or below) the horizon all day. The Panchang windows are fractions of the time between sunrise and sunset, so without them there is nothing to divide.' }],
    sections: [
      { id: 'polar', heading: pl === 'day' ? 'No sunset today (polar day)' : 'No sunrise today (polar night)', tone: 'care', text: note },
      { ...limbs, heading: 'The five limbs at 06:00 local time' },
    ],
    faq: [{ q: `Is there a Rahu Kaal in ${place.name} on ${formatDateEn(date)}?`, a: note }],
  };
}

/** City name for a page slug ('index' pages show Delhi). */
export function placeForSlug(slug: string): PlaceRef {
  const s = slug === PANCHANG_INDEX_SLUG ? 'delhi' : slug;
  const c = (panchangCities as { cities: Array<{ slug: string; name: string }> }).cities.find(x => x.slug === s);
  if (!c) throw new Error(`panchang template: unknown city "${slug}"`);
  return { name: c.name, slug: c.slug };
}

const w = (x: TimeWindow) => windowText(x);
const item = (label: string, value: string, note?: string): DailyItem => (note ? { label, value, note } : { label, value });
const choghItems = (list: TimeWindow[]): DailyItem[] =>
  list.map(c => item(c.name, `${c.start}–${c.end}`, c.quality === 'good' ? 'good' : c.quality === 'bad' ? 'avoid for new starts' : 'neutral'));

function limbsSection(p: DayPanchang): DailySection {
  return {
    id: 'limbs', heading: 'The five limbs at sunrise',
    items: [
      item('Tithi (lunar day)', `${p.paksha} ${p.tithiName}`, `till ${p.tithiEnd}`),
      item('Nakshatra (Moon’s star)', p.nakshatra, `till ${p.nakshatraEnd}`),
      item('Yoga', p.yoga, `till ${p.yogaEnd}`),
      item('Karana (half of a Tithi)', karanaName(p.karana), `till ${p.karanaEnd}`),
      item('Vara (weekday)', p.weekday),
      ...(p.lunarMonthAmanta ? [
        item('Hindu month', `${p.lunarMonthPurnimanta} (Purnimanta)`, `${p.lunarMonthAmanta} in the Amanta calendar used in South and West India`),
        item('Samvat', `Vikram Samvat ${p.vikramSamvat}`, `Shaka Samvat ${p.shakaSamvat}`),
      ] : []),
    ],
  };
}
function goodSection(p: DayPanchang): DailySection {
  return {
    id: 'good-times', heading: 'Good times', tone: 'good',
    items: [
      item('Brahma Muhurta', w(p.brahmaMuhurta), 'the quiet stretch before dawn, valued for prayer and study'),
      item('Abhijit Muhurta', p.abhijitApplies ? w(p.abhijit) : 'not used on Wednesday', p.abhijitApplies ? 'the midday muhurta' : 'on Wednesday this muhurta is Dur Muhurtam'),
      item('Amrit Kalam', windowsText(p.amritKalam), 'a favourable slice of the day’s Nakshatra'),
      ...(p.pratahSandhya ? [
        item('Pratah Sandhya', w(p.pratahSandhya), 'morning twilight — for Sandhya prayers'),
        item('Sayahna Sandhya', w(p.sayahnaSandhya!), 'evening twilight — for Sandhya prayers and lamp lighting'),
        item('Nishita Muhurta', w(p.nishita!), 'the midnight muhurta — for night pujas'),
      ] : []),
      ...(p.godhuli ? [item('Godhuli Muhurta', w(p.godhuli), '“cow-dust time” at sunset — traditionally good for weddings')] : []),
    ],
  };
}
function avoidSection(p: DayPanchang): DailySection {
  return {
    id: 'avoid', heading: 'Times to avoid for new starts', tone: 'care',
    text: 'Traditional guides for beginning something new — work already under way can carry on.',
    items: [
      item('Rahu Kaal', w(p.rahuKaal)),
      item('Gulika Kaal', w(p.gulikaKaal)),
      item('Yamaganda', w(p.yamaganda)),
      item('Dur Muhurtam', windowsText(p.durMuhurtam)),
      item('Varjyam', windowsText(p.varjyam)),
      ...(p.dishaShool ? [item('Disha Shool', p.dishaShool, 'the direction traditionally avoided for starting a journey today')] : []),
    ],
  };
}
/** Dec 2026 (Drik-parity): special yogas, Panchaka Rahita, Udaya Lagna. */
function extraSections(p: DayPanchang): DailySection[] {
  const out: DailySection[] = [];
  if (p.specialYogas?.length) out.push({ id: 'special-yogas', heading: 'Special yogas today', tone: 'good',
    text: 'Rare combinations of weekday, Nakshatra and Tithi that traditional Panchangs mark as extra good for starting things.',
    items: p.specialYogas.map(y => item(SPECIAL_YOGA_INFO[y.name as SpecialYogaKey]?.en ?? y.name, w(y), SPECIAL_YOGA_INFO[y.name as SpecialYogaKey]?.note)) });
  if (p.panchakaRahita?.length) out.push({ id: 'panchaka-rahita', heading: 'Panchaka Rahita Muhurta (sunrise → next sunrise)',
    text: 'The day split by the rising sign, Tithi and Nakshatra. Pick a “Good Muhurta” slot for a new start; the Panchaka slots are traditionally avoided.',
    items: p.panchakaRahita.map(k => item(PANCHAKA_INFO[k.name as PanchakaKind]?.en ?? k.name, w(k), k.name === 'good' ? 'good for new starts' : 'avoid for new starts')) });
  if (p.udayaLagna?.length) out.push({ id: 'udaya-lagna', heading: 'Udaya Lagna — the rising sign through the day',
    text: 'The sign rising in the east changes about every two hours. Muhurtas for weddings and griha pravesh are chosen inside a good rising sign.',
    items: p.udayaLagna.map(l => item(l.name, w(l))) });
  return out;
}
function choghSections(p: DayPanchang): DailySection[] {
  return [
    { id: 'choghadiya-day', heading: `Day Choghadiya (sunrise ${p.sunrise} → sunset ${p.sunset})`, items: choghItems(p.dayChoghadiya) },
    { id: 'choghadiya-night', heading: 'Night Choghadiya (sunset → next sunrise)', items: choghItems(p.nightChoghadiya) },
  ];
}
function sunSection(place: PlaceRef, p: DayPanchang, delhi: { sunrise: string; sunset: string } | null): DailySection {
  return {
    id: 'sun', heading: `Sun in ${place.name}`,
    text: cityContrast(place.name, p, delhi),
    items: [item('Sunrise', p.sunrise), item('Sunset', p.sunset),
      ...(p.moonrise !== undefined ? [item('Moonrise', p.moonrise ?? 'no moonrise today'), item('Moonset', p.moonset ?? 'no moonset today')] : [])],
  };
}


// ── Batch 10: Gowri Panchangam (Tamil Nalla Neram), Tarabalam, Chandrabalam ────────
const gowriItems = (list: GowriSlot[]): DailyItem[] =>
  list.map(g => item(`${g.name} (${GOWRI_TAMIL[g.name]})`, `${hhmm(g.start)}–${hhmm(g.end)}${g.end >= 1440 ? ' (next day)' : ''}`, GOWRI_MEANING[g.name]));

/** Good Gowri parts of the day, e.g. "Dhanam 06:31–07:54, Sugam 07:54–09:18, …". */
export function gowriGoodText(d: PanchangDayData, date: string): string {
  const g = gowriSlots(weekdayOf(date), d.c);
  return g.day.filter(x => x.good).map(x => `${x.name} ${hhmm(x.start)}–${hhmm(x.end)}`).join(', ');
}

function gowriSections(d: PanchangDayData, date: string, p: DayPanchang): DailySection[] {
  const g = gowriSlots(weekdayOf(date), d.c);
  return [
    {
      id: 'gowri-day', heading: `Gowri Panchangam — day (sunrise ${p.sunrise} → sunset ${p.sunset})`,
      text: 'The Tamil Gowri Panchangam splits daylight into eight equal parts, named in a fixed order for each weekday. Amirdha, Dhanam, Uthi, Laabam and Sugam are good — these are the Gowri Nalla Neram; Soram, Visham and Rogam are avoided for new starts.',
      items: gowriItems(g.day),
    },
    { id: 'gowri-night', heading: 'Gowri Panchangam — night (sunset → next sunrise)', items: gowriItems(g.night) },
  ];
}

/** "till 07:50" / "till next sunrise" for a span end (minutes since local midnight). */
function spanEnd(end: number, nextRise: number): string {
  return end >= nextRise ? 'next sunrise' : endText(end);
}
function spans(flat: number[] | undefined): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  if (!flat) return out;
  for (let i = 0; i + 1 < flat.length; i += 2) out.push([flat[i], flat[i + 1]]);
  return out;
}

function taraSection(d: PanchangDayData): DailySection | null {
  const list = spans(d.ns);
  if (!list.length) return null;
  const nextRise = d.c[16];
  let from = '';
  return {
    id: 'tarabalam', heading: 'Tarabalam — is today’s star good for you?',
    text: 'Look for your birth Nakshatra (the Moon’s star when you were born). If it is listed, today’s Nakshatra stands in a supportive count from yours — a good day for your plans. If it is not listed, nothing is wrong: keep to routine work and leave big starts for a listed day.',
    items: list.map(([nak, end]) => {
      const label = `${from ? `From ${from} till` : 'Till'} ${spanEnd(end, nextRise)} (Moon in ${T.NAKSHATRAS[nak]})`;
      from = endText(end);
      return item(label, goodTarabalam(nak).map(n => T.NAKSHATRAS[n]).join(', '));
    }),
  };
}

function chandraSection(d: PanchangDayData): DailySection | null {
  const list = spans(d.ms);
  if (!list.length) return null;
  const nextRise = d.c[16];
  let from = '';
  return {
    id: 'chandrabalam', heading: 'Chandrabalam — is today’s Moon good for your sign?',
    text: 'Look for your Moon sign (Rashi). If it is listed, the Moon is in a supportive house from it (the 1st, 3rd, 6th, 7th, 10th or 11th). Ashtama Chandra — the Moon in the 8th from your sign — is a day to go gently and keep plans simple, not a day of harm.',
    items: list.map(([sign, end]) => {
      const label = `${from ? `From ${from} till` : 'Till'} ${spanEnd(end, nextRise)} (Moon in ${RASHI_NAMES[sign]})`;
      from = endText(end);
      return item(label, goodChandrabalam(sign).map(s => RASHI_NAMES[s]).join(', '), `Ashtama Chandra for ${RASHI_NAMES[ashtamaChandraSign(sign)]} Moon sign`);
    }),
  };
}

function whyItems(kind: PanchangPageKind, place: PlaceRef, p: DayPanchang) {
  const day = PANCHANG_TABLES.RAHU_PART[['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].indexOf(p.weekday)];
  const sun = { label: `Sunrise ${p.sunrise}, sunset ${p.sunset} in ${place.name}`, text: 'Every window here is a share of the real local daylight or night, so the clock times are this city’s own.' };
  if (kind === 'rahu-kaal') return [sun, { label: `${p.weekday}: the ${ORD[day]} eighth of daylight`, text: 'Daylight is split into eight equal parts; the weekday decides which part is Rahu Kaal.' }];
  if (kind === 'choghadiya') return [sun, { label: `${p.weekday} starts with ${p.dayChoghadiya[0].name}`, text: 'The weekday fixes the first slot; the day and the night are each split into eight slots.' }];
  return [sun, { label: `Moon in ${p.nakshatra}, ${p.paksha} ${p.tithiName}`, text: 'The Moon’s position at sunrise gives the Tithi and Nakshatra; it also places Amrit Kalam and Varjyam.' }];
}

function faqFor(kind: PanchangPageKind, place: PlaceRef, p: DayPanchang): DailyFaq[] {
  const d = formatDateEn(p.date);
  if (kind === 'rahu-kaal') return [
    { q: `What is the Rahu Kaal time in ${place.name} today?`, a: `On ${formatLongDateEn(p.date)}, Rahu Kaal in ${place.name} is ${w(p.rahuKaal)} local time, from a sunrise of ${p.sunrise} and a sunset of ${p.sunset}.` },
    { q: `When are Gulika Kaal and Yamaganda in ${place.name} on ${d}?`, a: `Gulika Kaal is ${w(p.gulikaKaal)} and Yamaganda is ${w(p.yamaganda)}.` },
  ];
  if (kind === 'choghadiya') {
    const good = goodDaySlots(p).map(c => `${c.name} ${c.start}–${c.end}`).join(', ');
    return [
      { q: `What is the Choghadiya in ${place.name} today?`, a: `On ${formatLongDateEn(p.date)} the day Choghadiya starts with ${p.dayChoghadiya[0].name} at ${p.sunrise} and the night Choghadiya with ${p.nightChoghadiya[0].name} at ${p.sunset}.` },
      { q: `Which Choghadiya slots are good in ${place.name} on ${d}?`, a: good ? `The good daytime slots are ${good}.` : 'There is no Amrit, Shubh or Labh slot in the daytime on this date.' },
    ];
  }
  return [
    { q: `What is the Tithi in ${place.name} today?`, a: `At sunrise (${p.sunrise}) on ${formatLongDateEn(p.date)} the Tithi is ${p.paksha} ${p.tithiName}, until ${p.tithiEnd}. The Nakshatra is ${p.nakshatra}, until ${p.nakshatraEnd}.` },
    { q: `What is the Rahu Kaal in ${place.name} on ${d}?`, a: `Rahu Kaal is ${w(p.rahuKaal)}; Gulika Kaal ${w(p.gulikaKaal)}; Yamaganda ${w(p.yamaganda)}.` },
  ];
}

function weekSection(place: PlaceRef, date: string, wk: number[], polarDays: number[] = []): DailySection {
  const items = Array.from({ length: 7 }, (_, i) => {
    const day = addDaysISO(date, i);
    const label = `${WEEKDAYS_EN[weekdayOf(day)].slice(0, 3)}, ${formatDateEn(day).replace(/ \d{4}$/, '')}`;
    if (polarDays.includes(i)) return item(label, 'none', 'no sunrise or sunset that day (polar day or night)');
    const [rs, re, gs, ge, ys, ye] = wk.slice(i * 6, i * 6 + 6).map(hhmm);
    return item(label, `${rs}–${re}`, `Gulika ${gs}–${ge} · Yamaganda ${ys}–${ye}`);
  });
  return { id: 'week', heading: `Rahu Kaal for the next 7 days in ${place.name}`, items };
}

/**
 * The entry for one page kind, place and date. `index` = the /panchang, /rahu-kaal,
 * /choghadiya index pages (they show Delhi but have their own title and H1).
 */
export function renderPanchangEntry(kind: PanchangPageKind, place: PlaceRef, date: string, data: PanchangDayData, index = false): DailyEntry {
  const p = expandPanchangDay(date, data, place.name);
  if (data.pl) return renderPolarEntry(kind, place, date, p, data.pl, index);
  const delhi = data.dz ? { sunrise: hhmm(data.dz[0]), sunset: hhmm(data.dz[1]) } : null;
  const meta = pageMeta(kind, place.name, p);
  const im = index ? indexMeta(kind) : null;
  const dl = formatDateEn(date);
  let sections: DailySection[];
  if (kind === 'rahu-kaal') {
    sections = [
      { id: 'rahu-today', heading: `Rahu Kaal today in ${place.name}`, tone: 'care', items: [item('Rahu Kaal', w(p.rahuKaal)), item('Gulika Kaal', w(p.gulikaKaal)), item('Yamaganda', w(p.yamaganda))] },
      { id: 'other-avoid', heading: 'Other windows avoided for new starts', items: [item('Dur Muhurtam', windowsText(p.durMuhurtam)), item('Varjyam', windowsText(p.varjyam))] },
      weekSection(place, date, data.wk, data.wkp),
      goodSection(p),
    ];
  } else if (kind === 'choghadiya') {
    const good = goodDaySlots(p);
    sections = [
      { id: 'good-slots', heading: 'Good daytime slots', tone: 'good', items: good.length ? good.map(c => item(c.name, `${c.start}–${c.end}`)) : [item('Today', 'no Amrit, Shubh or Labh slot in the daytime')] },
      ...choghSections(p),
      { id: 'also-today', heading: 'Also today', items: [item('Rahu Kaal', w(p.rahuKaal)), item('Abhijit Muhurta', p.abhijitApplies ? w(p.abhijit) : 'not used on Wednesday')] },
    ];
  } else {
    const vrat = vratTodaySection(data.vr, 'en');
    sections = [limbsSection(p), ...(vrat ? [vrat] : []), sunSection(place, p, delhi), goodSection(p), ...extraSections(p), avoidSection(p), ...choghSections(p)];
  }
  return {
    date, lang: 'en',
    title: im ? im.title.replace(' | BornClock', ` (${dl}) | BornClock`) : meta.title,
    description: im ? `${place.name}, ${dl}: ${meta.description.replace(/^[^:]+:\s*/, '')}` : meta.description,
    h1: im ? im.h1 : meta.h1,
    dateLabel: formatLongDateEn(date),
    answer: pageAnswer(kind, p, place.name),
    why: whyItems(kind, place, p),
    sections: kind === 'panchang' ? [...sections, ...panchangExtras(data, date, p)] : sections,
    faq: kind === 'panchang' ? [...faqFor(kind, place, p), gowriFaq(place, p, data)] : faqFor(kind, place, p),
  };
}

/** Batch 10 sections appended to the full Panchang page: Gowri (day + night), Tarabalam, Chandrabalam. */
function panchangExtras(d: PanchangDayData, date: string, p: DayPanchang): DailySection[] {
  return [...gowriSections(d, date, p), taraSection(d), chandraSection(d)].filter((x): x is DailySection => !!x);
}

function gowriFaq(place: PlaceRef, p: DayPanchang, d: PanchangDayData): DailyFaq {
  return {
    q: `What is the Gowri Nalla Neram in ${place.name} on ${formatDateEn(p.date)}?`,
    a: `By the Tamil Gowri Panchangam, the good daytime parts in ${place.name} on ${formatLongDateEn(p.date)} are ${gowriGoodText(d, p.date)} (local time, from sunrise ${p.sunrise} to sunset ${p.sunset}).`,
  };
}


/**
 * Batch 10: "Vrat today" — links to the vrat katha + puja vidhi pages for the vrats that fall
 * on this date (festival dates are for New Delhi, as on /festivals; Monday / Tuesday vrats
 * every week).
 */
export function vratTodaySection(vr: string[] | undefined, lang: 'en' | 'hi'): DailySection | null {
  const list = (vr ?? []).filter(s => VRAT_SLUG_SET.has(s)) as VratSlug[];
  if (!list.length) return null;
  const hi = lang === 'hi';
  return {
    id: 'vrat-today',
    heading: hi ? 'आज का व्रत — कथा और पूजा विधि' : 'Vrat today — katha and puja vidhi',
    text: hi
      ? 'आज पड़ने वाले व्रत (त्योहार की तिथियाँ नई दिल्ली के अनुसार; दूसरे शहर में कभी-कभी एक दिन का अंतर हो सकता है)।'
      : 'Vrats that fall today (festival dates are for New Delhi; another city can occasionally differ by a day).',
    links: list.map(s => ({ label: VRAT_NAMES[s][hi ? 'hi' : 'en'], href: vratPath(s, lang) })),
  };
}

/** Template for the registered English kinds: (date, page slug, data) → entry. */
export const panchangTemplate = (kind: PanchangPageKind) => (date: string, slug: string, data: unknown): DailyEntry =>
  renderPanchangEntry(kind, placeForSlug(slug), date, data as PanchangDayData, slug === PANCHANG_INDEX_SLUG);

// ── Hindi Panchang (/hi/panchang, /hi/panchang/:city) ────────────────────────────
const winHi = (x: TimeWindow) => `${x.start}–${x.end}${x.endNextDay ? ' (अगले दिन)' : ''}`;
const winsHi = (xs: TimeWindow[]) => (xs.length ? xs.map(winHi).join(' और ') : 'आज नहीं');
const tithiHi = (p: DayPanchang) => `${PAKSHA_HI[p.paksha]} ${TITHI_HI[p.tithiName] || p.tithiName}`;
const nakHi = (p: DayPanchang) => NAKSHATRA_HI[p.nakshatra] || p.nakshatra;
const choghHi = (list: TimeWindow[]): DailyItem[] =>
  list.map(c => ({ label: CHOGH_HI[c.name] || c.name, value: `${c.start}–${c.end}`, note: c.quality === 'good' ? 'शुभ' : c.quality === 'bad' ? 'नए कार्य के लिए टालें' : 'सामान्य' }));

/** Static (undated) Hindi title / description / H1 — mirrors scripts/prerender-titles.mjs. */
export function hindiPanchangMeta(slug: string): { title: string; description: string; h1: string } {
  if (slug === PANCHANG_INDEX_SLUG) return {
    title: 'आज का पंचांग — तिथि, नक्षत्र, राहु काल व चौघड़िया | BornClock',
    description: 'आज का पंचांग: तिथि, नक्षत्र, योग, करण, सूर्योदय, सूर्यास्त, राहु काल, गुलिक, यमगण्ड और दिन-रात का चौघड़िया — वास्तविक सूर्योदय/सूर्यास्त से गणना।',
    h1: 'आज का पंचांग',
  };
  const n = cityHi(slug, placeForSlug(slug).name);
  return {
    title: `${n} का आज का पंचांग — तिथि, नक्षत्र व राहु काल | BornClock`,
    description: `${n} का आज का पंचांग: तिथि, नक्षत्र, योग, करण, सूर्योदय, सूर्यास्त, राहु काल और चौघड़िया — वास्तविक सूर्योदय/सूर्यास्त से गणना।`,
    h1: `आज का पंचांग — ${n}`,
  };
}

/**
 * Hindi entry for a built-in page slug ('index' or one of the 10 Hindi cities), or —
 * with `custom` (batch 8) — for any searched place, whose name is shown as given.
 */
export function renderPanchangHiEntry(slug: string, date: string, data: PanchangDayData, custom?: { name: string }): DailyEntry {
  const index = !custom && slug === PANCHANG_INDEX_SLUG;
  const place = custom ? { name: custom.name } : placeForSlug(slug);
  const city = custom ? custom.name : cityHi(place.slug!, place.name);
  const p = expandPanchangDay(date, data, place.name);
  const sunsetHi = hiEnd(p.sunset); // F6: "(अगले दिन)" past local midnight
  if (data.pl) {
    // B14 F5: polar day / night — no clock times, only the note and the limbs at 06:00.
    const note = polarNote(city, data.pl, true);
    return {
      date, lang: 'hi',
      title: `${city} का पंचांग (${formatDateHi(date)}) | BornClock`,
      description: `${city}, ${formatDateHi(date)}: ध्रुवीय ${data.pl === 'day' ? 'दिन' : 'रात'} — सूर्योदय-सूर्यास्त नहीं, इसलिए राहु काल आदि लागू नहीं। ${tithiHi(p)} तिथि, ${nakHi(p)} नक्षत्र।`,
      h1: custom ? `पंचांग — ${city}` : hindiPanchangMeta(slug).h1,
      dateLabel: formatLongDateHi(date),
      answer: note,
      why: [{ label: `${city} में ध्रुवीय ${data.pl === 'day' ? 'दिन' : 'रात'}`, text: 'ध्रुवीय क्षेत्रों में सूर्य पूरे दिन क्षितिज के ऊपर (या नीचे) रह सकता है। पंचांग के समय सूर्योदय और सूर्यास्त के बीच के भाग होते हैं, इसलिए उनके बिना ये समय नहीं बनते।' }],
      sections: [
        { id: 'polar', heading: data.pl === 'day' ? 'आज सूर्यास्त नहीं (ध्रुवीय दिन)' : 'आज सूर्योदय नहीं (ध्रुवीय रात)', tone: 'care', text: note },
        { id: 'limbs', heading: 'स्थानीय समय 06:00 पर पंचांग के अंग', items: [
          { label: 'तिथि (चंद्र दिवस)', value: tithiHi(p), note: `${hiEnd(p.tithiEnd)} तक` },
          { label: 'नक्षत्र (चंद्रमा का तारा)', value: nakHi(p), note: `${hiEnd(p.nakshatraEnd)} तक` },
          { label: 'वार', value: WEEKDAY_HI[p.weekday] || p.weekday },
        ] },
      ],
      faq: [{ q: `${formatDateHi(date)} को ${city} में राहु काल कब है?`, a: note }],
    };
  }
  const dHi = formatDateHi(date);
  const dLong = formatLongDateHi(date);
  const abh = p.abhijitApplies ? `अभिजित मुहूर्त ${winHi(p.abhijit)} है।` : 'बुधवार को अभिजित मुहूर्त नहीं लिया जाता।';
  const kar = KARANA_HI[karanaName(p.karana)] || karanaName(p.karana);
  const meta = custom ? { h1: `पंचांग — ${city}` } : hindiPanchangMeta(slug);
  const vratHi = vratTodaySection(data.vr, 'hi');
  return {
    date, lang: 'hi',
    title: index ? `आज का पंचांग (${dHi}) — तिथि, नक्षत्र, राहु काल | BornClock` : `${city} का पंचांग (${dHi}) — तिथि, राहु काल | BornClock`,
    description: `${city} का पंचांग, ${dHi}: ${tithiHi(p)} तिथि, ${nakHi(p)} नक्षत्र, ${YOGA_HI[p.yoga] || p.yoga} योग, ${kar} करण। सूर्योदय ${p.sunrise}, राहु काल ${winHi(p.rahuKaal)}।`,
    h1: meta.h1,
    dateLabel: dLong,
    answer: `${dLong} को ${city} में सूर्योदय ${p.sunrise} और सूर्यास्त ${sunsetHi} पर है। `
      + `सूर्योदय के समय ${tithiHi(p)} तिथि (${hiEnd(p.tithiEnd)} तक) और ${nakHi(p)} नक्षत्र (${hiEnd(p.nakshatraEnd)} तक) है। `
      + `राहु काल ${winHi(p.rahuKaal)} है; ${abh}`,
    why: [
      { label: `${city} में सूर्योदय ${p.sunrise}, सूर्यास्त ${sunsetHi}`, text: 'इस पृष्ठ का हर समय स्थानीय दिन या रात का एक भाग है, इसलिए घड़ी का समय इसी शहर का अपना है।' },
      { label: `चंद्रमा ${nakHi(p)} नक्षत्र में, ${tithiHi(p)}`, text: 'सूर्योदय के समय चंद्रमा की स्थिति से तिथि और नक्षत्र तय होते हैं; अमृत काल और वर्ज्यम् भी इसी से निकलते हैं।' },
    ],
    sections: [
      { id: 'limbs', heading: 'सूर्योदय के समय पंचांग के पाँच अंग', items: [
        { label: 'तिथि (चंद्र दिवस)', value: tithiHi(p), note: `${hiEnd(p.tithiEnd)} तक` },
        { label: 'नक्षत्र (चंद्रमा का तारा)', value: nakHi(p), note: `${hiEnd(p.nakshatraEnd)} तक` },
        { label: 'योग', value: YOGA_HI[p.yoga] || p.yoga, note: `${hiEnd(p.yogaEnd)} तक` },
        { label: 'करण (तिथि का आधा भाग)', value: kar, note: `${hiEnd(p.karanaEnd)} तक` },
        { label: 'वार', value: WEEKDAY_HI[p.weekday] || p.weekday },
        ...(data.x ? [
          { label: 'हिंदू माह', value: `${data.x.ad ? 'अधिक ' : ''}${LUNAR_MONTHS_HI[data.x.pm]} (पूर्णिमांत)`, note: `अमांत पंचांग में ${data.x.ad ? 'अधिक ' : ''}${LUNAR_MONTHS_HI[data.x.am]}` },
          { label: 'संवत', value: `विक्रम संवत ${data.x.vs}`, note: `शक संवत ${data.x.vs - 135}` },
        ] : []),
      ] },
      ...(vratHi ? [vratHi] : []),
      { id: 'sun', heading: `${city} में सूर्य`, items: [{ label: 'सूर्योदय', value: p.sunrise }, { label: 'सूर्यास्त', value: sunsetHi },
        ...(data.x ? [{ label: 'चंद्रोदय', value: data.x.mr < 0 ? 'आज चंद्रोदय नहीं' : hiEnd(endText(data.x.mr)) }, { label: 'चंद्रास्त', value: data.x.mo < 0 ? 'आज चंद्रास्त नहीं' : hiEnd(endText(data.x.mo)) }] : [])] },
      { id: 'good-times', heading: 'शुभ समय', tone: 'good', items: [
        { label: 'ब्रह्म मुहूर्त', value: winHi(p.brahmaMuhurta), note: 'भोर से पहले का शांत समय — पूजा, ध्यान और पढ़ाई के लिए' },
        { label: 'अभिजित मुहूर्त', value: p.abhijitApplies ? winHi(p.abhijit) : 'बुधवार को नहीं', note: p.abhijitApplies ? 'दोपहर का मुहूर्त' : 'बुधवार को यह मुहूर्त दुर्मुहूर्त होता है' },
        { label: 'अमृत काल', value: winsHi(p.amritKalam), note: 'दिन के नक्षत्र का शुभ भाग' },
        ...(p.pratahSandhya ? [
          { label: 'प्रातः संध्या', value: winHi(p.pratahSandhya), note: 'सुबह की संध्या पूजा का समय' },
          { label: 'सायं संध्या', value: winHi(p.sayahnaSandhya!), note: 'शाम की संध्या और दीप जलाने का समय' },
          { label: 'निशीथ मुहूर्त', value: winHi(p.nishita!), note: 'आधी रात का मुहूर्त — रात्रि पूजा के लिए' },
        ] : []),
        ...(p.godhuli ? [{ label: 'गोधूलि मुहूर्त', value: winHi(p.godhuli), note: 'सूर्यास्त का समय — विवाह के लिए शुभ माना जाता है' }] : []),
      ] },
      ...(p.specialYogas?.length ? [{ id: 'special-yogas', heading: 'आज के विशेष योग', tone: 'good' as const,
        text: 'वार, नक्षत्र और तिथि के ये खास मेल पारंपरिक पंचांग में नए काम शुरू करने के लिए अच्छे माने जाते हैं।',
        items: p.specialYogas.map(y => ({ label: SPECIAL_YOGA_INFO[y.name as SpecialYogaKey]?.hi ?? y.name, value: winHi(y), note: SPECIAL_YOGA_INFO[y.name as SpecialYogaKey]?.noteHi })) }] : []),
      ...(p.panchakaRahita?.length ? [{ id: 'panchaka-rahita', heading: 'पंचक रहित मुहूर्त (सूर्योदय → अगला सूर्योदय)',
        text: 'नया काम “शुभ मुहूर्त” वाले समय में शुरू करें; पंचक वाले समय पारंपरिक रूप से टाले जाते हैं।',
        items: p.panchakaRahita.map(k => ({ label: PANCHAKA_INFO[k.name as PanchakaKind]?.hi ?? k.name, value: winHi(k), note: k.name === 'good' ? 'नए काम के लिए अच्छा' : 'नए काम के लिए टालें' })) }] : []),
      ...(p.udayaLagna?.length ? [{ id: 'udaya-lagna', heading: 'उदय लग्न — दिन भर उदय होने वाली राशि',
        text: 'पूर्व दिशा में उदय होने वाली राशि लगभग हर दो घंटे में बदलती है। विवाह और गृह प्रवेश के मुहूर्त अच्छे लग्न में चुने जाते हैं।',
        items: p.udayaLagna.map(l => ({ label: UDAYA_SIGNS_HI[UDAYA_SIGNS_EN.indexOf(l.name)] ?? l.name, value: winHi(l) })) }] : []),
      { id: 'avoid', heading: 'नया कार्य शुरू करने के लिए टालें', tone: 'care',
        text: 'नया कार्य शुरू करने के लिए पारंपरिक मार्गदर्शन — चल रहा कार्य जारी रख सकते हैं।',
        items: [
          { label: 'राहु काल', value: winHi(p.rahuKaal) },
          { label: 'गुलिक काल', value: winHi(p.gulikaKaal) },
          { label: 'यमगण्ड', value: winHi(p.yamaganda) },
          { label: 'दुर्मुहूर्त', value: winsHi(p.durMuhurtam) },
          { label: 'वर्ज्यम्', value: winsHi(p.varjyam) },
          ...(p.dishaShool ? [{ label: 'दिशा शूल', value: DISHA_HI[p.dishaShool] || p.dishaShool, note: 'आज इस दिशा में यात्रा शुरू करना पारंपरिक रूप से टाला जाता है' }] : []),
        ] },
      { id: 'choghadiya-day', heading: `दिन का चौघड़िया (सूर्योदय ${p.sunrise} → सूर्यास्त ${sunsetHi})`, items: choghHi(p.dayChoghadiya) },
      { id: 'choghadiya-night', heading: 'रात का चौघड़िया (सूर्यास्त → अगला सूर्योदय)', items: choghHi(p.nightChoghadiya) },
    ],
    faq: [
      { q: `आज ${city} में तिथि क्या है?`, a: `${dLong} को सूर्योदय (${p.sunrise}) के समय ${tithiHi(p)} तिथि है, ${hiEnd(p.tithiEnd)} तक। नक्षत्र ${nakHi(p)} है, ${hiEnd(p.nakshatraEnd)} तक।` },
      { q: `${dHi} को ${city} में राहु काल कब है?`, a: `राहु काल ${winHi(p.rahuKaal)}; गुलिक काल ${winHi(p.gulikaKaal)}; यमगण्ड ${winHi(p.yamaganda)}।` },
    ],
  };
}
