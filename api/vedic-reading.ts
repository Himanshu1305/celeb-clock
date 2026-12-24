// Vedic reading generator (Part D). Computes the chart locally (Part B engine),
// asks Gemini for a plain-language, safety-constrained 5-part reading, caches it
// in the EXISTING vedic_chart_cache table under a namespaced `reading-…` key
// (no schema change), and ALWAYS returns deterministic chart facts so the UI can
// render every section even when the AI is unavailable (graceful degradation).

import { calculateBirthChart } from '../src/lib/vedic/calculateBirthChart.js';
import { geminiKey, geminiFetch } from './_gemini.js';
import { chartBasisFromResult } from '../src/lib/vedic/chartBasis.js';
import { resolveRequestBirthTz } from './_birthParams.js';
import {
  extractReadingFacts,
  buildReadingSystemPrompt,
  buildReadingUserPrompt,
  STRONGER_REMINDER,
  SAFETY_REMINDER,
  READING_RESPONSE_SCHEMA,
  READING_SECTION_KEYS,
  scanReadingForRedFlags,
  softenInvestWording,
  softenCertaintyWording,
  keepSentences,
  scanForRedFlags,
} from '../src/lib/vedic/readingPrompts.js';
import { verifyReadingClaims, scoreReadingSpecificity } from '../src/lib/vedic/readingSpecificity.js';
import { buildReadingBasis } from '../src/lib/vedic/readingBasis.js';
import { currentDashaTag, ageInYears, ADULT_TIMING_AGE } from '../src/lib/vedic/yogaTiming.js';
import { selectReflectionQuestions } from '../src/lib/vedic/reflection.js';
import { rephraseHarmfulPredictions } from '../src/lib/vedic/harmfulPredictions.js';
import { plainWords, plainReading } from '../src/lib/vedic/plainWords.js';
import { normaliseMaritalStatus } from '../src/lib/vedic/chatNowContext.js';
import { checkHindiReading, replaceIdioms, splitHindiSentences, transliterateLatin, HINDI_TRANSLATE_SYSTEM } from '../src/lib/vedic/readingHindi.js';

const GEMINI_MODEL = 'gemini-flash-latest';

function json(body, status = 200, noStore = false) {
  return new Response(JSON.stringify(body), {
    status, headers: { 'Content-Type': 'application/json', 'Cache-Control': noStore ? 'no-store' : 'public, max-age=86400' },
  });
}

async function getSupabase(env) {
  const url = (env && env.SUPABASE_URL) || process.env.SUPABASE_URL;
  const key = (env && env.SUPABASE_SERVICE_ROLE_KEY) || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(url, key);
}

// Bump READING_VERSION whenever the prompt/output format changes materially, so
// old cached readings are not served after an upgrade. v2 = Part D-Fix specificity
// + warmth (strength-in-words) overhaul.
// v9 = Part O: deeper four-dimension snapshot (Lagna↔Moon connection) + the
// facts.divisional.d9Moon field fix (Item 2). Bumped so stale v8 readings aren't served.
// v10 = Part S: Family raised to full D-Fix2 depth; dosha timing (Mangal→Mars,
// Sade Sati phase, Kaal Sarp structural) and divisional-placement activation timing
// added. Bumped so stale v9 readings aren't served.
// v11 = Part X: impact-first FOUR-PART structure (verdict → plain impact → evidence →
// forward-looking close) applied to every section. Bumped so structurally-old v10
// readings regenerate fresh rather than being compared/served against the new shape
// (also keeps Part P "what's changed" history comparisons structure-consistent).
// v12 = Dec 2026 trust fixes: Manglik net verdict (cancellations passed in), timing
// windows capped to the next 10 years (far ones flagged). Bumped so v11 readings that
// said "Mangal Dosha is present" without its cancellation, or cited 2050s windows, regenerate.
// v13 = far (10y+) dosha windows no longer passed when nearer ones exist.
const READING_VERSION = 'v15'; // Dec 2026: dated 18-month timeline, exact next periods, decisive verdict lines
// `dashaTag` (Part D-Fix3) makes the key TIME-AWARE: it encodes the current
// Maha/Antar sub-period, so a cached reading is invalidated the moment real time
// crosses into a new period and the "current / next window" framing would go
// stale. Stable within a sub-period, so the AI reading is still cached normally.
// fix-timezone-accuracy: 'tz2' + resolved IANA zone — pre-fix cached readings (some
// generated from IST-computed charts for foreign births) are bypassed, never edited.
function buildCacheKey(y, m, d, h, min, lat, lon, tz, dashaTag = 'na', tzid = '') {
  const rlat = Number(lat).toFixed(4);
  const rlon = Number(lon).toFixed(4);
  return ['reading', READING_VERSION, 'tz2', y, m, d, h, min, rlat, rlon, tz, tzid, dashaTag].join('-');
}

