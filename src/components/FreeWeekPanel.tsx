/**
 * Dec 2026 — what a new account gets free for its first 7 days, in one place.
 * Used on /auth (sign-up), /pricing (#free-week) and /upgrade. Accurate to the code:
 * the trial is profile.created_at + 7 days (api/_userAuth TRIAL_MS); it does NOT add
 * report credits (those are for paying Premium members only).
 */
import { Link } from '@/components/seo/CanonicalLink';

export const FREE_WEEK_ITEMS = [
  'AI astrologer: 15 questions a day instead of 3',
  'All Premium tools: AI Longevity Coach, What-If Simulator, full longevity calculator, family dashboard, PDF downloads',
  'One Birthday Blueprint report free (confirm your email first)',
];

export function FreeWeekPanel({ compact = false, showCta = true }: { compact?: boolean; showCta?: boolean }) {
  return (
    <div id="free-week" data-testid="free-week-panel" className={`rounded-2xl border-2 border-emerald-200 bg-emerald-50 ${compact ? 'p-4' : 'p-6'} text-left`}>
      <div className="font-bold text-emerald-900 mb-1">{compact ? 'Sign up free → 7 days of Premium' : 'Your first 7 days are Premium — free'}</div>
      <p className="text-sm text-emerald-900 mb-2">Every new account gets Premium for 7 days. No card, no auto-charge, nothing to cancel.</p>
      <ul className="text-sm text-emerald-900 space-y-1 mb-2" style={{ listStyle: 'disc', paddingLeft: 18 }}>
        {FREE_WEEK_ITEMS.map(i => <li key={i}>{i}</li>)}
      </ul>
      <p className="text-xs text-emerald-800">After 7 days you keep every free tool — Kundli, matching, the written reading, remedies and 3 AI questions a day. Stay on Premium only if you want to.</p>
      {showCta && <p className="mt-3"><Link to="/auth/?signup=true" className="inline-block rounded-lg bg-emerald-700 text-white text-sm font-semibold px-4 py-2">Start my free week →</Link></p>}
    </div>
  );
}

export default FreeWeekPanel;
