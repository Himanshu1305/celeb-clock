/**
 * Vedic reading UX (Part D). Renders the 5 reading sections from the
 * /api/vedic-reading payload in plain language, with layered depth (an
 * "advanced view" toggle reveals the underlying chart data), softened language
 * for lower-confidence pieces (D60), a polar-latitude warning banner, and a
 * graceful degraded state (deterministic chart facts when the AI is offline —
 * never a blank section or a raw error).
 */
import { useState } from 'react';
import type { ReadingPayload, ReadingFactsClient } from '@/services/readingService';
import { TermTip, NumberNote } from '@/components/vedic/TermTip';
import { yogaTermId } from '@/lib/vedic/termDefinitions';
import { shadbalaNote, dashaPairNote } from '@/lib/vedic/numberNotes';
import { activeDoshaDetails } from '@/lib/vedic/doshaRemedies';
import { SHADBALA_COMPONENT_EXPLANATIONS } from '@/lib/vedic/strengthScale';
import { canonicalPath } from '@/lib/seo/canonicalPath'; // Batch 11: trailing-slash internal links
import { planetHi, signHi, nakHi, yogaHi, YOGA_GRADE_HI, HOUSE_NOM_HI, houseIn } from '@/lib/vedic/reportHi';

/** Dec 2026: the "Based on" chips in Hindi (they are built from chart facts in English). */
const ORDN = (n: string) => HOUSE_NOM_HI[Number(n)] ?? n;
function chipHi(label: string): string {
  let m: RegExpMatchArray | null;
  if ((m = label.match(/^(\w+) · (\w+), (\d+)\w\w house$/))) return `${planetHi(m[1])} · ${signHi(m[2])}, ${ORDN(m[3])} भाव`;
  if ((m = label.match(/^(\d+)\w\w house (\w+) · lord (\w+) in (\d+)\w\w$/))) return `${ORDN(m[1])} भाव ${signHi(m[2])} · स्वामी ${planetHi(m[3])} ${houseIn(Number(m[4]))} में`;
  if ((m = label.match(/^(\w+)–(\w+) Dasha \(running\)$/))) return `${planetHi(m[1])}–${planetHi(m[2])} दशा (चल रही)`;
  if ((m = label.match(/^(\w+) Lagna$/))) return `${signHi(m[1])} लग्न`;
  if ((m = label.match(/^(\w+) Moon$/))) return `${signHi(m[1])} राशि`;
  if ((m = label.match(/^(.+) Nakshatra, pada (\d)$/))) return `${nakHi(m[1])} नक्षत्र, चरण ${m[2]}`;
  if ((m = label.match(/^Navamsa (\w+) · (\w+)$/))) return `नवांश ${planetHi(m[1])} · ${signHi(m[2])}`;
  if ((m = label.match(/^Dasamsa (\w+) · (\w+)$/))) return `दशमांश ${planetHi(m[1])} · ${signHi(m[2])}`;
  if ((m = label.match(/^(\w+) in (\w+)$/))) return `${planetHi(m[1])} ${signHi(m[2])} में`;
  if ((m = label.match(/^(\d+)\w\w house: (\w+)$/))) return `${ORDN(m[1])} भाव: ${signHi(m[2])}`;
  if (/^Manglik: no$/.test(label)) return 'मांगलिक: नहीं';
  if (/^Manglik: cancelled/.test(label)) return 'मांगलिक: दोष कट गया';
  if (/^Manglik: /.test(label)) return 'मांगलिक: हाँ';
  if (/^Sade Sati: not now$/.test(label)) return 'साढ़ेसाती: अभी नहीं';
  if (/^Sade Sati: /.test(label)) return 'साढ़ेसाती: चल रही है';
  if (/^Kaal Sarp/.test(label)) return label.includes('partial') ? 'कालसर्प (आंशिक)' : 'कालसर्प';
  if (/Yoga/.test(label)) return yogaHi(label);
  return '';
}

