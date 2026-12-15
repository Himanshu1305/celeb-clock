/**
 * Dec 2026 (item 1) — "Based on" chips under each AI reading section.
 *
 * Deterministic, never written by the model: (1) the chart claims the text actually makes
 * that the accuracy checker CONFIRMED against the real chart (verifyReadingClaims → ok),
 * then (2) the section's anchor placements from the facts, so a section always shows what
 * it was read from even when the prose phrased it in a way the checker's patterns miss.
 * Computed on every response (not cached), so it also works on readings cached earlier.
 */
import type { ReadingFacts, GeneratedReading } from './readingPrompts';
import { READING_SECTION_KEYS } from './readingPrompts';
import { verifyReadingClaims } from './readingSpecificity';

export interface BasisChip { label: string; href?: string }
export type ReadingBasis = Partial<Record<(typeof READING_SECTION_KEYS)[number], BasisChip[]>>;

const ord = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'}`;
const MAX = 5;

export function buildReadingBasis(reading: Partial<GeneratedReading> | null | undefined, facts: ReadingFacts): ReadingBasis {
  const out: ReadingBasis = {};
  if (!facts) return out;
  const planet = (n: string) => facts.planets?.find(p => p.planet === n);
  const lordOf = (h: number) => facts.houseLords?.find(x => x.house === h);
  const pChip = (n: string): BasisChip | null => { const p = planet(n); return p ? { label: `${n} · ${p.sign}, ${ord(p.house)} house`, href: `/planet-in-house/${n.toLowerCase()}/${p.house}/` } : null; };
  const hChip = (h: number): BasisChip | null => { const l = lordOf(h); return l ? { label: `${ord(h)} house ${l.sign} · lord ${l.lord} in ${ord(l.lordHouse)}` } : null; };
  const dashaChip = (): BasisChip | null => facts.dasha ? { label: `${facts.dasha.maha}–${facts.dasha.antar} Dasha (running)` } : null;

  const anchors: Record<string, Array<BasisChip | null>> = {
    snapshot: [{ label: `${facts.lagna} Lagna` }, { label: `${facts.rashi} Moon` }, { label: `${facts.nakshatra?.name} Nakshatra, pada ${facts.nakshatra?.pada}`, href: facts.nakshatra?.name ? `/nakshatra/${facts.nakshatra.name.toLowerCase().replace(/\s+/g, '-')}/` : undefined }],
    career: [hChip(10), pChip('Sun'), pChip('Saturn')],
    relationships: [hChip(7), pChip('Venus'), facts.divisional?.navamsaVenus ? { label: `Navamsa Venus · ${facts.divisional.navamsaVenus}` } : null],
    health: [hChip(6), hChip(1), pChip('Moon')],
    money: [hChip(2), hChip(11), pChip('Jupiter')],
    family: [hChip(4), hChip(9), pChip('Moon')],
    rightNow: [dashaChip(), facts.dashaLord ? { label: `${facts.dashaLord.planet} · ${facts.dashaLord.sign}, ${ord(facts.dashaLord.house)} house`, href: `/planet-in-house/${facts.dashaLord.planet.toLowerCase()}/${facts.dashaLord.house}/` } : null],
    doshas: [
      facts.doshas?.mangal?.present ? { label: `Manglik: ${facts.doshas.mangal.cancelled ? 'cancelled' : facts.doshas.mangal.severityLabel}${facts.doshas.mangal.cause ? ` (${facts.doshas.mangal.cause})` : ''}`, href: '/manglik/' } : { label: 'Manglik: no' },
      facts.doshas?.sadeSati ? { label: `Sade Sati: ${facts.doshas.sadeSati.active ? facts.doshas.sadeSati.phase ?? 'running' : 'not now'}`, href: '/sade-sati/' } : null,
      facts.doshas?.kaalSarp?.present ? { label: `Kaal Sarp${facts.doshas.kaalSarp.isPartial ? ' (partial)' : ''}` } : null,
    ],
    divisional: [facts.divisional?.d9Moon ? { label: `Navamsa Moon · ${facts.divisional.d9Moon}`, href: '/divisional-charts/d9-navamsa/' } : null, facts.divisional?.d10Sun ? { label: `Dasamsa Sun · ${facts.divisional.d10Sun}`, href: '/divisional-charts/d10-dasamsa/' } : null],
  };

  let confirmed: ReturnType<typeof verifyReadingClaims>['byClaim'] = [];
  try { if (reading) confirmed = verifyReadingClaims(reading, facts).byClaim.filter(c => c.ok); } catch { /* chips fall back to anchors */ }

  for (const k of READING_SECTION_KEYS) {
    const chips: BasisChip[] = [];
    const seen = new Set<string>();
    const push = (c: BasisChip | null) => { if (!c || !c.label || seen.has(c.label.toLowerCase()) || chips.length >= MAX) return; seen.add(c.label.toLowerCase()); chips.push(c); };
    for (const c of confirmed.filter(x => x.section === k)) {
      if (c.type === 'planet→house') { const n = c.claimed.split(' ')[0]; push(pChip(n)); }
      else if (c.type === 'house→sign') push({ label: c.claimed.replace(' is ', ': ') });
      else if (c.type === 'navamsa→sign') push({ label: c.claimed.replace(' in ', ' · ') });
      else if (c.type === 'yoga-claim' && /IS detected/.test(c.actual)) push({ label: c.claimed.replace(' present', ''), href: '/yoga/' });
    }
    for (const a of anchors[k] ?? []) push(a);
    if (chips.length) out[k] = chips;
  }
  return out;
}
