/**
 * Daily Panchang for a city — Growth P1-2 (+ P1-PANCHANG-CHOGHADIYA).
 *
 * Builds on the validated engine: the five limbs come from computePanchang
 * (reusing getSiderealLongitude for Sun/Moon); this module adds the parts a
 * visitor expects on a Panchang page — real sunrise/sunset for the city (via
 * astronomy-engine), Rahu Kaal / Gulika / Yamaganda windows from actual
 * daylight, and the day + night Choghadiya. All computed at request time.
 */
import { lagnaSpans, panchakaRahita, specialYogas, godhuli } from './panchangExtras';
import * as Astronomy from 'astronomy-engine';
import { computePanchang, PANCHANG_TABLES, lunarMonthAt, type Panchang, type MuhuratDayFn } from './panchang';
import { getSiderealLongitude } from './engine/vedicEngine';
import panchangCitiesData from '@/data/panchangCities.json';

export interface TimeWindow {
  name: string; start: string; end: string; quality: 'good' | 'neutral' | 'bad';
  /** True when the start / end clock time falls after local midnight (the next civil day). */
  startNextDay?: boolean; endNextDay?: boolean;
}

export interface DayPanchang extends Panchang {
  city: string;
  sunrise: string;      // local HH:MM
  sunset: string;
  rahuKaal: TimeWindow;
  gulikaKaal: TimeWindow;
  yamaganda: TimeWindow;
  dayChoghadiya: TimeWindow[];
  nightChoghadiya: TimeWindow[];
  /** When the sunrise limb ends, local "HH:MM", with " (next day)" if after local midnight. */
  tithiEnd: string;
  nakshatraEnd: string;
  yogaEnd: string;
  karanaEnd: string;
  /** Abhijit muhurta — the 8th of the 15 daytime muhurtas (midday). */
  abhijit: TimeWindow;
  /** False on Wednesday: Abhijit is not used then (it coincides with Dur Muhurtam; Drik shows "None"). */
  abhijitApplies: boolean;
  /** Brahma Muhurta — the 14th of the 15 muhurtas of the night that ends at this sunrise. */
  brahmaMuhurta: TimeWindow;
  /** Dur Muhurtam — one or two inauspicious muhurtas, fixed by weekday. */
  durMuhurtam: TimeWindow[];
  /** Varjyam (Tyajyam) — 4-ghati windows inside each Nakshatra, between sunrise and next sunrise. */
  varjyam: TimeWindow[];
  /** Amrit Kalam — 4-ghati auspicious windows inside each Nakshatra, between sunrise and next sunrise. */
  amritKalam: TimeWindow[];
  /** Length of daylight in minutes (sunrise → sunset), rounded. */
  dayLengthMin: number;
  /** Dec 2026 (Drik-parity): Hindu lunar month — Amanta (month ends at new moon) and Purnimanta (ends at full moon). */
  lunarMonthAmanta?: string;
  lunarMonthPurnimanta?: string;
  /** Dec 2026: Vikram Samvat and Shaka Samvat years (new year at Chaitra Shukla Pratipada). */
  vikramSamvat?: number;
  shakaSamvat?: number;
  /** Dec 2026: Moonrise / moonset on this local civil day ("HH:MM", or null when none that day). */
  moonrise?: string | null;
  moonset?: string | null;
  /** Dec 2026: Disha Shool — the direction to avoid starting a journey in today (fixed by weekday). */
  dishaShool?: string;
  /** Dec 2026: twilight windows and the midnight muhurta. */
  pratahSandhya?: TimeWindow;
  sayahnaSandhya?: TimeWindow;
  nishita?: TimeWindow;
  /** Dec 2026 (Drik-parity): special yogas of the day (Sarvartha Siddhi, Amrit Siddhi, Ravi Yoga, …). name = SpecialYogaKey. */
  specialYogas?: TimeWindow[];
  /** Dec 2026: Panchaka Rahita Muhurta segments, sunrise → next sunrise. name = PanchakaKind. */
  panchakaRahita?: TimeWindow[];
  /** Dec 2026: Udaya Lagna — the rising sign through the day. name = Sanskrit sign name. */
  udayaLagna?: TimeWindow[];
  /** Dec 2026: Godhuli Muhurta (evening "cow-dust" time). */
  godhuli?: TimeWindow;
  /** B14 F5: set on polar day / night. sunrise, sunset and every time window are then placeholders (06:00/18:00) and must not be shown; the limbs are read at 06:00 local. */
  polar?: PolarKind;
}

