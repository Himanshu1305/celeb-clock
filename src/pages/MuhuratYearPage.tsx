/**
 * Year muhurat lists — /muhurat/:type/:year (batch 9b).
 * Marriage, Griha Pravesh, vehicle purchase, Mundan and Naamkaran for 2026 and 2027.
 *
 * The lists are precomputed at build (scripts/gen-muhurat-years.mts → src/data/muhuratYears)
 * from the same Panchang engine as the daily Panchang and festival calendar; the New Delhi
 * list is in the file (prerendered), and the city picker recomputes the sunrise-to-sunrise
 * days in the browser for any other place (src/lib/vedic/muhuratYearDays.ts).
 * Criteria and their sources: src/lib/vedic/muhuratYear.ts (OCCASION_RULES).
 */
import { useEffect, useMemo, useState } from 'react';
import { ScrollTable } from '@/components/ScrollTable';
import { Navigate, useParams } from 'react-router-dom';
import { Link } from '@/components/seo/CanonicalLink';
import { ToolLayout } from '@/components/central';
import { SEO } from '@/components/SEO';
import { PageFAQ } from '@/components/PageFAQ';
import { TermTip } from '@/components/vedic/TermTip';
import { CityPicker } from '@/components/CityPicker';
import type { SavedCity } from '@/services/savedProfile';
import { PANCHANG_CITIES, sunriseSunset } from '@/lib/vedic/panchangDay';
import { resolveForPlace } from '@/lib/timezone/clientBirth';
import { windowsForPlace, clock, type MuhuratWindow, type YearMuhuratData } from '@/lib/vedic/muhuratYearDays';
import { MUHURAT_YEAR_META, MUHURAT_YEAR_META_HI, MUHURAT_YEAR_SLUGS, MUHURAT_YEAR_YEARS } from '@/lib/muhuratYearMeta.js';
import { muhuratYearFaqsHi, seasonLabelHi, seasonWordHi, niceDateHi } from '@/lib/vedic/muhuratYearContentHi';
import { NAKSHATRA_HI, TITHI_HI, PAKSHA_HI, WEEKDAY_HI, CITY_HI } from '@/lib/vedic/panchangHindi';
import { muhuratYearFaqs, type SeasonLabel } from '@/lib/vedic/muhuratYearContent';

type FileData = YearMuhuratData & { seasons: SeasonLabel[]; delhi: MuhuratWindow[] };
const FILES = import.meta.glob<FileData>('../data/muhuratYears/*.json', { import: 'default' });

const NAK = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishtha', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
const TITHI = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima'];
const tithiName = (i: number) => (i === 29 ? 'Amavasya' : i === 14 ? 'Purnima' : `${i < 15 ? 'Shukla' : 'Krishna'} ${TITHI[i % 15]}`);
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const GMONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const niceDateEn = (iso: string, withYear = false) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' });
const MONTHS_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const tithiNameHi = (i: number) => (i === 29 ? 'अमावस्या' : i === 14 ? 'पूर्णिमा' : `${PAKSHA_HI[i < 15 ? 'Shukla' : 'Krishna']} ${TITHI_HI[TITHI[i % 15]]}`);

interface Place { name: string; lat: number; lon: number; builtIn: boolean }
const DELHI: Place = { name: 'New Delhi', lat: 28.6139, lon: 77.2090, builtIn: true };

function todayIst(): string { return new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10); }

