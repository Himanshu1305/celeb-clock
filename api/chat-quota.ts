// api/chat-quota.ts — Dec 2026: today's AI-chat questions left + paid pack balance,
// from the same durable count the chat enforces (api/_chatQuota.ts).
import { hashClientId } from '../src/lib/vedic/serverRateLimit.js';
import { limitForTier } from '../src/lib/vedic/rateLimit.js';
import { getAuthedUser, userIsPremium, serviceClient } from './_userAuth.js';
import { verifyAdminRequest } from './_adminAuth.js';
import { usedToday, packBalance } from './_chatQuota.js';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request): Promise<Response> {
  try { return await quota(request); }
  catch (e) { console.warn('[chat-quota]', e); return json({ dailyLeft: null, packLeft: 0 }); }
}

async function quota(request: Request): Promise<Response> {
  const admin = await verifyAdminRequest(request);
  if (admin.isAdmin) return json({ admin: true, dailyLeft: null, packLeft: null });
  const db = serviceClient();
  const caller = await getAuthedUser(request);
  const paid = caller ? await userIsPremium(db, caller.id) : false;
  const tier = paid ? 'paid' : 'free';
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('x-forwarded-for') || 'unknown';
  const key = await hashClientId(caller ? `user:${caller.id}` : ip, process.env.RATE_LIMIT_SALT || 'bornclock');
  const used = await usedToday(db, key);
  const limit = limitForTier(tier);
  return json({ tier, signedIn: !!caller, dailyLimit: limit, dailyLeft: used === null ? null : Math.max(0, limit - used), packLeft: await packBalance(db, caller?.id ?? null) });
}
