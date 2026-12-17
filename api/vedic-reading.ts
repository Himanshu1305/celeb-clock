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
} from '../src/lib/vedic/readingPrompts.js';
import { verifyReadingClaims, scoreReadingSpecificity } from '../src/lib/vedic/readingSpecificity.js';
import { buildReadingBasis } from '../src/lib/vedic/readingBasis.js';
import { currentDashaTag, ageInYears, ADULT_TIMING_AGE } from '../src/lib/vedic/yogaTiming.js';
import { selectReflectionQuestions } from '../src/lib/vedic/reflection.js';
import { rephraseHarmfulPredictions } from '../src/lib/vedic/harmfulPredictions.js';
import { normaliseMaritalStatus } from '../src/lib/vedic/chatNowContext.js';
import { checkHindiReading, replaceIdioms, transliterateLatin, HINDI_TRANSLATE_SYSTEM } from '../src/lib/vedic/readingHindi.js';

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
const READING_VERSION = 'v14'; // Dec 2026: honest-not-sugar-coated tone, body systems, named pujas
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

/** Dec 2026: translate a verified English reading to Hindi. Throws on any API problem. */
async function translateReading(reading: Record<string, string>, extra = ''): Promise<Record<string, string>> {
  const res = await geminiFetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, JSON.stringify({
    systemInstruction: { parts: [{ text: HINDI_TRANSLATE_SYSTEM }] },
    contents: [{ role: 'user', parts: [{ text: `Translate every value to Hindi.${extra}\n\n${JSON.stringify(reading)}` }] }],
    generationConfig: { maxOutputTokens: 4096, temperature: 0.2, responseMimeType: 'application/json', responseSchema: READING_RESPONSE_SCHEMA, thinkingConfig: { thinkingBudget: 0 } },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
    ],
  }));
  const data = await res.json();
  const text = (data?.candidates?.[0]?.content?.parts ?? []).map(p => p?.text).filter(Boolean).join('') || '';
  if (!text) throw new Error('empty translation');
  const parsed = JSON.parse(text);
  for (const k of READING_SECTION_KEYS) if (reading[k] && (typeof parsed[k] !== 'string' || !parsed[k].trim())) throw new Error(`translation missing ${k}`);
  return parsed;
}

/** Hindi reading for a verified English payload: translate and check up to 3 times; null if it never passes.
 *  `debug` (admin-only) collects each attempt's raw Hindi and the checker's problem list. */
export async function hindiReadingFor(
  payload: { reading: Record<string, string> | null; facts: any },
  translate = translateReading,
  debug?: Array<{ attempt: number; problems: string[]; raw?: Record<string, string>; error?: string }>,
): Promise<{ reading: Record<string, string>; checked: number } | null> {
  if (!payload.reading) return null;
  let extra = '';
  let last: Record<string, string> | null = null;
  const allProblems: string[] = [];
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const hi = transliterateLatin(await translate(payload.reading, extra));
      const chk = checkHindiReading(hi as any, payload.reading as any, payload.facts);
      if (debug) debug.push({ attempt, problems: chk.problems, raw: hi });
      if (chk.ok) return { reading: hi, checked: chk.checked };
      // No personal data: only the checker's problem list (planet/house/year/word kinds).
      console.warn('[hi-reading]', JSON.stringify({ attempt, problems: chk.problems.slice(0, 10) }));
      last = hi;
      for (const pr of chk.problems) if (!allProblems.includes(pr)) allProblems.push(pr);
      // The third attempt is told every problem seen so far.
      extra = ` Fix these problems from the earlier attempts: ${(attempt >= 2 ? allProblems : chk.problems).slice(0, 12).join('; ')}.`;
    } catch (e: any) {
      console.warn('[hi-reading]', JSON.stringify({ attempt, error: String(e?.message || e).slice(0, 120) }));
      if (debug) debug.push({ attempt, problems: [], error: String(e?.message || e).slice(0, 200) });
    }
  }
  // Last resort for wording only: swap any idiom left for its plain phrase, then re-check.
  // Accuracy, year and safety checks still have to pass — otherwise English is shown.
  if (last) {
    const plain = replaceIdioms(last);
    const chk = checkHindiReading(plain as any, payload.reading as any, payload.facts);
    if (chk.ok) return { reading: plain, checked: chk.checked };
    console.warn('[hi-reading]', JSON.stringify({ final: true, problems: chk.problems.slice(0, 10) }));
  }
  return null;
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
// `generate` is injected so tests can supply a fake Gemini. Runs up to 2 attempts,
// gating on safety (never ship flagged text), accuracy (never ship WRONG chart
// facts — retry, then degrade), and specificity (retry; if still generic, ship but
// flag — generic is safe, just low quality).
const MAX_ATTEMPTS = 3;

