/**
 * Client caller for the AI astrologer chat (`/api/vedic-chat`). Turns a saved
 * birth profile into the birth params the endpoint grounds on, and carries the
 * recent conversation for context. Conversation lives only in the caller's
 * session — nothing is persisted server-side.
 */
import { maritalStatusOf, type SavedBirthProfile } from '@/services/savedProfile';
import { resolveForPlace } from '@/lib/timezone/clientBirth';

export interface ChatTurn { role: 'user' | 'astrologer'; text: string }
/** Dec 2026: "Ask the AI about this match" — the second person + who is the groom. */
export interface ChatMatchContext { partner: SavedBirthProfile; groom: 'A' | 'B'; names?: { a?: string; b?: string } }

export interface ChatResponse {
  reply: string;
  crisis?: boolean;
  healthRedirect?: boolean;
  degraded?: boolean;
  sanitized?: boolean;
  rateLimited?: boolean;
  /** Dec 2026: server-authoritative counts. */
  remaining?: number;
  packRemaining?: number;
  grounding?: string[];
  /** Dec 2026: three follow-up questions suggested by the astrologer (shown as chips). */
  suggestions?: string[];
  error?: string;
}

function userTimeZone(): string | undefined {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined; } catch { return undefined; }
}

export function birthFromProfile(p: SavedBirthProfile) {
  const [y, m, d] = p.dob.split('-').map(Number);
  const [h, min] = p.time.split(':').map(Number);
  // fix-timezone-accuracy: the server recomputes the offset from lat/lon + date with the
  // shared resolver; `tz` is informational. `tzid` = the picked place's (or manual) IANA zone.
  const r = resolveForPlace(p.dob, p.time, p.city);
  return { y, m, d, h, min, lat: p.city.lat, lon: p.city.lon, tz: r.utcOffsetHours, tzid: r.timezone }; // f5-city-picker: always the picked place's IANA zone
}

/**
 * Cloudflare's free plan sometimes cuts a chat request off before it answers (HTTP 503, error
 * 1102; measured 1 Jan 2027: 2 of 4 questions). Nothing was answered or counted then, so asking
 * again is safe. Any answer from our own code, including its errors, is never repeated.
 */
export const CHAT_RETRY_DELAYS_MS = [600, 1200, 2000, 3000, 4000];
export async function postChat(init: RequestInit, delays = CHAT_RETRY_DELAYS_MS): Promise<Response> {
  for (let i = 0; ; i++) {
    const res = await fetch('/api/vedic-chat', init);
    const cutOff = [502, 503, 504].includes(res.status) && !/json/i.test(res.headers.get('content-type') || '');
    if (!cutOff || i >= delays.length) return res;
    await new Promise(r => setTimeout(r, delays[i]));
  }
}

export async function sendChatMessage(
  profile: SavedBirthProfile,
  history: ChatTurn[],
  message: string,
  tier: 'free' | 'paid' | 'admin',
  questionCount: number,
  accessToken?: string | null,
  match?: ChatMatchContext,
): Promise<ChatResponse> {
  // The access token (a signed Supabase JWT) is what the SERVER verifies to grant
  // the unlimited admin/testing tier — the client cannot self-promote by sending
  // tier:'admin' alone. For non-admins this header is simply absent.
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await postChat({
    method: 'POST',
    headers,
    // Audit K7: the user's own time zone so "today" is their today; marital status
    // (optional profile field) so a married user never gets a "marriage window".
    body: JSON.stringify({ birth: birthFromProfile(profile), messages: history, message, tier, questionCount, userTimeZone: userTimeZone(), maritalStatus: maritalStatusOf(profile),
      ...(match ? { mode: 'match', partner: birthFromProfile(match.partner), groom: match.groom, names: match.names ?? {} } : {}) }),
  });
  const data = await res.json().catch(() => ({}));
  // The endpoint returns a friendly `reply` even on 400/429/500 — surface it.
  if (data && typeof data.reply === 'string') return data as ChatResponse;
  return { reply: 'The astrologer is unavailable right now. Please try again in a moment.', degraded: true };
}
