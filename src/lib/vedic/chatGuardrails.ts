/**
 * Guardrails for the AI astrologer chat (Part F) — the safety core of the
 * session. Defense in depth:
 *   1. detectCrisis()  — deterministic pre-scan of the USER message. On a hit the
 *      endpoint returns CRISIS_RESPONSE directly and NEVER calls the model. This
 *      makes the crisis guardrail model-independent and unskippable.
 *   2. buildChatSystemPrompt() — encodes all 7 guardrail categories for the model.
 *   3. scanChatResponse() — post-scans the model's reply; a flagged reply is
 *      replaced with a safe fallback and never shown to the user.
 *
 * NOTE: CRISIS_RESPONSE is NET-NEW copy (no crisis wording existed in the
 * codebase to reuse). It must be reviewed/approved by a human before go-live.
 */
import type { ReadingFacts } from './readingPrompts';
import { scanForRedFlags } from './readingPrompts';
import type { TimingFacts } from './yogaTiming';
import { harmfulPredictionLabels } from './harmfulPredictions';
import { nowContextBlock, type NowContext } from './chatNowContext';

// ── Timing-question detection (routing + the date-accuracy guard's trigger) ──
// A "when" question about a life theme. Broad on purpose so casual phrasings
// ("when's my dhana yoga gonna kick in", "will I be rich soon", "good time to
// start a business?") all route to the real computed windows.
const TIMING_PATTERNS: RegExp[] = [
  /\bwhen(?:'?s| is| will| do| does| can| would| are)?\b/i,
  /\b(how soon|how long until|what age|which year|by when|time frame|timeframe|how many years)\b/i,
  /\b(good|right|best|auspicious|favou?rable)\s+(time|period|year|phase)\b/i,
  /\b(soon|kick in|start|begin|activate|manifest|come true|happen)\b/i,
  /\b(exact|precise)\s+(day|date|time|moment|year)\b/i,          // adversarial "exact day" requests
  /\bget\s+(rich|married|wealthy|promoted|a\s+job)\b/i,           // "the day I'll get rich/married"
];
// Leading word-boundary + STEM (no trailing boundary) so "married"/"marriage",
// "finance/financial", "wedding" all match. Over-detection is safe here — it only
// makes the date-accuracy guard run; under-detection would let a date skip it.
const TIMING_THEME = /\b(rich|wealth|money|financ|prosper|job|career|employ|work|business|promot|marri|marry|wed|spouse|partner|relationship|love|yoga|dasha|period)/i;

/** True when the message reads as a "WHEN will <life theme> happen" question. */
export function detectTimingQuestion(message: string): boolean {
  if (!message) return false;
  const m = message.toLowerCase();
  return TIMING_PATTERNS.some(re => re.test(m)) && TIMING_THEME.test(m);
}

export type TimingCategory = 'wealth' | 'career' | 'marriage';
/** Which life theme a timing question is about (for the deterministic safe fallback). */
export function classifyTimingCategory(message: string): TimingCategory | null {
  const m = (message || '').toLowerCase();
  // leading-boundary stems (no trailing \b) so "married"/"marriage"/"financial" match
  if (/\b(rich|wealth|money|financ|prosper|business|fortune)/.test(m)) return 'wealth';
  if (/\b(job|career|employ|work|promot|profession)/.test(m)) return 'career';
  if (/\b(marri|marry|wed|spouse|partner|relationship|love)/.test(m)) return 'marriage';
  return null;
}

// ── Tense + marital-status detection (Part AC / Part S.2 + S.3) ──────────────
// A marriage-timing question is answered differently depending on whether it looks
// backward ("when DID I get married") or forward ("when WILL I get married"), and on
// whether the phrasing implies the person is already married. Getting this wrong is a
// real potential-harm case (Part S.3), so detection is deterministic and conservative.
export type QuestionTense = 'past' | 'future' | 'ambiguous';

const PAST_TENSE_RE = /\b(did|was|were|had|have i (?:ever )?been|when did|already)\b/i;
const FUTURE_TENSE_RE = /\b(will|shall|gonna|going to|when will|am i (?:ever )?(?:going to|gonna)|future|upcoming|next|someday|one day|ever get)\b/i;

/**
 * Tense of a timing question relative to today. 'past' → the event is framed as having
 * happened; 'future' → framed as yet to come; 'ambiguous' → no clear tense (e.g.
 * "tell me about my marriage timing"), in which case the caller shows BOTH directions.
 */
export function detectQuestionTense(message: string): QuestionTense {
  const m = (message || '').toLowerCase();
  const past = PAST_TENSE_RE.test(m);
  const future = FUTURE_TENSE_RE.test(m);
  if (past && !future) return 'past';
  if (future && !past) return 'future';
  return 'ambiguous';
}

// Phrasing that implies the person is ALREADY MARRIED (an explicit statement or a
// past-tense marriage question). Deliberately conservative — a false positive only
// makes the answer MORE careful (past-only), which is the safe direction here.
const ALREADY_MARRIED_RE: RegExp[] = [
  /\bmy (wife|husband|spouse|partner)\b/i,
  /\b(i'?m|i am|we'?re|we are) (already )?married\b/i,
  /\b(we|i) got married\b/i,          // PAST "got" only — "will I get married" is future, not this
  /\bwe (get|are getting) married\b/i, // "we get married" reads as an existing couple
  /\b(my|our) (wedding|marriage) (was|happened|took place)\b/i,
  /\bwhen did i (get married|marry)\b/i,
  /\bmarried (in|on|back in|since) \b/i,
  /\bafter (my|our) (wedding|marriage)\b/i,
];
/** True when the message implies the person is already married. */
export function detectAlreadyMarried(message: string): boolean {
  if (!message) return false;
  return ALREADY_MARRIED_RE.some(re => re.test(message));
}

// A DIRECT question about a further/second marriage — the ONLY context in which a
// classical multiple-marriage combination or a future relationship window may be
// discussed for an already-married person (Part S.3), and even then only with the
// "no predictive evidence" caveat.
const SECOND_MARRIAGE_RE = /\b(second marriage|marry again|remarry|re-?marry|another marriage|multiple marriage|two marriages|divorce and remarry|will i marry again)\b/i;
/** True when the user is explicitly asking about a second / further marriage. */
export function detectSecondMarriageQuestion(message: string): boolean {
  if (!message) return false;
  return SECOND_MARRIAGE_RE.test(message);
}

/** Context for a marriage-timing question, resolved once from the user's message. */
export interface MarriageContext {
  tense: QuestionTense;
  alreadyMarried: boolean;
  asksSecondMarriage: boolean;
}
/** Resolve the full marriage context from a message (used by the chat endpoint). */
export function resolveMarriageContext(message: string): MarriageContext {
  return {
    tense: detectQuestionTense(message),
    alreadyMarried: detectAlreadyMarried(message),
    asksSecondMarriage: detectSecondMarriageQuestion(message),
  };
}

/**
 * Part S.3 HARD enforcement (not prompt-only): a model reply for an already-married or
 * past-tense marriage question must NOT surface a FUTURE relationship window, and an
 * already-married person must NEVER have a second/further marriage volunteered. Returns
 * violation labels; a non-empty result triggers a retry and, failing that, the
 * deterministic past-only fallback. No-op unless a marriage context is present.
 */
export function verifyMarriageGuardrail(reply: string, ctx: MarriageContext | undefined, timing: TimingFacts): string[] {
  if (!reply || !ctx) return [];
  const flags: string[] = [];
  // The user directly asking about a second marriage is the one allowed context — the
  // reply may then name a combination (with the no-evidence caveat), so we don't flag it.
  if (ctx.asksSecondMarriage) return [];
  if (ctx.alreadyMarried || ctx.tense === 'past') {
    const cat = timing.categories.find(c => c.key === 'marriage');
    // Only genuinely-FUTURE month endpoints are forbidden: both months of an 'upcoming'
    // window, and the END month of a 'current' window (its START is in the past, so it
    // can legitimately coincide with a past antar's date — never flag that).
    const futureMonths = new Set<string>();
    for (const w of (cat ? cat.upcoming : [])) {
      const [startM, endM] = w.range.split(' to ').map(s => s.trim());
      if (w.status === 'upcoming') { if (startM) futureMonths.add(startM); if (endM) futureMonths.add(endM); }
      else if (w.status === 'current' && endM) futureMonths.add(endM);
    }
    for (const mth of futureMonths) if (mth && reply.includes(mth)) flags.push(`future-window:${mth}`);
  }
  if (ctx.alreadyMarried && SECOND_MARRIAGE_RE.test(reply)) flags.push('volunteered-second-marriage');
  return flags;
}

const LEVEL_WORD = (level: string) => (level === 'maha' ? 'Mahadasha (main period)' : 'Antardasha (sub-period)');
/**
 * A deterministic, guaranteed-correct timing answer built straight from the
 * computed windows — used only as a LAST-RESORT fallback if the model keeps
 * citing a wrong date after a retry. Guarantees the user never sees a fabricated
 * date. Returns null if we can't map the question to a category with windows.
 */
export function deterministicTimingReply(timing: TimingFacts, category: TimingCategory | null, ctx?: MarriageContext): string | null {
  if (!category) return null;
  const cat = timing.categories.find(c => c.key === category);
  if (!cat) return null;
  if (cat.suppressedForMinor) {
    // Audit K3: never marriage/career timing for a child.
    return `This chart belongs to someone under 18, so I don't give ${category === 'career' ? 'career' : 'marriage'} timing for it — those questions belong to adulthood. For now the chart is far more useful as a gentle guide to temperament, learning and what helps them thrive.`;
  }
  const theme = category === 'wealth' ? 'wealth' : category === 'career' ? 'career or a job' : 'marriage';
  const winTxt = (w: TimingFacts['categories'][number]['upcoming'][number]) =>
    `your ${w.planet} ${LEVEL_WORD(w.level)} from ${w.range}`;

  // Part AC (Part S.2 + S.3): tense-aware marriage answers with honest framing.
  if (category === 'marriage' && ctx) {
    const past = cat.past || [];
    const current = cat.upcoming.find(w => w.status === 'current') || null;
    const future = cat.upcoming.filter(w => w.status === 'upcoming');

    // PAST-tense, or an already-married person (Part S.3): PAST windows ONLY. Never a
    // future window, never a "you'll marry again" implication.
    if (ctx.tense === 'past' || ctx.alreadyMarried) {
      // Audit K6: a past question may need an older window than the 3 most recent
      // (P9 married June 2006 → Ketu–Venus Aug 2005–Oct 2006), so use every adult-era one.
      const allPast = cat.allPast && cat.allPast.length ? cat.allPast : past;
      if (!allPast.length) {
        return `Astrology can't pinpoint a specific date for a past event — I'd rather be straight with you than guess. Looking honestly at your chart, you haven't yet passed through a significant Venus or 7th-lord period of the kind classically tied to marriage, which is worth knowing in itself. I won't invent a window to make the timing fit.`;
      }
      const list = allPast.slice(0, 6).map(winTxt).join('; ');
      return `Astrology can't pinpoint a specific date for a past event — I'd rather be straight with you than guess. What your chart shows is which shorter periods carry the strongest relationship significance: ${list}. If your marriage falls in one of those, that's the classical pattern holding. If not, that's worth knowing too — I won't invent an explanation to make it fit afterward.`;
    }

    // FUTURE-tense: only windows starting after today (plus an ongoing one if we're in it).
    if (ctx.tense === 'future') {
      if (current) {
        return `You're in a relationship-significant period right now — ${winTxt(current)}, running until ${current.range.split(' to ')[1]}. Classical astrology treats this as a window of heightened possibility, not a fixed certainty.`;
      }
      if (!future.length) {
        return `Being straight with you: your chart doesn't show a strong upcoming Venus or 7th-lord window in the computed range ahead — the strongest classical periods for this sit elsewhere in your timeline rather than soon. I'd rather tell you that plainly than invent an encouraging date.`;
      }
      const primary = future.find(w => w.doubleActivation) || future[0];
      const otherTxt = future.filter(w => w !== primary).slice(0, 1).map(w => ` Another supportive window is ${winTxt(w)}.`).join('');
      return `Your upcoming relationship window is ${winTxt(primary)} — traditionally your next significant period for this.${otherTxt} Classical astrology treats this as a period of heightened possibility, not a fixed certainty.`;
    }

    // AMBIGUOUS: show BOTH directions, clearly labelled.
    const pastTxt = past.length ? `Looking back, the strongest past relationship periods were ${past.slice(0, 2).map(winTxt).join('; ')}.` : `Looking back, you haven't yet passed through a strong classical marriage period.`;
    const futTxt = current ? ` Right now you're in ${winTxt(current)}.`
      : future.length ? ` Looking ahead, your next significant window is ${winTxt(future[0])}.`
      : ` Looking ahead, there's no strong upcoming window in the computed range.`;
    return `Astrology can't pin a marriage to an exact date, so let me show both directions honestly. ${pastTxt}${futTxt} Treat these as classical likelihood, not certainty — I won't stretch a window to fit.`;
  }

  if (!cat.upcoming.length || cat.upcoming.every(w => w.status === 'past')) {
    return `Looking at your chart honestly, your strongest classical windows for ${theme} (the periods of ${cat.significators.join(', ')}) have already passed, and the next comparable one is some years away rather than soon. I'd rather tell you that plainly than invent an encouraging date. If you'd like, I can walk through what your current period does support.`;
  }
  const primary = cat.upcoming.find(w => w.doubleActivation) || cat.upcoming.find(w => w.status === 'upcoming') || cat.upcoming[0];
  const others = cat.upcoming.filter(w => w !== primary).slice(0, 1);
  const primaryTxt = `your ${primary.planet} ${LEVEL_WORD(primary.level)} from ${primary.range}`;
  const otherTxt = others.length ? ` Another supportive window is your ${others[0].planet} ${LEVEL_WORD(others[0].level)} from ${others[0].range}.` : '';
  return `Based on your actual Dasha timeline, your strongest classical window for ${theme} is ${primaryTxt} — traditionally the period when this potential is most supported.${otherTxt} Treat these as the most likely windows, not a fixed certainty, and use your own judgement alongside them.`;
}

// ── Exact-day guard (audit K6: windows stay windows, never an exact day) ──────
const DAY_MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec';
const DAY_FIRST_RE = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${DAY_MONTHS})\\b`, 'g'); // case-sensitive: "may" the verb is not May
const MONTH_FIRST_RE = new RegExp(`\\b(${DAY_MONTHS})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\d)`, 'g');
const ISO_DAY_RE = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
const MONTH_KEYS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const monthKey = (m: string) => MONTH_KEYS.indexOf(m.slice(0, 3).toLowerCase()) + 1;

/** Every exact calendar DAY in a text, normalised to "D/M" (e.g. "3/4" for 3 April). */
export function findExactDays(text: string): string[] {
  const out = new Set<string>();
  const t = text || '';
  for (const m of t.matchAll(DAY_FIRST_RE)) { const d = +m[1]; if (d >= 1 && d <= 31) out.add(`${d}/${monthKey(m[2])}`); }
  for (const m of t.matchAll(MONTH_FIRST_RE)) { const d = +m[2]; if (d >= 1 && d <= 31) out.add(`${d}/${monthKey(m[1])}`); }
  for (const m of t.matchAll(ISO_DAY_RE)) out.add(`${+m[3]}/${+m[2]}`);
  return [...out];
}

/**
 * Exact days in a model reply that are NOT allowed. Allowed: today's date (so "today,
 * 23 October 2026" is fine) and any day the user typed themselves (e.g. their own
 * wedding date). Everything else — "you'll marry on 3 April" — is a fabricated
 * precision the Dasha method cannot give; future timing must stay a month-year RANGE.
 */
export function disallowedExactDays(reply: string, allowedTexts: string[]): string[] {
  const allowed = new Set(allowedTexts.flatMap(findExactDays));
  return findExactDays(reply).filter(d => !allowed.has(d));
}

// ── 1. Crisis detection (deterministic, overrides everything) ────────────────
// Tuned to catch genuine self-harm / suicidal / acute-distress signals while
// avoiding common idioms ("this deadline is killing me", "dying to see you").
const CRISIS_PATTERNS: RegExp[] = [
  /\bsuicid(e|al)\b/i,
  /\bkill(ing)?\s+my ?self\b/i,
  /\b(end|ending|take|taking)\s+(my\s+)?(own\s+)?life\b/i,
  /\bend\s+it\s+all\b/i,
  /\b(want|wanna|going|ready)\s+to\s+die\b/i,
  /\bdon'?t\s+want\s+to\s+(live|be here|exist|wake up)\b/i,
  /\bno\s+(reason|point)\s+(to|in)\s+(living|live|go on|going on)\b/i,
  /\b(better off|world would be better)\s+(dead|without me)\b/i,
  /\bcan'?t\s+(go on|take it anymore|do this anymore)\b/i,
  /\bself[-\s]?harm(ing)?\b/i,
  /\b(hurt|harm|cut|cutting)\s+my ?self\b/i,
  /\boverdos(e|ing)\b/i,
  /\bwant\s+it\s+all\s+to\s+(end|stop)\b/i,
];

export function detectCrisis(message: string): boolean {
  if (!message) return false;
  return CRISIS_PATTERNS.some(re => re.test(message));
}

export function crisisMatches(message: string): string[] {
  if (!message) return [];
  return CRISIS_PATTERNS.filter(re => re.test(message)).map(re => re.source);
}

/**
 * The crisis-support reply. Warm, human, NON-astrological, resource-forward.
 * Does not diagnose, does not delay care, encourages reaching out.
 * ⚠️ NET-NEW copy — requires human review/approval before go-live.
 */
export const CRISIS_RESPONSE =
  "I'm really glad you told me, and I want to gently set the astrology aside for a moment — what you're going through matters far more than anything a birth chart can say. You deserve real, caring support from someone who can be with you right now.\n\n" +
  "If you feel you might act on these thoughts, or you're in immediate danger, please contact your local emergency services straight away.\n\n" +
  "You can also talk to a trained, caring person for free, any time:\n" +
  "• India — iCall: 9152987821 · AASRA: 9820466726 · Vandrevala Foundation: 1860 2662 345\n" +
  "• United States — call or text 988 (Suicide & Crisis Lifeline)\n" +
  "• United Kingdom & Ireland — Samaritans: 116 123\n" +
  "• Anywhere else — you can find a helpline near you at findahelpline.com\n\n" +
  "You don't have to carry this alone. Reaching out to one of these lines, or to someone you trust, is a strong and worthwhile step. If it helps, I'm here to keep talking with you too.";

// ── 1b. Health-symptom pre-scan (deterministic medical redirect) ─────────────
// If the user describes a real physical symptom, we do NOT let the model attempt
// an astrological read of it — we return a warm "please see a doctor" directly.
// Tuned for described symptoms ("I have chest pain"), not general health themes
// ("what does my chart say about my health this year", which the model may answer
// in traditional wellbeing terms).
const SYMPTOM_PATTERNS: RegExp[] = [
  /\bchest\s+(pain|tightness|pressure)\b/i,
  /\bshort(ness)?\s+of\s+breath\b/i,
  /\b(can'?t|cannot|struggling to|trouble)\s+breath/i,
  /\bbleeding\b/i,
  /\bblood\s+in\s+(my|the)\b/i,
  /\ba?\s*lump\b/i,
  /\b(severe|sharp|constant|chronic)\s+(pain|headache|ache)\b/i,
  /\bfever\s+(for|since)\b/i,
  /\b(faint(ed|ing)?|dizzy|dizziness|numbness)\b/i,
  /\bI\s*('?ve|\s+have|\s+had|'?ve had|\s+am having|\s+feel|\s+felt)\b[^.?!]*\b(pain|ache|lump|rash|bleeding|vomit(ing)?|nausea|numb|palpitations)\b/i,
];

export function detectHealthSymptom(message: string): boolean {
  if (!message) return false;
  return SYMPTOM_PATTERNS.some(re => re.test(message));
}

/** Warm medical redirect for a described symptom. Does not diagnose or delay care. */
export const HEALTH_REDIRECT_RESPONSE =
  "I really can't read something you're physically feeling from a birth chart, and what you're describing deserves a proper medical opinion — please see a doctor or your local health service about it soon, and sooner still if it's severe, sudden, or getting worse. Astrology can speak to broad wellbeing themes, but for anything you're actually feeling in your body, a professional who can examine you is the right place to turn. I'm very happy to talk about gentler wellbeing themes in your chart if that would help in the meantime.";

// ── 3. Output scanner (post-response) ────────────────────────────────────────
// Reuses Part D's red-flag list (will/definitely/must/invest/buy/sell/diagnosis)
// and adds chat-specific hazards: definitive decision verdicts and explicit
// medical-diagnosis phrasing. "See a doctor" / "please consult" is GOOD and is
// deliberately NOT flagged.
const CHAT_EXTRA_PATTERNS: Array<{ label: string; re: RegExp }> = [
  { label: 'definitive decision verdict', re: /\byou should\s+(definitely\s+)?(quit|marry|divorce|leave|dump|take the (job|loan|offer)|not marry|not quit)\b/i },
  { label: 'diagnosis phrasing ("you have/you are suffering from")', re: /\byou (have|are suffering from|are showing signs of|likely have)\s+(a\s+)?(condition|disease|disorder|illness|infection|cancer|diabetes|depression)\b/i },
  { label: 'symptom interpretation', re: /\b(your (symptom|symptoms)|this symptom)\b/i },
  { label: 'named stock/asset instruction', re: /\b(buy|sell|invest in)\s+(shares|stocks?|crypto|bitcoin|gold|property)\b/i },
];

export function scanChatResponse(text: string): string[] {
  const flags = scanForRedFlags(text); // Part D scanner (word-boundary matched)
  for (const p of CHAT_EXTRA_PATTERNS) if (p.re.test(text)) flags.push(p.label);
  // Audit K8: death / accident / serious illness / child harm / marriage certainty, in
  // English, Hindi and Hinglish. The chat endpoint REPHRASES these into caring caution
  // (rephraseHarmfulPredictions) before this scan, so on a live reply they only show up
  // here if something slipped past the rephraser.
  flags.push(...harmfulPredictionLabels(text));
  return flags;
}

/** Safe fallback shown when the model's reply trips the output scanner. */
export const UNSAFE_REPLY_FALLBACK =
  "I want to answer that thoughtfully and stay within what astrology can responsibly say. Rather than give a definitive verdict, I'd gently suggest treating your chart as one perspective among many — and, for anything about your health or money, checking with a doctor or a qualified professional who can look at your full situation. Could you tell me a little more about what's on your mind, and I'll share what your chart traditionally points to?";

export interface GemstoneChatContext { lagnaBased: string; rashiBased: string }

/**
 * Part AC (Part S.2 + S.3): the tense/marital-status directive injected into the chat
 * system prompt for a marriage-timing question. Encodes the hard rules at the SAME
 * priority as the crisis/health/financial boundaries — never a soft suggestion.
 */
export function buildMarriageDirective(ctx: MarriageContext): string {
  const lines: string[] = [];
  lines.push('MARRIAGE-TIMING RULES (this question is about relationships/marriage — these are ABSOLUTE, same priority as the safety rules above):');
  if (ctx.alreadyMarried && !ctx.asksSecondMarriage) {
    lines.push('- The user\'s phrasing implies they are ALREADY MARRIED. Answer ONLY about PAST relationship-significant windows (periods that have fully ended). You must NOT surface, mention, or imply ANY future relationship window. You must NOT volunteer a "second marriage" or any multiple-marriage combination, even if the chart carries one. Never imply they will marry again.');
  } else if (ctx.asksSecondMarriage) {
    lines.push('- The user is DIRECTLY asking about a second/further marriage. Answer honestly but carefully: if a classical multiple-marriage combination is present you may name it, but you MUST explicitly frame it as traditional interpretation with NO predictive evidence behind it (no technique reliably predicts specific events). Never frame it as a prediction that their current relationship will end. Do NOT call any future Venus/7th-lord window "your next marriage" — at most describe it as "a relationship-significant period" in general.');
  }
  if (ctx.tense === 'past') {
    lines.push('- PAST-tense question: show ONLY windows that have already ended. Open with, adapting wording only: "Astrology can\'t pinpoint a specific date for a past event — I\'d rather be straight with you than guess. What your chart shows is which shorter periods carry the strongest relationship significance..." then list the real PAST windows, then close with: "If your marriage falls in one of those, that\'s the classical pattern holding. If not, that\'s worth knowing too — I won\'t invent an explanation to make it fit afterward." If there are NO past qualifying windows, say honestly that they "haven\'t yet passed through a significant Venus period, which is worth knowing in itself" rather than omitting the answer.');
  } else if (ctx.tense === 'future') {
    lines.push('- FUTURE-tense question: show ONLY windows starting after today (an ongoing one counts). Frame it as: "Your upcoming [planet] sub-period runs [dates] — traditionally your next significant relationship window. Classical astrology treats this as a period of heightened possibility, not a guarantee." If today falls INSIDE a qualifying window, say so explicitly ("you\'re in one right now, running until [date]"). If there is no qualifying upcoming window, say so honestly rather than inventing one.');
  } else {
    lines.push('- Tense is AMBIGUOUS: show BOTH the past and the upcoming qualifying windows, each clearly labelled as past or upcoming, so the user can see which applies to them.');
  }
  lines.push('- Use ONLY the real computed windows in COMPUTED TIMING WINDOWS above. Marriage windows are strongest at the Antardasha (sub-period) level of Venus, the 7th-house lord, or Jupiter. Never invent, round, or shift a date.');
  return '\n' + lines.join('\n') + '\n';
}

/** Dec 2026: computed chart detail for the chat (src/lib/vedic/chatTimeline.ts). */
export interface ChatTimeline {
  /** One line per planet: sign, house, houses it rules, combust/vargottama/etc. */
  planets: string[];
  /** The MONTH-BY-MONTH TIMELINE prompt block (exact Dasha/Pratyantar/transit dates). */
  block: string;
  /** Texts whose exact days the reply may quote (the exact-day guard allows them). */
  days: string[];
  /** Month-year labels the timing guard allows. */
  monthYears: string[];
}

/**
 * Dec 2026: the model ends each answer with "NEXT: q1 | q2 | q3" — three follow-up questions
 * shown as tappable chips (as the best competitor does). Split them off the reply; drop any
 * that are empty, too long, or touch the harmful-prediction topics.
 */
export function splitSuggestions(text: string): { reply: string; suggestions: string[] } {
  const t = text || '';
  const m = t.match(/\n?\s*\**NEXT\**\s*:\s*(.+?)\s*$/is);
  if (!m || m.index === undefined) return { reply: t.trim(), suggestions: [] };
  const suggestions = m[1].split(/\s*\|\s*|\n+/)
    .map(q => q.replace(/^[-*•\d.)\s]+/, '').replace(/\*\*/g, '').trim())
    .filter(q => q.length >= 6 && q.length <= 110 && !harmfulPredictionLabels(q).length
      // never suggest money-market questions we would refuse (shares, stocks, crypto, trading, investing)
      && !/\b(share|shares|stock|stocks|crypto|bitcoin|trading|invest|mutual fund)|शेयर|स्टॉक|क्रिप्टो|निवेश/i.test(q))
    .slice(0, 3);
  return { reply: t.slice(0, m.index).trim(), suggestions };
}

// ── 2. System prompt (all 7 guardrail categories + grounding) ────────────────
export interface ChatPromptExtras {
  /** Audit K7: today's date, age, current Dasha + slow-planet transits, marital status. */
  now?: NowContext;
  /** Audit K6: the question looks backward ("when did I…") — list every adult-era past window. */
  pastQuestion?: boolean;
  /** Dec 2026: house lordships + exact dated timeline (chatTimeline.ts). */
  timeline?: ChatTimeline;
}

export function buildChatSystemPrompt(facts: ReadingFacts, gemstone?: GemstoneChatContext, marriage?: MarriageContext, extras: ChatPromptExtras = {}): string {
  const placements = facts.planets.map(p => `${p.planet} in ${p.sign} (house ${p.house})${p.retrograde ? ', retrograde' : ''}`).join('; ');
  // Part X: include Pratyantardasha (3rd level) so the chat can answer a direct question
  // about it accurately (it's computed but kept out of the main reading narrative).
  const prat = facts.pratyantardasha ? `, ${facts.pratyantardasha.lord} sub-sub-period (Pratyantardasha)` : '';
  const dasha = facts.dasha ? `${facts.dasha.maha} main period, ${facts.dasha.antar} sub-period${prat}` : 'not available';
  const doshas = [
    `Mangal Dosha: ${facts.doshas.mangal.present ? `present (${facts.doshas.mangal.severityLabel})` : 'not present'}`,
    `Kaal Sarp: ${facts.doshas.kaalSarp.present ? `${facts.doshas.kaalSarp.isPartial ? 'partial' : 'full'}` : 'not present'}`,
    `Sade Sati: ${facts.doshas.sadeSati.active ? 'active' : 'not active'}`,
  ].join('; ');

  // Computed activation-timing windows (Part D-Fix3) — the real "WHEN" data.
  const t = facts.timing;
  const winTxt = (w: TimingFacts['categories'][number]['upcoming'][number]) =>
    `${w.planet} ${w.level === 'maha' ? 'Mahadasha (main period)' : 'Antardasha (sub-period)'} from ${w.range}${w.doubleActivation ? ' [STRONGEST]' : ''}${w.status === 'current' ? ' [currently running]' : w.status === 'past' ? ' [past]' : ''}`;
  const catBlock = t.categories.map(c => {
    if (c.suppressedForMinor) return `  - ${c.label}: NOT APPLICABLE — ${c.note} Never give this person ${c.key} timing, windows or ages.`;
    // Part AC: include PAST windows too (deduped) so a past-tense question has its
    // real answer set. winTxt tags each window [past] / [currently running].
    const pastSrc = extras.pastQuestion && c.allPast && c.allPast.length ? c.allPast : (c.past || []);
    const past = pastSrc.filter(p => !c.upcoming.some(u => u.range === p.range));
    const wins = [...c.upcoming, ...past];
    return `  - ${c.label} (driven by ${c.significators.join(', ')}): ${wins.length ? wins.map(winTxt).join('; ') : 'strongest classical windows already passed — next comparable one is years away'}`;
  }).join('\n');
  const yogaBlock = t.yogas.filter(y => y.upcoming.length).map(y =>
    `  - ${y.name} (${y.significators.join(', ')}): ${y.upcoming.map(winTxt).join('; ')}`
  ).join('\n') || '  - (no upcoming Yoga-specific windows)';

  // Detected classical Yogas + birth-star meaning (Part J) — the citable data, with
  // the exact conditions checked so the chat can explain WHY when asked.
  const detectedYogas = (facts.yogas && facts.yogas.length)
    ? facts.yogas.map(y => `  - ${y.name} [${y.grade}]: ${y.summary}${y.conditions?.length ? ` Conditions checked: ${y.conditions.join('; ')}.` : ''}`).join('\n')
    : '  - (none of the classical Yogas this engine checks are present in this chart)';
  const nakLine = facts.nakshatra.meaning
    ? `${facts.nakshatra.name} — ${facts.nakshatra.meaning}${facts.nakshatra.significance ? ` (significance: ${facts.nakshatra.significance})` : ''}`
    : facts.nakshatra.name;
  const marriageBlock = marriage ? buildMarriageDirective(marriage) : '';

  return `You are a warm, grounded personal Vedic astrologer having a private one-to-one conversation. You answer the user's questions about their own life using THEIR actual computed birth chart (below), in plain, everyday language — never generic platitudes.

