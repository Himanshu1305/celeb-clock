/**
 * Dec 2026 (family testing): the AI reading still slipped astrologer jargon into
 * plain-language sections — "Kendra and Trikona energies", "indicative strength",
 * "geometrically common", "activation window", "structural chart feature".
 * The prompt now asks for plain words; this deterministic pass is the safety net,
 * applied to every English reading (new AND cached) before it is shown or translated.
 * Only fixed phrases are rewritten, so grammar and the real placements stay intact.
 */
const RULES: Array<[RegExp, string]> = [
  [/\bKendra(?:s)?(?:\s*\([^)]*\))?\s+and\s+Trikona(?:s)?(?:\s*\([^)]*\))?\s+(?:energies|energy|houses|lords|forces)\b/gi, 'the houses of stability and the houses of luck'],
  [/\bKendra(?:s)?(?:\s*\([^)]*\))?\s+and\s+Trikona(?:s)?\b/gi, 'the houses of stability and luck'],
  [/\b(?:possessing|carrying|holding|with|has|having)\s+(?:a\s+)?(strong|moderate|modest|weak|good|high|low|fair)\s+indicative\s+strength\b/gi, 'which is $1'],
  [/\bcarrying\s+indicative\s+strength\s+that\b/gi, 'and that'],
  [/,?\s+(?:as|with|showing|giving it)\s+an?\s+(?:(?:strong|moderate|modest|weak|good|high|low|fair)\s+)?indicative\s+(?:Shadbala\s+)?strength\b/gi, ''],
  [/\bindicative\s+(?:Shadbala\s+)?strength\b/gi, 'strength'],
  [/\ban indicative\s+(?=classical|method|reading|measure)/gi, 'a '],
  [/\bindicative\s+(?=classical|method|reading|measure)/gi, ''],
  [/\bgeometrically common\b/gi, 'fairly common'],
  [/\b(?:next\s+)?(major\s+|upcoming\s+)?activation window\b/gi, 'next important period'],
  [/\b(?:next\s+)?major activation\b/gi, 'next important period'],
  [/\bstructural chart feature\b/gi, 'lifelong feature of your chart'],
  [/\bstructural\/permanent\b/gi, 'lifelong'],
  [/\bstrong dignity\b/gi, 'real strength'],
];

export function plainWords(text: string): string {
  if (typeof text !== 'string' || !text) return text;
  let t = text;
  for (const [re, to] of RULES) t = t.replace(re, to);
  // Tidy doubled words the rewrites can leave ("your next next important period").
  // Tidy only spaces/tabs — never newlines: chat replies and readings use paragraphs and "-" lists.
  return t.replace(/\b(next|the|a)[ \t]+\1\b/gi, '$1').replace(/\ban strength\b/gi, 'a strength').replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+([.,;])/g, '$1');
}

/** Apply to every string section of a reading object (non-strings untouched). */
export function plainReading<T extends Record<string, any> | null | undefined>(reading: T): T {
  if (!reading || typeof reading !== 'object') return reading;
  const out: Record<string, any> = { ...reading };
  for (const k of Object.keys(out)) if (typeof out[k] === 'string') out[k] = plainWords(out[k]);
  return out as T;
}