async function getCached(sb, cacheKey) {
  if (!sb) return null;
  try {
    const { data, error } = await sb.from('vedic_chart_cache').select('chart_data').eq('cache_key', cacheKey).maybeSingle();
    if (error || !data) return null;
    sb.from('vedic_chart_cache').update({ last_accessed_at: new Date().toISOString() }).eq('cache_key', cacheKey).then(() => {}, () => {});
    return data.chart_data;
  } catch { return null; }
}

async function setCached(sb, cacheKey, chartData) {
  if (!sb) return;
  try {
    await sb.from('vedic_chart_cache').upsert({ cache_key: cacheKey, chart_data: chartData, source: 'gemini-reading', last_accessed_at: new Date().toISOString() });
  } catch { /* cache write failure must never break the response */ }
}

// Calls Gemini for the structured reading. Returns the parsed reading object or
// throws — the caller degrades gracefully on any throw. Mirrors the longevity-
// coach's safetySettings + block/empty handling.
async function generateReading(systemPrompt, userPrompt) {
  const t0 = Date.now();
  const res = await geminiFetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        maxOutputTokens: 2048,
        temperature: 0.6,
        responseMimeType: 'application/json',
        responseSchema: READING_RESPONSE_SCHEMA,
        // gemini-flash-latest is a thinking model; without this it spends the
        // whole token budget on hidden "thoughts" and truncates the JSON. We
        // don't need chain-of-thought for a templated reading.
        thinkingConfig: { thinkingBudget: 0 },
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
      ],
    }));
  const data = await res.json();
  console.warn('[reading-timing]', JSON.stringify({ step: 'english', ms: Date.now() - t0 }));
  if (data?.promptFeedback?.blockReason) throw new Error(`Gemini blocked: ${data.promptFeedback.blockReason}`);
  const candidate = data?.candidates?.[0];
  const text = (candidate?.content?.parts ?? []).map(p => p?.text).filter(Boolean).join('') || '';
  if (!text) throw new Error('Gemini returned empty text');
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error('Gemini returned non-JSON'); }
  // Every section must be present and non-empty.
  for (const k of READING_SECTION_KEYS) {
    if (!parsed[k] || typeof parsed[k] !== 'string' || !parsed[k].trim()) throw new Error(`Gemini reading missing section: ${k}`);
  }
  return parsed;
}

/** One translation call for a group of sections. Throws on any API problem. */
async function translateChunk(reading: Record<string, string>, extra: string): Promise<Record<string, string>> {
  const keys = Object.keys(reading);
  const t0 = Date.now();
  const res = await geminiFetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, JSON.stringify({
    systemInstruction: { parts: [{ text: HINDI_TRANSLATE_SYSTEM }] },
    contents: [{ role: 'user', parts: [{ text: `Translate every value to Hindi.${extra}\n\n${JSON.stringify(reading)}` }] }],
    generationConfig: {
      maxOutputTokens: 4096, temperature: 0.2, responseMimeType: 'application/json',
      responseSchema: { type: 'object', properties: Object.fromEntries(keys.map(k => [k, { type: 'string' }])), required: keys },
      thinkingConfig: { thinkingBudget: 0 },
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
    ],
  }));
  const data = await res.json();
  console.warn('[reading-timing]', JSON.stringify({ step: 'hindi', sections: keys.length, ms: Date.now() - t0 }));
  const text = (data?.candidates?.[0]?.content?.parts ?? []).map(p => p?.text).filter(Boolean).join('') || '';
  if (!text) throw new Error('empty translation');
  return JSON.parse(text);
}