/** Dec 2026 (item 1): which placements / periods a section was read from. */
function BasedOn({ chips: raw, section, hi }: { chips?: Array<{ label: string; href?: string }>; section: string; hi?: boolean }) {
  const chips = hi ? (raw ?? []).map(c => ({ ...c, label: chipHi(c.label) })).filter(c => c.label) : raw;
  if (!chips || !chips.length) return null;
  return (
    <p data-testid={`reading-based-on-${section}`} className="text-xs text-muted-foreground" style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
      <span><TermTip id="basedOn" lang={hi ? 'hi' : 'en'}>{hi ? 'आधार' : 'Based on'}</TermTip>:</span>
      {chips.map(c => c.href
        ? <a key={c.label} href={c.href} className="rounded-full border border-border px-2 py-0.5 hover:bg-muted/40" style={{ textDecoration: 'none' }}>{c.label}</a>
        : <span key={c.label} className="rounded-full border border-border px-2 py-0.5">{c.label}</span>)}
    </p>
  );
}

const LIFE_AREAS: Array<{ key: 'career' | 'relationships' | 'health' | 'money' | 'family'; label: string }> = [
  { key: 'career', label: 'Career' },
  { key: 'relationships', label: 'Relationships' },
  { key: 'health', label: 'Health' },
  { key: 'money', label: 'Money' },
  { key: 'family', label: 'Family' },
];

