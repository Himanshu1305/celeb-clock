/**
 * Dec 2026 — one report row with its labelled lines (a month's work, money, relationships,
 * wellbeing, dates, do / hold off). Shared by the paid report, the free one-month preview
 * and the Kundli page's 2027 offer, so the preview is exactly what a buyer sees.
 */
import type { ReportRow } from '@/lib/vedic/kundliReport';

export function ReportRowLines({ row }: { row: ReportRow }) {
  if (!row.lines?.length) return null;
  return (
    <dl data-testid="kr-row-lines" style={{ margin: '8px 0 0', display: 'grid', gap: 6 }}>
      {row.lines.map(l => (
        <div key={l.label}>
          <dt style={{ fontWeight: 600, display: 'inline' }}>{l.label}: </dt>
          <dd style={{ display: 'inline', margin: 0 }}>{l.text}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A whole row as a card: used for the one free month. */
export function ReportRowCard({ row, badge }: { row: ReportRow; badge?: string }) {
  return (
    <div className="rounded-lg border border-border p-3" data-testid="kr-sample-row">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <strong>{row.label}</strong>
        {badge && <span className="small muted">{badge}</span>}
      </div>
      <p style={{ marginTop: 4 }}>{row.value}</p>
      <ReportRowLines row={row} />
    </div>
  );
}