/** Dec 2026: translate to Hindi, three sections per call, the calls in parallel (about 3x faster). */
async function translateReading(reading: Record<string, string>, extra = ''): Promise<Record<string, string>> {
  const keys = Object.keys(reading).filter(k => reading[k]);
  const chunks: string[][] = [];
  for (let i = 0; i < keys.length; i += 3) chunks.push(keys.slice(i, i + 3));
  const done = await Promise.allSettled(chunks.map(c => translateChunk(Object.fromEntries(c.map(k => [k, reading[k]])), extra)));
  const out: Record<string, string> = {};
  for (const d of done) if (d.status === 'fulfilled') Object.assign(out, d.value);
  if (!Object.keys(out).length) throw (done[0] as PromiseRejectedResult | undefined)?.reason ?? new Error('empty translation');
  return out;
}

/** Most sections that may stay in English before the whole reading is shown in English. */
const MAX_ENGLISH_SECTIONS = 3;

/** Hindi reading for a verified English payload. Each section is checked on its own; only the
 *  sections that fail are translated again (3 attempts). A section that never passes loses its
 *  bad sentences, or as a last resort stays English (listed in `enSections`).
 *  `debug` (admin-only) collects each attempt's raw Hindi and the checker's problem list. */
export async function hindiReadingFor(
  payload: { reading: Record<string, string> | null; facts: any },
  translate = translateReading,
  debug?: Array<{ attempt: number; problems: string[]; raw?: Record<string, string>; error?: string }>,
): Promise<{ reading: Record<string, string>; checked: number; enSections: string[] } | null> {
  const en = payload.reading;
  if (!en) return null;
  const check = (k: string, text: string) => checkHindiReading({ [k]: text } as any, { [k]: en[k] } as any, payload.facts);
  const done: Record<string, string> = {};
  const last: Record<string, string> = {};
  const problemsOf: Record<string, string[]> = {};
  let pending = READING_SECTION_KEYS.filter(k => en[k]) as string[];
  let checked = 0;
  let extra = '';
  for (let attempt = 1; attempt <= 3 && pending.length; attempt++) {
    try {
      const hi = transliterateLatin(await translate(Object.fromEntries(pending.map(k => [k, en[k]])), extra));
      const problems: string[] = [];
      for (const k of pending) {
        const text = typeof hi[k] === 'string' ? hi[k] : '';
        const chk = check(k, text);
        if (chk.ok) { done[k] = text; checked += chk.checked; continue; }
        if (text) last[k] = text;
        problems.push(...chk.problems);
        problemsOf[k] = [...new Set([...(problemsOf[k] ?? []), ...chk.problems])];
      }
      pending = pending.filter(k => !(k in done));
      if (debug) debug.push({ attempt, problems, raw: hi });
      if (!pending.length) break;
      // No personal data: only the checker's problem list (planet/house/year/word kinds).
      console.warn('[hi-reading]', JSON.stringify({ attempt, problems: problems.slice(0, 10) }));
      extra = ` Fix these problems from the earlier attempts: ${pending.flatMap(k => problemsOf[k] ?? []).slice(0, 12).join('; ')}.`;
    } catch (e: any) {
      console.warn('[hi-reading]', JSON.stringify({ attempt, error: String(e?.message || e).slice(0, 120) }));
      if (debug) debug.push({ attempt, problems: [], error: String(e?.message || e).slice(0, 200) });
    }
  }
  // Last resort per section: swap leftover idioms, then remove the sentences that fail on their own.
  const enSections: string[] = [];
  for (const k of pending) {
    const plain = last[k] ? (replaceIdioms({ [k]: last[k] }) as Record<string, string>)[k] : '';
    let chk = plain ? check(k, plain) : null;
    let text = plain;
    if (chk && !chk.ok) {
      const sentences = splitHindiSentences(plain);
      // A sentence is bad if it fails anything except "year lost" (which is about the whole section).
      const kept = sentences.filter(s => check(k, s).problems.every(p => / lost in translation$/.test(p)));
      if (kept.length >= 2 && kept.length >= sentences.length * 0.6) { text = kept.join(' '); chk = check(k, text); }
    }
    if (chk?.ok) { done[k] = text; checked += chk.checked; continue; }
    console.warn('[hi-reading]', JSON.stringify({ final: true, problems: (chk?.problems ?? [`${k}: no translation`]).slice(0, 6) }));
    enSections.push(k);
  }
  if (!Object.keys(done).length || enSections.length > MAX_ENGLISH_SECTIONS) return null;
  for (const k of enSections) done[k] = en[k];
  return { reading: done, checked, enSections };
}

