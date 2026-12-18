/**
 * Gemini API keys for BornClock. NEW_GEMINI_API_KEY (BornClock's own key) is tried first;
 * GEMINI_API_KEY (the older shared key) is the fallback — both on "not set" AND when Google
 * rejects a call made with the new key, so a bad or still-activating key never takes the
 * readings, chat or coach down. Google's error text (never the key) is logged and included
 * in the thrown error so the cause is visible.
 */
type NamedKey = { name: 'NEW_GEMINI_API_KEY' | 'GEMINI_API_KEY'; key: string };

export function geminiKeys(): NamedKey[] {
  const out: NamedKey[] = [];
  for (const name of ['NEW_GEMINI_API_KEY', 'GEMINI_API_KEY'] as const) {
    const k = process.env[name]?.trim();
    if (k && !out.some(o => o.key === k)) out.push({ name, key: k });
  }
  return out;
}

export function geminiKey(): string | undefined {
  return geminiKeys()[0]?.key;
}

/** Busy or briefly broken: worth another try on the same key after a short wait. */
const RETRIABLE = new Set([429, 500, 502, 503, 504]);
const BACKOFF_MS = [1000, 3000];

/** POST a generateContent body: each key in turn; if they were only busy (429/5xx), wait and go round again. */
export async function geminiFetch(url: string, body: string, backoff: number[] = BACKOFF_MS): Promise<Response> {
  let keys = geminiKeys();
  if (!keys.length) throw new Error('GEMINI_API_KEY / NEW_GEMINI_API_KEY not configured');
  let lastErr: Error | null = null;
  for (let round = 0; keys.length; round++) {
    const busy: NamedKey[] = [];
    for (const k of keys) {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k.key }, body });
      if (res.ok) return res;
      let detail = '';
      try { detail = (await res.text()).replace(/\s+/g, ' ').slice(0, 300); } catch { /* ignore */ }
      console.error(`[gemini] ${k.name} -> ${res.status} ${detail}`);
      lastErr = new Error(`Gemini API error: ${res.status} [${k.name}] ${detail.slice(0, 200)}`);
      if (RETRIABLE.has(res.status)) busy.push(k);
    }
    if (round >= backoff.length) break;
    keys = busy;
    if (keys.length) await new Promise(r => setTimeout(r, backoff[round] + Math.floor(Math.random() * 400)));
  }
  throw lastErr!;
}
