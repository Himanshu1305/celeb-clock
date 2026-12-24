/**
 * Dec 2026 — the chart detail the AI astrologer chat was missing, benchmarked against the best
 * competitor answer (KundliGPT, tested 24 Dec 2026 with the same chart). Everything here is
 * COMPUTED, never written by the model:
 *   1. planetLines()   — each planet's sign, house, the houses it RULES from the Lagna, and
 *                        combust / vargottama / retrograde / exalted / debilitated / own sign.
 *   2. dashaTimeline() — the running Mahadasha + Antardasha with exact dates, and every
 *                        Pratyantardasha (3rd level) from today to +18 months, exact dates,
 *                        same validated Vimshottari proportions as the engine.
 *   3. transitEvents() — Jupiter / Saturn / Rahu / Ketu sign changes in the same span, exact
 *                        day, with the house from the Lagna and from the Moon, plus Sade Sati phases.
 * The chat may quote these EXACT dates (the exact-day guard allows any day listed here) — this
 * is what lets it say "Jupiter enters Karka on 25 January 2027" instead of "around early 2027".
 */
import type { BirthChartResult } from './calculateBirthChart';
import { RASHI_NAMES } from './engine/vedicEngine';
import { findIngress, transitSignIndex, type PlanetName } from './rashifal';