export default function MuhuratYearPage({ lang = 'en' }: { lang?: 'en' | 'hi' } = {}) {
  const hi = lang === 'hi';
  const base = hi ? '/hi/muhurat' : '/muhurat';
  const niceDate = hi ? niceDateHi : niceDateEn;
  const nakName = (n: number) => (hi ? NAKSHATRA_HI[NAK[n]] ?? NAK[n] : NAK[n]);
  const tName = hi ? tithiNameHi : tithiName;
  const wName = (d: number) => (hi ? WEEKDAY_HI[WEEKDAY[d]] : WEEKDAY[d]);
  const monthName = (i: number) => (hi ? MONTHS_HI[i] : GMONTHS[i]);
  const { type: slug = '', year: yearParam = '' } = useParams<{ type: string; year: string }>();
  const year = Number(yearParam);
  const kind = (MUHURAT_YEAR_SLUGS as Record<string, string>)[slug];
  const meta = hi ? MUHURAT_YEAR_META_HI[slug] : MUHURAT_YEAR_META[slug];
  const valid = !!kind && !!meta && MUHURAT_YEAR_YEARS.includes(year);

  const [file, setFile] = useState<FileData | null>(null);
  const [place, setPlace] = useState<Place>(DELHI);
  const [picked, setPicked] = useState<SavedCity | null>(null);
  const [placeWindows, setPlaceWindows] = useState<MuhuratWindow[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!valid) return;
    let live = true;
    setFile(null);
    const load = FILES[`../data/muhuratYears/${kind}-${year}.json`];
    if (load) load().then(f => { if (live) setFile(f); });
    return () => { live = false; };
  }, [valid, kind, year]);

  // Recompute the sunrise-to-sunrise days for any place other than New Delhi.
  useEffect(() => {
    if (!file || (place.builtIn && place.name === DELHI.name)) { setPlaceWindows(null); return; }
    setBusy(true);
    const t = setTimeout(() => {
      const tzOf = (iso: string) => {
        if (place.builtIn) return 5.5;
        try { return resolveForPlace(iso, '12:00', { lat: place.lat, lon: place.lon }).utcOffsetHours; } catch { return 0; }
      };
      const sun = (iso: string) => {
        const r = sunriseSunset(new Date(iso + 'T12:00:00Z'), place.lat, place.lon, tzOf(iso));
        return { rise: r.rise.getTime(), set: r.set.getTime(), nextRise: r.nextRise.getTime() };
      };
      setPlaceWindows(windowsForPlace(file, sun, tzOf));
      setBusy(false);
    }, 20);
    return () => clearTimeout(t);
  }, [file, place]);

  const windows = placeWindows ?? file?.delhi ?? [];
  const tzFor = (iso: string) => {
    if (place.builtIn) return 5.5;
    try { return resolveForPlace(iso, '12:00', { lat: place.lat, lon: place.lon }).utcOffsetHours; } catch { return 0; }
  };

  const today = todayIst();
  const byMonth = useMemo(() => {
    const m: MuhuratWindow[][] = Array.from({ length: 12 }, () => []);
    for (const w of windows) m[Number(w.date.slice(5, 7)) - 1].push(w);
    return m;
  }, [windows]);
  const dayCount = (list: MuhuratWindow[]) => new Set(list.map(w => w.date)).size;

  if (!valid) return <Navigate to={hi ? '/hi/panchang/' : '/muhurat/'} replace />;
  const placeLabel = hi ? (place.builtIn ? (place.name === DELHI.name ? 'दिल्ली' : CITY_HI[PANCHANG_CITIES.find(c => c.name === place.name)?.slug ?? ''] ?? place.name) : place.name) : place.name;

  const totalDays = dayCount(windows);
  const upcoming = windows.filter(w => w.date >= today);
  const isPartlyPast = year === Number(today.slice(0, 4));
  const allPast = year < Number(today.slice(0, 4));
  const pastMonths = isPartlyPast ? byMonth.map((l, i) => ({ i, l })).filter(x => `${year}-${String(x.i + 1).padStart(2, '0')}` < today.slice(0, 7)) : [];
  const currentMonths = byMonth.map((l, i) => ({ i, l })).filter(x => allPast ? false : !isPartlyPast || `${year}-${String(x.i + 1).padStart(2, '0')}` >= today.slice(0, 7));
  const nextYear = MUHURAT_YEAR_YEARS.includes(year + 1) ? year + 1 : null;
  const otherSlugs = Object.keys(MUHURAT_YEAR_SLUGS).filter(s => s !== slug);
  const faqs = hi ? muhuratYearFaqsHi(slug, year, file?.seasons ?? []) : muhuratYearFaqs(slug, year, file?.seasons ?? []);
  const next5 = upcoming.length ? upcoming.slice(0, 5) : [];
  const hreflang = [{ lang: 'en', url: `https://bornclock.com/muhurat/${slug}/${year}/` }, { lang: 'hi', url: `https://bornclock.com/hi/muhurat/${slug}/${year}/` }];

  const table = (list: MuhuratWindow[], testid: string) => (
    <ScrollTable label={hi ? 'मुहूर्त की तारीखें और समय' : 'Muhurat dates and times'}>
      <table className="w-full text-sm border-collapse" data-testid={testid}>
        <thead>
          <tr className="text-left text-muted-foreground border-b border-border">
            <th className="py-1.5 pr-3 font-medium">{hi ? 'तारीख' : 'Date'}</th>
            <th className="py-1.5 pr-3 font-medium">{hi ? 'दिन' : 'Day'}</th>
            <th className="py-1.5 pr-3 font-medium">{hi ? 'समय' : 'Time window'}</th>
            <th className="py-1.5 pr-3 font-medium">{hi ? 'नक्षत्र' : 'Nakshatra'}</th>
            <th className="py-1.5 font-medium">{hi ? 'तिथि' : 'Tithi'}</th>
          </tr>
        </thead>
        <tbody>
          {list.map((w, i) => {
            const tz = tzFor(w.date);
            const s = clock(w.start, w.date, tz), e = clock(w.end, w.date, tz);
            return (
              <tr key={i} className="border-b border-border/60 align-top" data-testid="muhurat-year-row">
                <td className="py-1.5 pr-3 whitespace-nowrap font-medium text-foreground">{niceDate(w.date)}</td>
                <td className="py-1.5 pr-3 text-muted-foreground">{wName(w.weekday)}</td>
                <td className="py-1.5 pr-3 whitespace-nowrap tabular-nums text-foreground">
                  {s.hhmm}{s.nextDay ? (hi ? ' (अगले दिन)' : ' (next day)') : ''} – {e.hhmm}{e.nextDay ? (hi ? ' (अगले दिन)' : ' (next day)') : ''}
                </td>
                <td className="py-1.5 pr-3 text-foreground">{w.nakshatras.map(nakName).join(', ')}</td>
                <td className="py-1.5 text-foreground">{w.tithis.map(tName).join(', ')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </ScrollTable>
  );

  const monthBlock = ({ i, l }: { i: number; l: MuhuratWindow[] }) => (
    <div key={i} className="mb-6" data-testid="muhurat-year-month">
      <h3 className="font-semibold text-foreground mb-2 border-b border-border pb-1">
        {monthName(i)} {year} <span className="text-sm font-normal text-muted-foreground">· {hi ? (dayCount(l) === 0 ? 'कोई तारीख नहीं' : `${dayCount(l)} दिन`) : dayCount(l) === 0 ? 'no dates' : `${dayCount(l)} ${dayCount(l) === 1 ? 'day' : 'days'}`}</span>
      </h3>
      {l.length > 0 ? table(l, `muhurat-year-table-${i + 1}`) : <p className="text-sm text-muted-foreground">{hi ? `इस महीने ${meta.short} का कोई मुहूर्त नहीं${seasonNoteFor(file?.seasons ?? [], year, i, true)}।` : <>No {meta.short.toLowerCase()} muhurat this month{seasonNoteFor(file?.seasons ?? [], year, i)}.</>}</p>}
    </div>
  );

  return (
    <ToolLayout
      theme="vedic"
      testId="muhurat-year"
      seo={<SEO title={meta.title(year)} description={meta.description(year)} canonicalUrl={`${base}/${slug}/${year}`} ogImage="https://bornclock.com/og/vedic.png" hreflang={hreflang} />}
      breadcrumb={hi
        ? { trail: [{ label: 'पंचांग', to: '/hi/panchang/' }], current: `${meta.short} मुहूर्त ${year}` }
        : { trail: [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }, { label: 'Muhurat', to: '/muhurat/' }], current: `${meta.short} ${year}` }}
      footer={hi
        ? { tagline: 'पंचांग से निकाली गई मुहूर्त की तारीखें।', nav: [{ label: 'आज का पंचांग', to: '/hi/panchang/' }, { label: 'कुंडली मिलान', to: '/hi/kundli-milan/' }, { label: 'English version', to: `/muhurat/${slug}/${year}/` }], note: 'ये तारीखें पंचांग के आधार पर मार्गदर्शन के लिए हैं; बड़े संस्कार के लिए पंडित जी लग्न और आपकी कुंडली भी देखते हैं।' }
        : { tagline: 'Muhurat dates computed from the Panchang.', nav: [{ label: 'Muhurat Finder', to: '/muhurat/' }, { label: `Festivals ${year}`, to: `/festivals/${year}` }, { label: 'Daily Panchang', to: '/panchang/' }, { label: 'Kundali Matching', to: '/kundali-match/' }, { label: 'हिंदी में देखें', to: `/hi/muhurat/${slug}/${year}/` }], note: 'Panchang-based dates for guidance; for an important ceremony, a family priest or astrologer also checks the Lagna and your own chart.' }}
      eyebrow={hi ? 'पंचांग · मुहूर्त' : 'Panchang · muhurat'}
      h1={meta.h1(year)}
      lead={file
        ? <span data-testid="muhurat-year-lead">{hi
          ? `${year} में ${placeLabel} के लिए ${meta.name} के ${totalDays} शुभ दिन${isPartlyPast ? ` — ${niceDate(today, true)} से आगे ${dayCount(upcoming)} दिन बाकी` : ''}।`
          : `${totalDays} auspicious ${meta.name} ${totalDays === 1 ? 'day' : 'days'} in ${year} for ${place.name}${isPartlyPast ? ` — ${dayCount(upcoming)} still ahead from ${niceDate(today, true)}` : ''}.`}</span>
        : hi ? `${year} में ${meta.name} की शुभ तारीखें, महीने के हिसाब से।` : `Auspicious ${meta.name} dates in ${year}, month by month.`}
    >
      <section className="section">
        <div className="container mx-auto px-4 py-6 max-w-4xl">

          {(isPartlyPast || allPast) && nextYear && (
            <div className="rounded-xl border border-primary/30 bg-primary/10 p-4 mb-6 text-sm" data-testid="muhurat-year-next">
              <strong className="text-foreground">{hi ? 'आगे की योजना?' : 'Planning ahead?'}</strong>{' '}
              <span className="text-muted-foreground">{hi ? `${year} का ज़्यादातर हिस्सा बीत चुका है — ${nextYear} की पूरी सूची तैयार है।` : `Most of ${year} has passed — the full year of dates for ${nextYear} is ready.`}</span>{' '}
              <Link to={`${base}/${slug}/${nextYear}`} className="text-primary font-semibold underline">{meta.short} {hi ? 'मुहूर्त' : 'muhurat'} {nextYear} →</Link>
            </div>
          )}

          {/* Answer first: the next few auspicious dates (AEO). */}
          {file && next5.length > 0 && (
            <div className="rounded-xl border border-border bg-background/60 p-4 mb-6" data-testid="muhurat-year-next5">
              <h2 className="font-semibold text-foreground mb-2">{hi ? `अगले शुभ ${meta.short} मुहूर्त (${placeLabel})` : `Next auspicious ${meta.short.toLowerCase()} dates (${place.name})`}</h2>
              <ul className="text-sm space-y-1">
                {next5.map((w, i) => {
                  const tz = tzFor(w.date);
                  const st = clock(w.start, w.date, tz), en = clock(w.end, w.date, tz);
                  return (
                    <li key={i} className="text-muted-foreground">
                      <strong className="text-foreground">{niceDate(w.date, true)}, {wName(w.weekday)}</strong> — {st.hhmm}{st.nextDay ? (hi ? ' (अगले दिन)' : ' (next day)') : ''} {hi ? 'से' : 'to'} {en.hhmm}{en.nextDay ? (hi ? ' (अगले दिन)' : ' (next day)') : ''}, {w.nakshatras.map(nakName).join(', ')}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* City — times are for the place's own sunrise-to-sunrise day. */}
          <div className="rounded-xl border border-border bg-background/60 p-4 mb-6 space-y-3" data-testid="muhurat-year-city">
            {hi
              ? <p className="text-sm text-muted-foreground">नीचे का समय <strong className="text-foreground">{placeLabel}</strong>{place.builtIn ? ' (भारतीय समय)' : ' (वहां का समय)'} के लिए है। हर हिंदू दिन स्थानीय सूर्योदय से अगले सूर्योदय तक चलता है, इसलिए शहर बदलने पर समय बदलता है — अपना शहर चुनें।</p>
              : <p className="text-sm text-muted-foreground">Times below are for <strong className="text-foreground">{place.name}</strong>{place.builtIn ? ' (IST)' : ' (local time)'}. Muhurat times change from city to city because each Hindu day runs from local sunrise to the next sunrise — choose your city to recompute.</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="text-muted-foreground">{hi ? 'शहर' : 'City'}</span>
                <select
                  data-testid="muhurat-year-city-select"
                  aria-label={hi ? 'शहर चुनें' : 'Choose a city'}
                  value={place.builtIn ? place.name : ''}
                  onChange={e => {
                    const c = PANCHANG_CITIES.find(x => x.name === e.target.value);
                    if (e.target.value === DELHI.name) { setPlace(DELHI); setPicked(null); }
                    else if (c) { setPlace({ name: c.name, lat: c.lat, lon: c.lon, builtIn: true }); setPicked(null); }
                  }}
                  className="mt-1 w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground"
                >
                  {!place.builtIn && <option value="">{place.name}</option>}
                  <option value={DELHI.name}>New Delhi</option>
                  {[...PANCHANG_CITIES].filter(c => c.slug !== 'delhi').sort((a, b) => a.name.localeCompare(b.name)).map(c => <option key={c.slug} value={c.name}>{c.name}, {c.state}</option>)}
                </select>
              </label>
              <div className="block text-sm">
                <span className="text-muted-foreground">{hi ? 'या कोई भी जगह खोजें' : 'Or search any place'}</span>
                <div className="mt-1">
                  <CityPicker testid="muhurat-year-place-search" mode="place" value={picked} placeholder={hi ? 'शहर या कस्बे का नाम लिखें (जैसे Sagar)' : 'Type a town or city (e.g. Sagar)'} ariaLabel={hi ? 'कोई भी जगह खोजें' : 'Search any place'}
                    onPick={c => { setPicked(c); if (c) setPlace({ name: c.name, lat: c.lat, lon: c.lon, builtIn: false }); }} />
                </div>
              </div>
            </div>
            {busy && <p className="text-sm text-muted-foreground" role="status">{hi ? `${placeLabel} के लिए तारीखें निकाली जा रही हैं…` : `Working out the dates for ${place.name}…`}</p>}
          </div>

          {!file && <p className="text-sm text-muted-foreground" role="status">{hi ? `${year} की तारीखें आ रही हैं…` : `Loading the ${year} dates…`}</p>}

          {file && (
            <>
              <h2 className="font-semibold text-foreground mb-3 text-lg">{hi ? `${meta.short} मुहूर्त ${year}, महीने के हिसाब से` : `${meta.short} muhurat dates ${year}, month by month`}</h2>
              {allPast && <p className="text-sm text-muted-foreground mb-4">{hi ? 'ये सभी तारीखें अब बीत चुकी हैं।' : 'All of these dates are now in the past.'}</p>}
              {currentMonths.map(monthBlock)}

              {(pastMonths.length > 0 || allPast) && (
                <details className="rounded-xl border border-border p-4 mb-8" data-testid="muhurat-year-past">
                  <summary className="cursor-pointer text-sm font-medium text-foreground">
                    {hi ? `${year} की बीती तारीखें: ` : `Earlier in ${year} (past dates): `}{(allPast ? byMonth.map((l, i) => ({ i, l })) : pastMonths).map(x => `${hi ? MONTHS_HI[x.i] : GMONTHS[x.i].slice(0, 3)} ${dayCount(x.l)}`).join(' · ')}
                  </summary>
                  <div className="mt-4">{(allPast ? byMonth.map((l, i) => ({ i, l })) : pastMonths).map(monthBlock)}</div>
                </details>
              )}

              {/* Why some months are empty — the seasonal bars, with their dates. */}
              {file.seasons.length > 0 && (
                <div className="rounded-xl border border-border p-4 mb-8 text-sm" data-testid="muhurat-year-seasons">
                  <h2 className="font-semibold text-foreground mb-2">{hi ? 'कुछ महीनों में तारीखें क्यों नहीं हैं' : 'Why some months have no dates'}</h2>
                  <ul className="space-y-1.5">
                    {file.seasons.filter(s => s.to >= `${year}-01-01` && s.from <= `${year}-12-31`).map((s, i) => (
                      <li key={i} className="text-muted-foreground">
                        <strong className="text-foreground">{niceDate(s.from, true)} – {niceDate(s.to, true)}:</strong> {hi ? seasonLabelHi(s) : s.label}
                        {!hi && s.kind === 'kharmas' && <> (<TermTip id="kharmas">Kharmas</TermTip>)</>}
                        {!hi && s.kind === 'chaturmas' && <> (<TermTip id="chaturmas">Chaturmas</TermTip>)</>}
                        {!hi && s.kind === 'asta' && <> (<TermTip id="taraAsta">Asta</TermTip>)</>}
                        {!hi && s.kind === 'adhik' && <> (<TermTip id="adhikMaas">Adhik Maas</TermTip>)</>}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted-foreground mt-2">{hi ? 'तारीखें भारत (IST) के लिए हैं। जो अवधि किसी दिन के कुछ हिस्से को भी छूती है, वह पूरा सूर्योदय-से-सूर्योदय दिन हटा देती है।' : 'Dates are for India (IST). A period that touches part of a day rules that whole sunrise-to-sunrise day out.'}</p>
                </div>
              )}
            </>
          )}

          {hi ? <CriteriaHi slug={slug} /> : <Criteria slug={slug} />}

          <PageFAQ items={faqs} />

          <div className="rounded-xl border border-border p-4 mb-8 text-sm" data-testid="muhurat-year-links">
            <h2 className="font-semibold text-foreground mb-2">{hi ? 'और मुहूर्त' : 'More muhurat dates'}</h2>
            <ul className="flex flex-wrap gap-2">
              {MUHURAT_YEAR_YEARS.filter(y => y !== year).map(y => (
                <li key={y}><Link to={`${base}/${slug}/${y}`} className="inline-block px-3 py-1.5 rounded-lg border border-border hover:bg-primary/5 text-foreground">{meta.short} {y}</Link></li>
              ))}
              {otherSlugs.map(s => (
                <li key={s}><Link to={`${base}/${s}/${year}`} className="inline-block px-3 py-1.5 rounded-lg border border-border hover:bg-primary/5 text-foreground">{(hi ? MUHURAT_YEAR_META_HI : MUHURAT_YEAR_META)[s].short} {year}</Link></li>
              ))}
            </ul>
          </div>

          {hi ? (
            <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 text-center">
              <p className="text-muted-foreground mb-3">शादी से पहले कुंडली मिलान करें, या आज का पंचांग देखें।</p>
              <div className="flex flex-wrap gap-3 justify-center">
                <Link to="/hi/kundli-milan/" className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-lg px-6 py-3 font-semibold">कुंडली मिलान →</Link>
                <Link to="/hi/panchang/" className="inline-flex items-center gap-2 border border-border rounded-lg px-6 py-3 font-semibold text-foreground">आज का पंचांग →</Link>
              </div>
            </div>
          ) : (
          <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 text-center">
            <p className="text-muted-foreground mb-3">Need a date for something else, or a custom range? Use the Muhurat Finder, or see the festivals of {year}.</p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/muhurat/" className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-lg px-6 py-3 font-semibold">Muhurat Finder →</Link>
              <Link to={`/festivals/${year}`} className="inline-flex items-center gap-2 border border-border rounded-lg px-6 py-3 font-semibold text-foreground">Festivals {year} →</Link>
            </div>
          </div>
          )}
        </div>
      </section>
    </ToolLayout>
  );
}

/** Short reason for an empty month, from the seasonal bars that cover most of it. */
function seasonNoteFor(seasons: SeasonLabel[], year: number, monthIdx: number, hi = false): string {
  const mid = `${year}-${String(monthIdx + 1).padStart(2, '0')}-15`;
  const hit = seasons.filter(s => s.from <= mid && s.to >= mid);
  if (hit.length === 0) return '';
  if (hi) return ` — ${[...new Set(hit.map(seasonWordHi))].join(', ')}`;
  const words = hit.map(s => s.kind === 'kharmas' ? 'Kharmas' : s.kind === 'chaturmas' ? 'Chaturmas' : s.kind === 'adhik' ? 'the Adhik (leap) month' : s.kind === 'asta' ? (s.label.startsWith('Shukra') ? 'Shukra Asta' : 'Guru Asta') : s.kind === 'lunar' ? s.label.replace(' lunar month', ' month') : s.label);
  return ` — ${[...new Set(words)].join(', ')}`;
}

/** Plain-language criteria per occasion (what the list checks). */
function Criteria({ slug }: { slug: string }) {
  const box = (children: React.ReactNode) => (
    <div className="rounded-xl border border-border p-4 mb-8 text-sm text-muted-foreground space-y-2" data-testid="muhurat-year-criteria">
      <h2 className="font-semibold text-foreground">How these dates are chosen</h2>
      {children}
      <p>Everything is computed from the real sidereal (<TermTip id="ayanamsa">Lahiri</TermTip>) positions of the Sun and Moon — the same engine as our daily <Link to="/panchang/" className="underline">Panchang</Link> — for each place’s own sunrise-to-sunrise day. Windows shorter than 5 minutes are dropped. <Link to="/how-it-works/#vedic" className="underline">How we calculate this →</Link></p>
    </div>
  );
  const common = <>This is the <em>Panchang Shuddhi</em> step: the day’s <TermTip id="tithi">Tithi</TermTip>, <TermTip id="panchangNakshatra">Nakshatra</TermTip>, <TermTip id="panchangYoga">Yoga</TermTip>, <TermTip id="karana">Karana</TermTip> and weekday must all be suitable at the same time.</>;
  switch (slug) {
    case 'marriage': return box(<>
      <p>{common} The time window is the stretch of the day when all of them qualify.</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Nakshatra:</strong> one of the 11 wedding stars — Rohini, Mrigashira, Magha, Uttara Phalguni, Hasta, Swati, Anuradha, Mula, Uttara Ashadha, Uttara Bhadrapada and Revati — leaving out the <TermTip id="gandanta">Gandanta</TermTip> quarters (the first quarter of Magha and Mula, the last quarter of Revati).</li>
        <li><strong className="text-foreground">Yoga and Karana:</strong> not during the harsh Yogas (Vishkambha, Atiganda, Shula, Ganda, Vyaghata, Vajra, Vyatipata, Parigha, Vaidhriti), not in <TermTip id="bhadra">Bhadra (Vishti)</TermTip> and not in the four fixed Karanas.</li>
        <li><strong className="text-foreground">Season:</strong> no weddings in <TermTip id="kharmas">Kharmas</TermTip> (Sun in Dhanu or Meena), while the Sun is in Kanya, in <TermTip id="chaturmas">Chaturmas</TermTip>, in an <TermTip id="adhikMaas">Adhik (leap) month</TermTip>, or while Jupiter or Venus is <TermTip id="taraAsta">Asta</TermTip> (with three days either side). A day that is only partly inside such a period is left out.</li>
      </ul>
      <p>These are the rules Drik Panchang applies in its Panchang-only marriage list; our tests compare the 2026 and 2027 New Delhi dates with it. The final wedding time (the Lagna) is set by your priest, and the couple’s charts are matched separately — see <Link to="/kundali-match/" className="underline">Kundali Matching</Link>.</p>
    </>);
    case 'griha-pravesh': return box(<>
      <p>{common}</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Nakshatra:</strong> the steady and gentle stars — Rohini, Mrigashira, Uttara Phalguni, Chitra, Anuradha, Uttara Ashadha, Uttara Bhadrapada and Revati.</li>
        <li><strong className="text-foreground">Tithi:</strong> Shukla Dwitiya, Tritiya, Panchami, Saptami, Dashami, Ekadashi, Trayodashi and Krishna Pratipada, Dwitiya, Tritiya, Panchami, Saptami, Dashami, Ekadashi. Not on Tuesday or Sunday.</li>
        <li><strong className="text-foreground">Month:</strong> only the lunar months Magha, Phalguna, Vaishakha, Jyeshtha, Kartika and Margashirsha — so the rainy months from Ashadha to Ashwina are closed — and never in an <TermTip id="adhikMaas">Adhik (leap) month</TermTip> or while Jupiter or Venus is <TermTip id="taraAsta">Asta</TermTip> (with three days either side).</li>
      </ul>
      <p>For a first entry into a newly built home (Apoorva Griha Pravesh) this is the usual basis; the Vastu puja time within the window is fixed by your priest.</p>
    </>);
    case 'vehicle-purchase': return box(<>
      <p>{common} For buying a vehicle the Yoga and Karana are not restricted.</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Nakshatra:</strong> Rohini, Mrigashira, Punarvasu, Pushya, Hasta, Chitra, Swati, Anuradha, Shravana, Dhanishtha, Shatabhisha and Revati.</li>
        <li><strong className="text-foreground">Tithi:</strong> Tritiya, Panchami, Shashthi, Ashtami, Dashami, Ekadashi, Trayodashi, Purnima and Krishna Pratipada.</li>
        <li><strong className="text-foreground">Weekday:</strong> not on Tuesday or Saturday. Not in an <TermTip id="adhikMaas">Adhik (leap) month</TermTip> or in Pitru Paksha (the Shraddh fortnight), and a window that only opens late at night (after the first fifth of the night) is left out.</li>
      </ul>
      <p>These are the rules behind Drik Panchang’s vehicle-purchase list; our tests compare the 2026 and 2027 New Delhi dates with it.</p>
    </>);
    case 'property-purchase': return box(<>
      <p>For buying or registering property (a flat, house, plot or land) the rule is simpler: the weekday and the Moon’s <TermTip id="panchangNakshatra">Nakshatra</TermTip>. Tithi, Yoga and season are not restricted.</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Weekday:</strong> Thursday (Guru) or Friday (Shukra) — the days of Jupiter and Venus, the planets of growth and comfort. A window runs from sunrise to the next sunrise, so it can continue into the early hours of Friday or Saturday.</li>
        <li><strong className="text-foreground">Nakshatra:</strong> Mrigashira, Punarvasu, Ashlesha, Magha, Purva Phalguni, Vishakha, Anuradha, Mula, Purva Ashadha, Purva Bhadrapada or Revati.</li>
        <li><strong className="text-foreground">In practice:</strong> sign the sale deed, pay the token amount or register at the sub-registrar’s office inside the window. If the office hours fall outside it, many families do the first payment or the agreement signing in the window and the registration later.</li>
      </ul>
      <p>These are the rules behind Drik Panchang’s property purchase list; our 2027 New Delhi dates match it on all 67 days. For Griha Pravesh (moving in) use the separate <Link to="/muhurat/griha-pravesh/2027/" className="underline">Griha Pravesh muhurat</Link>.</p>
    </>);
    case 'mundan': return box(<>
      <p>{common} Mundan is done in daylight, so only the sunrise-to-sunset part of each day is listed.</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Sun’s month:</strong> only while the Sun is in Makara, Kumbha, Mesha, Vrishabha or Mithuna (roughly mid-January to mid-July, skipping Meena).</li>
        <li><strong className="text-foreground">Nakshatra:</strong> Ashwini, Mrigashira, Punarvasu, Pushya, Hasta, Chitra, Swati, Jyeshtha, Shravana, Dhanishtha, Shatabhisha and Revati.</li>
        <li><strong className="text-foreground">Tithi and weekday:</strong> Dwitiya, Tritiya, Panchami, Saptami, Dashami, Ekadashi or Trayodashi, on a Monday, Wednesday, Thursday or Friday. Not in <TermTip id="bhadra">Bhadra</TermTip>, the harsh Yogas, <TermTip id="gandanta">Gandanta</TermTip>, a Sankranti or eclipse day, an <TermTip id="adhikMaas">Adhik month</TermTip>, or while Jupiter or Venus is <TermTip id="taraAsta">Asta</TermTip>.</li>
      </ul>
      <p>These follow the Mundan (Chudakarana) rules Drik Panchang describes. Families also go by the child’s age (Drik Panchang notes the 3rd, 5th or 7th year for boys and even years for girls) and their own custom; the priest checks the child’s Moon and star (Chandra and Tara bala) and the Lagna on the day.</p>
    </>);
    case 'naamkaran': return box(<>
      <p>{common} Naamkaran is preferably done in the first half of the day, so only the windows from sunrise to midday are listed.</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Nakshatra:</strong> the fixed, movable, gentle and short stars — Ashwini, Rohini, Mrigashira, Punarvasu, Pushya, Uttara Phalguni, Hasta, Chitra, Swati, Anuradha, Uttara Ashadha, Shravana, Dhanishtha, Shatabhisha, Uttara Bhadrapada and Revati.</li>
        <li><strong className="text-foreground">Tithi and weekday:</strong> Pratipada, Dwitiya, Tritiya, Panchami, Saptami, Dashami, Ekadashi, Dwadashi or Trayodashi of either paksha, on a Monday, Wednesday, Thursday or Friday. Not in <TermTip id="bhadra">Bhadra</TermTip>, the harsh Yogas, <TermTip id="gandanta">Gandanta</TermTip>, or on a Sankranti or eclipse day.</li>
      </ul>
      <p>Traditionally the naming is done on the 11th or 12th day after birth, and then no separate muhurat is needed; these dates are for a naming held later. Asta of Jupiter or Venus and Chaturmas are not considered for Naamkaran (Drik Panchang’s Namakarana rules).</p>
    </>);
    default: return null;
  }
}

/** Hindi version of the criteria box (simple spoken Hindi; mirrors Criteria above). */
function CriteriaHi({ slug }: { slug: string }) {
  const box = (children: React.ReactNode) => (
    <div className="rounded-xl border border-border p-4 mb-8 text-sm text-muted-foreground space-y-2" data-testid="muhurat-year-criteria">
      <h2 className="font-semibold text-foreground">ये तारीखें कैसे चुनी गईं</h2>
      {children}
      <p>सब कुछ सूर्य और चंद्रमा की असली (लाहिड़ी) स्थिति से निकाला गया है — वही गणना जो हमारे रोज़ के <Link to="/hi/panchang/" className="underline">पंचांग</Link> में है — हर जगह के अपने सूर्योदय-से-सूर्योदय दिन के हिसाब से। 5 मिनट से छोटे मुहूर्त छोड़ दिए गए हैं।</p>
    </div>
  );
  const common = 'यह पंचांग शुद्धि है: उस समय तिथि, नक्षत्र, योग, करण और दिन — सब एक साथ शुभ होने चाहिए।';
  switch (slug) {
    case 'marriage': return box(<>
      <p>{common} समय वाला कॉलम बताता है कि दिन के किस हिस्से में ये सब ठीक हैं।</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">नक्षत्र:</strong> शादी के 11 नक्षत्र — रोहिणी, मृगशिरा, मघा, उत्तराफाल्गुनी, हस्त, स्वाती, अनुराधा, मूल, उत्तराषाढ़ा, उत्तराभाद्रपदा और रेवती — गंडांत वाले हिस्से छोड़कर।</li>
        <li><strong className="text-foreground">योग और करण:</strong> बुरे योग (विष्कुंभ, अतिगंड, शूल, गंड, व्याघात, वज्र, व्यतीपात, परिघ, वैधृति), भद्रा और चार स्थिर करण नहीं।</li>
        <li><strong className="text-foreground">मौसम:</strong> खरमास (सूर्य धनु या मीन में), सूर्य कन्या में, चातुर्मास, अधिक मास और गुरु-शुक्र अस्त (आगे-पीछे 3-3 दिन के साथ) में शादी नहीं।</li>
      </ul>
      <p>द्रिक पंचांग की पंचांग-शुद्धि वाली विवाह सूची में यही नियम हैं, और हम अपनी 2026 और 2027 की दिल्ली की तारीखें उससे मिलाकर जांचते हैं। फेरों का समय (लग्न) पंडित जी तय करते हैं, और कुंडली अलग से मिलाई जाती है — देखें <Link to="/hi/kundli-milan/" className="underline">कुंडली मिलान</Link>।</p>
    </>);
    case 'griha-pravesh': return box(<>
      <p>{common}</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">नक्षत्र:</strong> रोहिणी, मृगशिरा, उत्तराफाल्गुनी, चित्रा, अनुराधा, उत्तराषाढ़ा, उत्तराभाद्रपदा और रेवती।</li>
        <li><strong className="text-foreground">तिथि:</strong> शुक्ल द्वितीया, तृतीया, पंचमी, सप्तमी, दशमी, एकादशी, त्रयोदशी और कृष्ण प्रतिपदा, द्वितीया, तृतीया, पंचमी, सप्तमी, दशमी, एकादशी। मंगलवार और रविवार नहीं।</li>
        <li><strong className="text-foreground">महीना:</strong> सिर्फ़ माघ, फाल्गुन, वैशाख, ज्येष्ठ, कार्तिक और मार्गशीर्ष — इसलिए आषाढ़ से आश्विन तक बरसात के महीने बंद रहते हैं। अधिक मास और गुरु-शुक्र अस्त में भी नहीं।</li>
      </ul>
      <p>नए बने घर में पहली बार जाने (अपूर्व गृह प्रवेश) के लिए यही आधार है; वास्तु पूजा का ठीक समय पंडित जी इसी मुहूर्त में तय करते हैं।</p>
    </>);
    case 'vehicle-purchase': return box(<>
      <p>{common} गाड़ी खरीदने में योग और करण की रोक नहीं है।</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">नक्षत्र:</strong> रोहिणी, मृगशिरा, पुनर्वसु, पुष्य, हस्त, चित्रा, स्वाती, अनुराधा, श्रवण, धनिष्ठा, शतभिषा और रेवती।</li>
        <li><strong className="text-foreground">तिथि:</strong> तृतीया, पंचमी, षष्ठी, अष्टमी, दशमी, एकादशी, त्रयोदशी, पूर्णिमा और कृष्ण प्रतिपदा।</li>
        <li><strong className="text-foreground">दिन:</strong> मंगलवार और शनिवार नहीं। पितृ पक्ष और अधिक मास में भी नहीं; जो मुहूर्त सिर्फ़ देर रात खुलते हैं, वे छोड़ दिए गए हैं।</li>
      </ul>
    </>);
    case 'mundan': return box(<>
      <p>{common} मुंडन दिन में होता है, इसलिए सिर्फ़ सूर्योदय से सूर्यास्त तक का समय दिया गया है।</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">सूर्य का महीना:</strong> सिर्फ़ जब सूर्य मकर, कुंभ, मेष, वृषभ या मिथुन में हो (लगभग मध्य जनवरी से मध्य जुलाई, मीन वाला महीना छोड़कर)।</li>
        <li><strong className="text-foreground">नक्षत्र:</strong> अश्विनी, मृगशिरा, पुनर्वसु, पुष्य, हस्त, चित्रा, स्वाती, ज्येष्ठा, श्रवण, धनिष्ठा, शतभिषा और रेवती।</li>
        <li><strong className="text-foreground">तिथि और दिन:</strong> द्वितीया, तृतीया, पंचमी, सप्तमी, दशमी, एकादशी या त्रयोदशी; सोमवार, बुधवार, गुरुवार या शुक्रवार। भद्रा, बुरे योग, गंडांत, संक्रांति, ग्रहण, अधिक मास और गुरु-शुक्र अस्त नहीं।</li>
      </ul>
      <p>परिवार बच्चे की उम्र (लड़कों के लिए आमतौर पर तीसरा, पांचवां या सातवां साल) और अपनी परंपरा भी देखते हैं; पंडित जी बच्चे का चंद्र बल, तारा बल और लग्न जांचते हैं।</p>
    </>);
    case 'naamkaran': return box(<>
      <p>{common} नामकरण दिन के पहले हिस्से में अच्छा माना जाता है, इसलिए सूर्योदय से दोपहर तक का समय दिया गया है।</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">नक्षत्र:</strong> अश्विनी, रोहिणी, मृगशिरा, पुनर्वसु, पुष्य, उत्तराफाल्गुनी, हस्त, चित्रा, स्वाती, अनुराधा, उत्तराषाढ़ा, श्रवण, धनिष्ठा, शतभिषा, उत्तराभाद्रपदा और रेवती।</li>
        <li><strong className="text-foreground">तिथि और दिन:</strong> दोनों पक्षों की प्रतिपदा, द्वितीया, तृतीया, पंचमी, सप्तमी, दशमी, एकादशी, द्वादशी या त्रयोदशी; सोमवार, बुधवार, गुरुवार या शुक्रवार। भद्रा, बुरे योग, गंडांत, संक्रांति और ग्रहण के दिन नहीं।</li>
      </ul>
      <p>परंपरा में नामकरण जन्म के 11वें या 12वें दिन होता है, तब अलग मुहूर्त की ज़रूरत नहीं; ये तारीखें बाद में नामकरण करने वालों के लिए हैं।</p>
    </>);
    case 'property-purchase': return box(<>
      <p>प्रॉपर्टी (फ्लैट, मकान, प्लॉट या ज़मीन) खरीदने या रजिस्ट्री के लिए नियम आसान है: दिन और चंद्रमा का नक्षत्र। तिथि, योग और मौसम की रोक नहीं है।</p>
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">दिन:</strong> गुरुवार या शुक्रवार — गुरु और शुक्र के दिन, जो बढ़त और सुख-सुविधा के ग्रह हैं। मुहूर्त सूर्योदय से अगले सूर्योदय तक चलता है, इसलिए यह शुक्रवार या शनिवार की सुबह तक जा सकता है।</li>
        <li><strong className="text-foreground">नक्षत्र:</strong> मृगशिरा, पुनर्वसु, आश्लेषा, मघा, पूर्वाफाल्गुनी, विशाखा, अनुराधा, मूल, पूर्वाषाढ़ा, पूर्वाभाद्रपदा या रेवती।</li>
        <li><strong className="text-foreground">काम की बात:</strong> बैनामा साइन करना, टोकन पेमेंट या रजिस्ट्री इसी समय में करें। अगर ऑफ़िस का समय मुहूर्त से बाहर हो, तो कई परिवार एग्रीमेंट या पहली पेमेंट मुहूर्त में करते हैं और रजिस्ट्री बाद में।</li>
      </ul>
      <p>द्रिक पंचांग की प्रॉपर्टी खरीद सूची में यही नियम हैं; हमारी 2027 की दिल्ली की सभी 67 तारीखें उससे मिलती हैं। नए घर में जाने के लिए अलग <Link to="/hi/muhurat/griha-pravesh/2027/" className="underline">गृह प्रवेश मुहूर्त</Link> देखें।</p>
    </>);
    default: return null;
  }
}