export interface ReadingResult {
  facts: any;
  source: string;
  warnings: any[];
  reading: Record<string, string> | null;
  degraded: boolean;
  degradedReason?: string;
  redFlags?: Record<string, string[]>;
  /** Anti-hallucination results: claims checked/correct + any wrong claim vs the real value. */
  accuracy?: { checked: number; correct: number; wrong: Array<{ section: string; claimed: string; actual: string }> };
  /** Specificity results: which sections still read generic (if any). */
  specificity?: { failing: string[] };
  /** Set when shipped despite low specificity after retries (flagged, not silently shipped). */
  lowSpecificity?: boolean;
  attempts?: number;
  prompt: { systemPrompt: string; userPrompt: string };
  model?: string;
  fieldsUsed?: Record<string, string[]>;
}

// Exposed for reuse/testing: given a chart-facts object, produce the full payload.
// `generate` is injected so tests can supply a fake Gemini. Up to 3 attempts, gating on safety
// (never ship flagged text), accuracy (never ship WRONG chart facts) and specificity (retry; if
// still generic, ship but flag). Dec 2026 (round A2): a bad sentence no longer sinks the whole
// reading — it is removed, and clean sections are kept across attempts.
const MAX_ATTEMPTS = 3;
/** Past this, stop retrying as soon as there is something safe and accurate to show. */
const RETRY_BUDGET_MS = 18_000;
/** A reading with at most this many sentences removed is good enough to show straight away. */
const MAX_DROPPED = 3;