const LORD_OF_SIGN = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
const EXALT: Record<string, number> = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };
const DEBIL: Record<string, number> = { Sun: 6, Moon: 7, Mars: 3, Mercury: 11, Jupiter: 9, Venus: 5, Saturn: 0 };
const DASHA_ORDER = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
const DASHA_YEARS: Record<string, number> = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };
const YEAR_MS = 365.25 * 864e5;
/** Plain meaning of each house — so the chat can say "your 10th house (career)". */
export const HOUSE_MEANING = ['', 'self, body', 'money, family, speech', 'courage, effort, siblings', 'home, mother, property', 'children, studies, ideas', 'work, health, rivals, loans', 'spouse, partners, clients', 'sudden change, shared money', 'luck, father, guru, travel', 'career, status', 'income, gains, network', 'expenses, abroad, rest'];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "25 January 2027" (UTC date of the instant). */
export function fmtDay(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
const ord = (n: number) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

/** Houses (1–12) a planet rules, counted from the Lagna sign index (0-based). */
export function housesRuled(planet: string, lagnaIdx: number): number[] {
  const out: number[] = [];
  for (let h = 1; h <= 12; h++) if (LORD_OF_SIGN[(lagnaIdx + h - 1) % 12] === planet) out.push(h);
  return out;
}

export function planetLines(chart: BirthChartResult): string[] {
  const L = chart.lagna.rashiIndex;
  return chart.planets.map(p => {
    const si = p.signIndex - 1;
    const rules = housesRuled(p.name, L);
    const tags: string[] = [];
    if (EXALT[p.name] === si) tags.push('exalted');
    if (DEBIL[p.name] === si) tags.push('debilitated');
    if (LORD_OF_SIGN[si] === p.name) tags.push('own sign');
    if (p.navamsaSign && p.navamsaSign === p.sign) tags.push('vargottama (same sign in Navamsa — steady)');
    if (p.combust) tags.push('combust (too close to the Sun — results come late or with effort)');
    if (p.retrograde && p.name !== 'Rahu' && p.name !== 'Ketu') tags.push('retrograde');
    const rulesTxt = rules.length ? `; rules your ${rules.map(h => `${ord(h)} (${HOUSE_MEANING[h]})`).join(' and ')}` : '';
    return `${p.name}: ${p.sign} ${Math.floor(p.degreeInSign)}°, in your ${ord(p.house)} house (${HOUSE_MEANING[p.house]})${rulesTxt}${tags.length ? `; ${tags.join(', ')}` : ''}`;
  });
}

export interface TimelinePeriod { level: 'maha' | 'antar' | 'pratyantar'; lord: string; start: string; end: string }

/** Pratyantardashas inside one Antardasha (same proportional math as the engine). */
function pratyantars(antar: { lord: string; start: string; end: string }): TimelinePeriod[] {
  const out: TimelinePeriod[] = [];
  const startMs = new Date(antar.start).getTime();
  const antarYears = (new Date(antar.end).getTime() - startMs) / YEAR_MS;
  let cur = startMs;
  const i0 = DASHA_ORDER.indexOf(antar.lord);
  for (let k = 0; k < 9; k++) {
    const lord = DASHA_ORDER[(i0 + k) % 9];
    const len = antarYears * (DASHA_YEARS[lord] / 120) * YEAR_MS;
    out.push({ level: 'pratyantar', lord, start: new Date(cur).toISOString(), end: new Date(cur + len).toISOString() });
    cur += len;
  }
  return out;
}

/** Running periods + every Antardasha / Pratyantardasha overlapping [now, now+months]. */
export function dashaTimeline(chart: BirthChartResult, now: Date, months = 18): { current: TimelinePeriod[]; upcoming: TimelinePeriod[] } {
  const tl = chart.dashaTimeline || [];
  const t0 = now.getTime(), t1 = t0 + months * 30.44 * 864e5;
  const current: TimelinePeriod[] = [];
  const upcoming: TimelinePeriod[] = [];
  for (const md of tl) {
    const ms = new Date(md.start).getTime(), me = new Date(md.end).getTime();
    if (me <= t0 || ms >= t1) continue;
    if (ms <= t0 && me > t0) current.push({ level: 'maha', lord: md.lord, start: md.start, end: md.end });
    else upcoming.push({ level: 'maha', lord: md.lord, start: md.start, end: md.end });
    for (const ad of md.antardashas) {
      const as = new Date(ad.start).getTime(), ae = new Date(ad.end).getTime();
      if (ae <= t0 || as >= t1) continue;
      if (as <= t0 && ae > t0) current.push({ level: 'antar', lord: ad.lord, start: ad.start, end: ad.end });
      else upcoming.push({ level: 'antar', lord: ad.lord, start: ad.start, end: ad.end });
      for (const pd of pratyantars(ad)) {
        const ps = new Date(pd.start).getTime(), pe = new Date(pd.end).getTime();
        if (pe <= t0 || ps >= t1) continue;
        if (ps <= t0 && pe > t0) current.push(pd); else upcoming.push(pd);
      }
    }
  }
  upcoming.sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  return { current, upcoming };
}

export interface TransitEvent { date: string; text: string }

/** Slow-planet sign changes (exact day) and Sade Sati phase changes in [now, now+months]. */
export function transitEvents(chart: BirthChartResult, now: Date, months = 18): TransitEvent[] {
  const L = chart.lagna.rashiIndex;
  const moon = chart.planets.find(p => p.name === 'Moon');
  const M = moon ? moon.signIndex - 1 : -1;
  const end = new Date(now.getTime() + months * 30.44 * 864e5);
  const out: TransitEvent[] = [];
  const houseFrom = (si: number, base: number) => ((si - base + 12) % 12) + 1;
  const sadePhase = (si: number) => {
    if (M < 0) return null;
    const h = houseFrom(si, M);
    return h === 12 ? 'rising phase' : h === 1 ? 'peak phase' : h === 2 ? 'setting phase' : null;
  };
  for (const planet of ['Jupiter', 'Saturn', 'Rahu'] as PlanetName[]) {
    let cursor = new Date(now.getTime());
    let prevSign = transitSignIndex(planet, cursor);
    for (let guard = 0; guard < 6; guard++) {
      let ing: { signIndex: number; dateISO: string } | null = null;
      try { ing = findIngress(planet, cursor, end); } catch { ing = null; }
      if (!ing) break;
      const si = ing.signIndex;
      const date = fmtDay(`${ing.dateISO}T12:00:00Z`);
      const bits = [`${planet} moves into ${RASHI_NAMES[si]} — your ${ord(houseFrom(si, L))} house from the Lagna (${HOUSE_MEANING[houseFrom(si, L)]}), ${ord(houseFrom(si, M))} from the Moon`];
      if (planet === 'Rahu') {
        const ki = (si + 6) % 12;
        bits.push(`Ketu moves into ${RASHI_NAMES[ki]} (${ord(houseFrom(ki, L))} from the Lagna)`);
      }
      if (planet === 'Saturn') {
        const before = sadePhase(prevSign), after = sadePhase(si);
        if (before !== after) bits.push(after ? `Sade Sati ${after} begins` : before ? 'Sade Sati ends' : '');
        if (before && after && before !== after) bits.push(`the ${before} of Sade Sati ends`);
        if (M >= 0 && [4, 8].includes(houseFrom(si, M))) bits.push(`Shani Dhaiya (${ord(houseFrom(si, M))} from the Moon) begins`);
      }
      out.push({ date: ing.dateISO, text: `${date}: ${bits.filter(Boolean).join('; ')}` });
      prevSign = si;
      cursor = new Date(new Date(`${ing.dateISO}T12:00:00Z`).getTime() + 2 * 864e5);
      if (cursor >= end) break;
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** The prompt block, plus every day/month it mentions (for the date guards). */
export function chatTimelineBlock(chart: BirthChartResult, now: Date, months = 18): { block: string; days: string[]; monthYears: string[] } {
  const L = chart.lagna.rashiIndex;
  const lordInfo = (lord: string) => {
    if (lord === 'Rahu' || lord === 'Ketu') {
      const p = chart.planets.find(x => x.name === lord);
      return p ? ` (sits in your ${ord(p.house)} house — ${HOUSE_MEANING[p.house]})` : '';
    }
    const p = chart.planets.find(x => x.name === lord);
    const r = housesRuled(lord, L);
    return ` (rules your ${r.map(h => `${ord(h)}`).join(' and ')}; sits in your ${p ? ord(p.house) : '?'} house)`;
  };
  const LV = { maha: 'Mahadasha', antar: 'Antardasha', pratyantar: 'Pratyantardasha' } as const;
  const { current, upcoming } = dashaTimeline(chart, now, months);
  const tr = transitEvents(chart, now, months);
  const lines: string[] = [];
  lines.push(`MONTH-BY-MONTH TIMELINE (computed for this chart, today to the next ${months} months — these EXACT dates may be quoted word for word; never change them):`);
  lines.push('- Running now:');
  for (const p of current) lines.push(`  - ${p.lord} ${LV[p.level]}: ${fmtDay(p.start)} to ${fmtDay(p.end)}${lordInfo(p.lord)}`);
  if (upcoming.length) {
    lines.push('- Coming periods:');
    for (const p of upcoming) lines.push(`  - ${fmtDay(p.start)} to ${fmtDay(p.end)}: ${p.lord} ${LV[p.level]}${lordInfo(p.lord)}`);
  }
  if (tr.length) {
    lines.push('- Slow-planet moves (transits):');
    for (const e of tr) lines.push(`  - ${e.text}`);
  }
  const block = lines.join('\n');
  const all = [...current, ...upcoming];
  const monthYears = new Set<string>();
  for (const p of all) for (const iso of [p.start, p.end]) { const d = new Date(iso); monthYears.add(`${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`); }
  for (const e of tr) { const d = new Date(`${e.date}T12:00:00Z`); monthYears.add(`${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`); }
  return { block, days: [block], monthYears: [...monthYears] };
}