function ChartFactsDetails({ facts }: { facts: ReadingFactsClient }) {
  return (
    <div data-testid="reading-advanced" className="rounded-lg border border-border bg-muted/20 p-4 text-sm space-y-3">
      <div>
        <span className="text-muted-foreground">Moon sign (<TermTip id="rashi">Rashi</TermTip>): </span>
        <span className="font-semibold text-foreground">{facts.rashi}</span>
        <span className="text-muted-foreground"> · <TermTip id="nakshatra">Birth star</TermTip>: </span>
        <span className="font-semibold text-foreground">{facts.nakshatra.name} (<TermTip id="pada">pada</TermTip> {facts.nakshatra.pada})</span>
        <span className="text-muted-foreground"> · Rising sign (<TermTip id="lagna">Lagna</TermTip>): </span>
        <span className="font-semibold text-foreground">{facts.lagna}</span>
      </div>
      {facts.dasha && (
        <div>
          <span className="text-muted-foreground">Current period (<TermTip id="dasha">Dasha</TermTip>): </span>
          <span className="font-semibold text-foreground">{facts.dasha.maha} / {facts.dasha.antar}</span>
          <NumberNote testid="reading-dasha-note">{dashaPairNote(facts.dasha.maha, facts.dasha.antar)}</NumberNote>
        </div>
      )}
      {/* Pratyantardasha (Part X) — 3rd Dasha level, ADVANCED-VIEW ONLY (not in the
          plain-language reading narrative). */}
      {facts.pratyantardasha && (
        <div data-testid="reading-pratyantardasha">
          <span className="text-muted-foreground">Current sub-sub-period (<TermTip id="pratyantardasha">Pratyantardasha</TermTip>): </span>
          <span className="font-semibold text-foreground">
            {facts.pratyantardasha.lord}
            {facts.pratyantardasha.start && facts.pratyantardasha.end
              ? ` (${new Date(facts.pratyantardasha.start).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })} – ${new Date(facts.pratyantardasha.end).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })})`
              : ''}
          </span>
        </div>
      )}
      <table className="w-full text-left">
        <thead className="text-muted-foreground">
          <tr><th className="py-1 pr-3 font-medium"><TermTip id="graha">Planet</TermTip></th><th className="py-1 pr-3 font-medium">Sign</th><th className="py-1 font-medium"><TermTip id="bhava">House</TermTip></th></tr>
        </thead>
        <tbody>
          {facts.placements.map(p => (
            <tr key={p.planet} className="border-t border-border/60">
              <td className="py-1 pr-3 text-foreground">{p.planet}{p.retrograde ? <> (<TermTip id="retrograde">R</TermTip>)</> : ''}</td>
              <td className="py-1 pr-3 text-foreground">{p.sign}</td>
              <td className="py-1 text-foreground">{p.house}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="text-muted-foreground">
        Divisional highlights — <TermTip id="navamsa">Navamsa (D9)</TermTip> Moon: <span className="text-foreground">{facts.divisional.d9Moon}</span>;
        {' '}<TermTip id="dasamsa">Dasamsa (D10)</TermTip> Sun: <span className="text-foreground">{facts.divisional.d10Sun}</span>;
        {' '}<TermTip id="shashtiamsa">Shashtiamsa (D60)</TermTip> Moon: <span className="text-foreground">{facts.divisional.d60Moon}</span>.
      </div>

      {/* Raw Shadbala strengths — the narrative uses plain words ("strong"), so the
          exact computed virupa numbers live here for power users. */}
      {facts.planets && facts.planets.some(p => p.shadbala) && (
        <div data-testid="reading-shadbala">
          <div className="text-muted-foreground mb-1">Planetary strength (<TermTip id="shadbala">Shadbala</TermTip>, in <TermTip id="virupas">virupas</TermTip> — indicative):</div>
          <table className="w-full text-left">
            <thead className="text-muted-foreground">
              <tr><th className="py-1 pr-3 font-medium">Planet</th><th className="py-1 pr-3 font-medium"><TermTip id="strengthCategory">Strength</TermTip></th><th className="py-1 pr-3 font-medium"><TermTip id="virupas">Virupas</TermTip> (<TermTip id="rupa">rupas</TermTip>)</th><th className="py-1 font-medium">Classical minimum</th></tr>
            </thead>
            <tbody>
              {facts.planets.filter(p => p.shadbala).map(p => (
                <tr key={p.planet} className="border-t border-border/60">
                  <td className="py-1 pr-3 text-foreground">{p.planet}</td>
                  <td className="py-1 pr-3 text-foreground capitalize">{p.shadbala!.category}</td>
                  <td className="py-1 pr-3 text-foreground">{p.shadbala!.total} ({(p.shadbala!.total / 60).toFixed(2)})</td>
                  <td className="py-1 text-muted-foreground">{p.shadbala!.required ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul data-testid="reading-shadbala-notes" className="mt-1 space-y-0.5">
            {facts.planets.filter(p => p.shadbala).map(p => (
              <li key={p.planet}><NumberNote testid={`shadbala-note-${p.planet}`}>{p.planet}: {shadbalaNote(p.planet, p.shadbala!.total)}</NumberNote></li>
            ))}
          </ul>
          {/* Audit K11: one plain line per Shadbala part, plus the per-planet split. */}
          <details data-testid="reading-shadbala-parts" className="mt-2">
            <summary className="cursor-pointer text-muted-foreground">What the six parts of the score mean</summary>
            <ul className="mt-1 list-disc pl-4 text-muted-foreground space-y-0.5">
              {SHADBALA_COMPONENT_EXPLANATIONS.map(c => (
                <li key={c.key}><span className="text-foreground">{c.name}:</span> {c.line}</li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-muted-foreground">
              "Weak" means below the classical minimum from Brihat Parashara Hora Shastra; "moderate" meets it; "strong" exceeds it by a quarter or more.
            </p>
            {facts.planets.some(p => p.shadbala?.parts) && (
              <div className="overflow-x-auto">
                <table className="mt-2 w-full text-left text-xs">
                  <thead className="text-muted-foreground">
                    <tr><th className="py-1 pr-2 font-medium">Planet</th><th className="py-1 pr-2 font-medium">Position</th><th className="py-1 pr-2 font-medium">Direction</th><th className="py-1 pr-2 font-medium">Time</th><th className="py-1 pr-2 font-medium">Motion</th><th className="py-1 pr-2 font-medium">Natural</th><th className="py-1 font-medium">Aspects</th></tr>
                  </thead>
                  <tbody>
                    {facts.planets.filter(p => p.shadbala?.parts).map(p => {
                      const s = p.shadbala!.parts!;
                      return (
                        <tr key={p.planet} className="border-t border-border/60 text-foreground">
                          <td className="py-1 pr-2">{p.planet}</td><td className="py-1 pr-2">{s.sthana}</td><td className="py-1 pr-2">{s.dig}</td><td className="py-1 pr-2">{s.kala}</td><td className="py-1 pr-2">{s.chesta}</td><td className="py-1 pr-2">{s.naisargika}</td><td className="py-1">{s.drik}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </details>
        </div>
      )}

      {/* Detected classical Yogas — name, grade, and the conditions that were checked
          (mirrors how Shadbala numbers live here, not in the narrative). */}
      {facts.yogas && facts.yogas.length > 0 && (
        <div data-testid="reading-yogas">
          <div className="text-muted-foreground mb-1">Classical <TermTip id="yoga">Yogas</TermTip> detected (<TermTip id="yogaGrade">graded</TermTip> — formation does not guarantee full delivery):</div>
          <ul className="space-y-2">
            {facts.yogas.map((y, i) => (
              <li key={i} className="rounded border border-border/60 p-2">
                <div className="font-semibold text-foreground">
                  {yogaTermId(y.name) ? <TermTip id={yogaTermId(y.name)!}>{y.name}</TermTip> : y.name} <span className="ml-1 text-xs uppercase tracking-wide text-brand-purple">[{y.grade}]</span>
                </div>
                <div className="text-muted-foreground">{y.summary}</div>
                {y.conditions && y.conditions.length > 0 && (
                  <ul className="mt-1 list-disc pl-4 text-muted-foreground">
                    {y.conditions.map((c, j) => <li key={j}>{c}</li>)}
                  </ul>
                )}
                {y.note && <div className="mt-1 text-xs italic text-muted-foreground">{y.note}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * Part AI — deterministic, impact-first dosha detail with FREE, calm remedies.
 * Gives Kaal Sarp the same first-class labelled treatment as Manglik and adds a
 * remedies list for every detected pattern. If no major dosha is present, shows
 * a short reassurance instead of nothing.
 */
function DoshaDetails({ facts }: { facts: ReadingFactsClient }) {
  const details = activeDoshaDetails(facts.doshas);
  if (details.length === 0) {
    return (
      <p data-testid="reading-doshas-none" className="mt-3 text-sm text-muted-foreground">
        Your chart is free of the three major traditional patterns (Mangal Dosha, Kaal Sarp and Sade Sati) — a calm foundation, with nothing here needing a remedy.
      </p>
    );
  }
  return (
    <div data-testid="reading-doshas-detail" className="mt-3 space-y-3">
      {details.map(d => (
        <div key={d.termId} data-testid={`dosha-${d.termId}`} className="rounded-lg border border-border p-4">
          <div className="font-semibold text-foreground">
            <TermTip id={d.termId}>{d.label}</TermTip>
          </div>
          {/* Impact FIRST, then reasoning. */}
          <p className="mt-1 text-sm text-foreground">{d.impact}</p>
          <p className="mt-1 text-sm text-muted-foreground">{d.why}</p>
          <div className="mt-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Remedies — mantra, daan and daily habits</div>
            <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground space-y-1">
              {d.remedies.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
            <a href={canonicalPath(d.remedyPath)} data-testid={`dosha-${d.termId}-remedies-link`} className="mt-1 inline-block text-xs text-primary hover:underline">Mantra, daan, puja, temples and more — full remedies →</a>
          </div>
        </div>
      ))}
      <p className="text-xs text-amber-700">These remedies are based on the Vedic astrology texts. Take up whichever suit your faith and routine.</p>
    </div>
  );
}

function Section({ testid, title, children }: { testid: string; title: string; children: React.ReactNode }) {
  return (
    <div data-testid={testid} className="rounded-xl border border-border bg-card/60 p-5">
      <h3 className="font-heading text-lg font-semibold text-foreground mb-2">{title}</h3>
      <div className="text-sm text-foreground leading-relaxed space-y-2">{children}</div>
    </div>
  );
}

/**
 * Progressive disclosure (Part I.18): shows a 2-line preview by default with a
 * "Read more" toggle. The FULL text is always present in the DOM (only visually
 * clamped via CSS), so no content is lost and every accuracy/safety guarantee is
 * unchanged — this is a presentation change only.
 */
function CollapsibleText({ text, section, hi }: { text: string; section: string; hi?: boolean }) {
  const [open, setOpen] = useState(false);
  const clampStyle = open ? undefined : { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' };
  const long = text.length > 140;
  return (
    <div data-testid={`reading-collapsible-${section}`}>
      <p data-collapsed={!open && long} style={long ? clampStyle : undefined}>{text}</p>
      {long && (
        <button type="button" data-testid={`reading-more-${section}`} onClick={() => setOpen(o => !o)}
                className="mt-1 text-xs font-medium text-brand-purple hover:text-brand-purple hover:underline">
          {hi ? (open ? 'कम दिखाएँ' : 'और पढ़ें') : (open ? 'Show less' : 'Read more')}
        </button>
      )}
    </div>
  );
}

const LIFE_HI: Record<string, string> = { career: 'करियर', relationships: 'रिश्ते', health: 'सेहत', money: 'धन', family: 'परिवार' };

/** Dec 2026: the reading page in Hindi — labels, fallback lines, chips; the narrative arrives translated and checked. */
function VedicReadingHi({ payload }: { payload: ReadingPayload }) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { facts, degraded } = payload;
  const isHi = (payload as unknown as { lang?: string }).lang === 'hi';
  const reading = payload.reading;
  const fb = {
    snapshot: `आपकी चंद्र राशि ${signHi(facts.rashi)} है, जन्म नक्षत्र ${nakHi(facts.nakshatra.name)} (चरण ${facts.nakshatra.pada}) है, और लग्न ${signHi(facts.lagna)} है।`,
    rightNow: facts.dasha ? `अभी आपकी ${planetHi(facts.dasha.maha)} महादशा में ${planetHi(facts.dasha.antar)} की अंतर्दशा चल रही है।` : 'चल रही दशा के लिए जन्म समय चाहिए।',
    doshas: facts.doshas.mangal.present || facts.doshas.kaalSarp.present || facts.doshas.sadeSati.active
      ? 'आपकी कुंडली में कुछ पारंपरिक योग दिखते हैं — नीचे "दोष और उपाय" में शांति से समझाए गए हैं, ध्यान रखने वाले क्षेत्रों के रूप में।'
      : 'आपकी कुंडली तीन मुख्य पारंपरिक दोषों (मंगल दोष, कालसर्प, साढ़ेसाती) से मुक्त है — एक शांत नींव।',
    divisional: `वर्ग कुंडलियाँ और गहराई देती हैं: नवांश (D9) में चंद्र ${signHi(facts.divisional.d9Moon)} में, दशमांश (D10) में सूर्य ${signHi(facts.divisional.d10Sun)} में।`,
  };
  // A section is shown only when it has real text. If the Hindi check did not pass, the English
  // text of the same reading is shown inside the Hindi page (with one small muted line on top).
  const enFallback = !!reading && !isHi;
  type Key = 'snapshot' | 'rightNow' | 'doshas' | 'divisional' | 'career' | 'relationships' | 'health' | 'money' | 'family';
  // A section or two the translator could not get right stays in English.
  const enKeys = new Set((payload as unknown as { enSections?: string[] }).enSections ?? []);
  const textOf = (key: Key) => (reading && typeof reading[key] === 'string' ? reading[key].trim() : '');
  const body = (key: Key) => {
    const t = textOf(key);
    if (!t) return null;
    return (
      <div lang={enFallback || enKeys.has(key) ? 'en' : undefined}>
        {key === 'snapshot' ? <p>{t}</p> : <CollapsibleText text={t} section={key} hi />}
        <BasedOn chips={enFallback || enKeys.has(key) ? [] : payload.sources?.[key]} section={key} hi />
      </div>
    );
  };
  const hasReading = !!reading && (['snapshot', 'rightNow', 'doshas', 'divisional', ...LIFE_AREAS.map(a => a.key)] as Key[]).some(k => textOf(k));
  return (
    <div data-testid="vedic-reading" className="space-y-5" lang="hi">
      {degraded && <div data-testid="reading-degraded-notice" className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">हमारा लिखित फल अभी थोड़ी देर के लिए नहीं मिल रहा, इसलिए तब तक आपकी कुंडली की पूरी जानकारी यहाँ है। लिखित फल के लिए थोड़ी देर बाद फिर देखें।</div>}
      {enFallback && <p data-testid="reading-en-note" className="text-xs text-muted-foreground">{payload.hiPending ? 'हिंदी अनुवाद तैयार हो रहा है, थोड़ी देर में यहीं दिखेगा।' : 'यह फल अभी अंग्रेज़ी में है।'}</p>}
      {hasReading ? (
        <>
          {textOf('snapshot') && <Section testid="reading-snapshot" title="आपकी झलक">{body('snapshot')}</Section>}
          <div data-testid="reading-life-areas" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {LIFE_AREAS.filter(area => textOf(area.key)).map(area => (
              <Section key={area.key} testid={`reading-area-${area.key}`} title={LIFE_HI[area.key]}>{body(area.key)}</Section>
            ))}
          </div>
          {textOf('rightNow') && <Section testid="reading-right-now" title="अभी आपके लिए">{body('rightNow')}</Section>}
          {textOf('doshas') && (
            <Section testid="reading-doshas" title="दोष — ध्यान रखने वाले क्षेत्र">
              {body('doshas')}
              <p className="text-xs text-muted-foreground">हर दोष का पूरा अर्थ और मुफ़्त उपाय नीचे "दोष और उपाय" में हैं।</p>
            </Section>
          )}
          {textOf('divisional') && (
            <Section testid="reading-divisional" title="कुंडली की गहरी परतें">
              {body('divisional')}
              <p data-testid="reading-d60-disclaimer" className="text-xs text-muted-foreground italic">षष्ट्यंश (D60) अलग-अलग परंपराओं में अलग तरह से गिना जाता है — इसे पक्का नतीजा नहीं, एक अंदाज़ा मानें।</p>
            </Section>
          )}
        </>
      ) : (
        // No written reading at all: ONE combined card from chart facts, never eight empty boxes.
        <Section testid="reading-snapshot" title="आपकी कुंडली एक नज़र में">
          <p>{fb.snapshot}</p>
          <p>{fb.rightNow}</p>
          <p>{fb.doshas}</p>
          <p>{fb.divisional}</p>
          <p data-testid="reading-d60-disclaimer" className="text-xs text-muted-foreground italic">षष्ट्यंश (D60) अलग-अलग परंपराओं में अलग तरह से गिना जाता है — इसे पक्का नतीजा नहीं, एक अंदाज़ा मानें।</p>
        </Section>
      )}
      <div>
        <button type="button" data-testid="reading-advanced-toggle" onClick={() => setShowAdvanced(v => !v)} className="text-sm font-medium text-brand-purple hover:text-brand-purple underline">
          {showAdvanced ? 'कुंडली की डिटेल छिपाएँ' : 'कुंडली की पूरी डिटेल दिखाएँ'}
        </button>
        {(showAdvanced || degraded) && (
          <div className="mt-3" data-testid="reading-advanced">
            <div className="rounded-lg border border-border bg-muted/20 p-4 text-sm space-y-3">
              <div>चंद्र राशि: <strong>{signHi(facts.rashi)}</strong> · जन्म नक्षत्र: <strong>{nakHi(facts.nakshatra.name)} (चरण {facts.nakshatra.pada})</strong> · लग्न: <strong>{signHi(facts.lagna)}</strong></div>
              {facts.dasha && <div>चल रही दशा: <strong>{planetHi(facts.dasha.maha)} / {planetHi(facts.dasha.antar)}</strong></div>}
              {facts.pratyantardasha && <div data-testid="reading-pratyantardasha">प्रत्यंतर दशा: <strong>{planetHi(facts.pratyantardasha.lord)}</strong></div>}
              <table className="w-full text-left">
                <thead className="text-muted-foreground"><tr><th className="py-1 pr-3 font-medium">ग्रह</th><th className="py-1 pr-3 font-medium">राशि</th><th className="py-1 font-medium">भाव</th></tr></thead>
                <tbody>{facts.placements.map(p => <tr key={p.planet} className="border-t border-border/60"><td className="py-1 pr-3">{planetHi(p.planet)}{p.retrograde ? ' (वक्री)' : ''}</td><td className="py-1 pr-3">{signHi(p.sign)}</td><td className="py-1">{p.house}</td></tr>)}</tbody>
              </table>
              <div className="text-muted-foreground">वर्ग कुंडलियाँ — नवांश (D9) चंद्र: <span className="text-foreground">{signHi(facts.divisional.d9Moon)}</span>; दशमांश (D10) सूर्य: <span className="text-foreground">{signHi(facts.divisional.d10Sun)}</span>; षष्ट्यंश (D60) चंद्र: <span className="text-foreground">{signHi(facts.divisional.d60Moon)}</span>।</div>
              {facts.planets && facts.planets.some(p => p.shadbala) && (
                <div data-testid="reading-shadbala">
                  <div className="text-muted-foreground mb-1">ग्रह बल (षड्बल, विरूपा में — संकेत मात्र):</div>
                  <table className="w-full text-left">
                    <thead className="text-muted-foreground"><tr><th className="py-1 pr-3 font-medium">ग्रह</th><th className="py-1 pr-3 font-medium">बल</th><th className="py-1 pr-3 font-medium">विरूपा</th><th className="py-1 font-medium">शास्त्र में कम से कम</th></tr></thead>
                    <tbody>{facts.planets.filter(p => p.shadbala).map(p => <tr key={p.planet} className="border-t border-border/60"><td className="py-1 pr-3">{planetHi(p.planet)}</td><td className="py-1 pr-3">{({ strong: 'बलवान', moderate: 'मध्यम', weak: 'कमज़ोर' } as Record<string, string>)[p.shadbala!.category] ?? p.shadbala!.category}</td><td className="py-1 pr-3">{p.shadbala!.total}</td><td className="py-1 text-muted-foreground">{p.shadbala!.required ?? '—'}</td></tr>)}</tbody>
                  </table>
                  <p className="mt-1 text-xs text-muted-foreground">"कमज़ोर" = बृहत् पराशर होरा शास्त्र में दी गई कम से कम ताक़त से कम; "मध्यम" = उसके बराबर; "बलवान" = उससे एक-चौथाई या ज़्यादा।</p>
                </div>
              )}
              {facts.yogas && facts.yogas.length > 0 && (
                <div data-testid="reading-yogas">
                  <div className="text-muted-foreground mb-1">कुंडली में पाए गए पारंपरिक योग (बनना पूरे फल की गारंटी नहीं):</div>
                  <ul className="space-y-1">{facts.yogas.map((y, i) => <li key={i}><strong>{yogaHi(y.name)}</strong> <span className="text-xs text-brand-purple">[{YOGA_GRADE_HI[y.grade] ?? y.grade}]</span></li>)}</ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function VedicReading({ payload, lang = 'en' }: { payload: ReadingPayload; lang?: 'en' | 'hi' }) {
  if (lang === 'hi') return <VedicReadingHi payload={payload} />;
  return <VedicReadingEn payload={payload} />;
}

function VedicReadingEn({ payload }: { payload: ReadingPayload }) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { facts, reading, degraded } = payload;
  const isPolar = (payload.warnings || []).some(w => w.code === 'POLAR_LATITUDE');

  // Deterministic fallback sentences (used when the AI reading is unavailable),
  // so no section is ever blank.
  const fb = {
    snapshot: `Your Moon sign is ${facts.rashi}, your birth star is ${facts.nakshatra.name} (pada ${facts.nakshatra.pada}), and your rising sign is ${facts.lagna}.`,
    rightNow: facts.dasha
      ? `You are currently in your ${facts.dasha.maha} main period with a ${facts.dasha.antar} sub-period.`
      : 'Your current planetary period needs a birth time to calculate.',
    doshas: facts.doshas.mangal.present || facts.doshas.kaalSarp.present || facts.doshas.sadeSati.active
      ? 'Some traditional patterns are noted in your chart — see the details below, framed calmly as areas to be mindful of.'
      : 'Your chart is free of the major traditional patterns (Mangal Dosha, Kaal Sarp, Sade Sati) — a calm foundation.',
    divisional: `In-depth divisional charts add nuance: Navamsa (D9) points to ${facts.divisional.d9Moon}, Dasamsa (D10) to ${facts.divisional.d10Sun}.`,
  };

  return (
    <div data-testid="vedic-reading" className="space-y-5">
      {isPolar && (
        <div data-testid="reading-polar-warning" className="rounded-xl border-2 border-amber-500/60 bg-amber-50 text-amber-900 p-4 text-sm">
          <strong>A note about this birth location:</strong> it is at an extreme (polar) latitude where the
          rising sign and house positions are astronomically unreliable. The Moon sign, birth star and planetary
          period below remain accurate, but treat the rising-sign and house-based parts as approximate.
        </div>
      )}

      {degraded && (
        <div data-testid="reading-degraded-notice" className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
          Our written reading is taking a short break, so here is your full chart data in the meantime. Please
          check back shortly for the narrated version.
        </div>
      )}

      <Section testid="reading-snapshot" title="Your snapshot">
        <p>{reading ? reading.snapshot : fb.snapshot}</p>
        {reading && <BasedOn chips={payload.sources?.snapshot} section="snapshot" />}
      </Section>

      <div data-testid="reading-life-areas" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {LIFE_AREAS.map(area => (
          <Section key={area.key} testid={`reading-area-${area.key}`} title={area.label}>
            {reading ? (
              <><CollapsibleText text={reading[area.key]} section={area.key} /><BasedOn chips={payload.sources?.[area.key]} section={area.key} /></>
            ) : (
              <p className="text-muted-foreground">
                {area.label} guidance returns with the narrated reading. Your relevant placements are in the
                chart details below.
              </p>
            )}
          </Section>
        ))}
      </div>

      <Section testid="reading-right-now" title="Right now for you">
        {reading ? <><CollapsibleText text={reading.rightNow} section="rightNow" /><BasedOn chips={payload.sources?.rightNow} section="rightNow" /></> : <p>{fb.rightNow}</p>}
      </Section>

      <Section testid="reading-doshas" title="Doshas — areas to be mindful of">
        {reading ? <><CollapsibleText text={reading.doshas} section="doshas" /><BasedOn chips={payload.sources?.doshas} section="doshas" /></> : <p>{fb.doshas}</p>}
        <DoshaDetails facts={facts} />
      </Section>

      <Section testid="reading-divisional" title="Deeper chart layers">
        {reading ? <><CollapsibleText text={reading.divisional} section="divisional" /><BasedOn chips={payload.sources?.divisional} section="divisional" /></> : <p>{fb.divisional}</p>}
        <p data-testid="reading-d60-disclaimer" className="text-xs text-muted-foreground italic">
          {facts.divisional.d60Disclaimer}
        </p>
      </Section>

      <div>
        <button
          type="button"
          data-testid="reading-advanced-toggle"
          onClick={() => setShowAdvanced(v => !v)}
          className="text-sm font-medium text-brand-purple hover:text-brand-purple underline"
        >
          {showAdvanced ? 'Hide chart details' : 'Show chart details (advanced)'}
        </button>
        {(showAdvanced || degraded) && <div className="mt-3"><ChartFactsDetails facts={facts} /></div>}
      </div>
    </div>
  );
}

export default VedicReading;
