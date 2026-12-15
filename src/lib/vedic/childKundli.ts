/**
 * Child (Bal) Kundli composer — Growth P2 (P2-2, improvements GP2-CHILD-KUNDLI).
 *
 * Builds a calm, parent-facing reading from the shared /api/kundali response
 * (client-side; no new engine). Rule 7 throughout — especially the health
 * section, which is "areas to care for" wellbeing guidance ONLY, never "your
 * child will be ill", never anything that could sway a medical decision, and
 * always points to the paediatrician. Temperament/learning/talents are gentle
 * tendencies, not labels; favourable periods are windows, never fixed events.
 */
import { GANA, NADI } from './nakshatraAttributes';
import { NAKSHATRA_AKSHARAS, aksharaForPada } from '@/data/nakshatraAksharas';
import { computeMoolDosha, type DoshaChartInput } from './moreDoshas';
import { planetDignity } from './planetTableExtras';

interface KundaliLike {
  rashi?: string;
  nakshatra?: { nakshatra: string; pada: number };
  planets?: Array<{ name: string; signIndex: number; house: number; longitude: number }>;
  dashaTimeline?: Array<{ lord: string; start: string; end: string; antardashas?: Array<{ lord: string; start: string; end: string }> }>;
}

export interface ChildSection { title: string; body: string }
export interface ChildKundli {
  temperament: ChildSection;
  learning: ChildSection;
  talents: ChildSection;
  health: ChildSection;      // wellbeing framing only
  favourablePeriods: ChildSection;
  nameLetters: { title: string; aksharas: string[]; note: string };
  doshas: ChildSection;
  support: ChildSection;      // how to support your child
  /** Dec 2026 additions (item 6). */
  calming: ChildSection;
  learningStyle: ChildSection;
  strengths: ChildSection;
  ageBands: { title: string; intro: string; bands: Array<{ ages: string; period: string; theme: string }> };
  milestones: ChildSection;
  notForChildren: ChildSection;
  disclaimer: string;
}

const GANA_TEMPERAMENT: Record<string, string> = {
  Deva: 'a gentle, cheerful and cooperative temperament — children with this birth star are often sensitive to harmony, kind-hearted and eager to please.',
  Manushya: 'a balanced, people-oriented temperament — a blend of drive and empathy, usually sociable and quick to find their place among others.',
  Rakshasa: 'a strong-willed, independent and determined temperament — plenty of energy and a mind of their own, which flourishes with clear, loving structure and good outlets.',
};

// Gentle, qualitative notes for a planet occupying the learning houses (4th/5th).
const LEARNING_NOTE: Record<string, string> = {
  Mercury: 'quick comprehension, language and numbers',
  Jupiter: 'a love of knowledge, ethics and the big picture',
  Venus: 'the arts, aesthetics and harmony',
  Moon: 'imagination, memory and emotional learning',
  Sun: 'confidence, leadership and a wish to shine',
  Mars: 'energy, courage and hands-on, practical learning',
  Saturn: 'patience, depth and a methodical, persevering style',
  Rahu: 'originality and an unconventional, curious streak',
  Ketu: 'intuition and a reflective, inward way of learning',
};