export async function buildReadingPayload(facts, generate): Promise<ReadingResult> {
  const systemPrompt = buildReadingSystemPrompt();
  const baseUserPrompt = buildReadingUserPrompt(facts);
  const base = { facts, source: 'local', warnings: facts.warnings };
  const pack = (a: ReturnType<typeof verifyReadingClaims>) => ({ checked: a.checked, correct: a.correct, wrong: a.wrong.map(w => ({ section: w.section, claimed: w.claimed, actual: w.actual })) });
  const started = Date.now();

  // The best safety-clean + accuracy-clean reading seen so far (may be low-specificity).
  let best: { reading: any; accuracy: ReturnType<typeof verifyReadingClaims>; specificity: ReturnType<typeof scoreReadingSpecificity> } | null = null;
  // Per section, the cleaned version with the fewest sentences removed, across attempts.
  const pool: Record<string, { text: string; dropped: number }> = {};
  // Only counts as shippable if the stitched text passes the same accuracy check the final step uses;
  // otherwise we would stop retrying and then throw it away.
  const poolReading = () => {
    if (!READING_SECTION_KEYS.every(k => pool[k])) return null;
    const merged = Object.fromEntries(READING_SECTION_KEYS.map(k => [k, pool[k].text]));
    return verifyReadingClaims(merged, facts).wrong.length === 0 ? merged : null;
  };
  let sawSafety = false, sawAccuracyWrong = false;
  let lastFlags: Record<string, string[]> = {};
  let lastAccuracy: ReturnType<typeof verifyReadingClaims> | null = null;
  let lastSpecificity: ReturnType<typeof scoreReadingSpecificity> | null = null;
  let needSafety = false, needSpecificity = false;
  let attempt = 0;
  let userPrompt = baseUserPrompt;

  for (attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    if (attempt > 1 && (best || poolReading()) && Date.now() - started > RETRY_BUDGET_MS) break;
    userPrompt = baseUserPrompt;
    if (needSpecificity) userPrompt += STRONGER_REMINDER;
    if (needSafety) userPrompt += SAFETY_REMINDER;

    let reading;
    try {
      reading = await generate(systemPrompt, userPrompt);
      // Audit K8 (founder decision): a death/accident/illness/certainty statement is
      // rephrased into caring, practical caution (same language, window kept) — not dropped.
      if (reading && typeof reading === 'object') {
        reading = { ...reading };
        for (const k of READING_SECTION_KEYS) if (typeof reading[k] === 'string') reading[k] = plainWords(softenCertaintyWording(softenInvestWording(rephraseHarmfulPredictions(reading[k]).text)));
      }
    } catch (e) {
      if (best || poolReading()) break; // we already have something shippable
      if (attempt < MAX_ATTEMPTS && Date.now() - started < RETRY_BUDGET_MS && /non-JSON|empty text|missing section/.test(String(e?.message))) continue;
      return { ...base, reading: null, degraded: true, degradedReason: String(e?.message || e), attempts: attempt, prompt: { systemPrompt, userPrompt } };
    }

    // Safety and accuracy, sentence by sentence.
    const flags = scanReadingForRedFlags(reading);
    if (Object.keys(flags).length > 0) { sawSafety = true; needSafety = true; lastFlags = flags; console.warn('[reading-safety]', JSON.stringify({ attempt, flags })); }
    const raw = verifyReadingClaims(reading, facts);
    lastAccuracy = raw;
    if (raw.wrong.length > 0) { sawAccuracyWrong = true; needSpecificity = true; console.warn('[reading-accuracy]', JSON.stringify({ attempt, wrong: raw.wrong.slice(0, 5).map(w => w.claimed) })); }

    let dropped = 0, complete = true;
    const cleaned: Record<string, string> = {};
    for (const k of READING_SECTION_KEYS) {
      const c = keepSentences(reading[k] || '', s => scanForRedFlags(s).length === 0 && verifyReadingClaims({ [k]: s }, facts).wrong.length === 0);
      dropped += c.dropped;
      cleaned[k] = c.text;
      // A section left with almost nothing is not usable.
      if (!c.text || (c.dropped > 0 && c.text.length < 60)) { complete = false; continue; }
      if (!pool[k] || c.dropped < pool[k].dropped) pool[k] = c;
    }
    if (!complete || dropped > MAX_DROPPED) continue; // try again

    const accuracy = verifyReadingClaims(cleaned, facts);
    if (accuracy.wrong.length > 0) continue;
    const specificity = scoreReadingSpecificity(cleaned, facts);
    lastAccuracy = accuracy; lastSpecificity = specificity;
    best = { reading: cleaned, accuracy, specificity };
    if (specificity.overallPass) {
      return { ...base, reading: cleaned, degraded: false, attempts: attempt, model: GEMINI_MODEL, fieldsUsed: facts.fieldsUsed, accuracy: pack(accuracy), specificity: { failing: [] }, prompt: { systemPrompt, userPrompt } };
    }
    needSpecificity = true; // shippable but generic — try once more for a full pass
  }
  const attempts = Math.min(attempt, MAX_ATTEMPTS);

  if (!best) {
    const merged = poolReading();
    if (merged) best = { reading: merged, accuracy: verifyReadingClaims(merged, facts), specificity: scoreReadingSpecificity(merged, facts) };
  }
  if (best) {
    // Safe + accurate, but never hit a full specificity pass → ship, but FLAG it.
    return { ...base, reading: best.reading, degraded: false, lowSpecificity: !best.specificity.overallPass, attempts, model: GEMINI_MODEL, fieldsUsed: facts.fieldsUsed, accuracy: pack(best.accuracy), specificity: { failing: best.specificity.failing }, prompt: { systemPrompt, userPrompt: baseUserPrompt } };
  }
  // Nothing shippable across all attempts → degrade to facts (never ship unsafe/wrong).
  const reason = sawAccuracyWrong && !sawSafety ? 'accuracy' : sawSafety ? 'safety' : 'unspecific';
  return {
    ...base, reading: null, degraded: true, degradedReason: reason, attempts,
    redFlags: reason === 'safety' ? lastFlags : undefined,
    accuracy: lastAccuracy ? pack(lastAccuracy) : undefined, specificity: lastSpecificity ? { failing: lastSpecificity.failing } : undefined,
    prompt: { systemPrompt, userPrompt: baseUserPrompt },
  };
}

