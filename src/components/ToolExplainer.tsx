/**
 * Dec 2026: always-visible "how this works / what you get" content for tool pages whose
 * real content only appears after a form is filled — so a first-time visitor (and Google)
 * sees what the page does before typing anything.
 */
export interface ExplainerSection { title: string; text?: string; points?: string[] }

export function ToolExplainer({ sections, testId = 'tool-explainer', lang }: { sections: ExplainerSection[]; testId?: string; lang?: 'en' | 'hi' }) {
  return (
    <div data-testid={testId} className="space-y-6 mt-8" lang={lang}>
      {sections.map(s => (
        <section key={s.title}>
          <h2 className="text-xl font-semibold mb-2">{s.title}</h2>
          {s.text && <p className="text-sm text-muted-foreground leading-relaxed">{s.text}</p>}
          {s.points && (
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground mt-2">
              {s.points.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
