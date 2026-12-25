/**
 * Dec 2026 (Prokerala-style): every Mangal Dosha cancellation rule BornClock checks, shown as
 * applies / does not apply with the chart fact behind it. Display only — the verdict comes from
 * manglik.ts and keeps following the AstroSage convention.
 */
export interface ManglikRuleRow { rule: string; applies: boolean; detail: string }

export function ManglikChecklist({ rows, title, testid = 'manglik-checklist', extra, other }: {
  rows: ManglikRuleRow[]; title?: string; testid?: string; extra?: ManglikRuleRow | null;
  /** Dec 2026: extra rules other traditions use (display only). */
  other?: ManglikRuleRow[];
}) {
  const all = extra ? [...rows, extra] : rows;
  if (!all.length) return null;
  return (
    <div data-testid={testid} className="mt-3 rounded-lg border border-border bg-background p-3 text-sm text-left text-foreground">
      <div className="font-semibold mb-1">{title ?? 'Cancellation rules checked'}</div>
      <ul className="space-y-1">
        {all.map(r => (
          <li key={r.rule} data-testid={`${testid}-row`} data-applies={r.applies ? 'yes' : 'no'} className="flex gap-2">
            <span aria-hidden="true" className={r.applies ? 'text-emerald-700 font-bold' : 'text-muted-foreground'}>{r.applies ? '✓' : '–'}</span>
            <span><span className="font-medium">{r.rule}</span>: {r.applies ? 'applies' : 'does not apply'} <span className="text-muted-foreground">— {r.detail}</span></span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">BornClock follows the AstroSage convention (Mars from the Lagna and the Moon, houses 1/4/7/8/12), so the verdict above matches AstroSage.</p>
      {other && other.length > 0 && (() => {
        const n = other.filter(r => r.applies).length;
        return (
          <div data-testid={`${testid}-other`} className="mt-3 border-t border-border pt-2">
            <div className="font-semibold">Other traditions also check</div>
            <p className="text-xs text-muted-foreground mb-1">Some astrologers and sites (Prokerala, for example) use a wider set of cancellation rules. These do not change the verdict above — they show how a wider tradition would read it.</p>
            <ul className="space-y-1">
              {other.map(r => (
                <li key={r.rule} data-testid={`${testid}-other-row`} data-applies={r.applies ? 'yes' : 'no'} className="flex gap-2">
                  <span aria-hidden="true" className={r.applies ? 'text-emerald-700 font-bold' : 'text-muted-foreground'}>{r.applies ? '✓' : '–'}</span>
                  <span><span className="font-medium">{r.rule}</span>: {r.applies ? 'applies' : 'does not apply'} <span className="text-muted-foreground">— {r.detail}</span></span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs">{n > 0
              ? `${n} of these ${n === 1 ? 'applies' : 'apply'}, so by the wider rules many astrologers would treat this Mangal Dosha as cancelled or much softer.`
              : 'None of these applies, so the wider rules give the same reading.'}</p>
          </div>
        );
      })()}
    </div>
  );
}
