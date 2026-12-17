/**
 * Period-structured predictions (Growth P2, GP2-PERIOD-PREDICT): yearly /
 * quarterly / monthly views of the running Dasha, graded strong/moderate/mild
 * and reasoned (Rule 7). Date-dependent: computed in the browser against `now`.
 */
import { useMemo, useState } from 'react';
import { Link } from '@/components/seo/CanonicalLink';
import { buildPeriodForecast, lordPlacements, type ForecastPeriod, type MahaPeriod, type NodePlacements } from '@/lib/vedic/periodForecast';

type Tab = 'yearly' | 'quarterly' | 'monthly';
const gradeColor = (g: string) => g === 'strong' ? 'text-emerald-700' : g === 'moderate' ? 'text-brand-purple' : g === 'testing' ? 'text-red-700' : 'text-amber-600';

const GRADE_HI: Record<string, string> = { strong: 'बहुत अच्छा', moderate: 'मध्यम', mild: 'धीमा', testing: 'कठिन' };

function PeriodCard({ p, hi }: { p: ForecastPeriod; hi?: boolean }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-foreground text-sm">{p.label}</div>
        <div className={`text-[10px] uppercase font-bold ${gradeColor(p.grade)}`}>{hi ? GRADE_HI[p.grade] : p.grade}</div>
      </div>
      <p className="text-sm text-foreground mt-1">{p.lead}</p>
      <p className="text-xs text-muted-foreground mt-1">{p.reason}</p>
    </div>
  );
}

export function PeriodForecast({ dashaTimeline, lagnaSignIndex, planets, lang = 'en' }: {
  lang?: 'en' | 'hi';
  dashaTimeline: MahaPeriod[];
  lagnaSignIndex: number;
  /** Chart planets as KundaliData carries them (signIndex 1-based) — used for Rahu/Ketu, which act through their placement. */
  planets?: Array<{ name: string; signIndex: number; house: number; longitude?: number }>;
}) {
  const [tab, setTab] = useState<Tab>('yearly');
  // lagnaSignIndex (and planet signIndex) arrive 1-based from the API; the engine wants 0-based.
  const forecast = useMemo(() => {
    const nodes: NodePlacements = {};
    for (const p of planets ?? []) {
      if (p.name === 'Rahu' || p.name === 'Ketu') nodes[p.name] = { signIndex: p.signIndex - 1, house: p.house };
    }
    if (planets?.length) nodes._lords = lordPlacements(planets);
    return buildPeriodForecast(dashaTimeline, lagnaSignIndex - 1, Date.now(), nodes, lang);
  }, [dashaTimeline, lagnaSignIndex, planets, lang]);
  const hi = lang === 'hi';
  const periods = forecast[tab];

  return (
    <div data-testid="period-forecast" className="rounded-xl border border-brand-purple/30 p-4 mt-6">
      <div className="font-semibold text-foreground mb-1">{hi ? 'आपका फल, दौर-दर-दौर' : 'Your predictions, period by period'}</div>
      <p className="text-xs text-muted-foreground mb-3">{forecast.note}</p>
      <div className="inline-flex rounded-lg border border-border overflow-hidden mb-3 text-sm" role="group" aria-label="Forecast period">
        {(['yearly', 'quarterly', 'monthly'] as Tab[]).map(t => (
          <button key={t} data-testid={`period-tab-${t}`} type="button" onClick={() => setTab(t)}
            className={`px-4 py-1.5 font-medium capitalize ${tab === t ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground'}`}
            aria-pressed={tab === t}>{hi ? ({ yearly: 'सालाना', quarterly: 'तिमाही', monthly: 'मासिक' } as const)[t] : t}</button>
        ))}
      </div>
      <div className="space-y-2" data-testid={`period-list-${tab}`}>
        {periods.map((p, i) => <PeriodCard key={i} p={p} hi={hi} />)}
      </div>
      {hi ? <p className="text-xs text-muted-foreground mt-3">
        गोचर की ओर से समय — सालाना शनि, गुरु और राहु-केतु, और साढ़ेसाती — के लिए{' '}
        <Link to="/hi/rashifal-2027/" className="text-primary hover:underline">राशिफल 2027</Link> और{' '}
        <Link to="/sade-sati/" className="text-primary hover:underline">साढ़ेसाती</Link> देखें।
      </p> : <p className="text-xs text-muted-foreground mt-3">
        For the transit side of timing — Saturn, Jupiter and Rahu–Ketu by year, and Sade Sati — see the{' '}
        <Link to="/transit/" className="text-primary hover:underline">transit pages</Link> and{' '}
        <Link to="/sade-sati/" className="text-primary hover:underline">Sade Sati</Link>.
      </p>}
    </div>
  );
}
