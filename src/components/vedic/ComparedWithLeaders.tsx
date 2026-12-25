/**
 * Dec 2026 — a dated "tested against the market leader" box (data: src/lib/comparisons/pageComparisons.ts).
 * Shows only tested facts, what BornClock does better, and — honestly — what the other site does better.
 */
import { Link } from '@/components/seo/CanonicalLink';
import { PAGE_COMPARISONS, COMPARE_DATE } from '@/lib/comparisons/pageComparisons';

export function ComparedWithLeaders({ id }: { id: keyof typeof PAGE_COMPARISONS | string }) {
  const c = PAGE_COMPARISONS[id];
  if (!c) return null;
  return (
    <aside data-testid="compared-with-leaders" data-compare={c.id} className="rounded-xl border border-brand-gold/40 bg-brand-gold/10 p-4 text-sm text-foreground" style={{ margin: '16px 0' }}>
      <div className="text-[11px] uppercase tracking-wide font-semibold text-brand-purple">Tested against {c.competitor} · {COMPARE_DATE}</div>
      <p className="mt-1">{c.result}</p>
      <div className="grid gap-3 sm:grid-cols-2 mt-2">
        <div>
          <div className="font-semibold">Where BornClock does more</div>
          <ul className="list-disc pl-5 mt-1 space-y-0.5">{c.better.map(b => <li key={b}>{b}</li>)}</ul>
        </div>
        <div>
          <div className="font-semibold">Where {c.competitor.split(' and ')[0]} does more</div>
          <ul className="list-disc pl-5 mt-1 space-y-0.5">{c.theyDoBetter.map(b => <li key={b}>{b}</li>)}</ul>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Same test inputs on both sites, checked by the BornClock team. {c.link && <Link to={c.link.to} className="underline">{c.link.label} →</Link>}
      </p>
    </aside>
  );
}
