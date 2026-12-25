/**
 * Muhurat (auspicious timing) finder (Part I.9; expanded in Part AI).
 * Reuses the validated engine's Sun/Moon positions → Panchang → auspicious-day
 * scoring. Part AI adds: a fuller occasion list (marriage, griha pravesh, vehicle,
 * naming, vidyarambh, engagement …), a REQUIRED location so the Panchang is
 * computed in the user's own timezone, a custom start date + look-ahead range
 * (capped at 180 days), and plain-language glosses for the Panchang jargon.
 */
import { useState } from 'react';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { TermTip } from '@/components/vedic/TermTip';
import { MUHURAT_OCCASIONS, type MuhuratPurpose } from '@/lib/vedic/panchang';
import { geocodeCity, type GeoResult } from '@/services/geocoding';
import { formatUtcOffset } from '@/lib/timezone/birthTimezone';
import { TrustStrip } from '@/components/paj/TrustStrip';
import { Link } from '@/components/seo/CanonicalLink';
import { MUHURAT_YEAR_META, MUHURAT_YEAR_META_HI, MUHURAT_YEAR_YEARS } from '@/lib/muhuratYearMeta.js';

interface Day { date: string; weekday: string; nakshatra: string; tithiName: string; paksha: string; yoga: string; rahuKalam: { start: string; end: string }; score: number; reasons: string[]; auspicious: boolean; polar?: 'day' | 'night' }

// Look-ahead choices — custom range capped at 180 days (Part AI).
const RANGES = [30, 60, 90, 120, 180] as const;

