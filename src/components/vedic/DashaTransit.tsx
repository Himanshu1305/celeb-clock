/**
 * Dec 2026 — "Dasha + transit: when it happens" on /kundali and /hi/kundali.
 * Joins the running Dasha with the live Jupiter/Saturn transits (src/lib/vedic/dashaTransit.ts).
 */
import { dashaTransitItems, type TransitPoint } from '@/lib/vedic/dashaTransit';
import type { MahaPeriod } from '@/lib/vedic/whatsAhead';
import { TermTip } from '@/components/vedic/TermTip';

const TONE: Record<string, string> = {
  good: 'border-emerald-500/50 bg-emerald-50 text-emerald-950',
  care: 'border-amber-500/60 bg-amber-50 text-amber-950',
  neutral: 'border-border bg-muted/40 text-foreground',
};

export function DashaTransit({ lagnaSignIndex, moonSignIndex, planets, dashaTimeline, transits, lang = 'en' }: {
  lagnaSignIndex: number; moonSignIndex: number;
  planets: Array<{ name: string; house: number }>;
  dashaTimeline: MahaPeriod[]; transits?: TransitPoint[]; lang?: 'en' | 'hi';
}) {
  if (!transits?.length) return null;
  const items = dashaTransitItems({ lagnaSignIndex, moonSignIndex, planets, dashaTimeline, transits, lang });
  if (!items.length) return null;
  const hi = lang === 'hi';
  return (
    <div data-testid="kundali-dasha-transit" style={{ marginTop: 16, marginBottom: 16 }}>
      <h3 style={{ marginBottom: 4 }}>{hi ? <>दशा + <TermTip id="doubleTransit" lang="hi">गोचर</TermTip>: कब क्या होगा</> : <>Dasha + <TermTip id="doubleTransit">transits</TermTip>: when things happen</>}</h3>
      <p className="text-sm text-muted-foreground" style={{ marginBottom: 8 }}>
        {hi ? 'दशा बताती है कि जीवन के कौन-से क्षेत्र जगे हुए हैं; गुरु और शनि का गोचर बताता है कि वे कब फल देते हैं। यहाँ दोनों को साथ पढ़ा गया है (के.एन. राव का दोहरा गोचर तरीका) — आज की तारीख के हिसाब से।'
          : 'Your Dasha says which areas of life are switched on; the Jupiter and Saturn transits say when they deliver. Here the two are read together (the double-transit method popularised by K.N. Rao), as of today.'}
      </p>
      <ul className="space-y-2" style={{ listStyle: 'none', padding: 0 }}>
        {items.map(it => (
          <li key={it.id} data-testid={`dt-${it.id}`} className={`rounded-lg border p-3 text-sm ${TONE[it.tone]}`}>
            <p className="font-semibold">{it.lead}</p>
            <p style={{ marginTop: 2 }}>{it.reason}</p>
            {it.todo && <p style={{ marginTop: 2 }}><strong>{hi ? 'क्या करें: ' : 'What to do: '}</strong>{it.todo}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