/** How long a first request waits (from its start) for Hindi before answering in English. */
const HINDI_BUDGET_MS = 32_000;
const HINDI_MIN_WAIT_MS = 10_000;

async function handler(request, env?, ctx?) {
  const started = Date.now();
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  const { searchParams } = new URL(request.url, 'http://localhost');
  const n = (k, def?) => { const v = searchParams.get(k); return (v === null || v === '') ? def : Number(v); };
  const y = n('y'), m = n('m'), d = n('d');
  if (![y, m, d].every(v => Number.isFinite(v))) return json({ error: 'Missing y/m/d' }, 400);
  const h = n('h', 12), min = n('min', 0), lat = n('lat', 28.6139), lon = n('lon', 77.2090);
  // fix-timezone-accuracy: offset from the birthplace + date via the shared resolver.
  const btz = resolveRequestBirthTz(k => searchParams.get(k), { y, m, d, h, min, lat, lon });
  if ('error' in btz) return json({ error: btz.error }, 400);
  const tz = btz.tz, birthTimezone = btz.birthTimezone;

  try {
    const sb = await getSupabase(env);

    // Chart via the local engine (Part B). Computed BEFORE the cache lookup so the
    // cache key can be made time-aware (Part 3.5) — chart compute is cheap (~3ms);
    // the cache still saves the expensive Gemini call. Use one shared `now` so the
    // chart, the timing facts, and the cache tag are all consistent.
    const now = new Date();
    let chart;
    try {
      chart = await calculateBirthChart({ year: y, month: m, day: d, hour: h, minute: min, latitude: lat, longitude: lon, timezoneOffset: tz }, { includeShadbala: true, refDate: now });
    } catch (inputErr) {
      return json({ error: String(inputErr?.message || inputErr) }, 400);
    }

    // Past-Period Reflection (Part R): deterministic, computed fresh from the chart
    // (never cached — it depends on `now` for the past/completed cutoff, and is cheap).
    // Birth instant in UTC so the "lived after birth" filter is correct.
    const birthUTC = new Date(birthTimezone.utcISO);
    const reflections = selectReflectionQuestions(chart, birthUTC, now);

    // Audit K3: under-18s get no marriage/career timing; the ':minor' tag keeps any reading
    // cached before this fix (which may contain such timing) from being served to a child.
    const ageYears = ageInYears(birthUTC, now, tz);
    const minorTag = ageYears < ADULT_TIMING_AGE ? ':minor' : '';
    // Optional marital status (profile field): a married person never gets a forward
    // "marriage window" — separate cache entry so the two wordings never mix.
    const maritalStatus = normaliseMaritalStatus(searchParams.get('ms'));
    const msTag = maritalStatus === 'married' ? ':married' : '';
    const cacheKey = buildCacheKey(y, m, d, h, min, lat, lon, tz, currentDashaTag(chart, now) + minorTag + msTag, birthTimezone.timezone);
    const cached = await getCached(sb, cacheKey);
    // Dec 2026: "Based on" chips — computed per response from the (verified) text + facts, never cached.
    const sourcesOf = (p: any) => { try { return buildReadingBasis(p?.reading, p?.facts); } catch { return {}; } };
    // Dec 2026: ?lang=hi — the verified English reading, translated and checked again in Hindi.
    const wantHi = searchParams.get('lang') === 'hi';
    // Admin-only debug: header x-bc-debug must equal CRON_SECRET (never printed). Without it nothing changes.
    const secret = (env && env.CRON_SECRET) || (typeof process !== 'undefined' ? process.env?.CRON_SECRET : undefined);
    const debugOn = !!secret && request.headers.get('x-bc-debug') === secret;
    const withHindi = async (p: any, cacheState: string) => {
      // Dec 2026: plain-words safety net also covers readings cached before the jargon fix.
      if (p && p.reading) p = { ...p, reading: plainReading(p.reading) };
      // Dec 2026: the AI prompt and internal checker details are never sent to the public — only with the admin debug header.
      const { prompt: _prompt, degradedReason: _dr, accuracy: _acc, specificity: _spec, attempts: _att, model: _model, fieldsUsed: _fu, ...pub } = p || {};
      const internals = debugOn ? { prompt: _prompt, degradedReason: _dr, accuracy: _acc, specificity: _spec, attempts: _att, model: _model, fieldsUsed: _fu } : {};
      // A failed reading carries a short, non-sensitive reason (check type + claim) so failures can be diagnosed.
      const failNote = p?.degraded ? { failNote: [String(_dr || ''), ...((_acc?.wrong || []) as any[]).slice(0, 4).map((w: any) => `${w.section}: ${w.claimed}`), ...Object.values(p.redFlags || {}).flat().slice(0, 4).map(String)].filter(Boolean) } : {};
      const out = { ...pub, ...failNote, ...internals, reflections, birthTimezone, basis: chartBasisFromResult(chart, birthTimezone), sources: sourcesOf(p), _cache: cacheState };
      if (!wantHi || p.degraded || !p.reading) return json(out, 200, wantHi);
      const hiKey = `${cacheKey}:hi7`; // :hi6 = translated from the plain-words English (Dec 2026); :hi5 added the D-chart/AM-PM checker
      const cachedHi = debugOn ? null : await getCached(sb, hiKey);
      if (cachedHi?.reading) return json({ ...out, reading: cachedHi.reading, readingEn: p.reading, enSections: cachedHi.enSections ?? [], lang: 'hi' });
      const dbg: Array<{ attempt: number; problems: string[]; raw?: Record<string, string>; error?: string }> = [];
      const work = hindiReadingFor(p, translateReading, debugOn ? dbg : undefined)
        .then(async hi => { if (hi) await setCached(sb, hiKey, { reading: hi.reading, checked: hi.checked, enSections: hi.enSections }); return hi; })
        .catch(() => null);
      // The first request does not keep the person waiting: past the budget it answers in English,
      // finishes Hindi in the background, and the page asks once more (wait=1).
      let hi: Awaited<typeof work> | 'pending';
      if (debugOn || searchParams.get('wait') === '1') hi = await work;
      else {
        let timer: ReturnType<typeof setTimeout> | undefined;
        hi = await Promise.race([work, new Promise<'pending'>(r => { timer = setTimeout(() => r('pending'), Math.max(HINDI_MIN_WAIT_MS, HINDI_BUDGET_MS - (Date.now() - started))); })]);
        clearTimeout(timer);
      }
      if (hi === 'pending') {
        ctx?.waitUntil?.(work);
        return json({ ...out, lang: 'en', langFallback: true, hiPending: true }, 200, true);
      }
      const dbgOut = debugOn ? { hiProblems: dbg.map(d => ({ attempt: d.attempt, problems: d.problems, error: d.error })), hiRaw: dbg.map(d => d.raw ?? null) } : {};
      // A failed Hindi attempt must not be frozen into the browser/edge cache for a day.
      if (!hi) return json({ ...out, ...dbgOut, lang: 'en', langFallback: true }, 200, true);
      return json({ ...out, ...dbgOut, reading: hi.reading, readingEn: p.reading, enSections: hi.enSections, lang: 'hi' }, 200, debugOn);
    };
    if (cached) return withHindi(cached, 'hit');

    const facts = extractReadingFacts(chart, now, { ageYears, birth: birthUTC, maritalStatus });
    const payload = await buildReadingPayload(facts, generateReading);

    // Only cache a full, safe AI reading — never cache a degraded/fallback
    // response (so a transient Gemini outage isn't frozen into the cache). Reflections
    // are added AFTER caching so a cache hit still gets a freshly-computed set.
    if (!payload.degraded) await setCached(sb, cacheKey, payload);

    return withHindi(payload, 'miss');
  } catch (e) {
    console.error('[vedic-reading] failed', String(e?.message || e));
    return json({ error: 'reading-failed' }, 500);
  }
}

export const GET = handler;
