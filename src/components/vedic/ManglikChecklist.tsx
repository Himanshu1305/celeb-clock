/**
 * Dec 2026 (Prokerala-style): every Mangal Dosha cancellation rule BornClock checks, shown as
 * applies / does not apply with the chart fact behind it. Display only — the verdict comes from
 * manglik.ts and keeps following the AstroSage convention.
 */
export interface ManglikRuleRow { rule: string; applies: boolean; detail: string }

export function ManglikChecklist({ rows, title, testid = 'manglik-checklist', extra }: {
  rows: ManglikRuleRow[]; title?: string; testid?: string; extra?: ManglikRuleRow | null;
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
      <p className="mt-2 text-xs text-muted-foreground">Some traditions also count more exceptions (for example Mars in certain signs by house). BornClock follows the AstroSage convention (Lagna + Moon, houses 1/4/7/8/12), so the result matches AstroSage.</p>
    </div>
  );
}