export default function MuhuratPage() {
  const [purpose, setPurpose] = useState<MuhuratPurpose>('marriage');
  const [days, setDays] = useState(90);
  const [from, setFrom] = useState(''); // empty = today
  const [cityQuery, setCityQuery] = useState('');
  const [city, setCity] = useState<GeoResult | null>(null);
  const [options, setOptions] = useState<GeoResult[]>([]);
  const [result, setResult] = useState<Day[] | null>(null);
  const [methodology, setMethodology] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [polar, setPolar] = useState(false);

  const onCity = async (v: string) => {
    setCityQuery(v); setCity(null);
    if (v.trim().length >= 3) { try { setOptions(await geocodeCity(v)); } catch { setOptions([]); } }
    else setOptions([]);
  };
  const pickCity = (c: GeoResult) => { setCity(c); setCityQuery(c.label); setOptions([]); };

  const find = async () => {
    if (!city) return;
    setLoading(true); setFailed(false); setResult(null); setPolar(false);
    try {
      // fix-timezone-accuracy: send the place; the server applies the DST-correct offset for the start date.
      const params = new URLSearchParams({ purpose, days: String(days), tz: String(city.utcOffset), lat: String(city.lat), lon: String(city.lon), tzv: '2' });
      if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) params.set('from', from);
      const res = await fetch(`/api/muhurat?${params.toString()}`);
      if (!res.ok) throw new Error('unavailable');
      const data = await res.json();
      setResult(data.auspicious as Day[]);
      setMethodology(data.methodology || '');
      setPolar(!!data.polar);
    } catch { setFailed(true); } finally { setLoading(false); }
  };
  const fmt = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="muhurat-page"
      seo={(
        <SEO title="Muhurat Finder — Auspicious Dates (Panchang) | BornClock"
          description="Find auspicious Muhurat dates for marriage, house-warming, business, a vehicle, naming or travel — by Tithi, Nakshatra, Yoga and weekday for your own location, with the Rahu Kalam window to avoid."
          canonicalUrl="/muhurat" ogType="website" />
      )}
      breadcrumb={{ trail: [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }], current: 'Muhurat Finder', edition: 'Panchang · auspicious timing' }}
      footer={{
        tagline: 'Auspicious dates from the Panchang, computed for your own location and timezone.',
        nav: [
          { label: 'Vedic Astrology', to: '/vedic-astrology/' },
          { label: 'Kundali', to: '/kundali/' },
          { label: 'Sade Sati', to: '/sade-sati/' },
          { label: 'Gemstones', to: '/gemstones/' },
          { label: 'Privacy', to: '/privacy/' },
        ],
        note: '© 2026 BornClock · Vedic astrology, computed with care.',
      }}
    >
        <section className="section">
          <div className="section-head">
            <div><span className="eyebrow">Panchang</span><h1>Muhurat Finder.</h1></div>
            <p>Auspicious dates for a specific occasion, chosen by the Panchang (<TermTip id="tithi">Tithi</TermTip>, <TermTip id="nakshatra">Nakshatra</TermTip>, <TermTip id="panchangYoga">Yoga</TermTip> and weekday) for your location — each day shows the <TermTip id="rahuKalam">Rahu Kalam</TermTip> window to avoid.</p>
          </div>

        {/* Batch 9b: ready-made year lists (precomputed) for the most-searched occasions. */}
        <nav aria-label="Muhurat dates by year" data-testid="muhurat-year-links" className="rounded-xl border border-border p-4 mb-4 text-sm">
          <h2 className="font-semibold text-foreground mb-2">Muhurat dates by year</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {Object.keys(MUHURAT_YEAR_META).map(slug => ({ slug, m: MUHURAT_YEAR_META[slug] })).map(({ slug, m }) => (
              <li key={slug} className="text-foreground">
                {m.short}:{' '}
                {MUHURAT_YEAR_YEARS.map((y, i) => (
                  <span key={y}>{i > 0 && ' · '}<Link to={`/muhurat/${slug}/${y}`} className="text-primary underline">{m.short} muhurat {y}</Link></span>
                ))}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-muted-foreground" data-testid="muhurat-year-links-hi">
            हिंदी में:{' '}
            {Object.keys(MUHURAT_YEAR_META_HI).map((slug, i) => (
              <span key={slug}>{i > 0 && ' · '}<Link to={`/hi/muhurat/${slug}/2027`} className="text-primary underline">{MUHURAT_YEAR_META_HI[slug].short} मुहूर्त 2027</Link></span>
            ))}
          </p>
        </nav>

        <TrustStrip claim="Your Panchang is computed for your exact location — the right timings shift from city to city, so we never guess." href="/how-it-works/#vedic" />
        <div className="rounded-xl border border-border bg-card/60 p-5 space-y-4" style={{ marginTop: 16 }}>
          <div>
            <label className="block text-xs text-muted-foreground mb-1" htmlFor="muhurat-purpose">Occasion</label>
            <select id="muhurat-purpose" aria-label="Occasion" data-testid="muhurat-purpose" value={purpose} onChange={e => setPurpose(e.target.value as MuhuratPurpose)}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground">
              {MUHURAT_OCCASIONS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </div>

          {/* Required location — the Panchang day is computed in this location's timezone. */}
          <div className="relative">
            <label className="block text-xs text-muted-foreground mb-1" htmlFor="muhurat-city">Location <span className="text-amber-700">(required)</span></label>
            <input id="muhurat-city" data-testid="muhurat-city" type="text" value={cityQuery}
                   onChange={e => onCity(e.target.value)} placeholder="e.g. Delhi, London, New York"
                   className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground" />
            {options.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-border rounded-lg shadow-lg max-h-56 overflow-auto">
                {options.map((o, i) => (
                  <button key={i} type="button" data-testid="muhurat-city-option" onClick={() => pickCity(o)}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-brand-purple/10 text-gray-900">
                    {o.label}
                  </button>
                ))}
              </div>
            )}
            {city && <p className="mt-1 text-xs text-muted-foreground">Using {city.label} ({city.timezone}, {formatUtcOffset(city.utcOffset)} today) for the day’s Panchang.</p>}
            <p className="text-[11px] text-muted-foreground mt-1">
              City search © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap</a> contributors
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-muted-foreground mb-1" htmlFor="muhurat-from">Start from</label>
              <input id="muhurat-from" data-testid="muhurat-from" type="date" value={from} onChange={e => setFrom(e.target.value)}
                     className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground" />
              <p className="mt-1 text-[11px] text-muted-foreground">Leave blank for today.</p>
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1" htmlFor="muhurat-days">Look ahead</label>
              <select id="muhurat-days" aria-label="Look ahead" data-testid="muhurat-days" value={days} onChange={e => setDays(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground">
                {RANGES.map(r => <option key={r} value={r}>Next {r} days</option>)}
              </select>
            </div>
          </div>

          <button data-testid="muhurat-find-btn" onClick={find} disabled={loading || !city}
                  className="btn" style={{ width: '100%' }}>
            {loading ? 'Finding…' : !city ? 'Enter a location to search' : 'Find auspicious dates →'}
          </button>
        </div>

        {failed && <p className="text-sm text-muted-foreground mt-4">The service is temporarily unavailable. Please try again shortly.</p>}

        {result && (
          <div data-testid="muhurat-result" className="mt-6 space-y-3">
            {polar && (
              <div data-testid="muhurat-polar-warning" className="rounded-xl border-2 border-amber-500/60 bg-amber-50 text-amber-900 p-4 text-sm">
                <strong>A note about this location:</strong> it is at a polar latitude, and on some days in this range the
                Sun does not rise (polar night) or does not set (polar day). On those days there is no sunrise to read the
                Panchang at and no Rahu Kalam, so we read the Tithi and Nakshatra at 06:00 local time and show no Rahu Kalam.
              </div>
            )}
            {methodology && (
              <div data-testid="muhurat-methodology" className="rounded-xl border border-brand-purple/30 bg-brand-purple/40 p-4 text-sm text-foreground">
                <div className="font-semibold mb-1">How these dates are chosen</div>
                <p>{methodology}</p>
              </div>
            )}
            <div className="text-sm text-muted-foreground">{result.length} auspicious {result.length === 1 ? 'date' : 'dates'} found in the next {days} days.</div>
            {result.length === 0 && <p className="text-sm text-foreground">No strongly auspicious day in this window — try a longer range, or a general astrologer would look at your personal chart too.</p>}
            {result.map(d => (
              <div key={d.date} data-testid="muhurat-day" className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-foreground">{fmt(d.date)}</div>
                  <div className="text-xs px-2 py-0.5 rounded-full bg-emerald-600 text-white">auspicious</div>
                </div>
                <div className="text-sm text-foreground mt-1">{d.nakshatra} <TermTip id="panchangNakshatra">Nakshatra</TermTip> · {d.tithiName} (<TermTip id="tithi">Tithi</TermTip>) (<TermTip id="paksha">{d.paksha} Paksha</TermTip>) · {d.yoga} <TermTip id="panchangYoga">Yoga</TermTip></div>
                <div className="text-xs text-muted-foreground mt-1">{d.reasons.slice(0, 2).join(' · ')}</div>
                {d.polar
                  ? <div className="text-xs text-amber-700 mt-1">No sunrise or sunset at this place that day (polar {d.polar}), so there is no <TermTip id="rahuKalam">Rahu Kalam</TermTip>.</div>
                  : <div className="text-xs text-amber-700 mt-1">Avoid the <TermTip id="rahuKalam">Rahu Kalam</TermTip> window that day: {d.rahuKalam.start}–{d.rahuKalam.end} (local time).</div>}
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground mt-6">
          Scope: this evaluates each day’s Panchang at the real local sunrise for your chosen location (with that day’s clock offset, including daylight saving) and reports that day’s Rahu Kalam, worked out the same way as on our Panchang page. Finer intraday categories (<TermTip id="choghadiya">Choghadiya</TermTip>, <TermTip id="hora">Hora</TermTip>, exact-minute windows and personal-chart <TermTip id="chandrashtama">Chandrashtama</TermTip>) are a planned expansion. Treat Muhurat as classical guidance, not a guarantee.
        </p>
        </section>
    </PajPage>
  );
}
