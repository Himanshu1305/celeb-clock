/**
 * WhatsAhead (Backlog-1 Item G) — the chart's REAL Dasha data re-presented two ways:
 *   • By LIFE AREA (career, relationships, home & property, health & energy, travel)
 *   • By TIME HORIZON (now, +1 month, +6 months, +1 year, and a lifetime overview)
 *
 * It computes nothing astronomical — it reuses the already-computed Vimshottari
 * timeline (dashaTimeline) and the engine's house-lord mapping via src/lib/vedic/
 * whatsAhead.ts (unit-tested for parity with the engine). All windows/horizons are
 * computed in the browser against the current time (Rule 13), so every window shown
 * matches the same Dasha data displayed elsewhere on the chart.
 *
 * MARRIAGE-TIMING GUARDRAIL (non-negotiable): the Relationships area shows only
 * "traditionally favourable WINDOWS" as month-year RANGES — never a single date,
 * never a certainty, never a claim that marriage will/won't happen, and it never
 * volunteers anything about a second marriage or assumes the reader's marital status.
 * When the reader has told us they are married (optional profile field) the card is
 * re-worded as partnership periods, never a forward "marriage window".
 * This matches the AI-astrologer / report guardrails (chatGuardrails.ts), which treat
 * such windows as "a period of heightened possibility, not a fixed certainty".
 */
import { useState } from 'react';
import { Link } from '@/components/seo/CanonicalLink';
import {
  windowsFor, lifeAreas, timeHorizons, type AheadWindow, type MahaPeriod, type LifeArea,
} from '@/lib/vedic/whatsAhead';
import { WHATS_AHEAD_IS_FREE } from '@/config/whatsAheadAccess';
import { TermTip } from '@/components/vedic/TermTip';
import { brandVar, ui } from '../../theme/palette';
import { planetHi, rangeHi, monYearHi } from '@/lib/vedic/reportHi';