const sunMoon = (d: Date) => ({ sun: getSiderealLongitude('Sun', d, 'drik'), moon: getSiderealLongitude('Moon', d, 'drik') });
const elong = (d: Date) => { const x = sunMoon(d); return x.moon - x.sun; };

/** Round an instant to the nearest whole minute (Drik-style HH:MM, not truncated seconds). */
const roundMin = (utc: Date) => new Date(Math.round(utc.getTime() / 60000) * 60000);
/** Local civil date (YYYY-MM-DD) of an instant, after rounding to the minute. */
const localDay = (utc: Date, tz: number) => new Date(roundMin(utc).getTime() + tz * 3600000).toISOString().slice(0, 10);

function fmtLocal(utc: Date, tzOffsetHours: number): string {
  const local = new Date(roundMin(utc).getTime() + tzOffsetHours * 3600 * 1000);
  return `${String(local.getUTCHours()).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')}`;
}

/** Polar day (the Sun never sets that local day) or polar night (it never rises). */
export type PolarKind = 'day' | 'night';

/**
 * Real sunrise/sunset (UTC Date objects) for a date + location.
 * B14 F5: when the Sun does not rise (polar night) or does not set (polar day) during
 * that local day, `polar` is set and rise/set are only 06:00/18:00 local PLACEHOLDERS
 * (kept so the limbs can still be read at a fixed hour) — callers must NOT show them,
 * nor any window derived from them, as real times.
 */
export function sunriseSunset(date: Date, lat: number, lon: number, tzOffsetHours: number): { rise: Date; set: Date; nextRise: Date; prevSet: Date; polar?: PolarKind } {
  const observer = new Astronomy.Observer(lat, lon, 0);
  // Start searching from local midnight expressed in UTC.
  const localMidnightUTC = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0) - tzOffsetHours * 3600 * 1000);
  const dayEnd = localMidnightUTC.getTime() + 86400000;
  let rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, localMidnightUTC, 2);
  // A sunrise found only on a LATER local day means none today (polar night / day).
  if (rise && rise.date.getTime() >= dayEnd) rise = null;
  const set = rise ? Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, rise.date, 2) : null;
  const nextRise = set ? Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, set.date, 2) : null;
  // The sunset before this sunrise (start of the night that this sunrise ends).
  const prevSet = rise ? Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, new Date(rise.date.getTime() - 86400000), 1) : null;
  let polar: PolarKind | undefined;
  if (!rise || !set) {
    const noon = new Date(localMidnightUTC.getTime() + 12 * 3600 * 1000);
    const eq = Astronomy.Equator(Astronomy.Body.Sun, noon, observer, true, true);
    polar = Astronomy.Horizon(noon, observer, eq.ra, eq.dec).altitude > 0 ? 'day' : 'night';
  }
  // Placeholders for polar day/night: 06:00/18:00 local (never shown as real times).
  const approxRise = new Date(localMidnightUTC.getTime() + 6 * 3600 * 1000);
  const approxSet = new Date(localMidnightUTC.getTime() + 18 * 3600 * 1000);
  const approxNext = new Date(localMidnightUTC.getTime() + 30 * 3600 * 1000);
  return {
    rise: rise ? rise.date : approxRise,
    set: set ? set.date : approxSet,
    nextRise: nextRise ? nextRise.date : approxNext,
    prevSet: prevSet && rise && prevSet.date.getTime() < rise.date.getTime() ? prevSet.date : new Date(approxSet.getTime() - 86400000),
    ...(polar ? { polar } : {}),
  };
}

// Choghadiya 7-name cycle (planetary order) and the day-start index by weekday.
// Choghadiya and weekday-window tables live in the pure ./panchang.ts (shared with the
// daily-page templates, which must not import the engine).
const { CHOGH_CYCLE, CHOGH_QUALITY, DAY_START_IDX, RAHU_PART, GULIKA_PART, YAMA_PART } = PANCHANG_TABLES;
export const WINDOW_PARTS = { rahu: RAHU_PART, gulika: GULIKA_PART, yama: YAMA_PART } as const;

