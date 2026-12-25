/**
 * Dec 2026 — Complete Kundli Report price. Plain module (no import.meta) so BOTH the page
 * and api/create-order.ts read the same numbers: the server never trusts a client amount,
 * and the button can never show a different price from the one charged.
 *
 * Launch price until 31 Jan 2027 (end of day IST), then the regular price. The end date is
 * real and shown; no countdown timer, no struck-through "MRP" that was never charged.
 */
export type KrCurrency = 'INR' | 'USD';
export const KR_LAUNCH_ENDS_ISO = '2027-02-01T00:00:00+05:30';
export const KR_LAUNCH_ENDS_LABEL = { en: '31 January 2027', hi: '31 जनवरी 2027' } as const;
/** Minor units (paise / cents). */
export const KR_PRICE = {
  launch: { INR: 19900, USD: 799 },
  regular: { INR: 29900, USD: 999 },
} as const;

export function krIsLaunch(now: Date = new Date()): boolean {
  return now.getTime() < Date.parse(KR_LAUNCH_ENDS_ISO);
}
export function krAmount(currency: KrCurrency, now: Date = new Date()): number {
  return (krIsLaunch(now) ? KR_PRICE.launch : KR_PRICE.regular)[currency];
}
export function krPriceLabel(currency: KrCurrency, now: Date = new Date()): string {
  const a = krAmount(currency, now) / 100;
  return currency === 'INR' ? `₹${a}` : `$${a.toFixed(2)}`;
}
/** Slugs of Kundli-report rows in birthday_reports start with "kr" (Blueprint slugs never do). */
export const isKundliReportSlug = (slug: string | null | undefined) => !!slug && /^kr[a-z0-9]{10,}$/.test(slug);

// ── Dec 2026: the other one-time products on the same report path ─────────────
/** Product kinds stored in birthday_reports.report_data.kind, with their slug prefix. */
export type PaidKind = 'kundli_report' | 'match_report' | 'chat_pack' | 'chat_pack_mini' | 'year_report' | 'bundle';
export const SLUG_PREFIX: Record<PaidKind, string> = { kundli_report: 'kr', match_report: 'mr', chat_pack: 'cp', chat_pack_mini: 'cm', year_report: 'yr', bundle: 'bd' };
/** Flat prices (minor units), no launch window. */
export const FLAT_PRICE: Record<Exclude<PaidKind, 'kundli_report'>, { INR: number; USD: number }> = {
  match_report: { INR: 19900, USD: 699 },
  chat_pack: { INR: 9900, USD: 299 },
  // Dec 2026: starter pack — a lower first price (10 questions) next to the 30-question pack.
  chat_pack_mini: { INR: 4900, USD: 149 },
  // Dec 2026: Year-Ahead Report (one person, one calendar year) and the bundle
  // (Complete Kundli + Year-Ahead for one person + one Matching Report to use any time).
  year_report: { INR: 14900, USD: 499 },
  bundle: { INR: 34900, USD: 1299 },
};
/** The year a new Year-Ahead Report covers: from November the coming year is sold. */
export function reportYear(now: Date = new Date()): number {
  return now.getUTCFullYear() + (now.getUTCMonth() >= 10 ? 1 : 0);
}
/** Kinds that can be bought as a gift (the recipient's own chart). */
export const GIFTABLE: PaidKind[] = ['kundli_report', 'year_report'];
/** Questions in one chat pack. They never expire. */
export const CHAT_PACK_QUESTIONS = 30;
/** Questions in the starter pack. */
export const CHAT_PACK_MINI_QUESTIONS = 10;
/** Both chat-pack kinds (they share the pack balance). */
export const CHAT_PACK_KINDS: PaidKind[] = ['chat_pack', 'chat_pack_mini'];
export const isChatPack = (k: PaidKind | null | undefined): boolean => k === 'chat_pack' || k === 'chat_pack_mini';
export const questionsOf = (k: PaidKind): number => (k === 'chat_pack_mini' ? CHAT_PACK_MINI_QUESTIONS : CHAT_PACK_QUESTIONS);

export function kindOfSlug(slug: string | null | undefined): PaidKind | null {
  if (!slug) return null;
  for (const k of Object.keys(SLUG_PREFIX) as PaidKind[]) if (new RegExp(`^${SLUG_PREFIX[k]}[a-z0-9]{10,}$`).test(slug)) return k;
  return null;
}
export function paidAmount(kind: PaidKind, currency: KrCurrency, now: Date = new Date()): number {
  return kind === 'kundli_report' ? krAmount(currency, now) : FLAT_PRICE[kind][currency];
}
export function paidPriceLabel(kind: PaidKind, currency: KrCurrency, now: Date = new Date()): string {
  const a = paidAmount(kind, currency, now) / 100;
  return currency === 'INR' ? `₹${a}` : `$${a.toFixed(2)}`;
}
export const PAID_LINE: Record<PaidKind, string> = {
  kundli_report: 'BornClock — Complete Kundli Report',
  match_report: 'BornClock — Kundli Matching Report',
  chat_pack: `BornClock — AI chat pack (${30} questions)`,
  chat_pack_mini: `BornClock — AI chat starter pack (${10} questions)`,
  year_report: 'BornClock — Year-Ahead Report',
  bundle: 'BornClock — Kundli bundle (Complete Kundli + Year-Ahead + Matching)',
};
