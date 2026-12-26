/**
 * Batch 7 W3 — "Divisional charts (Shodashvarga)" on /kundali.
 *
 * A selector for all sixteen Parashari vargas (D1 … D60), each drawn with the same chart
 * component and North/South style as the main chart, with a one-line plain meaning, its
 * classical source (BPHS chapter/verse) and an honest birth-time note:
 *  - D27 and above always carry a gentle "needs an exact birth time" note;
 *  - every chart reports whether any point's sign in it changes within ±5 minutes of the
 *    given time (computed server-side by the engine — see engine/shodashvarga.ts);
 *  - if the birth time is unknown, every chart above D1 says it cannot be relied on.
 */
import { lazy, Suspense, useState } from 'react';
import { Link } from '@/components/seo/CanonicalLink';
import { TermTip } from '@/components/vedic/TermTip';
import { SHODASHVARGA_META, SHODASHVARGA_HI, VARGA_TERM, D60_NOTE, D60_NOTE_HI } from '@/data/shodashvarga';
import { SIGN_HI, planetHi } from '@/lib/vedic/reportHi';

type Lang = 'en' | 'hi';

const KundaliChart = lazy(() => import('@/components/KundaliChart').then(m => ({ default: m.KundaliChart })));

export interface ShodashvargaChartData {
  key: string;
  division: number;
  lagnaSignIndex: number;
  planets: Array<{ name: string; signIndex: number; house: number }>;
  timeSensitive: string[];
  nearEdge?: Array<{ point: string; arcmin: number; otherSign: number }>;
}

const SIGNS = ['Mesha (Aries)', 'Vrishabha (Taurus)', 'Mithuna (Gemini)', 'Karka (Cancer)', 'Simha (Leo)', 'Kanya (Virgo)', 'Tula (Libra)', 'Vrishchika (Scorpio)', 'Dhanu (Sagittarius)', 'Makara (Capricorn)', 'Kumbha (Aquarius)', 'Meena (Pisces)'];
const arcLabel = (m: number) => `0°${String(Math.max(1, Math.round(m))).padStart(2, '0')}′`;

/**
 * Plain sentence for points near a sign edge (exported for tests). Answers the common question
 * "why does another software show a different Navamsa?" before the user has to ask.
 */
export function edgeNote(nearEdge: ShodashvargaChartData['nearEdge'], chartName: string, lang: Lang = 'en', nodeMethod: 'mean' | 'true' = 'mean'): string | null {
  if (!nearEdge || nearEdge.length === 0) return null;
  const hasNode = nearEdge.some(e => e.point === 'Rahu' || e.point === 'Ketu');
  if (lang === 'hi') {
    const items = nearEdge.map(e => `${planetHi(e.point)} किनारे से सिर्फ़ ${arcLabel(e.arcmin)} दूर है (दूसरे सॉफ़्टवेयर में ${SIGN_HI[e.otherSign - 1]} दिख सकता है)`);
    const nodesHi = hasNode ? (nodeMethod === 'mean'
      ? ' हम राहु-केतु की मध्यम (mean) स्थिति लेते हैं; जो सॉफ़्टवेयर सही (true) राहु लेते हैं, उनमें राहु-केतु लगभग 1.5° तक अलग हो सकते हैं।'
      : ' यहाँ राहु-केतु की सही (true) स्थिति ली गई है; मध्यम (mean) राहु वाले सॉफ़्टवेयर में ये लगभग 1.5° तक अलग हो सकते हैं।') : '';
    return `सॉफ़्टवेयर मिलान: इस ${chartName} में ${listJoinHi(items)}। हर सॉफ़्टवेयर की सेटिंग थोड़ी अलग होती है (अयनांश, राहु का तरीका, गोलाई), इसलिए किनारे के इतने पास वाला ग्रह किसी दूसरे सॉफ़्टवेयर में अगली राशि में दिख सकता है। हमारे परीक्षण चार्टों पर हमारी ग्रह-स्थितियाँ Prokerala से कला (arc-minute) तक मिलती हैं।${nodesHi}`;
  }
  const items = nearEdge.map(e => `${e.point === 'Lagna' ? 'the Lagna' : e.point} is ${arcLabel(e.arcmin)} from the edge (other software may show ${SIGNS[e.otherSign - 1]})`);
  const nodes = hasNode ? (nodeMethod === 'mean'
    ? ' We use the mean Rahu/Ketu; software that uses the true node can place them up to about 1.5° away.'
    : ' This chart uses the true Rahu/Ketu; software that uses the mean node can place them up to about 1.5° away.') : '';
  return `Software check: in this ${chartName}, ${listJoin(items)}. Different software uses slightly different settings (ayanamsa, Rahu method, rounding), so a planet this close to the edge of its part can land in the next sign elsewhere. Our positions match Prokerala to the arc-minute on our test charts.${nodes}`;
}

