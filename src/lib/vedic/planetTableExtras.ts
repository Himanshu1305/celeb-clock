/**
 * Dec 2026 — extra planet-table columns (nakshatra + pada, dignity, combust), computed
 * from the sidereal longitude the chart already carries, so they also work on charts
 * cached before the server started sending them.
 */
import { SIGNS, dignityAt, type Dignity, type PlanetSlug } from './planetPlacements';

export const NAKSHATRA_LIST = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishtha','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'] as const;
export const NAKSHATRA_HI: Record<string, string> = {'Ashwini':'अश्विनी','Bharani':'भरणी','Krittika':'कृत्तिका','Rohini':'रोहिणी','Mrigashira':'मृगशिरा','Ardra':'आर्द्रा','Punarvasu':'पुनर्वसु','Pushya':'पुष्य','Ashlesha':'आश्लेषा','Magha':'मघा','Purva Phalguni':'पूर्वाफाल्गुनी','Uttara Phalguni':'उत्तराफाल्गुनी','Hasta':'हस्त','Chitra':'चित्रा','Swati':'स्वाती','Vishakha':'विशाखा','Anuradha':'अनुराधा','Jyeshtha':'ज्येष्ठा','Mula':'मूल','Purva Ashadha':'पूर्वाषाढ़ा','Uttara Ashadha':'उत्तराषाढ़ा','Shravana':'श्रवण','Dhanishtha':'धनिष्ठा','Shatabhisha':'शतभिषा','Purva Bhadrapada':'पूर्वाभाद्रपदा','Uttara Bhadrapada':'उत्तराभाद्रपदा','Revati':'रेवती'};
export const PLANET_HI: Record<string, string> = { Sun: 'सूर्य', Moon: 'चंद्र', Mars: 'मंगल', Mercury: 'बुध', Jupiter: 'गुरु', Venus: 'शुक्र', Saturn: 'शनि', Rahu: 'राहु', Ketu: 'केतु' };
export const RASHI_HI = ['मेष','वृषभ','मिथुन','कर्क','सिंह','कन्या','तुला','वृश्चिक','धनु','मकर','कुंभ','मीन'];

const norm = (x: number) => ((x % 360) + 360) % 360;

export function nakshatraAt(siderealLon: number): { name: string; pada: number; slug: string } {
  const l = norm(siderealLon);
  const span = 360 / 27;
  const i = Math.min(26, Math.floor(l / span));
  const pada = Math.min(4, Math.floor((l - i * span) / (span / 4)) + 1);
  const name = NAKSHATRA_LIST[i];
  return { name, pada, slug: name.toLowerCase().replace(/\s+/g, '-') };
}

/** Degree-aware dignity, or null for an unknown planet name. Rahu/Ketu: null (traditions vary). */
export function planetDignity(name: string, siderealLon: number): Dignity | null {
  const slug = name.toLowerCase() as PlanetSlug;
  if (!['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'].includes(slug)) return null;
  const l = norm(siderealLon);
  const sign = SIGNS[Math.floor(l / 30)];
  return dignityAt(slug, sign.slug, l % 30);
}

// Classical combustion orbs (Surya Siddhanta), degrees from the Sun; retrograde Mercury/Venus use the smaller orb.
const ORB: Record<string, [number, number]> = { Moon: [12, 12], Mars: [17, 17], Mercury: [14, 12], Jupiter: [11, 11], Venus: [10, 8], Saturn: [15, 15] };
export function isCombust(name: string, lon: number, sunLon: number, retrograde = false): boolean {
  const o = ORB[name];
  if (!o) return false;
  const d = Math.abs(norm(lon - sunLon + 180) - 180);
  return d <= (retrograde ? o[1] : o[0]);
}

export const DIGNITY_SHORT: Record<string, { en: string; hi: string; tone: 'good' | 'plain' | 'care' }> = {
  exalted: { en: 'Exalted', hi: 'उच्च', tone: 'good' },
  moolatrikona: { en: 'Moolatrikona', hi: 'मूलत्रिकोण', tone: 'good' },
  own: { en: 'Own sign', hi: 'स्वराशि', tone: 'good' },
  'great-friend': { en: 'Great friend', hi: 'अधिमित्र', tone: 'plain' },
  friend: { en: 'Friendly', hi: 'मित्र राशि', tone: 'plain' },
  neutral: { en: 'Neutral', hi: 'सम राशि', tone: 'plain' },
  enemy: { en: 'Enemy sign', hi: 'शत्रु राशि', tone: 'care' },
  debilitated: { en: 'Debilitated', hi: 'नीच', tone: 'care' },
  'neutral-node': { en: '—', hi: '—', tone: 'plain' },
};
