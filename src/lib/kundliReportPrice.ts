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