// Moon sign element → what tends to settle the child (Moon = mind and comfort).
const ELEMENT_OF = ['fire', 'earth', 'air', 'water', 'fire', 'earth', 'air', 'water', 'fire', 'earth', 'air', 'water'];
const CALM: Record<string, string> = {
  fire: 'a chance to burn off energy first — running, dancing, a quick game — and then a short, warm wind-down. Praise for effort lands well.',
  earth: 'routine and predictability: the same bedtime steps, food they know, a calm corner of their own. Sudden changes unsettle more than they show.',
  air: 'talking it through — naming the feeling, a story, a song. Being heard settles them faster than being told to calm down.',
  water: 'closeness and quiet: a cuddle, a soft voice, dim light, a favourite toy. They pick up the mood of the room, so a calm adult calms them.',
};
// Mercury's sign element → learning style.
const STYLE: Record<string, string> = {
  fire: 'hands-on and active — learning by doing, short bursts, a bit of challenge or a race against the clock',
  earth: 'step by step and practical — clear examples, real objects, repetition and a visible plan',
  air: 'through talking and questions — explaining it back, discussion, word games and reading aloud',
  water: 'through pictures, stories and feeling — drawings, mind-maps, and learning beside someone they trust',
};
const PLANET_ACTIVITY: Record<string, string> = {
  Sun: 'drama, public speaking, leading a small team', Moon: 'music, caring for plants or pets, storytelling',
  Mars: 'sport, martial arts, building and fixing things', Mercury: 'puzzles, languages, chess, writing',
  Jupiter: 'reading, quiz clubs, learning from elders', Venus: 'drawing, dance, music, crafts',
  Saturn: 'long projects — models, a garden, a collection',
};
const PERIOD_THEME: Record<string, string> = {
  Sun: 'confidence and finding their own voice', Moon: 'feelings, family closeness and imagination',
  Mars: 'energy, sport and courage', Mercury: 'language, numbers and curiosity', Jupiter: 'learning, values and good teachers',
  Venus: 'creativity, friendships and the arts', Saturn: 'discipline, patience and steady effort',
  Rahu: 'new interests, technology and change', Ketu: 'inner focus, quiet hobbies and depth',
};

const PLANET_TALENT: Record<string, string> = {
  Sun: 'leadership and performance', Moon: 'care, imagination and the public touch',
  Mars: 'sport, engineering and hands-on skill', Mercury: 'writing, speaking and problem-solving',
  Jupiter: 'teaching, counsel and philosophy', Venus: 'art, music and design',
  Saturn: 'craft, structure and long-form focus', Rahu: 'invention and bold new fields', Ketu: 'research and the intuitive arts',
};

/**
 * @param birthDate the child's date of birth (YYYY-MM-DD or ISO). Favourable periods are
 *   limited to childhood (birth → 18th birthday). Without it, the start of the Dasha
 *   timeline (always on/before birth) bounds the window, so it can only be shorter.
 */
