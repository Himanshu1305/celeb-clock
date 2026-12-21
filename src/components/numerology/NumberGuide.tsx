/**
 * Dec 2026: always-visible explainer for the numerology tool pages, so a visitor (and Google)
 * sees what the tool does, how the number is worked out, and what every number means — not
 * just an empty form. Plain, reflection-first wording; no "lucky number" selling.
 */
export interface GuideRow { n: number | string; title?: string; planet?: string; text: string; tone?: 'favourable' | 'mixed' | 'caution' }

const TONE: Record<string, string> = { favourable: 'Traditionally favourable', mixed: 'Mixed', caution: 'Traditionally a caution number' };

export function NumberGuide({ how, example, rowsTitle, rowsIntro, rows, extra, testId = 'number-guide' }: {
  how: { title: string; steps: string[] };
  example?: { title: string; lines: string[] };
  rowsTitle: string;
  rowsIntro?: string;
  rows: GuideRow[];
  extra?: Array<{ title: string; text: string }>;
  testId?: string;
}) {
  return (
    <div data-testid={testId} className="space-y-8 mb-8">
      <section>
        <h2 className="text-xl font-semibold mb-3">{how.title}</h2>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm text-muted-foreground">
          {how.steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      </section>
      {example && (
        <section className="rounded-xl border border-border bg-muted/20 p-4">
          <h3 className="font-semibold mb-2">{example.title}</h3>
          <div className="space-y-1 text-sm text-muted-foreground">
            {example.lines.map((l, i) => <p key={i}>{l}</p>)}
          </div>
        </section>
      )}
      <section>
        <h2 className="text-xl font-semibold mb-2">{rowsTitle}</h2>
        {rowsIntro && <p className="text-sm text-muted-foreground mb-3">{rowsIntro}</p>}
        <div className="divide-y divide-border rounded-xl border border-border">
          {rows.map(r => (
            <div key={String(r.n)} className="flex gap-4 p-3" data-testid={`${testId}-row`}>
              <div className="text-2xl font-black text-primary w-10 shrink-0 text-center">{r.n}</div>
              <div className="text-sm">
                {(r.title || r.planet || r.tone) && (
                  <div className="font-semibold">
                    {r.title}{r.title && r.planet ? ' · ' : ''}{r.planet ? `ruled by ${r.planet}` : ''}
                    {r.tone && <span className="ml-2 text-xs font-normal text-muted-foreground">({TONE[r.tone]})</span>}
                  </div>
                )}
                <p className="text-muted-foreground">{r.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      {extra?.map(e => (
        <section key={e.title}>
          <h2 className="text-xl font-semibold mb-2">{e.title}</h2>
          <p className="text-sm text-muted-foreground">{e.text}</p>
        </section>
      ))}
    </div>
  );
}
