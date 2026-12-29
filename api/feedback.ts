// api/feedback.ts — Dec 2026: quick visitor feedback on result pages (stars + one comment).
//
// Works without an account or cookies. Stored in analytics_events (event_type 'feedback_anon')
// with: rating 1–5, an optional comment (max 500 characters), the page path, the tool and
// the language. The visitor is the same one-day anonymous key the funnel counter uses
// (SHA-256 of salt, IP, user agent, UTC date) — the raw IP is never stored.
// At most 5 feedback rows per visitor per day. Fails silently.
import { serviceClient } from './_userAuth.js';
import { hashClientId } from '../src/lib/vedic/serverRateLimit.js';

export const FEEDBACK_TOOLS = new Set(['kundali', 'match', 'astrologer', 'panchang', 'numerology', 'report', 'other']);
const ok = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

export function cleanFeedback(body: unknown): { rating: number; comment: string; tool: string; page: string; lang: 'en' | 'hi' } | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const rating = Number(b.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return null;
  const tool = typeof b.tool === 'string' && FEEDBACK_TOOLS.has(b.tool) ? b.tool : 'other';
  // eslint-disable-next-line no-control-regex
  const comment = typeof b.comment === 'string' ? b.comment.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 500) : '';
  const page = typeof b.page === 'string' ? b.page.slice(0, 200).replace(/[?#].*$/, '') : '';
  return { rating, comment, tool, page, lang: b.lang === 'hi' ? 'hi' : 'en' };
}

export async function POST(request: Request): Promise<Response> {
  try {
    const text = await request.text();
    if (text.length > 2000) return ok();
    const fb = cleanFeedback(JSON.parse(text || '{}'));
    if (!fb) return ok();
    const ua = request.headers.get('user-agent') || '';
    if (/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(ua)) return ok();
    const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('x-forwarded-for') || 'unknown';
    const day = new Date().toISOString().slice(0, 10);
    const key = (await hashClientId(`${ip}|${ua}|${day}`, process.env.RATE_LIMIT_SALT || 'bornclock')).slice(0, 32);
    const db = serviceClient();
    const { count } = await db.from('analytics_events').select('id', { count: 'exact', head: true })
      .eq('event_type', 'feedback_anon').eq('session_id', key).gte('created_at', `${day}T00:00:00Z`);
    if ((count ?? 0) >= 5) return ok();
    await db.from('analytics_events').insert({
      event_type: 'feedback_anon', event_name: `rating_${fb.rating}`, session_id: key, user_id: null,
      metadata: { rating: fb.rating, comment: fb.comment, tool: fb.tool, page: fb.page, lang: fb.lang },
    });
  } catch (e) { console.warn('[feedback]', e); }
  return ok();
}