export function buildChildKundli(data: KundaliLike, birthDate?: string): ChildKundli | null {
  const nak = data.nakshatra?.nakshatra;
  if (!nak || !data.planets?.length) return null;
  const gana = GANA[nak] || 'Manushya';
  const occ = (house: number) => data.planets!.filter(p => p.house === house).map(p => p.name);
  const fourth = occ(4), fifth = occ(5);

  const learningPlanets = [...new Set([...fourth, ...fifth])];
  const learningBody = learningPlanets.length
    ? `With ${learningPlanets.join(' and ')} touching the learning houses (4th foundation, 5th intelligence), your child\'s learning is coloured by ${learningPlanets.map(p => LEARNING_NOTE[p]).filter(Boolean).join('; ')}. Every child learns in their own way — treat this as a hint about what may come easily, not a limit.`
    : 'No planet sits directly in the learning houses, which simply means no single style dominates — a flexible learner. Follow what genuinely sparks their curiosity.';

  const talentPlanets = fifth.length ? fifth : (data.planets.find(p => p.house === 1) ? [data.planets.find(p => p.house === 1)!.name] : []);
  const talentBody = talentPlanets.length
    ? `The 5th house (creativity and self-expression) and the chart\'s prominent planets point gently toward ${talentPlanets.map(p => PLANET_TALENT[p]).filter(Boolean).join(', ')}. Offer a range of activities and watch which they light up with.`
    : 'A broad, open field of talents — the best approach is variety, letting their own enthusiasm reveal where they shine.';

  // Mool / gandanta note (calm) via the shared engine.
  const input: DoshaChartInput = { planets: data.planets.map(p => ({ name: p.name, signIndex: p.signIndex, house: p.house, longitude: p.longitude })), moonNakshatra: nak, moonPada: data.nakshatra!.pada };
  const mool = computeMoolDosha(input);
  const doshaBody = mool.present
    ? `Your child\'s Moon is in ${mool.nakshatra}, one of the six mool/gandanta birth stars. ${mool.detail} This has NO medical meaning and says nothing about your child\'s health — it is a cultural/astrological note only.`
    : `Your child\'s Moon is in ${nak}, not a mool/gandanta star, so there is no Mool-dosha consideration. The ${NADI[nak] || 'Adi'} Nadi is a matching factor for much later in life, nothing to act on now.`;

  // Favourable childhood periods from the Dasha (benefic framing, windows not events).
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmt = (iso: string) => { const d = new Date(iso); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const BENEFIC = new Set(['Jupiter', 'Venus', 'Mercury', 'Moon']);
  // Audit K4: only periods that fall in CHILDHOOD (birth → 18th birthday), clipped to it —
  // previously this listed the first benefic Mahadashas wherever they fell (ages 31–75 for P10).
  const timeline = data.dashaTimeline || [];
  const birthMs = birthDate && !Number.isNaN(Date.parse(birthDate)) ? Date.parse(birthDate) : (timeline.length ? Date.parse(timeline[0].start) : NaN);
  const adultMs = Number.isNaN(birthMs) ? NaN : (() => { const d = new Date(birthMs); d.setUTCFullYear(d.getUTCFullYear() + 18); return d.getTime(); })();
  const favWindows = Number.isNaN(birthMs) ? [] : timeline
    .filter(m => BENEFIC.has(m.lord) && Date.parse(m.end) > birthMs && Date.parse(m.start) < adultMs)
    .slice(0, 3)
    .map(m => {
      const s = Math.max(Date.parse(m.start), birthMs), e = Math.min(Date.parse(m.end), adultMs);
      const startTxt = s === birthMs ? `from birth` : fmt(new Date(s).toISOString());
      const endTxt = e === adultMs ? `age 18 (${fmt(new Date(e).toISOString())})` : fmt(new Date(e).toISOString());
      return `${m.lord} period (${startTxt} – ${endTxt}) — classically a supportive stretch for growth, confidence and learning`;
    });
  const favBody = favWindows.length
    ? `Looking at the running Vimshottari Dasha, some naturally supportive windows through childhood (up to age 18): ${favWindows.join('; ')}. These are gentle tailwinds, not fixed events — every period has its own gifts.`
    : 'The early Dasha periods set a steady tone; focus on consistency and warmth rather than any single "best" window.';

  const padaAkshara = aksharaForPada(nak, Number(data.nakshatra?.pada));

  // Dec 2026 (item 6) — richer, calm sections.
  const moonP = data.planets.find(p => p.name === 'Moon');
  const mercP = data.planets.find(p => p.name === 'Mercury');
  const moonEl = moonP ? ELEMENT_OF[(moonP.signIndex - 1 + 12) % 12] : 'water';
  const mercEl = mercP ? ELEMENT_OF[(mercP.signIndex - 1 + 12) % 12] : 'air';
  const strong = data.planets.filter(p => PLANET_ACTIVITY[p.name] && ['exalted', 'own', 'moolatrikona'].includes(planetDignity(p.name, p.longitude) ?? '')).map(p => p.name);
  const strengthPlanets = strong.length ? strong : talentPlanets.filter(p => PLANET_ACTIVITY[p]);
  const bands: Array<{ ages: string; period: string; theme: string }> = [];
  if (!Number.isNaN(birthMs)) {
    const yrs = (ms: number) => Math.max(0, Math.floor((ms - birthMs) / (365.25 * 86400_000)));
    for (const m of timeline) {
      for (const a of (m.antardashas ?? [{ lord: m.lord, start: m.start, end: m.end }])) {
        const s = Math.max(Date.parse(a.start), birthMs), e = Math.min(Date.parse(a.end), adultMs);
        if (e <= s || e - s < 200 * 86400_000) continue; // skip slivers under ~6 months
        bands.push({ ages: `${yrs(s)}–${Math.min(18, Math.max(yrs(s) + 1, Math.round((e - birthMs) / (365.25 * 86400_000))))}`, period: a.lord === m.lord ? `${m.lord}` : `${m.lord}–${a.lord}`, theme: PERIOD_THEME[a.lord] ?? 'steady growth' });
      }
    }
  }

  return {
    temperament: { title: 'Temperament', body: `Your child\'s Moon sits in ${data.rashi || 'their Moon sign'}, in the ${nak} birth star — a ${gana} (${gana === 'Deva' ? 'divine' : gana === 'Manushya' ? 'human' : 'intense'}) nature. This suggests ${GANA_TEMPERAMENT[gana]}` },
    learning: { title: 'Learning & education', body: learningBody },
    talents: { title: 'Natural talents', body: talentBody },
    health: { title: 'Health & wellbeing — areas to care for', body: `This is gentle wellbeing guidance, never a diagnosis or a prediction of illness. Like every child, yours thrives on steady sleep, nourishing food, active play and lots of warmth. ${gana === 'Rakshasa' ? 'With a high-energy birth star, plenty of physical outlets and a calm bedtime routine help most.' : gana === 'Deva' ? 'With a sensitive birth star, a gentle, reassuring routine and room to recharge help most.' : 'A balanced routine of activity and rest suits them well.'} Nothing here should influence any health decision — for anything at all about your child\'s health, your paediatrician is the only right source.` },
    favourablePeriods: { title: 'Favourable periods through childhood', body: favBody },
    // N5: only the birth pada's syllable applies (not all four of the Nakshatra's).
    nameLetters: padaAkshara
      ? { title: 'Auspicious name-starting sound', aksharas: [`${padaAkshara.en} (${padaAkshara.hi})`], note: `Your child was born in pada ${data.nakshatra!.pada} of ${nak}, so the traditional name-starting syllable is "${padaAkshara.en}" (${padaAkshara.hi}). It is a lovely custom, entirely optional.` }
      : { title: 'Auspicious name-starting sounds', aksharas: NAKSHATRA_AKSHARAS[nak] || [], note: `Traditionally a child born in ${nak} is given a name beginning with the sound of their birth pada (one of these four). It is a lovely custom, entirely optional.` },
    doshas: { title: 'Doshas — calmly', body: doshaBody },
    calming: { title: 'What helps them feel calm', body: `With the Moon — the mind and sense of comfort — in a ${moonEl} sign (${data.rashi || 'their Moon sign'}), what usually settles your child is ${CALM[moonEl]}` },
    learningStyle: { title: 'How they learn best', body: `Mercury, the planet of learning and speech, is in a ${mercEl} sign, which classically suggests a child who learns ${STYLE[mercEl]}. Try that way first when something isn't sticking. This is about style, never about marks or ability.` },
    strengths: { title: 'Strengths to nurture', body: strengthPlanets.length ? `${strengthPlanets.join(' and ')} ${strengthPlanets.length > 1 ? 'are' : 'is'} well placed in your child's chart. Activities that suit ${strengthPlanets.length > 1 ? 'them' : 'it'}: ${strengthPlanets.map(p => PLANET_ACTIVITY[p]).join('; ')}. Offer a taste of each and follow their joy.` : 'No single planet dominates — a well-rounded chart. Offer variety (sport, music, reading, making things) and let their enthusiasm choose.' },
    ageBands: { title: 'Childhood stretches, age by age', intro: 'The Dasha periods through childhood, each with the theme it classically brings forward. Gentle themes to lean into — never warnings, never fixed events.', bands: bands.slice(0, 12) },
    milestones: { title: 'Traditional milestones', body: 'Many families pick a good day (muhurat) for the Naamkaran (naming, often on the 11th or 12th day), Annaprashan (first rice, around 6 months) and Mundan (first haircut, often in the 1st or 3rd year). It is a lovely, optional custom — our free Muhurat finder lists suitable days near you.' },
    notForChildren: { title: 'What we deliberately leave out', body: 'We do not show Manglik dosha for children — it is only a marriage-matching factor and has no meaning for a child. We never predict illness or "difficult" childhood periods, and we do not recommend gemstones for children; tradition itself advises against them at this age.' },
    support: { title: 'How to support your child', body: `${gana === 'Deva' ? 'Lead with warmth and encouragement; this nature responds to gentleness far more than pressure, and needs reassurance that it is safe to be sensitive.' : gana === 'Rakshasa' ? 'Give clear, loving boundaries and real outlets for their big energy and strong will — channelled well, that intensity becomes drive and leadership.' : 'Balance encouragement with responsibility; this nature grows when trusted with real tasks and treated as capable.'} Above all, let their own enthusiasm lead — the chart is a starting hint, never a script for who your child must become.` },
    disclaimer: 'A Child (Bal) Kundli is a gentle, traditional lens on tendencies — never a fixed verdict on your child\'s future, abilities or health. It must never influence a medical, educational or parenting decision against your own judgement or your paediatrician\'s advice.',
  };
}