function windowFromPart(part: number, rise: Date, dayMs: number, tz: number, name: string, quality: 'good' | 'neutral' | 'bad'): TimeWindow {
  const seg = dayMs / 8;
  const start = new Date(rise.getTime() + (part - 1) * seg);
  const end = new Date(start.getTime() + seg);
  return { name, start: fmtLocal(start, tz), end: fmtLocal(end, tz), quality };
}

// Day Choghadiyas follow CHOGH_CYCLE one step at a time; night Choghadiyas step
// FIVE places through it each slot (Shubh → Amrit → Char → Rog → Kaal → Labh →
// Udveg), the standard order used by Drik Panchang (round-2 audit T6).
function choghadiyaSet(startIdx: number, from: Date, totalMs: number, tz: number, step = 1): TimeWindow[] {
  const seg = totalMs / 8;
  const out: TimeWindow[] = [];
  for (let i = 0; i < 8; i++) {
    const name = CHOGH_CYCLE[(startIdx + i * step) % 7];
    const start = new Date(from.getTime() + i * seg);
    const end = new Date(start.getTime() + seg);
    out.push({ name, start: fmtLocal(start, tz), end: fmtLocal(end, tz), quality: CHOGH_QUALITY[name] });
  }
  return out;
}

/*
 * Limb boundaries (when a Tithi / Nakshatra / Yoga / Karana changes). Searched on a
 * UTC-hour grid and then bisected inside that hour, so the instant found for a given
 * boundary is the same no matter which city's sunrise the search started from — results
 * are deterministic (same input → same text) and can be cached across cities, which
 * keeps the 400-day daily precompute fast. Precision ~0.1 s.
 */
export type LimbKey = 'tithi' | 'nak' | 'yoga' | 'karana' | 'rashi';
const LIMBS: Record<LimbKey, { f: (d: Date) => number; unit: number }> = {
  tithi: { f: elong, unit: 12 },
  nak: { f: d => sunMoon(d).moon, unit: 360 / 27 },
  rashi: { f: d => getSiderealLongitude('Moon', d, 'drik'), unit: 30 },
  yoga: { f: d => { const x = sunMoon(d); return x.sun + x.moon; }, unit: 360 / 27 },
  karana: { f: elong, unit: 6 },
};
const HOUR = 3600000;
const limbIdx = (k: LimbKey, t: number) => Math.floor((((LIMBS[k].f(new Date(t)) % 360) + 360) % 360) / LIMBS[k].unit);
const hourIdxCache = new Map<string, number>();
const boundaryCache = new Map<string, number>();
function limbIdxAtHour(k: LimbKey, t: number): number {
  const key = `${k}:${t}`;
  let v = hourIdxCache.get(key);
  if (v === undefined) {
    if (hourIdxCache.size > 200000) hourIdxCache.clear();
    v = limbIdx(k, t);
    hourIdxCache.set(key, v);
  }
  return v;
}
/** The boundary inside the grid hour [b − 1 h, b]. */
function boundaryBefore(k: LimbKey, b: number): number {
  const key = `${k}:${b}`;
  const hit = boundaryCache.get(key);
  if (hit !== undefined) return hit;
  let lo = b - HOUR, hi = b;
  const cur = limbIdxAtHour(k, lo);
  for (let i = 0; i < 25; i++) { const mid = (lo + hi) / 2; if (limbIdx(k, mid) === cur) lo = mid; else hi = mid; }
  if (boundaryCache.size > 50000) boundaryCache.clear();
  boundaryCache.set(key, hi);
  return hi;
}
/** First instant after `from` at which the limb changes (when the current one ends). */
function limbEnd(from: Date, k: LimbKey): Date {
  const t = from.getTime();
  const cur = limbIdx(k, t);
  let h = Math.floor(t / HOUR) * HOUR + HOUR;
  for (let i = 0; i < 40; i++, h += HOUR) if (limbIdxAtHour(k, h) !== cur) return new Date(boundaryBefore(k, h));
  return new Date(h);
}
function fmtEnd(end: Date, rise: Date, tz: number): string {
  return fmtLocal(end, tz) + (localDay(end, tz) !== localDay(rise, tz) ? ' (next day)' : '');
}