const AREA_HI: Record<string, { label: string; note: string }> = {
  career: { label: 'करियर और काम', note: 'दसवें भाव के स्वामी और दसवें भाव में बैठे ग्रहों की दशाएँ।' },
  relationships: { label: 'रिश्ते', note: 'सातवें भाव के स्वामी, शुक्र और गुरु की दशाएँ।' },
  home: { label: 'घर और संपत्ति', note: 'चौथे भाव के स्वामी और चौथे भाव में बैठे ग्रहों की दशाएँ।' },
  health: { label: 'सेहत और ऊर्जा', note: 'लग्नेश, छठे भाव के स्वामी और सूर्य की दशाएँ।' },
  travel: { label: 'यात्रा और स्थान-परिवर्तन', note: 'तीसरे, नौवें और बारहवें भाव के स्वामियों की दशाएँ।' },
};
const HORIZON_HI: Record<string, string> = { 'Right now': 'अभी', 'In 1 month': '1 महीने बाद', 'In 6 months': '6 महीने बाद', 'In 1 year': '1 साल बाद' };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monYear = (iso: string) => { const d = new Date(iso); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
/** Windows are always shown as RANGES (month-year → month-year), never a single day. */
const rangeOf = (w: { start: string; end: string }) => `${monYear(w.start)} – ${monYear(w.end)}`;

function pickWindows(all: AheadWindow[]): { current: AheadWindow | null; upcoming: AheadWindow | null } {
  return {
    current: all.find(w => w.status === 'current') ?? null,
    upcoming: all.find(w => w.status === 'upcoming') ?? null,
  };
}

function AreaCard({ area, timeline, nowMs, married, hi }: { area: LifeArea; timeline: MahaPeriod[]; nowMs: number; married?: boolean; hi?: boolean }) {
  const wins = windowsFor(timeline, area.significators, nowMs);
  const { current, upcoming } = pickWindows(wins);
  const isRel = area.key === 'relationships';
  // Married (optional profile field): the same Venus / 7th-lord periods are read as
  // partnership periods — never a forward "marriage window".
  const marriedRel = isRel && married;
  if (hi) return (
    <div data-testid={`whatsahead-area-${area.key}`} data-significators={area.significators.join(',')} style={{ border: `1px solid var(--line, ${brandVar.line})`, borderRadius: 10, padding: '12px 14px' }}>
      <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{marriedRel ? 'रिश्ता और साझेदारी' : AREA_HI[area.key]?.label ?? area.label}</div>
      <p style={{ fontSize: 12, color: `var(--muted,${ui.mutedFallback})`, margin: '4px 0 8px' }}>{AREA_HI[area.key]?.note ?? area.note}</p>
      {current && <div style={{ fontSize: 13, color: 'var(--ink)' }}><strong style={{ color: 'var(--accent-text)' }}>अभी सक्रिय:</strong> {planetHi(current.planet)} की अवधि, {rangeHi(current)}</div>}
      {upcoming && <div style={{ fontSize: 13, color: 'var(--ink)', marginTop: 2 }}><strong>{marriedRel ? 'साझेदारी पर केंद्रित अगली अवधि:' : 'अगला अनुकूल समय:'}</strong> {planetHi(upcoming.planet)} की अवधि, {rangeHi(upcoming)}</div>}
      {!current && !upcoming && <div style={{ fontSize: 13, color: `var(--muted,${ui.mutedFallback})` }}>आगे कोई ख़ास प्रबल समय-खिड़की नहीं है — शांत दौर भी मायने रखते हैं।</div>}
      {marriedRel && <p data-testid="whatsahead-married-note" style={{ fontSize: 11.5, color: `var(--muted,${ui.mutedFallback})`, marginTop: 8, fontStyle: 'italic' }}>आप विवाहित हैं, इसलिए ये अवधियाँ आपके <strong>मौजूदा रिश्ते</strong> के लिए पढ़ी जाती हैं — ऐसे समय जो पारंपरिक रूप से सामंजस्य, साझा फ़ैसलों और पारिवारिक जीवन पर ज़ोर देते हैं। ये नए विवाह के बारे में नहीं हैं, और निश्चित भी नहीं।</p>}
      {isRel && !married && <p style={{ fontSize: 11.5, color: `var(--muted,${ui.mutedFallback})`, marginTop: 8, fontStyle: 'italic' }}>ये रिश्तों के लिए <strong>पारंपरिक रूप से अनुकूल समय-खिड़कियाँ</strong> हैं — बढ़ी हुई संभावना के दौर, कोई तय तारीख़ या निश्चितता नहीं। ज्योतिष यह वादा नहीं कर सकता कि कुछ होगा या ठीक कब होगा; इन्हें बस "योजना तैयार रखने लायक" समझें।</p>}
    </div>
  );
  return (
    <div data-testid={`whatsahead-area-${area.key}`} data-significators={area.significators.join(',')} style={{ border: `1px solid var(--line, ${brandVar.line})`, borderRadius: 10, padding: '12px 14px' }}>
      <div style={{ fontWeight: 700, color: 'var(--ink)' }}>{marriedRel ? 'Relationship & partnership' : area.label}</div>
      <p style={{ fontSize: 12, color: `var(--muted,${ui.mutedFallback})`, margin: '4px 0 8px' }}>{area.note}</p>
      {current && (
        <div style={{ fontSize: 13, color: 'var(--ink)' }}>
          <strong style={{ color: 'var(--accent-text)' }}>Active now:</strong> a {current.planet} period, {rangeOf(current)}
        </div>
      )}
      {upcoming && (
        <div style={{ fontSize: 13, color: 'var(--ink)', marginTop: 2 }}>
          <strong>{marriedRel ? 'Next partnership-focused period:' : 'Next favourable window:'}</strong> a {upcoming.planet} period, {rangeOf(upcoming)}
        </div>
      )}
      {!current && !upcoming && (
        <div style={{ fontSize: 13, color: `var(--muted,${ui.mutedFallback})` }}>No strongly-significant upcoming window on the books — the quieter stretches matter too.</div>
      )}
      {marriedRel && (
        <p data-testid="whatsahead-married-note" style={{ fontSize: 11.5, color: `var(--muted,${ui.mutedFallback})`, marginTop: 8, fontStyle: 'italic' }}>
          As you’re married, these periods are read for your <strong>existing partnership</strong> — times that traditionally emphasise harmony, shared decisions and family life. They are not about a new marriage, and they are not certainties.
        </p>
      )}
      {isRel && !married && (
        <p style={{ fontSize: 11.5, color: `var(--muted,${ui.mutedFallback})`, marginTop: 8, fontStyle: 'italic' }}>
          These are <strong>traditionally favourable windows</strong> for relationship matters — periods of heightened possibility, not a fixed date and not a certainty. Astrology can’t promise whether or exactly when anything happens; treat them as "worth having plans ready", nothing more.
        </p>
      )}
    </div>
  );
}

export interface WhatsAheadProps {
  /** 1-based Lagna sign (Mesha = 1 … Meena = 12), exactly as KundaliData.lagna.signIndex carries it. */
  lagnaSignIndex: number;
  planets: Array<{ name: string; house: number }>;
  dashaTimeline: MahaPeriod[];
  /** Override the free/paid default (defaults to the WHATS_AHEAD_IS_FREE setting). */
  free?: boolean;
  /** Optional marital status from the profile; 'married' → partnership wording. */
  maritalStatus?: 'single' | 'married' | 'not-said';
}

export function WhatsAhead({ lagnaSignIndex, planets, dashaTimeline, free, maritalStatus, lang = 'en' }: WhatsAheadProps & { lang?: 'en' | 'hi' }) {
  const hi = lang === 'hi';
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'area' | 'horizon'>('area');
  if (!dashaTimeline || dashaTimeline.length === 0) return null;

  const isFree = free ?? WHATS_AHEAD_IS_FREE;
  const nowMs = Date.now(); // Rule 13 — computed at view time, never baked in.
  const planetsInHouse = (h: number) => planets.filter(p => p.house === h).map(p => p.name);
  // lagnaSignIndex arrives 1-based (KundaliData); lifeAreas/houseLord want the 0-based rashi
  // index. Passing it unconverted shifted every house lord one sign forward (audit K1).
  const areas = lifeAreas(lagnaSignIndex - 1, planetsInHouse);
  const { horizons, lifetime } = timeHorizons(dashaTimeline, nowMs);

  return (
    <section data-testid="whats-ahead" style={{ marginTop: 16 }}>
      <button
        type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} data-testid="whats-ahead-toggle"
        style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', textAlign: 'left', padding: '12px 14px', borderRadius: 10, border: `1px solid var(--line,${brandVar.line})`, background: 'var(--paper)', cursor: 'pointer', fontWeight: 700, color: 'var(--ink)' }}
      >
        <span aria-hidden="true">{open ? '▾' : '▸'}</span>
        <span>{hi ? 'आगे क्या है — जीवन के क्षेत्र और समय के हिसाब से आपकी कुंडली' : <>What’s ahead — your chart by life area &amp; time horizon</>}</span>
      </button>

      {open && !isFree && (
        <div data-testid="whats-ahead-locked" style={{ marginTop: 10, border: `1px solid var(--line,${brandVar.line})`, borderRadius: 10, padding: 14, fontSize: 13, color: 'var(--ink)' }}>
          "What’s ahead" is part of the full report. It re-presents your real Dasha timeline by life area and time horizon.
          <div style={{ marginTop: 8 }}><Link className="btn" to="/birthday-report/gift/">See the full report →</Link></div>
        </div>
      )}

      {open && isFree && (
        <div style={{ marginTop: 10 }}>
          <p style={{ fontSize: 12.5, color: `var(--muted,${ui.mutedFallback})`, margin: '0 0 10px' }}>
            {hi ? <>ऊपर दिखाई गई वही विंशोत्तरी दशाएँ, इस हिसाब से कि वे किसे छूती हैं और कब। ये पारंपरिक समय-<em>खिड़कियाँ</em> हैं — आगे के लिए मार्गदर्शन, कभी गारंटी नहीं।</> : <>The same Vimshottari periods shown above, organised by what they touch and when. These are classical
            timing <em>windows</em> — forward-looking guidance, never guarantees.</>}
          </p>
          <div role="tablist" aria-label="What's ahead views" style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <button type="button" role="tab" aria-selected={tab === 'area'} data-testid="whatsahead-tab-area" onClick={() => setTab('area')}
              style={{ padding: '6px 12px', borderRadius: 999, border: `1px solid var(--line,${brandVar.line})`, background: tab === 'area' ? 'var(--accent)' : 'transparent', color: tab === 'area' ? 'white' : 'var(--ink)', cursor: 'pointer', fontSize: 13 }}>{hi ? 'जीवन के क्षेत्र से' : 'By life area'}</button>
            <button type="button" role="tab" aria-selected={tab === 'horizon'} data-testid="whatsahead-tab-horizon" onClick={() => setTab('horizon')}
              style={{ padding: '6px 12px', borderRadius: 999, border: `1px solid var(--line,${brandVar.line})`, background: tab === 'horizon' ? 'var(--accent)' : 'transparent', color: tab === 'horizon' ? 'white' : 'var(--ink)', cursor: 'pointer', fontSize: 13 }}>{hi ? 'समय के हिसाब से' : 'By time horizon'}</button>
          </div>

          {tab === 'area' && (
            <div style={{ display: 'grid', gap: 10 }}>
              {areas.map(a => <AreaCard key={a.key} area={a} timeline={dashaTimeline} nowMs={nowMs} married={maritalStatus === 'married'} hi={hi} />)}
            </div>
          )}

          {tab === 'horizon' && (
            <div style={{ display: 'grid', gap: 10 }}>
              {horizons.map(h => (
                <div key={h.label} data-testid={`whatsahead-horizon-${h.label.replace(/\s+/g, '-').toLowerCase()}`} style={{ border: `1px solid var(--line,${brandVar.line})`, borderRadius: 10, padding: '10px 14px', fontSize: 13, color: 'var(--ink)' }}>
                  <strong>{hi ? HORIZON_HI[h.label] ?? h.label : h.label}:</strong>{' '}
                  {hi ? (h.maha ? `${planetHi(h.maha)} महादशा${h.antar ? ` · ${planetHi(h.antar)} अंतर्दशा` : ''}${h.pratyantar ? ` · ${planetHi(h.pratyantar)} प्रत्यंतर` : ''}${h.sookshma ? ` · ${planetHi(h.sookshma)} सूक्ष्म` : ''}` : 'गणना की गई अवधि से आगे') : h.maha
                    ? <>{h.maha} Mahadasha{h.antar ? ` · ${h.antar} Antardasha` : ''}{h.pratyantar ? ` · ${h.pratyantar} Pratyantar` : ''}{h.sookshma ? ` · ${h.sookshma} Sookshma` : ''}</>
                    : 'beyond the computed timeline'}
                </div>
              ))}
              <div style={{ border: `1px solid var(--line,${brandVar.line})`, borderRadius: 10, padding: '10px 14px' }}>
                <div style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 6 }}>{hi ? <>पूरे जीवन की झलक — आपकी <TermTip id="mahadasha" lang="hi">महादशा</TermTip> का क्रम</> : <>Lifetime overview — your <TermTip id="mahadasha">Mahadasha</TermTip> sequence</>}</div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--ink)' }}>
                  {lifetime.map((m, i) => (
                    <li key={i}>{hi ? `${planetHi(m.lord)}: ${monYearHi(m.start)} – ${monYearHi(m.end)}` : `${m.lord}: ${monYear(m.start)} – ${monYear(m.end)}`}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <p style={{ fontSize: 11, color: `var(--muted,${ui.mutedFallback})`, marginTop: 10 }}>
            {hi ? 'ये वही विंशोत्तरी अवधियाँ हैं जो पूरी कुंडली में इस्तेमाल होती हैं। सटीक दिन नहीं, महीनों की सीमा के रूप में दिखाई गई हैं।' : 'Windows are the same computed Vimshottari periods used throughout your chart. Shown as month ranges, not exact days.'}
          </p>
        </div>
      )}
    </section>
  );
}

export default WhatsAhead;