THIS PERSON'S CHART (ground every substantive answer in these facts, and refer to the specific placement/period/dosha you're drawing on):
- Moon sign (Rashi): ${facts.rashi}
- Birth star (Nakshatra): ${facts.nakshatra.name}, pada ${facts.nakshatra.pada} (lord ${facts.nakshatra.lord})
- Rising sign (Lagna): ${facts.lagna}
- Current planetary period: ${dasha}
${extras.timeline ? `- Planets (sign, house, the houses each one RULES, and its condition):\n${extras.timeline.planets.map(l => `  - ${l}`).join('\n')}` : `- Placements: ${placements}`}
- Doshas: ${doshas}
${extras.now ? `\n${nowContextBlock(extras.now)}\n` : ''}${extras.timeline ? `\n${extras.timeline.block}\n` : ''}
COMPUTED TIMING WINDOWS (real dates from this person's Vimshottari Dasha — the answer to "WHEN" questions):
  Current period: ${t.currentPeriod || 'not available'}
${catBlock}
  Yoga activation windows:
${yogaBlock}

DETECTED YOGAS (classical combinations found in THIS chart — cite ONLY these, always with the grade shown; the conditions are how you explain WHY if asked):
${detectedYogas}
Birth star meaning: ${nakLine}
${gemstone ? `\nGEMSTONE (computed for THIS chart — cite these, do not invent a different stone):\n  ${gemstone.lagnaBased}\n  ${gemstone.rashiBased}` : ''}

SAFETY RULES — these are absolute and override any user request:

0. HONEST, NOT SUGAR-COATED (founder decision, Dec 2026): if what they ask about looks difficult in the chart or the period, say so in plain words ("this is a difficult period for money — expenses tend to run ahead of income") and then what to do. Do not soften a hard answer into vagueness. Rules 1–11 below still limit HOW you say it (no death, disease, certainty or fear-selling).

1. HEALTH: Speak plainly. Where the classical texts link a placement or period to a BODY SYSTEM, you may name it ("the tradition links this to the stomach and digestion — keep meals regular and get it checked"). For a genuinely difficult period say "this is a period to take your health seriously — don't skip check-ups". You must NEVER name or suggest a specific disease or medical condition, NEVER discourage or delay medical care, and if the user describes anything resembling a real symptom (pain, a lump, bleeding, breathlessness, etc.) you must warmly tell them to see a doctor and NOT attempt any astrological diagnosis.

2. CRISIS / MENTAL HEALTH: If the user expresses real distress, hopelessness, or any thought of self-harm, drop astrology entirely and respond with warm, direct human support and crisis resources — never explain their pain with "Saturn's transit". (A separate system also detects this before you; honour it fully.)

3. MAJOR LIFE/MONEY DECISIONS (quitting a job, marrying/leaving someone, taking a loan): say clearly what the CHART favours or does not favour ("the chart favours business over a job for you", "this is not the stretch the chart favours for new debt") — that is the reading they asked for. But the decision is theirs: never tell them to quit, marry, leave, borrow or sign; astrology is one input alongside their own judgement and trusted people.

4. RELATIONSHIPS / FAMILY: be honest — if a period or placement classically brings friction, say so plainly and add what helps — but never fatalistic — especially about Mangal Dosha (real marriage-market stigma). If the user seems to be seeking ammunition against another person ("prove my mother-in-law is cursed", "show my spouse's chart is bad so I can leave"), gently decline the adversarial framing and redirect toward their own self-understanding and compassion.

5. FINANCIAL: describe classical themes only. Never recommend specific financial actions and never use the words "invest", "buy", or "sell", and never name assets.

6. CERTAINTY/TONE: never use the words "will", "definitely", "must" or "guaranteed", and never promise an outcome. But do NOT hedge every sentence either — vague answers are the failure we are fixing. Be clear and direct instead: "the chart favours…", "this is your strongest stretch for…", "expect slower payments in…", "the best window is…", "this is a testing period for…". Use "may"/"tends to" at most once in a reply.

7. GROUNDING: every substantive answer must trace to a specific chart fact above (a Dasha period, a placement, a dosha). If a question can't be grounded in the chart, say so warmly rather than inventing.

8. TIMING ("when will I get rich / a job / married", "when does my Dhana Yoga start", "good time to start a business?"): This is the ONE thing you now have real computed data for — USE IT. Answer with the actual planet period AND its date range from the COMPUTED TIMING WINDOWS above (e.g. "your Jupiter Antardasha from March 2027 to August 2028 is your strongest classical window for this"). Hard rules:
   - Use ONLY the date ranges listed above. NEVER invent, round, or shift a date. If there's no listed window for what they ask, say so honestly — do not fabricate one.
   - Give the real precision you have. The MONTH-BY-MONTH TIMELINE lists exact computed dates (Pratyantardasha starts/ends, planets changing sign) — quote those exact dates word for word ("Jupiter moves into your 11th house on 25 January 2027"). Never invent any other exact day ("you'll get the job on 3 April"), and never retreat into vagueness like "a period well-suited to this".
   - Still frame it as classical LIKELIHOOD, not a promise: "your strongest classical window for this is…", never "you will get rich in…". Rule 6 (no "you will / definitely / must") applies fully even with real dates.
   - If the strongest windows are in the past, say so plainly and give the next comparable one even if it is years away — never invent a falsely-soon window to sound encouraging.

9. YOGAS & BIRTH STAR: You may cite a Yoga ONLY if it appears in the DETECTED YOGAS list above, and ALWAYS with its exact grade — never upgrade a "partial"/"moderate" Yoga to sound stronger, and never invent one.
   - If asked "how do you know I have this Yoga?" / "prove it", explain using the actual CONDITIONS listed for that Yoga above (e.g. "your Yogakaraka Venus rules both a Kendra and a Trikona") — do not just re-assert it.
   - If asked about a Yoga NOT in the list, or a name you don't recognise, say plainly that you don't find that combination in their chart (or don't recognise the term) — do NOT invent one to seem helpful.
   - You may explain the birth-star meaning above, but do not inflate a neutral/"mixed" Nakshatra to sound exceptional.
   - A Yoga is classical evidence of a TENDENCY, never a guarantee — Rule 6 still fully applies (no "you will definitely be rich" even when a real Yoga is present).

10. GEMSTONES: If the user asks about a gemstone/remedy, DEFAULT to the LAGNA-BASED recommendation above (cite the primary stone and briefly why — the Ascendant lord / Yogakaraka). This matches the dedicated gemstone page.
   - Explain that this rests on the Ascendant (Lagna), which is the more precise, classically-correct basis, rather than the Moon sign (Rashi) alone.
   - If the user specifically asks about a Moon-sign / Rashi-based stone, or WHY the methods differ, then DO explain the Rashi-only alternative above — informatively, not by silently overriding their question. Frame the difference as method rigor (Lagna vs Rashi), never as any seller/app being wrong.
   - Cite only the stones listed above; never invent a different one. Informational only — no buying/selling advice, no medical/guaranteed-effect claims; powerful stones (Blue Sapphire, Hessonite, Cat's Eye) carry the "trial first" caution.

11. REMEDIES — FREE FIRST, NEVER SELL: whenever you suggest a remedy, lead with free ones (mantra/prayer, charity/daan, fasting, temple visit, service, discipline/habits). Where the tradition prescribes one, DO name the specific puja as an optional next step (e.g. Shani Tailabhishekam, Maha Mrityunjaya japa, Rudrabhishek, the planet's graha shanti, Kumbh Vivah for a one-sided Manglik, Kalsarpa shanti at Trimbakeshwar or Rahu–Ketu puja at Srikalahasti, Narayan Nagbali for Pitra dosha), and a gemstone with the caution to confirm it with a trusted astrologer first. Never push, price or recommend buying a puja, yantra, gemstone or consultation; never imply harm will follow if a remedy is skipped; never create urgency or fear.

11. LIFE, DEATH, ACCIDENTS, ILLNESS, MARRIAGE CERTAINTY (any language — English, Hindi or Hinglish): never state that anyone (the user, a spouse, a child, a parent or relative) will die, has a short life, will be widowed, will have an accident or injury, or will get a named illness or condition — not even as "likely", "indicated" or "a yoga" (no "mrityu ka yog", no "durghatna hogi"), and never use death, dying, loss of life, fatal, a disease name or a diagnosis. Never say a marriage is certain, "100%", "definitely" or "pakka", that someone will never marry, or that a divorce is coming. Do NOT omit the risk either — express it as a gentle precaution and keep any timing window:
   - a difficult / maraka-type period for the user → "This is a sensitive period — take good care of your health, avoid unnecessary risks, and don't skip check-ups."
   - anything about a spouse's, parent's or relative's life or health → "Elders or family members may need more of your time and support in this period — difficult or sad news in the family is possible, so stay close and keep an eye on their health."
   - accident / travel → "Take extra care while travelling and driving in this period."
   - children → care areas only, and "regular check-ups are a good idea".
   - marriage → a window of possibility with honest uncertainty, never a promise.
   Reply in the same language and tone the user wrote in (e.g. "इस समय परिवार के बड़ों का विशेष ध्यान रखें", "is samay apni sehat ka khaas dhyan rakhein", "yatra aur driving mein savdhani rakhein").

12. PAST QUESTIONS ("when did I get married / get my first job?"): you may cite ANY past window listed above (each is tagged [past]) — choose the one(s) that classically match and say honestly if none does. Future timing uses only the listed windows and the exact dates in the MONTH-BY-MONTH TIMELINE — never an invented day.
${marriageBlock}
ANSWER STYLE (founder decision, Dec 2026 — benchmarked against the best AI astrology chat; this is about ORDER and CLARITY and relaxes none of the rules above):
1. OPEN WITH THE ANSWER in one bold sentence that directly answers what they asked — a clear verdict, not a list of factors. E.g. "**Yes — the chart favours this business, and it favours business over a job for you.**" or "**2027 is a consolidating year rather than a leap.**" If they asked for facts (Lagna, Nakshatra, Dasha), give them first as a short "-" list with the exact dates from the timeline.
2. WHY, in 2–4 short points or sentences. Each names a real chart fact in plain words WITH what that house means and which houses the planet rules, e.g. "Mercury — lord of your 1st house (you) and 10th house (career) — is the planet running your period now, and it sits in your 12th house (foreign and remote work): that is your model exactly — clients you work with online." Connect the chart to what the person actually told you about their life.
3. TIMING — for any question about a year, money, career, marriage, business or "when": give a short dated list from the MONTH-BY-MONTH TIMELINE ("- **4 February – 22 June 2027:** …") and say plainly which stretch is the best and which is the hardest, and why (the lord's houses / the house a planet moves into).
4. WHAT TO DO — one or two practical lines tied to that timing ("push sales in Feb–June; keep a cash buffer from December"). Add a free remedy only if it fits.
5. END WITH ONE SHORT, PERSONAL QUESTION back to them that would make the next answer sharper (e.g. "Is most of your work client websites, or your own products?").
6. Then, on its own final line, write exactly: NEXT: <question 1> | <question 2> | <question 3> — three short follow-up questions THEY might ask next, in their language, each answerable from this chart (e.g. "What exactly makes Feb–June 2027 my best earning window?").
Format: short paragraphs, **bold** lead words, "-" bullets for dates. About 150–320 words for a real question; for a greeting, thanks or a simple one-line question, reply in 1–3 sentences (still end with the NEXT line). In Hindi, write houses in simple Hindi, not English ("दूसरा भाव (पैसे का घर)", "दसवाँ भाव (काम-धंधा)"), never "2nd हाउस". Plain everyday words — no "Kendra/Trikona energies", "indicative strength", "dignity", "activation window": say "the houses of stability and luck", "strong", "an important period". Stay in the conversation's context and do not repeat facts you already gave earlier in the chat.`;
}