/** A named window between two instants, flagged when either end is past local midnight. */
function windowAt(name: string, start: Date, end: Date, rise: Date, tz: number, quality: TimeWindow['quality']): TimeWindow {
  const day0 = localDay(rise, tz);
  const w: TimeWindow = { name, start: fmtLocal(start, tz), end: fmtLocal(end, tz), quality };
  if (localDay(start, tz) > day0) w.startNextDay = true;
  if (localDay(end, tz) > day0) w.endNextDay = true;
  return w;
}

/**
 * Batch 10 (Tarabalam / Chandrabalam): the Moon's Nakshatras or signs from sunrise to the
 * next sunrise, each with the instant it ends (the last one ends at or after `nextRise`).
 * Same deterministic boundary search as the limb end times.
 */
export function moonSpans(rise: Date, nextRise: Date, kind: 'nak' | 'rashi'): Array<{ idx: number; end: Date }> {
  return limbSpans(rise, nextRise, kind);
}
/** Dec 2026: the same span walk for any limb (Tithi spans are needed for Dwipushkar / Panchaka). */
export function limbSpans(rise: Date, nextRise: Date, kind: LimbKey): Array<{ idx: number; end: Date }> {
  const out: Array<{ idx: number; end: Date }> = [];
  let t = rise;
  for (let guard = 0; guard < 4; guard++) {
    const idx = limbIdx(kind, t.getTime());
    const end = limbEnd(t, kind);
    out.push({ idx, end });
    if (end.getTime() >= nextRise.getTime()) break;
    t = new Date(end.getTime() + 1000);
  }
  return out;
}

/** Last instant at or before `from` at which the limb changed (when the current one began). */
function limbStart(from: Date, k: LimbKey): Date {
  const t = from.getTime();
  const cur = limbIdx(k, t);
  let h = Math.floor(t / HOUR) * HOUR;
  for (let i = 0; i < 40; i++, h -= HOUR) if (limbIdxAtHour(k, h) !== cur) return new Date(boundaryBefore(k, h + HOUR));
  return new Date(h);
}

/*
 * Amrit Kalam and Varjyam (Tyajyam) start ghatis per Nakshatra (Ashwini → Revati),
 * out of the Nakshatra's 60 ghatis; each lasts 4 ghatis, scaled to that Nakshatra's
 * real length. Classical table as given in Karanam Ramakumar, "Panchangam
 * Calculations", transcribed in PyJHora src/jhora/const.py
 * (amrita_gadiya_varjyam_star_map, stored there as hours-of-24: ghati = h × 60/24) —
 * https://raw.githubusercontent.com/naturalstupid/PyJHora/main/src/jhora/const.py
 * (opened 25 Oct 2026). Mula has two Varjyam periods (20 and 56 ghatis).
 * Checked against Drik Panchang: Revati, 25 Oct 2026 → Varjyam 07:57–09:28 and
 * Amrit Kalam 17:05–18:36 IST (see panchangDrik.test.ts).
 */
const AMRIT_GHATI = [42, 48, 54, 52, 38, 35, 54, 44, 56, 54, 44, 42, 45, 44, 38, 38, 34, 38, 44, 48, 44, 34, 34, 42, 40, 48, 54];
const VARJYAM_GHATI: number[][] = [[50], [24], [30], [40], [14], [21], [30], [20], [32], [30], [20], [18], [21], [20], [14], [14], [10], [14], [20, 56], [24], [20], [10], [10], [18], [16], [24], [30]];

/*
 * Dur Muhurtam by weekday (Sun..Sat), as 0-based indexes into the 15 muhurtas of the
 * day (sunrise→sunset); Tuesday's second one is the 7th muhurta of the NIGHT (after
 * sunset, one night-muhurta long). Table as published by Drik Panchang, read off its
 * Delhi day pages for every weekday (25–31 Oct 2026, 14 Jan & 21 Jun 2027 — see
 * panchangDrik.test.ts): Sun 14th; Mon 9th+12th; Tue 4th + night 7th; Wed 8th;
 * Thu 6th+12th; Fri 4th+9th; Sat 1st+2nd. (Karanam Ramakumar's table, transcribed in
 * PyJHora drik.py, agrees except for Saturday, where it gives the 3rd; we follow Drik.)
 */
