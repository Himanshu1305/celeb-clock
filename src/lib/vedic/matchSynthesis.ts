/**
 * Matching narrative SYNTHESIS (Part M, Part 2) — applies the D-Fix2 method to
 * Kundali Matching: the report already states 8 correct, individually-computed
 * Koota facts, but never connects them. This adds a short "Overall reading" that
 *   1) reasons from the two most heavily-weighted factors (Nadi, Bhakoot),
 *   2) connects multiple Kootas into an explicit trade-off (not adjacent bullets),
 *   3) lands on a calibrated, decisive-but-not-guaranteed conclusion, and
 *   4) cites the real marriage-timing overlap where present.
 *
 * DETERMINISTIC (no LLM): every sentence is computed from the same GunaMilanResult
 * the page already shows, so accuracy is guaranteed by construction — and
 * `verifyMatchSynthesis` independently re-derives the facts as a safety net,
 * matching the accuracy-checker pattern used by the readings (D-Fix / Part G).
 *
 * Tone matches the project standard: doshas are "an area to be mindful of", never
 * alarm; compatibility is described as patterns of ease/effort, never a prediction
 * of success or failure.
 */
import type { GunaMilanResult, KootaDetail } from './matchmaking';

export interface MatchSynthesisInput {
  gunaMilan: GunaMilanResult;
  overlaps?: Array<{ range: string }>;
  /** M1: one or both people under 18 — no marriage-timing sentence. */
  minor?: boolean;
  /** Dec 2026: each person's own next favourable window (range text), shown with the joint ones. */
  nextWindows?: { a?: string | null; b?: string | null };
}
export interface MatchSections {
  summary: string[];
  bright: string[];
  watch: string[];
  todo: string[];
  optionalFaith: string;
  when: string;
}
export interface MatchSynthesis {
  verdict: string;
  paragraphs: string[];
  /** Dec 2026: the same reading split into sections (Bright spots / Things to watch / What to do / When). */
  sections?: MatchSections;
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const OPTIONAL_FAITH = 'If it suits your faith: offering prayers together to Shiva and Parvati on Mondays is a traditional practice for harmony in marriage.';

const ACCEPT = 18; // classical "acceptable" line out of 36

/** Plain-language gloss of what each Koota speaks to. */
const GLOSS: Record<string, string> = {
  varna: 'shared work ethic and values',
  vashya: 'natural mutual pull and influence',
  tara: 'birth-star fortune for health and luck',
  yoni: 'instinctive and physical rhythm',
  graha_maitri: 'mental and psychological rapport',
  gana: 'day-to-day temperament',
  bhakoot: 'emotional and financial harmony',
  nadi: 'health and constitutional compatibility',
};

/** Dec 2026: one concrete thing to DO for a weak area (plain words, no fear, no health conditions). */
const ACTION: Record<string, string> = {
  varna: 'agree early on how each of you sees work, money and duty, so values never turn into a silent fight',
  vashya: 'decide big things together instead of one person always leading — take turns on who chooses',
  tara: 'keep regular check-ups for both of you, and start big things (a move, a business, the wedding) on a good date',
  yoni: 'make unhurried time for closeness and affection, and do not let routine crowd it out',
  graha_maitri: 'talk through how each of you thinks before a big decision — never assume the other agrees',
  gana: 'agree on daily routines (sleep, food, social time) early — small differences add up',
  bhakoot: 'keep money open: a shared budget, joint savings goals, and a talk before any big spend or family decision',
  nadi: 'regular check-ups for both of you, and care for each other\u2019s routines — sleep, food and rest',
};

const byKey = (r: GunaMilanResult): Record<string, KootaDetail> =>
  Object.fromEntries(r.kootas.map(k => [k.key, k]));

const joinNames = (arr: { name: string }[]) => arr.map(d => d.name).join(' and ');

/** Build the synthesis. Pure + deterministic. */
export function buildMatchSynthesis({ gunaMilan, overlaps = [], minor = false, nextWindows }: MatchSynthesisInput): MatchSynthesis {
  const r = gunaMilan;
  const k = byKey(r);
  const nadiK = k.nadi, bhakootK = k.bhakoot;
  const nadiDosha = r.doshas.find(d => d.name === 'Nadi Dosha');
  // A CANCELLED Nadi dosha (koota scores 0 but is classically neutralised) is not a
  // standing affliction; Bhakoot has no cancellation mechanism, so score 0 counts.
  const nadiRealAffl = nadiK.score === 0 && !nadiDosha?.cancelled;
  const bhakootRealAffl = bhakootK.score === 0;
  const heavyRealAffl = [nadiRealAffl, bhakootRealAffl].filter(Boolean).length;
  const heavySat = [nadiK, bhakootK].filter(x => x && x.score === x.max);
  const lighter = r.kootas.filter(x => !x.heavy);
  const strongest = [...lighter].sort((a, b) => (b.score / b.max) - (a.score / a.max) || b.max - a.max)[0];
  const weakest = [...lighter].sort((a, b) => (a.score / a.max) - (b.score / b.max) || a.score - b.score)[0];
  const uncancelled = r.doshas.filter(d => d.present && !d.cancelled);
  const cancelledPresent = r.doshas.filter(d => d.present && d.cancelled);
  const total = r.total;
  const many = uncancelled.length > 1;

  // ── Verdict — score band FIRST (M6), then doshas ────────────────────────────
  let verdict: string;
  const strong = total >= 24 && heavyRealAffl === 0 && !uncancelled.length;
  if (total < ACCEPT) {
    verdict = `A more challenging match — ${total}/36 (${r.compatibility}), below the classical ${ACCEPT}-point line: the compatibility here rewards deliberate effort more than an easy-flowing pairing would.`
      + (uncancelled.length ? ` ${joinNames(uncancelled)} ${many ? 'are' : 'is'} also present.` : '');
  } else if (strong) {
    verdict = `A strong match — ${total}/36 (${r.compatibility}). The classical picture is genuinely favourable, and the factors that carry the most weight are on side.`;
  } else if (uncancelled.length) {
    verdict = `A mixed but honest picture — ${total}/36 (${r.compatibility}). Real strengths sit alongside ${joinNames(uncancelled)} — ${many ? 'the areas that ask' : 'the one area that asks'} for conscious attention rather than worry.`;
  } else {
    verdict = `A workable match — ${total}/36 (${r.compatibility}), above the classical ${ACCEPT}-point line, with no uncancelled dosha left standing.`;
  }

  // ── Paragraph 1: reason from the two heaviest factors (Nadi 8, Bhakoot 7) ────
  let p1: string;
  if (heavySat.length === 2) {
    p1 = `The two most heavily weighted factors — Nadi (8 points, ${GLOSS.nadi}) and Bhakoot (7 points, ${GLOSS.bhakoot}) — are both fully satisfied. The Ashtakoota system deliberately loads these two above all the others, so both being clean matters more than the ${total}/36 total alone suggests: the single largest classical risks simply aren't on the table here.`;
  } else {
    const parts: string[] = [];
    if (nadiK.score === 0) {
      const d = r.doshas.find(x => x.name === 'Nadi Dosha');
      const soft = d?.cancelled
        ? ' Because it is classically cancelled here, its weight is considerably reduced.'
        : ' Traditionally this is the area to approach most consciously — a pattern to be mindful of, not a verdict on the relationship.';
      parts.push(`Nadi — the heaviest factor of all (8 points, ${GLOSS.nadi}) — shows a Nadi Dosha. Put plainly rather than fearfully: ${d?.reason}${soft}`);
    } else {
      parts.push(`Nadi, the heaviest factor (8 points, ${GLOSS.nadi}), is fully satisfied — the single strongest classical signal is on side.`);
    }
    if (bhakootK.score === 0) {
      const alsoWord = nadiK.score === 0 ? 'also ' : '';
      const bd = r.doshas.find(x => x.name === 'Bhakoot Dosha');
      const sits = (bhakootK.explanation.match(/sit (\d+\w\w and \d+\w\w) from each other/) || [])[1];
      parts.push(bd?.cancelled
        ? `Bhakoot (7 points, ${GLOSS.bhakoot}) ${alsoWord}scores 0 because the two Moon signs sit ${sits || 'in an unfavourable pair'} from each other (a Bhakoot Dosha) — but the dosha is cancelled here, because the two Moon-sign lords are friends. Treat it as a light point, not a red flag.`
        : `Bhakoot (7 points, ${GLOSS.bhakoot}) ${alsoWord}scores 0 with a Bhakoot Dosha that is not cancelled — this is the main area to work on: money, savings and big family decisions.`);
    } else {
      parts.push(`Bhakoot (7 points, ${GLOSS.bhakoot}) is intact.`);
    }
    p1 = parts.join(' ');
  }

  // ── Paragraph 2: connect the lighter Kootas as an explicit trade-off ─────────
  let p2: string;
  if (lighter.length && lighter.every(x => x.score === x.max)) {
    // M9: never call a full-score koota "the softer spot".
    p2 = `Beyond the heavyweights, all six lighter factors score in full — there is no softer spot among them.`;
  } else if (!strongest || !weakest || strongest.key === weakest.key) {
    p2 = `Among the lighter factors, the scores sit at a similar level, so no single one dominates the everyday texture of the match.`;
  } else {
    p2 = `Among the other six factors, ${strongest.label} (${strongest.score}/${strongest.max}) is your strongest point — ${GLOSS[strongest.key]} comes easily to you two. ${weakest.label} (${weakest.score}/${weakest.max}) is the weakest — ${GLOSS[weakest.key]} will need more effort.`;
  }

  // ── Paragraph 3: calibrated conclusion + real timing overlap ─────────────────
  let conclusion: string;
  if (total < ACCEPT) {
    conclusion = uncancelled.length
      ? `Taken together, this match sits below the classical comfort line, and ${joinNames(uncancelled)} ${many ? 'are the specific things' : 'is the specific thing'} to work with honestly rather than a reason for alarm; it can work, but with more conscious effort than a higher score would ask.`
      : `Taken together, this is a genuinely mixed match that sits below the classical comfort line; it can absolutely work, but with more conscious effort in the weaker areas than a higher score would ask.`;
  } else if (strong) {
    conclusion = heavySat.length === 2
      ? `Taken together, this reads as a genuinely strong pairing: both of the heaviest factors are satisfied and the lighter ones lean positive.`
      : `Taken together, this reads as a genuinely strong pairing: the one heavyweight concern is cancelled, and the rest of the chart leans positive.`;
  } else if (uncancelled.length) {
    conclusion = `Taken together, this is a real but uneven match — the strengths are genuine, and ${joinNames(uncancelled)} ${many ? 'are the specific things' : 'is the specific thing'} to work with honestly rather than a reason for alarm.`;
  } else {
    conclusion = `Taken together, this is a workable, above-threshold match with no dosha left standing — solid ground, with the weaker areas above worth some attention.`;
  }
  // Nadi and Bhakoot cancellations are already explained in paragraph 1 — only note the others here.
  const otherCancelled = cancelledPresent.filter(d => d.name !== 'Bhakoot Dosha' && d.name !== 'Nadi Dosha');
  const cancelNote = otherCancelled.length
    ? ` Note too that ${joinNames(otherCancelled)} ${otherCancelled.length > 1 ? 'are' : 'is'} present but cancelled, which is why ${otherCancelled.length > 1 ? 'they don’t' : 'it doesn’t'} pull the reading down further.`
    : '';
  const p3 = `${conclusion}${cancelNote} This describes compatibility patterns and where ease or effort is likely — not a prediction of whether the relationship will succeed.`;

  // ── Paragraph 4 (Dec 2026): what to do — one concrete step per weak area ─────
  const todo: string[] = [];
  if (bhakootK.score === 0) todo.push(ACTION.bhakoot);
  if (nadiK.score === 0) todo.push(ACTION.nadi);
  if (weakest && weakest.score < weakest.max && !(strongest && strongest.key === weakest.key)) todo.push(ACTION[weakest.key]);
  const p4 = todo.length ? `What to do: ${todo.map((t, i) => `(${i + 1}) ${t}`).join('; ')}.` : '';

  // ── Paragraph 5: dated windows — every joint window plus each person's own next one ──
  let p5 = '';
  if (!minor) {
    const own = [nextWindows?.a ? `Person A’s own next favourable period is ${nextWindows.a}` : '', nextWindows?.b ? `Person B’s is ${nextWindows.b}` : ''].filter(Boolean).join('; ');
    if (overlaps.length) {
      const list = overlaps.slice(0, 3).map(o => o.range);
      p5 = `When: both of you are in a favourable marriage period at the same time in ${list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0]}. The first, ${list[0]}, is a window when both people are simultaneously favourable — the natural time for a big step.${own ? ` ${own}.` : ''}`;
    } else {
      p5 = `There’s no overlapping favourable window in the near future; each person’s individual windows are shown below.${own ? ` ${own}.` : ''}`;
    }
  }

  // ── Sections (Dec 2026) — built from the same data, shown as lists on the page ──
  const bright: string[] = [];
  for (const k of r.kootas) if (k.score === k.max) bright.push(`${k.label} ${k.score}/${k.max} — full marks for ${GLOSS[k.key]}`);
  if (strongest && strongest.score < strongest.max && strongest.score / strongest.max >= 0.6) bright.push(`${strongest.label} ${strongest.score}/${strongest.max} — your strongest everyday point (${GLOSS[strongest.key]})`);
  for (const d of r.doshas.filter(x => x.present && x.cancelled)) {
    bright.push(d.name === 'Bhakoot Dosha'
      ? 'Bhakoot Dosha is cancelled — the two Moon-sign lords are friends, so it is a light point, not a red flag'
      : `${d.name} is cancelled, so it does not count against the match`);
  }
  const weak = r.kootas.filter(k => k.score === 0 || k.score <= k.max / 2);
  const bdC = r.doshas.some(d => d.name === 'Bhakoot Dosha' && d.present && d.cancelled);
  const watch: string[] = weak.map(k => `${k.label} ${k.score}/${k.max} — ${GLOSS[k.key]} will need more effort${k.key === 'bhakoot' && bdC ? ' (the dosha is cancelled, so this is a light point)' : ''}`);
  for (const d of r.doshas.filter(x => x.present && !x.cancelled)) watch.push(`${d.name} is present and not cancelled — give this area the most care`);
  const todoList = Array.from(new Set(weak.sort((a, b) => b.max - a.max).map(k => ACTION[k.key]).filter(Boolean))).slice(0, 4).map(cap);
  const sections: MatchSections = {
    summary: [p1, p3.replace(/ above worth/g, ' below worth')].filter(Boolean),
    bright,
    watch,
    todo: todoList,
    optionalFaith: todoList.length ? OPTIONAL_FAITH : '',
    when: cap(p5.replace(/^When: /, '')),
  };

  return { verdict, paragraphs: [p1, p2, p3, p4, p5].filter(Boolean), sections };
}

// ── Accuracy checker (independent re-derivation) ───────────────────────────────
export interface SynthesisCheck { checked: number; correct: number; failures: string[]; }

/**
 * Cross-checks every specific claim in the synthesis against the real computed
 * data — the same zero-tolerance pattern as the reading checkers. Verifies: the
 * X/36 total, every "(score/max)" pair maps to a real Koota, "N points" weights,
 * the strong/mixed/below-line tier vs the real total, dosha names surfaced iff
 * uncancelled, and any cited timing range existing in the real overlaps.
 */
export function verifyMatchSynthesis(
  synthesis: MatchSynthesis,
  gunaMilan: GunaMilanResult,
  overlaps: Array<{ range: string }> = [],
): SynthesisCheck {
  const text = [synthesis.verdict, ...synthesis.paragraphs].join('\n');
  const failures: string[] = [];
  let checked = 0;
  const assert = (cond: boolean, msg: string) => { checked++; if (!cond) failures.push(msg); };

  const kootas = gunaMilan.kootas;
  const total = gunaMilan.total;

  // 1) Every "s/m" fraction is either the total/36 or a real Koota score/max.
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s*\/\s*(\d+)/g)) {
    const s = parseFloat(m[1]), mx = parseInt(m[2], 10);
    if (mx === 36) { assert(s === total, `cited ${s}/36 but real total is ${total}`); continue; }
    assert(kootas.some(k => k.score === s && k.max === mx), `cited ${s}/${mx} matches no real Koota`);
  }
  // 2) Every "N points" weight is a real Koota max.
  for (const m of text.matchAll(/(\d+)\s*points/g)) {
    const n = parseInt(m[1], 10);
    assert(kootas.some(k => k.max === n), `cited "${n} points" matches no Koota weight`);
  }
  // 3) Tier language matches the real total.
  if (/below the classical 18-point line/.test(text)) assert(total < ACCEPT, `says "below the 18 line" but total ${total} ≥ 18`);
  if (/above the classical 18-point line/.test(text)) assert(total >= ACCEPT, `says "above the 18 line" but total ${total} < 18`);
  if (/\bA strong match\b/.test(text)) assert(total >= 24, `verdict "strong" but total ${total} < 24`);

  // 4) Uncancelled doshas must be named (surfaced); cancelled-only doshas must NOT be
  //    described as needing attention without the "cancelled" note.
  const uncancelled = gunaMilan.doshas.filter(d => d.present && !d.cancelled);
  for (const d of uncancelled) assert(text.includes(d.name), `uncancelled ${d.name} not surfaced in synthesis`);
  const cancelledPresent = gunaMilan.doshas.filter(d => d.present && d.cancelled);
  for (const d of cancelledPresent) {
    if (text.includes(d.name)) assert(/cancelled/.test(text), `${d.name} named but its cancellation not stated`);
  }

  // 5) Any cited timing range must exist in the real overlaps.
  const strongClaim = /window when both people are simultaneously/.test(text);
  if (strongClaim) assert(overlaps.length > 0 && overlaps.some(o => text.includes(o.range)), `cites a joint timing window not in the real overlaps`);
  if (/no overlapping favourable window/.test(text)) assert(overlaps.length === 0, `says "no overlap" but overlaps exist`);

  return { checked, correct: checked - failures.length, failures };
}
