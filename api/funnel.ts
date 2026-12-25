// api/funnel.ts — Dec 2026: cookie-free funnel counter (visit → tool → paywall → checkout → paid).
//
// Why: the detailed analytics only run after cookie consent, so most visitors were never
// counted and the conversion rate could not be measured. This counts the funnel steps
// WITHOUT cookies or device storage and without personal data:
//   - only a whitelisted step name, the page path and a product label are stored;
//   - the visitor is a one-day anonymous key: SHA-256 of (salt, IP, user agent, UTC date).
//     The raw IP is never stored, and the key changes every day, so nobody can be followed
//     across days (the same approach as cookieless tools like Plausible).
// Rows: analytics_events, event_type 'funnel_anon'. Fails silently — never blocks a page.
import { serviceClient } from './_userAuth.js';
import { hashClientId } from '../src/lib/vedic/serverRateLimit.js';

export const FUNNEL_EVENTS = new Set([
  'visit', 'chart_generated', 'match_generated', 'chat_asked', 'report_preview_viewed', 'paywall_viewed',
  'paywall_opened', 'checkout_opened', 'checkout_dismissed', 'purchase_completed',
]);
const ok = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request): Promise<Response> {
  try {
    const text = await request.text();
    if (text.length > 600) return ok();
    const body = JSON.parse(text || '{}') as { e?: string; p?: string; product?: string; lang?: string };
    if (!body.e || !FUNNEL_EVENTS.has(body.e)) return ok();
    const ua = request.headers.get('user-agent') || '';
    if (/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(ua)) return ok();
    const page = typeof body.p === 'string' ? body.p.slice(0, 200).replace(/[?#].*$/, '') : '';
    const product = typeof body.product === 'string' ? body.product.slice(0, 40).replace(/[^a-z_]/g, '') : undefined;
    const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('x-forwarded-for') || 'unknown';
    const day = new Date().toISOString().slice(0, 10);
    const key = await hashClientId(`${ip}|${ua}|${day}`, process.env.RATE_LIMIT_SALT || 'bornclock');
    await serviceClient().from('analytics_events').insert({
      event_type: 'funnel_anon', event_name: body.e, session_id: key.slice(0, 32), user_id: null,
      metadata: { page, ...(product ? { product } : {}), ...(body.lang === 'hi' ? { lang: 'hi' } : {}) },
    });
  } catch (e) { console.warn('[funnel]', e); }
  return ok();
}