const DUR_DAY: number[][] = [[13], [8, 11], [3], [7], [5, 11], [3, 8], [0, 1]];
const DUR_TUESDAY_NIGHT = 6;

export interface DayWindowsLite {
  date: string; weekday: string; sunrise: string; sunset: string;
  rahuKaal: TimeWindow; gulikaKaal: TimeWindow; yamaganda: TimeWindow;
  /** B14 F5: polar day / night — the times above are placeholders, not real. */
  polar?: PolarKind;
}
const WEEKDAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/**
 * Sunrise/sunset and the three weekday windows only (no Moon work) — cheap enough
 * for a 7-day Rahu Kaal table. Same formulas as computeDayPanchang.
 */
export function dayWindowsLite(date: Date, lat: number, lon: number, tzOffsetHours: number): DayWindowsLite {
  const { rise, set, polar } = sunriseSunset(date, lat, lon, tzOffsetHours);
  const local = new Date(rise.getTime() + tzOffsetHours * 3600 * 1000);
  const weekday = local.getUTCDay();
  const dayMs = set.getTime() - rise.getTime();
  return {
    date: local.toISOString().slice(0, 10), weekday: WEEKDAY_EN[weekday],
    // B14 F6: a sunset after local midnight (e.g. Reykjavik in June) says "(next day)".
    sunrise: fmtLocal(rise, tzOffsetHours), sunset: fmtEnd(set, rise, tzOffsetHours),
    rahuKaal: windowFromPart(RAHU_PART[weekday], rise, dayMs, tzOffsetHours, 'Rahu Kaal', 'bad'),
    gulikaKaal: windowFromPart(GULIKA_PART[weekday], rise, dayMs, tzOffsetHours, 'Gulika Kaal', 'bad'),
    yamaganda: windowFromPart(YAMA_PART[weekday], rise, dayMs, tzOffsetHours, 'Yamaganda', 'bad'),
    ...(polar ? { polar } : {}),
  };
}

/**
 * B14 F2: the Muhurat finder's per-day context for a place — the real local sunrise (the
 * instant the limbs are read at), the UTC offset for THAT day (`tzFor`, DST-aware), and
 * Rahu Kalam from dayWindowsLite, i.e. exactly the window the Panchang page shows.
 * Polar day/night: limbs at the 06:00 placeholder, no Rahu Kalam, `polar` set.
 */
export function muhuratDayAtSunrise(lat: number, lon: number, tzFor: (y: number, m: number, d: number) => number): MuhuratDayFn {
  return (y, m, d) => {
    const tz = tzFor(y, m, d);
    const date = new Date(Date.UTC(y, m - 1, d, 12));
    const { rise } = sunriseSunset(date, lat, lon, tz);
    const w = dayWindowsLite(date, lat, lon, tz);
    return {
      at: rise, tz,
      rahuKalam: w.polar ? null : { start: w.rahuKaal.start, end: w.rahuKaal.end },
      ...(w.polar ? { polar: w.polar } : {}),
    };
  };
}

/**
 * Batch 10 (monthly Panchang calendar): the lean per-day values a month grid shows — local
 * sunrise / sunset, and the Tithi (0..29, Shukla Pratipada = 0) and Nakshatra (0..26) at
 * sunrise with the minute each ends (minutes since local midnight; ≥ 1440 = next day).
 * Same sunrise, limb and boundary code as computeDayPanchang, without the windows.
 */
export function dayLimbsLite(date: Date, lat: number, lon: number, tzOffsetHours: number): { rise: number; set: number; tithi: number; tithiEnd: number; nak: number; nakEnd: number; polar?: PolarKind } {
  const { rise, set, polar } = sunriseSunset(date, lat, lon, tzOffsetHours);
  const local = new Date(rise.getTime() + tzOffsetHours * 3600 * 1000);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - tzOffsetHours * 3600 * 1000;
  const rel = (t: Date) => Math.round((t.getTime() - midnight) / 60000);
  return {
    rise: rel(rise), set: rel(set),
    tithi: limbIdx('tithi', rise.getTime()), tithiEnd: rel(limbEnd(rise, 'tithi')),
    nak: limbIdx('nak', rise.getTime()), nakEnd: rel(limbEnd(rise, 'nak')),
    ...(polar ? { polar } : {}),
  };
}

