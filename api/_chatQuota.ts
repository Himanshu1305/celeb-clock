// api/_chatQuota.ts — Dec 2026: durable AI-chat quota + paid question packs.
//
// Daily count: one row per answered question in analytics_events
// (event_type 'server', event_name 'chat_q', session_id = salted hash of the caller —
// the signed-in user's id, else the client IP; never the raw IP). Counting today's rows
// is the limit, so it is shared by every edge location and survives restarts. No new
// table: analytics_events is already indexed on event_name and created_at.
//
// Packs: a chat pack is a birthday_reports row (slug "cp…"/"cm…", report_data.kind
// 'chat_pack' | 'chat_pack_mini', { questions: 30 | 10, used: n }) bought through the audited report payment path. After the
// free / Premium daily allowance, a signed-in user's answer is taken from their oldest
// pack that still has questions. Packs never expire.
//
// Every DB step fails OPEN to the old in-memory limit, so a database hiccup never
// blocks the chat — it only falls back to the previous (per-isolate) behaviour.
import { limitForTier, type Tier } from '../src/lib/vedic/rateLimit.js';
import { CHAT_PACK_QUESTIONS, CHAT_PACK_KINDS } from '../src/lib/kundliReportPrice.js';

type Db = any;

function dayStartUTC(now: Date): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

export async function usedToday(db: Db, key: string, now = new Date()): Promise<number | null> {
  try {
    const { count, error } = await db.from('analytics_events')
      .select('id', { count: 'exact', head: true })
      .eq('event_name', 'chat_q').eq('session_id', key).gte('created_at', dayStartUTC(now));
    if (error) throw error;
    return count ?? 0;
  } catch (e) { console.warn('[chat-quota] count failed, falling back', e); return null; }
}

export async function recordUse(db: Db, key: string, userId: string | null, via: 'daily' | 'pack', tier: Tier): Promise<void> {
  try {
    await db.from('analytics_events').insert({ event_type: 'server', event_name: 'chat_q', session_id: key, user_id: userId, metadata: { via, tier } });
  } catch (e) { console.warn('[chat-quota] record failed', e); }
}

interface PackRow { slug: string; report_data: { kind: string; questions?: number; used?: number } }

async function paidPacks(db: Db, userId: string): Promise<PackRow[]> {
  const { data, error } = await db.from('birthday_reports')
    .select('slug, report_data, created_at')
    .eq('user_id', userId).eq('is_paid', true).in('report_data->>kind', CHAT_PACK_KINDS)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as PackRow[];
}
const left = (p: PackRow) => Math.max(0, (p.report_data.questions ?? CHAT_PACK_QUESTIONS) - (p.report_data.used ?? 0));

export async function packBalance(db: Db, userId: string | null): Promise<number> {
  if (!userId) return 0;
  try { return (await paidPacks(db, userId)).reduce((n, p) => n + left(p), 0); }
  catch (e) { console.warn('[chat-quota] pack balance failed', e); return 0; }
}

/** Take one question from the oldest pack with questions left. Optimistic: retries if another request raced it. */
export async function consumePack(db: Db, userId: string): Promise<{ ok: boolean; remaining: number }> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const packs = await paidPacks(db, userId);
    const p = packs.find(x => left(x) > 0);
    if (!p) return { ok: false, remaining: 0 };
    const before = packs.reduce((n, x) => n + left(x), 0);
    const used = p.report_data.used ?? 0;
    const next = { ...p.report_data, used: used + 1 };
    let q = db.from('birthday_reports').update({ report_data: next }).eq('slug', p.slug);
    q = used === 0 ? q.or('report_data->>used.is.null,report_data->>used.eq.0') : q.eq('report_data->>used', String(used));
    const { data, error } = await q.select('slug');
    if (!error && data && data.length) {
      return { ok: true, remaining: before - 1 };
    }
  }
  return { ok: false, remaining: await packBalance(db, userId) };
}

export interface QuotaDecision { allowed: boolean; via: 'daily' | 'pack' | 'none'; dailyLeft: number; packLeft: number; durable: boolean }

/** Decide whether this question may be answered (does not count it). */
export async function checkQuota(db: Db, key: string, userId: string | null, tier: Tier, now = new Date()): Promise<QuotaDecision> {
  const limit = limitForTier(tier);
  const used = await usedToday(db, key, now);
  if (used === null) return { allowed: true, via: 'daily', dailyLeft: limit, packLeft: 0, durable: false };
  const dailyLeft = Math.max(0, limit - used);
  const packLeft = await packBalance(db, userId);
  if (dailyLeft > 0) return { allowed: true, via: 'daily', dailyLeft, packLeft, durable: true };
  if (packLeft > 0) return { allowed: true, via: 'pack', dailyLeft: 0, packLeft, durable: true };
  return { allowed: false, via: 'none', dailyLeft: 0, packLeft: 0, durable: true };
}
