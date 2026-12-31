/**
 * Conversion funnel computation (P5-2 — conversion tracking).
 *
 * Turns the raw consent-gated `analytics_events` rows into the
 * visit → generate chart → checkout → purchase funnel. Pure and deterministic
 * so it is unit-tested without the database; the admin dashboard renders the
 * result. Each stage counts UNIQUE SESSIONS that reached it, so one visitor who
 * generates three charts is one "chart generated", not three.
 */

export interface AnalyticsEventRow {
  event_type: string;
  event_name: string;
  session_id?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface FunnelStage {
  key: string;
  label: string;
  /** Unique sessions that reached this stage. */
  sessions: number;
  /** Conversion from the top of the funnel (visits), 0–100. */
  pctOfTop: number;
  /** Conversion from the immediately-previous stage, 0–100. */
  pctOfPrev: number;
}

interface StageDef {
  key: string;
  label: string;
  /** Returns true if this event marks the session as having reached the stage. */
  match: (e: AnalyticsEventRow) => boolean;
}

// Order matters: top of funnel first. A session is credited to a stage if it has
// ANY matching event. "Visits" = any tracked activity in the session.
export const FUNNEL_STAGES: StageDef[] = [
  { key: 'visit', label: 'Visited', match: () => true },
  { key: 'chart_generated', label: 'Generated a chart', match: e => e.event_type === 'funnel' && e.event_name === 'chart_generated' },
  { key: 'report_preview_viewed', label: 'Viewed a locked report', match: e => e.event_type === 'funnel' && e.event_name === 'report_preview_viewed' },
  { key: 'checkout_opened', label: 'Opened checkout', match: e => e.event_type === 'funnel' && e.event_name === 'checkout_opened' },
  { key: 'purchase_completed', label: 'Completed purchase', match: e => e.event_type === 'funnel' && e.event_name === 'purchase_completed' },
];

/**
 * Dec 2026 — the cookie-free funnel (event_type 'funnel_anon', api/funnel.ts). Counts every
 * visitor, not only those who accepted cookies. A "session" is one visitor-day.
 */
const anon = (...names: string[]) => (e: AnalyticsEventRow) => e.event_type === 'funnel_anon' && names.includes(e.event_name);
export const ANON_FUNNEL_STAGES: StageDef[] = [
  { key: 'visit', label: 'Visited', match: anon('visit') },
  { key: 'used_tool', label: 'Chart ready (Kundli, matching or AI chat)', match: anon('chart_generated', 'match_generated', 'chat_asked') },
  { key: 'offer_visible', label: 'Offer really on screen', match: anon('offer_visible', 'paywall_viewed') },
  { key: 'clicked_buy', label: 'Clicked buy', match: anon('paywall_opened') },
  { key: 'signup_completed', label: 'Signed in for the purchase', match: anon('signup_completed', 'checkout_opened', 'purchase_completed') },
  { key: 'checkout_opened', label: 'Opened checkout', match: anon('checkout_opened', 'purchase_completed') },
  { key: 'purchase_completed', label: 'Paid', match: anon('purchase_completed') },
  { key: 'report_delivered', label: 'Report opened', match: anon('report_delivered') },
];
/** Side steps and errors: raw counts, not funnel gates. */
export const ANON_SIDE_EVENTS = ['report_preview_viewed', 'sample_opened', 'preview_failed', 'buy_failed', 'checkout_failed', 'paid_not_delivered'] as const;

/** Rows from the founder's own devices / signed-in admin (metadata.internal) are left out. */
export const withoutInternal = (rows: AnalyticsEventRow[]): AnalyticsEventRow[] => rows.filter(r => r.metadata?.internal !== true);
const metaOf = (r: AnalyticsEventRow, k: string, d: string) => (typeof r.metadata?.[k] === 'string' ? String(r.metadata?.[k]) : d);

/** The same funnel, once per value of a metadata key (lang, product, src). A session counts under every value it sent. */
export function funnelBy(rows: AnalyticsEventRow[], key: 'lang' | 'product' | 'src', fallback: string): Array<{ value: string; stages: FunnelStage[] }> {
  const groups = new Map<string, AnalyticsEventRow[]>();
  for (const r of rows) { const v = metaOf(r, key, fallback); (groups.get(v) ?? groups.set(v, []).get(v)!).push(r); }
  return [...groups.entries()].map(([value, g]) => ({ value, stages: computeFunnel(g, ANON_FUNNEL_STAGES) })).sort((a, b) => b.stages[0].sessions - a.stages[0].sessions || a.value.localeCompare(b.value));
}
/** Raw counts of the side steps and errors. */
export function sideCounts(rows: AnalyticsEventRow[]): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(ANON_SIDE_EVENTS.map(k => [k, 0]));
  for (const r of rows) if (r.event_type === 'funnel_anon' && r.event_name in out) out[r.event_name]++;
  return out;
}

const pct = (num: number, den: number): number =>
  den <= 0 ? 0 : Math.round((num / den) * 1000) / 10;

export function computeFunnel(events: AnalyticsEventRow[], stages: StageDef[] = FUNNEL_STAGES): FunnelStage[] {
  const FUNNEL_STAGES_ = stages;
  // Sessions that reached each stage.
  const stageSessions: Set<string>[] = FUNNEL_STAGES_.map(() => new Set<string>());

  for (const e of events) {
    const sid = e.session_id || '';
    if (!sid) continue;
    FUNNEL_STAGES_.forEach((stage, i) => {
      if (stage.match(e)) stageSessions[i].add(sid);
    });
  }

  const counts = stageSessions.map(s => s.size);
  const top = counts[0];

  return FUNNEL_STAGES_.map((stage, i) => ({
    key: stage.key,
    label: stage.label,
    sessions: counts[i],
    pctOfTop: pct(counts[i], top),
    pctOfPrev: i === 0 ? 100 : pct(counts[i], counts[i - 1]),
  }));
}