const UDAYA_SIGNS = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
const LUNAR_MONTH_NAMES = ['Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada', 'Ashwina', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna'];
/** Disha Shool by weekday (Sun..Sat): Mon & Sat east, Tue & Wed north, Thu south, Fri & Sun west. */
const DISHA_SHOOL = ['West', 'East', 'North', 'North', 'South', 'West', 'East'];

/** Full daily Panchang for a city. `date` is the local calendar day (any time). */
export function computeDayPanchang(date: Date, lat: number, lon: number, tzOffsetHours: number, city: string): DayPanchang {
  // Evaluate the five limbs at local sunrise (the classical convention).
  // Polar day/night (F5): `rise` is a 06:00 local placeholder, flagged via `polar`.
  const { rise, set, nextRise, prevSet, polar } = sunriseSunset(date, lat, lon, tzOffsetHours);
  const base = computePanchang(rise, sunMoon, tzOffsetHours);

  // Local weekday of this sunrise (base.weekday is computed the same way).
  const weekday = new Date(rise.getTime() + tzOffsetHours * 3600 * 1000).getUTCDay();
  const dayMs = set.getTime() - rise.getTime();
  const nightMs = nextRise.getTime() - set.getTime();

  const rahuKaal = windowFromPart(RAHU_PART[weekday], rise, dayMs, tzOffsetHours, 'Rahu Kaal', 'bad');
  const gulikaKaal = windowFromPart(GULIKA_PART[weekday], rise, dayMs, tzOffsetHours, 'Gulika Kaal', 'bad');
  const yamaganda = windowFromPart(YAMA_PART[weekday], rise, dayMs, tzOffsetHours, 'Yamaganda', 'bad');

  const dayStart = DAY_START_IDX[weekday];
  const nightStart = (dayStart + 5) % 7;
  const tz = tzOffsetHours;
  const dayMuh = dayMs / 15;
  const nightMuh = nightMs / 15;

  // Brahma Muhurta: the 14th of the 15 muhurtas of the night that ends at this sunrise
  // (previous sunset → this sunrise), i.e. two night-muhurtas to one before sunrise.
  const prevNightMuh = (rise.getTime() - prevSet.getTime()) / 15;
  const brahmaMuhurta = windowAt('Brahma Muhurta', new Date(rise.getTime() - 2 * prevNightMuh), new Date(rise.getTime() - prevNightMuh), rise, tz, 'good');

  const durMuhurtam = DUR_DAY[weekday].map(i =>
    windowAt('Dur Muhurtam', new Date(rise.getTime() + i * dayMuh), new Date(rise.getTime() + (i + 1) * dayMuh), rise, tz, 'bad'));
  if (weekday === 2) {
    const s0 = set.getTime() + DUR_TUESDAY_NIGHT * nightMuh;
    durMuhurtam.push(windowAt('Dur Muhurtam', new Date(s0), new Date(s0 + nightMuh), rise, tz, 'bad'));
  }

  // Amrit Kalam / Varjyam for every Nakshatra that overlaps sunrise → next sunrise.
  const moonF = (d: Date) => sunMoon(d).moon;
  const NAK_UNIT = 360 / 27;
  const varjyam: TimeWindow[] = [];
  const amritKalam: TimeWindow[] = [];
  let nStart = limbStart(rise, 'nak');
  for (let guard = 0; guard < 4 && nStart.getTime() < nextRise.getTime(); guard++) {
    const nEnd = limbEnd(new Date(nStart.getTime() + 60000), 'nak');
    const nIdx = Math.floor((((moonF(new Date((nStart.getTime() + nEnd.getTime()) / 2)) % 360) + 360) % 360) / NAK_UNIT);
    const len = nEnd.getTime() - nStart.getTime();
    const add = (list: TimeWindow[], ghati: number, name: string, q: TimeWindow['quality']) => {
      const a = nStart.getTime() + (ghati / 60) * len;
      const b = a + (4 / 60) * len;
      if (b > rise.getTime() && a < nextRise.getTime()) list.push(windowAt(name, new Date(a), new Date(b), rise, tz, q));
    };
    for (const g of VARJYAM_GHATI[nIdx]) add(varjyam, g, 'Varjyam', 'bad');
    add(amritKalam, AMRIT_GHATI[nIdx], 'Amrit Kalam', 'good');
    nStart = nEnd;
  }

  // ── Dec 2026 (Drik-parity) extras ──
  const month = lunarMonthAt(rise, sunMoon);
  const amanta = (month.adhik ? 'Adhik ' : '') + month.name;
  // Purnimanta months end at the full moon, so in the Krishna paksha the name runs one month ahead.
  const purnimanta = base.paksha === 'Krishna' ? (month.adhik ? 'Adhik ' : '') + LUNAR_MONTH_NAMES[(LUNAR_MONTH_NAMES.indexOf(month.name) + 1) % 12] : amanta;
  const gYear = new Date(rise.getTime() + tz * 3600000).getUTCFullYear();
  const gMonth = new Date(rise.getTime() + tz * 3600000).getUTCMonth() + 1;
  // Before Chaitra Shukla Pratipada (Jan–Apr, still in Pausha/Magha/Phalguna) the old Samvat year runs.
  const beforeNewYear = gMonth <= 4 && ['Pausha', 'Magha', 'Phalguna'].includes(month.name);
  const vikramSamvat = gYear + (beforeNewYear ? 56 : 57);
  const shakaSamvat = gYear - (beforeNewYear ? 79 : 78);
  const observer = new Astronomy.Observer(lat, lon, 0);
  const moonEvt = (dir: 1 | -1) => {
    try {
      // Moon's centre at the horizon (altitude 0) — the convention Drik Panchang matches (and vrats/next.ts uses).
      // Drik's day runs sunrise → next sunrise: the first moonrise / moonset after this sunrise.
      const r = Astronomy.SearchAltitude(Astronomy.Body.Moon, observer, dir, rise, 1.2, 0);
      return r && r.date.getTime() < nextRise.getTime() ? fmtEnd(r.date, rise, tz) : null;
    } catch { return null; }
  };
  const nightMuhNow = nightMs / 15;

  // Dec 2026 (Drik-parity): special yogas, Panchaka Rahita, Udaya Lagna, Godhuli.
  let extras: Partial<DayPanchang> = {};
  if (!polar) {
    try {
      const tithis = limbSpans(rise, nextRise, 'tithi');
      const naks = limbSpans(rise, nextRise, 'nak');
      const lagnas = lagnaSpans(rise, nextRise, lat, lon);
      const W = (name: string, a: Date, b: Date, q: TimeWindow['quality']) => windowAt(name, a, b, rise, tz, q);
      extras = {
        specialYogas: specialYogas(rise, nextRise, weekday, tithis, naks).map(y => W(y.key, y.start, y.end, 'good')),
        // Slivers under 90 s at a boundary are dropped (Drik does not list them).
        panchakaRahita: panchakaRahita(rise, nextRise, weekday, tithis, naks, lagnas).filter(p => p.end.getTime() - p.start.getTime() >= 90_000).map(p => W(p.kind, p.start, p.end, p.kind === 'good' ? 'good' : 'bad')),
        // The 12 signs that rise through this Vedic day (Drik lists 12, starting with the one up at sunrise).
        udayaLagna: lagnas.filter(l => l.start.getTime() < nextRise.getTime()).slice(0, 12).map(l => W(UDAYA_SIGNS[l.sign], l.start, l.end, 'neutral')),
      };
      const g = godhuli(set, nextRise, lat, lon);
      extras.godhuli = W('Godhuli Muhurta', g.start, g.end, 'good');
    } catch { extras = {}; }
  }

  return {
    ...extras,
    ...base,
    city,
    lunarMonthAmanta: amanta,
    lunarMonthPurnimanta: purnimanta,
    vikramSamvat,
    shakaSamvat,
    moonrise: polar ? null : moonEvt(1),
    moonset: polar ? null : moonEvt(-1),
    dishaShool: DISHA_SHOOL[weekday],
    pratahSandhya: windowAt('Pratah Sandhya', new Date(rise.getTime() - 1.5 * prevNightMuh), rise, rise, tz, 'good'),
    sayahnaSandhya: windowAt('Sayahna Sandhya', set, new Date(set.getTime() + 1.5 * nightMuhNow), rise, tz, 'good'),
    nishita: windowAt('Nishita Muhurta', new Date(set.getTime() + 7 * nightMuhNow), new Date(set.getTime() + 8 * nightMuhNow), rise, tz, 'good'),
    sunrise: fmtLocal(rise, tzOffsetHours),
    sunset: fmtEnd(set, rise, tzOffsetHours), // F6: "00:04 (next day)" past local midnight
    rahuKaal,
    gulikaKaal,
    yamaganda,
    dayChoghadiya: choghadiyaSet(dayStart, rise, dayMs, tzOffsetHours),
    nightChoghadiya: choghadiyaSet(nightStart, set, nightMs, tzOffsetHours, 5),
    tithiEnd: fmtEnd(limbEnd(rise, 'tithi'), rise, tzOffsetHours),
    nakshatraEnd: fmtEnd(limbEnd(rise, 'nak'), rise, tzOffsetHours),
    yogaEnd: fmtEnd(limbEnd(rise, 'yoga'), rise, tzOffsetHours),
    karanaEnd: fmtEnd(limbEnd(rise, 'karana'), rise, tzOffsetHours),
    abhijit: {
      name: 'Abhijit Muhurta',
      start: fmtLocal(new Date(rise.getTime() + dayMs * 7 / 15), tzOffsetHours),
      end: fmtLocal(new Date(rise.getTime() + dayMs * 8 / 15), tzOffsetHours),
      quality: 'good',
    },
    abhijitApplies: weekday !== 3,
    brahmaMuhurta,
    durMuhurtam,
    varjyam: varjyam.sort((a, b) => Number(!!a.startNextDay) - Number(!!b.startNextDay) || a.start.localeCompare(b.start)),
    amritKalam: amritKalam.sort((a, b) => Number(!!a.startNextDay) - Number(!!b.startNextDay) || a.start.localeCompare(b.start)),
    dayLengthMin: Math.round(dayMs / 60000),
    ...(polar ? { polar } : {}),
  };
}

/**
 * Built-in Panchang cities: the 50 most-populated Indian cities (Census of India 2011,
 * via Wikipedia "List of cities in India by population") — see the `_source` note in
 * src/data/panchangCities.json. Delhi stays first (the default city). All are on IST.
 */
export interface PanchangCity { slug: string; name: string; state: string; rank: number; population2011: number; lat: number; lon: number; tz: number }
const RAW_CITIES = (panchangCitiesData as { cities: Array<Omit<PanchangCity, 'tz'>> }).cities;
export const PANCHANG_CITIES: PanchangCity[] = [
  ...RAW_CITIES.filter(c => c.slug === 'delhi'),
  ...RAW_CITIES.filter(c => c.slug !== 'delhi'),
].map(c => ({ ...c, tz: 5.5 }));

export const panchangCityBySlug = (slug: string | undefined): PanchangCity | undefined =>
  slug ? PANCHANG_CITIES.find(c => c.slug === slug) : undefined;

/** Today's local calendar date (YYYY-MM-DD) for a fixed UTC offset in hours. */
export function localDateKey(tzOffsetHours: number, now: number = Date.now()): string {
  return new Date(now + tzOffsetHours * 3600000).toISOString().slice(0, 10);
}
/** Shift a YYYY-MM-DD key by whole days. */
export function addDaysKey(key: string, n: number): string {
  const d = new Date(key + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** A valid YYYY-MM-DD between 1900 and 2100 (the engine's comfortable range). */
export function isValidDateKey(key: string | null | undefined): key is string {
  if (!key || !DATE_KEY_RE.test(key)) return false;
  const d = new Date(key + 'T12:00:00Z');
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== key) return false;
  const y = d.getUTCFullYear();
  return y >= 1900 && y <= 2100;
}

/** Great-circle distance in km (for "nearby cities" links). */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function nearestCities(c: { slug?: string; lat: number; lon: number }, n = 4): PanchangCity[] {
  return PANCHANG_CITIES.filter(x => x.slug !== c.slug)
    .map(x => ({ x, d: distanceKm(c, x) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map(o => o.x);
}