export async function buildReadingPayload(facts, generate): Promise<ReadingResult> {
  const systemPrompt = buildReadingSystemPrompt();
  const baseUserPrompt = buildReadingUserPrompt(facts);
  const base = { facts, source: 'local', warnings: facts.warnings };
  const pack = (a: ReturnType<typeof verifyReadingClaims>) => ({ checked: a.checked, correct: a.correct, wrong: a.wrong.map(w => ({ section: w.section, claimed: w.claimed, actual: w.actual })) });

  // The best safety-clean + accuracy-clean reading seen so far (may be low-specificity).
  let best: { reading: any; accuracy: ReturnType<typeof verifyReadingClaims>; specificity: ReturnType<typeof scoreReadingSpecificity> } | null = null;
  let sawSafety = false, sawAccuracyWrong = false;
  let lastFlags: Record<string, string[]> = {};
  let lastAccuracy: ReturnType<typeof verifyReadingClaims> | null = null;
  let lastSpecificity: ReturnType<typeof scoreReadingSpecificity> | null = null;
  let needSafety = false, needSpecificity = false;
  let attempt = 0;

  for (attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let userPrompt = baseUserPrompt;
    if (needSpecificity) userPrompt += STRONGER_REMINDER;
    if (needSafety) userPrompt += SAFETY_REMINDER;

    let reading;
    try {
      reading = await generate(systemPrompt, userPrompt);
      // Audit K8 (founder decision): a death/accident/illness/certainty statement is
      // rephrased into caring, practical caution (same language, window kept) — not dropped.
      if (reading && typeof reading === 'object') {
        for (const k of READING_SECTION_KEYS) if (typeof reading[k] === 'string') reading[k] = softenInvestWording(rephraseHarmfulPredictions(reading[k]).text);
      }
    } catch (e) {
      if (best) break; // we already have something shippable
      return { ...base, reading: null, degraded: true, degradedReason: String(e?.message || e), attempts: attempt, prompt: { systemPrompt, userPrompt } };
    }

    // Safety — never ship flagged language. Retry rather than immediately fail.
    const flags = scanReadingForRedFlags(reading);
    if (Object.keys(flags).length > 0) { sawSafety = true; needSafety = true; lastFlags = flags; continue; }

    // Accuracy — never ship a WRONG placement. Retry.
    const accuracy = verifyReadingClaims(reading, facts);
    const specificity = scoreReadingSpecificity(reading, facts);
    lastAccuracy = accuracy; lastSpecificity = specificity;
    if (accuracy.wrong.length > 0) { sawAccuracyWrong = true; needSpecificity = true; continue; }

    // Safety-clean + accuracy-clean: this is shippable. Keep it as best.
    best = { reading, accuracy, specificity };
    if (specificity.overallPass) {
      return { ...base, reading, degraded: false, attempts: attempt, model: GEMINI_MODEL, fieldsUsed: facts.fieldsUsed, accuracy: pack(accuracy), specificity: { failing: [] }, prompt: { systemPrompt, userPrompt } };
    }
    needSpecificity = true; // shippable but generic — try once more for a full pass
  }

  if (best) {
    // Safe + accurate, but never hit a full specificity pass → ship, but FLAG it.
    return { ...base, reading: best.reading, degraded: false, lowSpecificity: !best.specificity.overallPass, attempts: attempt - 1, model: GEMINI_MODEL, fieldsUsed: facts.fieldsUsed, accuracy: pack(best.accuracy), specificity: { failing: best.specificity.failing }, prompt: { systemPrompt, userPrompt: baseUserPrompt } };
  }
  // Nothing shippable across all attempts → degrade to facts (never ship unsafe/wrong).
  const reason = sawAccuracyWrong && !sawSafety ? 'accuracy' : sawSafety ? 'safety' : 'unspecific';
  return {
    ...base, reading: null, degraded: true, degradedReason: reason, attempts: attempt - 1,
    redFlags: reason === 'safety' ? lastFlags : undefined,
    accuracy: lastAccuracy ? pack(lastAccuracy) : undefined, specificity: lastSpecificity ? { failing: lastSpecificity.failing } : undefined,
    prompt: { systemPrompt, userPrompt: baseUserPrompt },
  };
}

async function handler(request, env?) {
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
      const out = { ...p, reflections, birthTimezone, basis: chartBasisFromResult(chart, birthTimezone), sources: sourcesOf(p), _cache: cacheState };
      if (!wantHi || p.degraded || !p.reading) return json(out, 200, wantHi);
      const hiKey = `${cacheKey}:hi5`; // :hi5 = checker allows D-charts/AM-PM tokens, 3 attempts (Dec 2026)
      const cachedHi = debugOn ? null : await getCached(sb, hiKey);
      if (cachedHi?.reading) return json({ ...out, reading: cachedHi.reading, readingEn: p.reading, lang: 'hi' });
      const dbg: Array<{ attempt: number; problems: string[]; raw?: Record<string, string>; error?: string }> = [];
      const hi = await hindiReadingFor(p, translateReading, debugOn ? dbg : undefined).catch(() => null);
      const dbgOut = debugOn ? { hiProblems: dbg.map(d => ({ attempt: d.attempt, problems: d.problems, error: d.error })), hiRaw: dbg.map(d => d.raw ?? null) } : {};
      // A failed Hindi attempt must not be frozen into the browser/edge cache for a day.
      if (!hi) return json({ ...out, ...dbgOut, lang: 'en', langFallback: true }, 200, true);
      await setCached(sb, hiKey, { reading: hi.reading, checked: hi.checked });
      return json({ ...out, ...dbgOut, reading: hi.reading, readingEn: p.reading, lang: 'hi' }, 200, debugOn);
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
    return json({ error: 'reading-failed', detail: String(e?.message || e) }, 500);
  }
}

export const GET = handler;