const listJoinHi = (xs: string[]) => xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} और ${xs[xs.length - 1]}`;
const listJoin = (xs: string[]) => xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;

/** Plain sentence for the ±5-minute check (exported for tests). */
export function sensitivityNote(timeSensitive: string[], lang: Lang = 'en'): string {
  if (lang === 'hi') {
    if (timeSensitive.length === 0) return 'जन्म-समय जाँच: अगर आपका जन्म-समय 5 मिनट आगे-पीछे भी हो, तब भी यह चार्ट नहीं बदलता।';
    const partsHi: string[] = [];
    if (timeSensitive.includes('Lagna')) partsHi.push('लग्न (और इसलिए इस चार्ट के सभी भाव)');
    partsHi.push(...timeSensitive.filter(p => p !== 'Lagna').map(planetHi));
    return `जन्म-समय जाँच: अगर आपका जन्म 5 मिनट पहले या बाद हुआ हो, तो इस चार्ट में ${listJoinHi(partsHi)} दूसरी राशि में चले जाएँगे। अगर आपका जन्म-समय पक्का नहीं है (जैसे अस्पताल के रिकॉर्ड से), तो इसे सावधानी से पढ़ें।`;
  }
  if (timeSensitive.length === 0) {
    return 'Birth-time check: this chart stays the same even if your birth time is off by up to 5 minutes either way.';
  }
  const planets = timeSensitive.filter(p => p !== 'Lagna');
  const name = (p: string) => (p === 'Sun' || p === 'Moon' ? `the ${p}` : p);
  const parts: string[] = [];
  if (timeSensitive.includes('Lagna')) parts.push('the Lagna (and so every house in this chart)');
  parts.push(...planets.map(name));
  return `Birth-time check: if you were born 5 minutes earlier or later, ${listJoin(parts)} would fall in a different sign in this chart. Read it with care unless your birth time is exact (for example, from a hospital record).`;
}

export function ShodashvargaCharts({ charts, chartStyle, birthTimeKnown = true, lang = 'en', nodeMethod = 'mean' }: {
  charts: ShodashvargaChartData[];
  chartStyle: 'north' | 'south' | 'east';
  birthTimeKnown?: boolean;
  lang?: Lang;
  nodeMethod?: 'mean' | 'true';
}) {
  const hi = lang === 'hi';
  const [selected, setSelected] = useState('D9');
  const byKey = Object.fromEntries(charts.map(c => [c.key, c]));
  const available = SHODASHVARGA_META.filter(m => byKey[m.key]);
  if (available.length === 0) return null;
  const meta = available.find(m => m.key === selected) ?? available[0];
  const chart = byKey[meta.key];
  const mHi = SHODASHVARGA_HI[meta.key];
  const name = hi && mHi ? mHi.name : meta.name;
  const title = `${meta.key} ${name}`;
  const edge = meta.key !== 'D1' ? edgeNote(chart.nearEdge, `${name} (${meta.key})`, lang, nodeMethod) : null;

  return (
    <div data-testid="kundali-shodashvarga" style={{ marginTop: 20 }}>
      {hi ? <>
      <h3 style={{ marginBottom: 4 }}>वर्ग कुंडलियाँ (<TermTip id="shodashvarga" lang="hi">षोडशवर्ग</TermTip>)</h3>
      <p className="text-sm text-muted-foreground" style={{ marginBottom: 8 }}>
        <TermTip id="varga" lang="hi">वर्ग कुंडली</TermTip> जीवन के एक हिस्से को बारीकी से दिखाती है — महर्षि पराशर ने बृहत् पराशर होरा शास्त्र में ऐसी सोलह कुंडलियाँ बताई हैं।
        कोई एक चुनें। हर चार्ट का पहला भाव उसका अपना <TermTip id="lagna" lang="hi">लग्न</TermTip> होता है, और हर चार्ट को मुख्य (D1) कुंडली के साथ ही पढ़ा जाता है, अकेले नहीं।
      </p>
      </> : <>
      <h3 style={{ marginBottom: 4 }}>Divisional charts (<TermTip id="shodashvarga">Shodashvarga</TermTip>)</h3>
      <p className="text-sm text-muted-foreground" style={{ marginBottom: 8 }}>
        <TermTip id="varga">Divisional charts</TermTip> zoom into one area of life — the sixteen that Parashara describes in
        Brihat Parashara Hora Shastra. Pick one to see it. The first house is each chart’s own <TermTip id="lagna">Lagna</TermTip>,
        and each is read together with your main (D1) chart, never alone.
      </p>
      </>}
      <div className="flex flex-wrap gap-1.5 mb-3 text-sm" role="group" aria-label={hi ? 'वर्ग कुंडली चुनें' : 'Choose a divisional chart'}>
        {available.map(m => (
          <button key={m.key} type="button" data-testid={`varga-btn-${m.key}`}
            onClick={() => setSelected(m.key)} aria-pressed={m.key === meta.key}
            className={`rounded-lg border border-border px-2.5 py-1 font-medium ${m.key === meta.key ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground'}`}>
            {m.key}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <figure data-testid={`kundali-varga-${meta.key}`} style={{ margin: 0 }}>
          <figcaption className="text-sm font-semibold text-center" style={{ marginBottom: 4 }}>{title}</figcaption>
          <Suspense fallback={<div style={{ width: 300, height: 300 }} aria-hidden="true" />}>
            <KundaliChart lagnaSignIndex={chart.lagnaSignIndex} planets={chart.planets} style={chartStyle} label={`${title} chart`} lang={lang} />
          </Suspense>
        </figure>
        <div className="text-sm">
          <p className="font-semibold text-foreground" data-testid="varga-name">
            <TermTip id={VARGA_TERM[meta.key]} lang={lang}>{title}</TermTip>
          </p>
          <p className="text-foreground" style={{ marginTop: 4 }} data-testid="varga-meaning">{hi && mHi ? mHi.meaning : meta.meaning}</p>
          <p className="text-xs text-muted-foreground" style={{ marginTop: 6 }} data-testid="varga-source">
            {hi ? <>शास्त्रीय स्रोत: {meta.source} — बृहत् पराशर होरा शास्त्र (अध्याय 6 में इसे बनाने का तरीका, अध्याय 7 में इससे क्या देखा जाता है)।</>
              : <>Classical source: {meta.source} — Brihat Parashara Hora Shastra (ch. 6 shows how it is built, ch. 7 what it is read for).</>}
            {meta.slug && <> <Link to={`/divisional-charts/${meta.slug}`} className="underline">{hi ? `${name} कैसे पढ़ें →` : `How to read the ${meta.name} →`}</Link></>}
          </p>
          {meta.needsExactTime && (
            <p className="text-xs text-muted-foreground" style={{ marginTop: 6 }} data-testid="varga-exact-time">
              {hi ? <>D27 और उससे ऊपर के चार्ट हर राशि को बहुत छोटे हिस्सों में बाँटते हैं, इसलिए इनके लिए जन्म का सही समय ज़रूरी है —
                {meta.key === 'D60' ? ' D60 का लग्न औसतन हर दो मिनट में अगले हिस्से में चला जाता है।' : ' कुछ मिनटों का फ़र्क भी इन्हें बदल सकता है।'}</>
              : <>Charts from D27 upward divide each sign into very small parts, so they need an exact birth time —
              {meta.key === 'D60' ? ' on average the D60 Lagna moves into a new part about every two minutes of birth time.' : ' a few minutes’ difference can change them.'}</>}
            </p>
          )}
          {meta.key !== 'D1' && !birthTimeKnown ? (
            <p className="text-xs rounded-lg border border-amber-500/60 bg-amber-50 text-amber-900 p-2" style={{ marginTop: 6 }} data-testid="varga-time-unknown">
              {hi ? 'आपका जन्म-समय पता नहीं है, इसलिए इस चार्ट पर भरोसा नहीं किया जा सकता — यह ऊपर लिए गए समय के लिए ही बना है।'
                : 'Your birth time is not known, so this chart cannot be relied on — it was drawn for the time used above only.'}
            </p>
          ) : (
            <p className={`text-xs ${chart.timeSensitive.length ? 'rounded-lg border border-amber-500/60 bg-amber-50 text-amber-900 p-2' : 'text-muted-foreground'}`}
              style={{ marginTop: 6 }} data-testid="varga-sensitivity">
              {sensitivityNote(chart.timeSensitive, lang)}
            </p>
          )}
          {edge && (
            <p className="text-xs rounded-lg border border-sky-500/50 bg-sky-50 text-sky-900 p-2" style={{ marginTop: 6 }} data-testid="varga-edge-note">
              {edge}
            </p>
          )}
          {meta.key === 'D60' && (
            <p className="text-xs text-muted-foreground italic" style={{ marginTop: 6 }} data-testid="varga-d60-note">{hi ? D60_NOTE_HI : D60_NOTE}</p>
          )}
        </div>
      </div>
    </div>
  );
}
