/**
 * BornClock homepage (Part AN) — built to docs/design-reference/homepage-final.dc.html.
 *
 * Real React + real data + the site's OWN functions (src/utils/homepageDecode wraps
 * calculateWesternZodiac / calculateLifePathNumber / BIRTHSTONE_DATA) — never the mockup's copies.
 * Clock, "Born today" and decoded values are client-side (never prerendered — the page is
 * prerendered at build time). Everything reads as an EXAMPLE until the visitor enters their own
 * date or a saved profile is in use. No date is ever put in the URL (Part AD). Structured data is
 * body-rendered via JsonLd (never Helmet). The ticking clock is NOT an ARIA live region.
 */
import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Link } from '@/components/seo/CanonicalLink';
import { SEO } from '@/components/SEO';
import { Navigation } from '@/components/Navigation';
import { AuthNav } from '@/components/AuthNav';
import { JsonLd } from '@/components/JsonLd';
import { useSavedProfile } from '@/hooks/useSavedProfile';
import { useBirthDate } from '@/context/BirthDateContext';
import { zodiacSign, lifePath, birthstoneForMonth, marsAge, marsYearProgress, marsWeightKg, bornOnWeekday, nextMilestone } from '@/utils/homepageDecode';
import { completedYears } from '@/lib/ageBreakdown';
import { getRankedBirthdayCelebrities, getNationalityCelebritiesForDate, type CelebrityBirthdayResult } from '@/services/BirthdaySearchService';
import { fetchCelebrityImage } from '@/services/WikipediaImageService';
import { supabase } from '@/integrations/supabase/client';
import '@/styles/homepage.css';
// Connect the approved homepage to the central design system: the neutral theme
// marker (data-theme) ties it to the single token source so a central change
// follows here too. Its bespoke, approved visual design is kept as-is.
import '@/styles/central/themes.css';
import { palette, brandVar, ui } from '../theme/palette';
import { FeaturedOnLinks } from '@/components/FeaturedOnLinks';
import { Rashi2027Links } from '@/components/Rashi2027Links';
import { lazy, Suspense } from 'react';
import type { BirthDetails } from '@/components/BirthDetailsForm';
import { HOME_HI } from '@/content/homeHi';
import { usePageLang } from '@/lib/lang/pref';
import { menuTarget } from '@/lib/lang/chrome';
import { useCountryCode } from '@/hooks/useCountryCode';
// Dec 2026 (item 7): the Kundli form is the homepage's front door. Its own chunk so the
// date-only tools and the live clock keep loading as fast as before.
const BirthDetailsForm = lazy(() => import('@/components/BirthDetailsForm').then(m => ({ default: m.BirthDetailsForm })));

const EXAMPLE_ISO = '1998-03-14';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');
const parseIso = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 0, 0, 0); };
const isValidIso = (iso: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, day] = iso.split('-').map(Number);
  const d = parseIso(iso);
  return d.getFullYear() === y && d.getMonth() === m - 1 && d.getDate() === day && d.getTime() <= Date.now();
};

/** The home page's text in the chosen language, and links to the Hindi page where one exists. */
const tr = (hi: boolean) => (s: string) => (hi ? HOME_HI[s] ?? s : s);
const go = (hi: boolean, to: string) => (hi ? menuTarget(to.replace(/\/$/, ''), 'hi').to : to);

// ── Born-today band (client-side; real daily celebrities + real photos) ──────
function BornTodayPhoto({ name }: { name: string }) {
  const [img, setImg] = useState<string | null>(null);
  useEffect(() => { let c = false; fetchCelebrityImage(name).then(u => { if (!c) setImg(u); }).catch(() => {}); return () => { c = true; }; }, [name]);
  const initials = name.split(/\s+/).map(w => w[0]).filter(Boolean).join('').slice(0, 2).toUpperCase();
  return <div className="ph">{img ? <img src={img} alt={name} loading="lazy" decoding="async" /> : initials}</div>;
}

function BornToday({ hi }: { hi: boolean }) {
  const t = tr(hi);
  const country = useCountryCode();
  const now = useMemo(() => new Date(), []);
  const mmdd = `${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const [people, setPeople] = useState<CelebrityBirthdayResult[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(false);
  // TBT fix: this band is below the fold and its content is client-only (never
  // prerendered), so defer the main-thread/network work — celebrity ranking, a Supabase
  // count and Wikipedia image fetches — until the band is near the viewport. Nothing is
  // removed from the prerendered HTML; only the JS execution is moved off the initial
  // critical path. The reserved minHeight keeps CLS at 0 while it's idle.
  useEffect(() => {
    const el = ref.current;
    if (!el || active) return;
    if (typeof IntersectionObserver === 'undefined') { setActive(true); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) { setActive(true); io.disconnect(); }
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, [active]);
  useEffect(() => {
    if (!active) return;
    let c = false;
    // Jan 2027: the world list alone almost never shows anyone Indian, so visitors in India
    // (or with an unknown country, or reading Hindi) also get today's two best-known Indians.
    const indians = country && country !== 'IN' && !hi ? Promise.resolve([]) : getNationalityCelebritiesForDate(mmdd, 'IN', 2);
    Promise.all([getRankedBirthdayCelebrities(mmdd, null, 3), indians.catch(() => [])]).then(([world, india]) => {
      if (!c) setPeople([...india, ...world.filter(w => !india.some(x => x.name === w.name))]);
    }).catch(() => {});
    supabase.from('celebrity_sitelinks').select('*', { count: 'exact', head: true }).eq('birth_month_day', mmdd)
      .then(({ count }) => { if (!c && typeof count === 'number') setTotal(count); });
    return () => { c = true; };
  }, [active, mmdd, country, hi]);
  const moreLabel = total != null ? (hi ? `आज के ${Math.max(0, total - people.length)} और लोग →` : `+${Math.max(0, total - people.length)} more today →`) : t('See everyone born today →');
  return (
    <div ref={ref} style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '12px 24px', background: 'white', borderBottom: `1px solid ${brandVar.line}`, flexWrap: 'wrap', minHeight: 60 }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.7px', color: brandVar.coralInk, whiteSpace: 'nowrap' }}>
        {t('BORN TODAY')} · {now.getDate()} {t(MONTHS[now.getMonth()]).toUpperCase()}
      </div>
      {people.map((p, i) => (
        <div className="bt" style={{ animationDelay: `${0.1 + i * 0.15}s` }} key={p.name}>
          <BornTodayPhoto name={p.name} />
          <div style={{ fontSize: 12.5 }}>
            <b style={{ color: brandVar.navy }}>{p.name}</b>
            <div style={{ fontSize: 10.5, color: brandVar.muted }}>{(p.occupation || p.knownFor || t('Notable person'))}{p.birthDate ? ` · ${p.birthDate.slice(0, 4)}` : ''}</div>
          </div>
        </div>
      ))}
      <Link to="/todays-birthdays/" className="bt" style={{ animationDelay: '.55s', fontSize: 12.5, fontWeight: 700, color: brandVar.coralInk }}>{moreLabel}</Link>
    </div>
  );
}

// ── Directory tool columns (every link a real route) ─────────────────────────
type Tool = { label: string; tag: string; to: string };
const VEDIC_TOOLS: Tool[] = [
  { label: 'Kundli Chart', tag: 'free', to: '/kundali/' },
  { label: 'Rashifal 2027', tag: 'yearly · new', to: '/rashifal-2027/' },
  { label: 'Hindu Calendar 2027', tag: 'Holi · Diwali dates', to: '/hindu-calendar-2027/' },
  { label: 'Daily Rashifal', tag: 'today', to: '/rashifal/' },
  { label: 'Kundali Matching', tag: '36-point', to: '/kundali-match/' },
  { label: 'Dasha Timing', tag: 'to Pratyantar', to: '/kundali/' },
  { label: 'Yoga Detection', tag: 'graded', to: '/kundali/' },
  { label: 'Sade Sati Checker', tag: 'real transit', to: '/sade-sati/' },
  { label: 'Muhurat Finder', tag: 'by city', to: '/muhurat/' },
  { label: 'Gemstone Recommendation', tag: 'Lagna-based', to: '/gemstones/' },
  { label: 'Rashi Ratna', tag: 'by Rashi', to: '/rashi-ratna/' },
  { label: 'Career Report', tag: '10th house', to: '/career-report/' },
  { label: 'AI Astrologer', tag: 'chat', to: '/astrologer/' },
];
const BIRTHDAY_TOOLS: Tool[] = [
  { label: 'Who Shares My Birthday?', tag: 'celebrity twins', to: '/celebrity-birthday/' },
  { label: "Today's Birthdays", tag: 'live', to: '/todays-birthdays/' },
  { label: 'Age Calculator', tag: 'to the second', to: '/age-calculator/' },
  { label: 'Birthstone', tag: 'by month', to: '/birthstone/' },
  { label: 'Indian Celebrities by Date', tag: 'daily', to: '/born-on/india/' },
  { label: 'Birthday Blueprint', tag: '8-page PDF', to: '/birthday-report/' },
];
const MYSTIC_TOOLS: Tool[] = [
  { label: 'Numerology', tag: 'Life Path + Name', to: '/numerology/' },
  { label: 'Western Zodiac', tag: 'sun sign', to: '/zodiac/' },
  { label: 'Chinese Zodiac', tag: 'lunar year', to: '/chinese-zodiac/' },
  { label: 'Tarot by Birthday', tag: 'birth card', to: '/tarot-card-by-birthday/' },
  { label: 'Compatibility', tag: 'names + dates', to: '/compatibility/' },
  { label: 'Biorhythm', tag: 'daily cycles', to: '/biorhythm/' },
];
const SCIENCE_TOOLS: Tool[] = [
  { label: 'Life Expectancy', tag: 'WHO / NIH-informed', to: '/life-expectancy/' },
  { label: 'Biological Age', tag: 'lifestyle estimate', to: '/biological-age/' },
  { label: 'Country Comparison', tag: '57 countries', to: '/country-comparison/' },
  { label: 'Planetary Age', tag: 'orbital periods', to: '/planetary-age/' },
  { label: 'Planetary Weight', tag: 'NASA 2023', to: '/weight-on-planets/' },
];
function ToolList({ tools, hi }: { tools: Tool[]; hi: boolean }) {
  const t = tr(hi);
  return <div className="tools">{tools.map(x => <Link key={x.label + x.to} to={go(hi, x.to)}>{t(x.label)} <span>{t(x.tag)}</span></Link>)}</div>;
}

export default function Index() {
  const navigate = useNavigate();
  const hi = usePageLang(['hi']) === 'hi';
  const t = tr(hi);
  const [startTab, setStartTab] = useState<'kundli' | 'date'>('kundli');
  // Hand the birth details to /kundali/, which computes straight away from the URL.
  const goKundli = (d: BirthDetails) => {
    const q = new URLSearchParams({ dob: d.dob, place: d.city.name, lat: String(d.city.lat), lon: String(d.city.lon), tz: String(d.city.tz) });
    if (d.timeUnknown) q.set('tu', '1'); else q.set('time', d.time);
    if (d.city.manualTimezone && d.city.timezone) q.set('tzid', d.city.timezone);
    if (d.name) q.set('name', d.name);
    navigate(`${hi ? '/hi' : ''}/kundali/?${q.toString()}`);
  };
  const { setBirthDate } = useBirthDate();
  const { profile } = useSavedProfile();

  const savedDob = profile?.dob && isValidIso(profile.dob) ? profile.dob : null;
  const [entered, setEntered] = useState<string | null>(null);
  const activeIso = (entered && isValidIso(entered)) ? entered : (savedDob ?? EXAMPLE_ISO);
  const isExample = !(entered && isValidIso(entered)) && !savedDob;

  // Ticking clock (NOT an ARIA live region).
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);

  // One-time polite announcement when the visitor's own results first appear.
  const [announce, setAnnounce] = useState('');
  const announcedRef = useRef(false);

  const birth = parseIso(activeIso);
  const [y, m, d] = activeIso.split('-').map(Number);

  // Batch 8 review: same birthday convention as calendarAge / nextBirthday — a 29 Feb
  // birthday falls on 28 Feb in non-leap years (it was 1 Mar here, one day later than the
  // age calculator and the countdown elsewhere).
  const bdayIn = (Y: number) => new Date(Y, m - 1, Math.min(d, new Date(Y, m, 0).getDate()));
  const yearsLived = completedYears(new Date(y, m - 1, d), now);
  const lastBday = bdayIn(y + yearsLived);
  const nextBday = bdayIn(y + yearsLived + 1);
  const totalSec = Math.max(0, Math.floor((now.getTime() - birth.getTime()) / 1000));
  const daysInYear = Math.floor((now.getTime() - lastBday.getTime()) / 86400000);
  const nextIn = Math.ceil((nextBday.getTime() - now.getTime()) / 86400000);
  const isBirthdayToday = now.getFullYear() === lastBday.getFullYear() && now.getMonth() === lastBday.getMonth() && now.getDate() === lastBday.getDate();

  // Part AO: born-on weekday + next 1,000-day milestone (UTC maths, DST-safe).
  const weekday = bornOnWeekday(y, m, d);
  const ms = nextMilestone(y, m, d, now);
  const milestoneDateStr = `${ms.date.getUTCDate()} ${t(MONTHS[ms.date.getUTCMonth()])} ${ms.date.getUTCFullYear()}`;

  const sign = zodiacSign(d, m);
  const lp = lifePath(d, m, y);
  const stone = birthstoneForMonth(m);
  const marsYears = marsAge(birth, now);
  const marsPctThisYear = Math.floor(marsYearProgress(birth, now) * 100);
  const marsKg = marsWeightKg(70);

  const onDate = (v: string) => {
    if (isValidIso(v)) {
      setEntered(v);
      if (!announcedRef.current) { announcedRef.current = true; setAnnounce(t('Your birth date has been decoded below.')); }
    }
  };

  const kundaliUrl = useMemo(() => {
    const params = new URLSearchParams({ dob: activeIso });
    if (!entered && savedDob && profile?.time && profile?.city) {
      params.set('time', profile.time);
      params.set('place', profile.city.name);
      params.set('lat', String(profile.city.lat)); params.set('lon', String(profile.city.lon)); params.set('tz', String(profile.city.tz));
      if (profile.city.manualTimezone && profile.city.timezone) params.set('tzid', profile.city.timezone); // fix-timezone-accuracy
    }
    return `${hi ? '/hi' : ''}/kundali?${params.toString()}`;
  }, [activeIso, entered, savedDob, profile, hi]);

  const seeFullProfile = () => { setBirthDate(birth); navigate('/results'); };

  const exampleLabel = isExample ? (hi ? `उदाहरण: ${d} ${t(MONTHS[m - 1])} ${y} — अपनी तारीख डालें` : `Example: ${d} ${MONTHS[m - 1]} ${y} — enter yours`) : null;
  const DEC = [
    { lab: t('WESTERN SIGN'), color: palette.purple, top: palette.purple, val: t(sign), sub: t('by date cut-offs') },
    { lab: t('LIFE PATH'), color: palette.purple, top: palette.purple, val: String(lp), sub: t('every digit summed') },
    { lab: t('BIRTHSTONE'), color: palette.coralInk, top: palette.coral, val: stone.split(/(\W+)/).map(t).join(''), sub: t('by birth month') },
    { lab: t('AGE ON MARS'), color: palette.blue, top: palette.blue, val: `${marsYears.toFixed(1)} ${hi ? 'साल' : 'yrs'}`, sub: 'Mars year = 1.881 Earth yrs' },
    { lab: t('WEIGHT ON MARS'), color: palette.blue, top: palette.blue, val: `${marsKg.toFixed(1)} ${hi ? 'किलो' : 'kg'}`, sub: 'per 70 kg on Earth (0.38×)' },
  ];

  return (
    <div className="hp" lang={hi ? 'hi' : undefined} data-theme="neutral" data-category="neutral">
      <SEO
        title="Free Kundli, Birthday, Zodiac & Longevity Tools | BornClock"
        description="Everything your birth date reveals: your free Vedic Kundli, celebrity birthday twins, numerology and zodiac, and longevity science — free birthday, zodiac & longevity calculators."
        keywords="birthday calculator, zodiac calculator, longevity calculator, numerology, life path, vedic birth chart, kundli, celebrity birthdays, biological age"
        canonicalUrl="/"
      />
      {/* Fonts (Fraunces + Public Sans) are loaded in the static index.html shell with a gstatic
          preconnect (Part AN perf fix) — no per-page Helmet font link needed here. */}
      {/* Structured data — body-rendered (Part AM JsonLd), never Helmet */}
      <JsonLd id="org" data={{ '@context': 'https://schema.org', '@type': 'Organization', name: 'BornClock', url: 'https://bornclock.com/', logo: 'https://bornclock.com/og/default.png' }} />
      <JsonLd id="website" data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'BornClock', url: 'https://bornclock.com/', potentialAction: { '@type': 'Action', name: 'Make a free Kundli', target: 'https://bornclock.com/kundali/' } }} />
      <JsonLd id="webpage" data={{ '@context': 'https://schema.org', '@type': 'WebPage', name: 'BornClock — Birthday, Zodiac & Longevity Calculator', description: 'Everything your birth date reveals — Vedic chart, celebrity twins, numerology, zodiac and longevity science from one date.', url: 'https://bornclock.com/' }} />

      {/* Polite, one-time announcement (NOT the ticking clock) */}
      <div aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{announce}</div>

      {/* Header — real Navigation + AuthNav on the navy bar (global Navigation not restyled) */}
      <header style={{ background: brandVar.navy, color: 'white', padding: '0 24px', minHeight: 52, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <Navigation />
        <AuthNav />
      </header>

      <div style={{ width: '100%', maxWidth: 1440, margin: '0 auto', display: 'flex', flexDirection: 'column' }}>

        {/* HERO */}
        <div className="hero" style={{ display: 'flex', gap: 28, padding: '30px 24px', borderBottom: `1px solid ${brandVar.line}` }}>
          <div style={{ flex: 1.05, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '1.4px', color: brandVar.goldInk }}>{t('FREE VEDIC KUNDLI · RIGOROUSLY CALCULATED')}</div>
            <h1 style={{ fontSize: 42, lineHeight: 1.08, color: brandVar.navy, fontWeight: 700 }}>{t('Your free Kundli — and everything your birth date reveals.')}</h1>
            <p style={{ fontSize: 15, lineHeight: 1.55, color: ui.homeBody, margin: 0, maxWidth: 540 }}>{t('Lagna and Moon chart, Dasha, Manglik, Sade Sati and a written reading from your real chart — remedies always free. Plus the celebrities who share your birthday, your numerology and zodiac, and what longevity science says.')}</p>
            <div role="tablist" aria-label={t('Start with')} data-testid="home-start-tabs" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              <button type="button" role="tab" aria-selected={startTab === 'kundli'} data-testid="home-tab-kundli" onClick={() => setStartTab('kundli')}
                style={{ minHeight: 40, height: 'auto', lineHeight: 1.3, borderRadius: 20, padding: '8px 14px', fontSize: 13, fontWeight: 700, border: `1px solid ${brandVar.navy}`, background: startTab === 'kundli' ? brandVar.navy : 'white', color: startTab === 'kundli' ? 'white' : brandVar.navy }}>{t('My Kundli (date + time + place)')}</button>
              <button type="button" role="tab" aria-selected={startTab === 'date'} data-testid="home-tab-date" onClick={() => setStartTab('date')}
                style={{ minHeight: 40, height: 'auto', lineHeight: 1.3, borderRadius: 20, padding: '8px 14px', fontSize: 13, fontWeight: 700, border: `1px solid ${brandVar.navy}`, background: startTab === 'date' ? brandVar.navy : 'white', color: startTab === 'date' ? 'white' : brandVar.navy }}>{t('Just my date')}</button>
            </div>
            {startTab === 'kundli' && (
              <div data-testid="home-kundli-panel" style={{ maxWidth: 620 }}>
                <Suspense fallback={<div style={{ height: 210 }} aria-hidden="true" />}>
                  <BirthDetailsForm testIdPrefix="home-kundli" submitLabel={t('Make my free Kundli →')} lang={hi ? 'hi' : 'en'} allowUnknownTime onSubmit={goKundli} />
                </Suspense>
                <div style={{ fontSize: 12.5, marginTop: 6, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                  {!hi && <Link to="/hi/kundali/" style={{ fontWeight: 700, color: brandVar.navy }}>हिंदी में कुंडली →</Link>}
                  <Link to={go(hi, '/kundali-match/')} style={{ color: brandVar.navy }}>{t('Kundli matching →')}</Link>
                  <Link to="/why-bornclock/" style={{ color: brandVar.navy }}>{t('Why trust us →')}</Link>
                </div>
              </div>
            )}
            {startTab === 'date' && <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
              <label htmlFor="dob" style={{ fontSize: 12, fontWeight: 700, color: brandVar.navy }}>{t('Your birth date')}</label>
              <input id="dob" type="date" defaultValue={activeIso} max={new Date().toISOString().slice(0, 10)}
                onInput={e => onDate((e.target as HTMLInputElement).value)}
                style={{ height: 40, border: `1px solid ${ui.homeInputBorder}`, borderRadius: 6, padding: '0 12px', fontSize: 14, background: 'white' }} />
              <button type="button" onClick={() => { const el = document.getElementById('dob') as HTMLInputElement | null; if (el) onDate(el.value); }}
                style={{ height: 40, background: brandVar.navy, color: 'white', border: 'none', borderRadius: 6, fontSize: 13.5, fontWeight: 700, padding: '0 18px' }}>{t('Decode my date')}</button>
            </div>}
            {exampleLabel && <div style={{ fontSize: 11.5, fontWeight: 600, color: brandVar.coralInk }}>{exampleLabel}</div>}
            <div className="doors" data-testid="choose-your-path">
              <Link className="door" to="/vedic-astrology/" style={{ ['--ac' as string]: brandVar.gold }}><b>{t('Vedic Astrology')}</b><span>{t('Kundli · Matching · Sade Sati')}</span></Link>
              <Link className="door" to="/celebrity-birthday/" style={{ ['--ac' as string]: brandVar.coral }}><b>{t('Birthday & Celebrity')}</b><span>{t("Celebrity twins · Today's birthdays")}</span></Link>
              <Link className="door" to="/mystic-corner/" style={{ ['--ac' as string]: brandVar.purple }}><b>{t('Mystic Corner')}</b><span>{t('Numerology · Zodiac · Tarot')}</span></Link>
              <Link className="door" to="/life-expectancy/" style={{ ['--ac' as string]: brandVar.blue }}><b>{t('Science & Longevity')}</b><span>{t('Life expectancy · Biological age')}</span></Link>
            </div>
          </div>
          {/* Live clock panel */}
          <div style={{ flex: 0.95, background: 'white', border: `1px solid ${brandVar.line}`, borderRadius: 10, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.8px', color: brandVar.coralInk }}>{isExample ? t('EXAMPLE — ALIVE FOR') : t("YOU'VE BEEN ALIVE FOR — LIVE")}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <div><div className="tick">{yearsLived}</div><div className="ticklab">{t('YEARS')}</div></div>
              <div><div className="tick">{daysInYear}</div><div className="ticklab">{t('DAYS')}</div></div>
              <div><div className="tick">{now.getHours()}</div><div className="ticklab">{t('HOURS')}</div></div>
              <div><div className="tick">{pad(now.getMinutes())}</div><div className="ticklab">{t('MINUTES')}</div></div>
              <div><div className="tick" style={{ color: brandVar.coralInk }}>{pad(now.getSeconds())}</div><div className="ticklab">{t('SECONDS')}</div></div>
            </div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', borderTop: `1px solid ${ui.homeRule}`, paddingTop: 10 }}>
              <div style={{ fontSize: 12.5, color: brandVar.ink }}><b>{totalSec.toLocaleString()}</b> {t('seconds in total')}</div>
              <div style={{ fontSize: 12.5, color: brandVar.ink }}>≈ <b>{Math.floor(totalSec * 1.2).toLocaleString()}</b> {t('heartbeats')}</div>
              {isBirthdayToday
                ? <div style={{ fontSize: 12.5, color: brandVar.coralInk, fontWeight: 700 }}>{t("🎉 Happy birthday — today's the day!")}</div>
                : <div style={{ fontSize: 12.5, color: brandVar.ink }}>{hi ? <>अगला जन्मदिन <b>{nextIn}</b> दिन में</> : <>Next birthday in <b>{nextIn}</b> days</>}</div>}
            </div>
            <div>
              <div style={{ fontSize: 12.5, color: brandVar.ink, marginBottom: 8 }}>
                {hi ? <>{isExample ? 'यह दिन ' : 'आपका जन्म '}<b>{t(weekday)}</b>{isExample ? ' था।' : ' को हुआ था।'}</> : <>{isExample ? 'This date falls on a ' : 'You were born on a '}<b>{weekday}</b>.</>}
              </div>
              {ms.isMilestoneToday ? (
                <div style={{ fontSize: 12.5, color: brandVar.coralInk, fontWeight: 700 }}>
                  {hi ? <>🎊 आज पूरे <b>{ms.milestone.toLocaleString()}</b> दिन हुए!</> : <>🎊 {isExample ? 'This date is' : "You're"} exactly <b>{ms.milestone.toLocaleString()}</b> days old today!</>}
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: brandVar.ink, marginBottom: 5 }}>
                    <span>{hi ? <>अगला पड़ाव: <b>{ms.milestone.toLocaleString()}</b> दिन</> : <>Next milestone: <b>{ms.milestone.toLocaleString()}</b> days old</>}</span>
                    <span><b>{ms.daysToGo.toLocaleString()}</b> {hi ? 'दिन बाकी' : 'days to go'}</span>
                  </div>
                  <div className="pbar" role="progressbar" aria-label={`Progress toward ${ms.milestone.toLocaleString()} days old`} aria-valuenow={Math.floor(ms.blockProgress * 100)} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${(ms.blockProgress * 100).toFixed(2)}%` }} /></div>
                  <div style={{ fontSize: 10.5, color: brandVar.muted, marginTop: 4 }}>{hi ? `${milestoneDateStr} को ${ms.milestone.toLocaleString()} दिन पूरे होंगे` : `Reaches ${ms.milestone.toLocaleString()} days on ${milestoneDateStr}`}</div>
                </>
              )}
            </div>
            <div style={{ fontSize: 10.5, color: brandVar.muted }}>{t('Heartbeats estimated at an average 72 bpm. Clock assumes a 00:00 birth time.')}</div>
          </div>
        </div>

        {/* YOUR DATE, DECODED */}
        <div style={{ padding: '10px 24px 0', display: 'flex', gap: 14, alignItems: 'baseline', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.8px', color: brandVar.navy }}>{t('YOUR DATE, DECODED')}</span>
          {exampleLabel && <span style={{ fontSize: 11, color: brandVar.coralInk, fontWeight: 600 }}>{exampleLabel}</span>}
          <button type="button" onClick={seeFullProfile} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: brandVar.coralInk, fontWeight: 700, fontSize: 12.5, cursor: 'pointer' }}>{t('See your full birthday profile →')}</button>
        </div>
        <div className="decrow" key={activeIso} style={{ display: 'flex', margin: '8px 24px 18px', background: 'white', border: `1px solid ${brandVar.line}`, borderRadius: 10 }}>
          {DEC.map((c, i) => (
            <div className="dec" key={c.lab} style={{ borderTop: `3px solid ${c.top}`, ...(i === 0 ? { borderTopLeftRadius: 10 } : {}) }}>
              <div className="lab" style={{ color: c.color }}>{c.lab}</div>
              <div className="val pop">{c.val}</div>
              <div className="sub">{c.sub}</div>
            </div>
          ))}
          <div className="dec" style={{ borderTop: `3px solid ${brandVar.gold}`, borderTopRightRadius: 10 }}>
            <div className="lab" style={{ color: brandVar.goldInk }}>{t('VEDIC CHART')}</div>
            <div className="val">{t('Free')}</div>
            <div className="sub">{t('needs time + place ·')} <Link to={kundaliUrl} style={{ fontWeight: 700 }}>{t('generate')}</Link></div>
          </div>
        </div>

        {/* TRUST STRIP */}
        <div className="trust" style={{ display: 'flex', padding: '14px 24px', background: 'white', borderTop: `1px solid ${brandVar.line}`, borderBottom: `1px solid ${brandVar.line}` }}>
          <div style={{ flex: 1, borderRight: `1px solid ${brandVar.line}`, paddingRight: 16 }}><span style={{ fontSize: 10.5, fontWeight: 700, color: brandVar.goldInk }}>{t('ACCURATE — ')}</span><span style={{ fontSize: 12, color: ui.homeBody }}>{t('Professional-grade accuracy, free. We test our calculations and publish the results.')} <a href="/why-bornclock/" style={{ color: brandVar.goldInk, textDecoration: 'underline' }}>{t('See how we test')}</a></span></div>
          <div style={{ flex: 1, borderRight: `1px solid ${brandVar.line}`, padding: '0 16px' }}><span style={{ fontSize: 10.5, fontWeight: 700, color: brandVar.goldInk }}>{t('CLASSICAL — ')}</span><span style={{ fontSize: 12, color: ui.homeBody }}>{t('the 36-point Ashtakoota (Guna Milan), all eight parts shown — matched AstroSage on all 38 test couples.')}</span></div>
          <div style={{ flex: 1, paddingLeft: 16 }}><span style={{ fontSize: 10.5, fontWeight: 700, color: brandVar.goldInk }}>{t('SOURCED — ')}</span><span style={{ fontSize: 12, color: ui.homeBody }}>{t("WHO, Harvard, NIH, UN WPP 2024 and NASA's Planetary Fact Sheet (2023).")}</span></div>
        </div>

        {/* BORN TODAY (client-side) */}
        <BornToday hi={hi} />

        {/* DIRECTORY */}
        <div className="dir" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', background: brandVar.ivory, borderBottom: `1px solid ${brandVar.line}` }}>
          <div className="col" id="vedic" style={{ ['--ac' as string]: brandVar.gold }}>
            <div className="eyebrow" style={{ color: brandVar.goldInk }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={palette.goldInk} strokeWidth="1.4" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" /><path d="M1.5 1.5l13 13M14.5 1.5l-13 13" /></svg>{t('VEDIC ASTROLOGY')}</div>
            <h2>{t('Traditional systems, computed.')}</h2>
            <div className="teaser"><span>{t('Your real Kundli — Lagna, Nakshatra and Dasha — free.')} <span style={{ color: brandVar.muted, fontSize: 11 }}>{t('House 1 (Lagna) sits at the top, as in the classical North-Indian chart.')}</span></span></div>
            <ToolList tools={VEDIC_TOOLS} hi={hi} />
            <Link className="explore" to="/vedic-astrology/" style={{ color: brandVar.goldInk }}>{t('Explore Vedic Astrology →')}</Link>
          </div>
          <div className="col" id="birthday" style={{ ['--ac' as string]: brandVar.coral }}>
            <div className="eyebrow" style={{ color: brandVar.coralInk }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={palette.coralInk} strokeWidth="1.4" aria-hidden="true"><path d="M2 14h12M3 14V8h10v6M8 8V5M8 5c-1-1-1-2 0-3 1 1 1 2 0 3z" /></svg>{t('BIRTHDAY & CELEBRITY')}</div>
            <h2>{t('Specific beats generic.')}</h2>
            <div className="teaser">{isBirthdayToday ? t('Your birthday is today — see who else celebrates it.') : hi ? <>अगला जन्मदिन <b>{nextIn}</b> दिन में — देखें और किसका है।</> : <>Next birthday in <b>{nextIn}</b> days — see who else celebrates it.</>}</div>
            <ToolList tools={BIRTHDAY_TOOLS} hi={hi} />
            <Link className="explore" to="/celebrity-birthday/" style={{ color: brandVar.coralInk }}>{t('Explore Birthdays →')}</Link>
          </div>
          <div className="col" id="mystic" style={{ ['--ac' as string]: brandVar.purple }}>
            <div className="eyebrow" style={{ color: brandVar.purple }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={palette.purple} strokeWidth="1.4" aria-hidden="true"><path d="M8 1.5l1.6 4.9L14.5 8l-4.9 1.6L8 14.5 6.4 9.6 1.5 8l4.9-1.6z" /></svg>{t('MYSTIC CORNER')}</div>
            <h2>{t('Many symbols. Different rules.')}</h2>
            <div className="teaser">{hi ? <>आपका जीवन अंक <b>{lp}</b> है — देखें इसका मतलब।</> : <>Your Life Path is <b>{lp}</b> — see what it's said to mean.</>}</div>
            <ToolList tools={MYSTIC_TOOLS} hi={hi} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
              <span className="chip">{t('Each system has its own rules — we say which')}</span>
              <span className="chip">{t('Western ≠ Vedic sign')}</span>
            </div>
            <Link className="explore" to="/mystic-corner/" style={{ color: brandVar.purple }}>{t('Explore Mystic Corner →')}</Link>
          </div>
          <div className="col" id="science" style={{ ['--ac' as string]: brandVar.blue, background: 'white' }}>
            <div className="eyebrow" style={{ color: brandVar.blue }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={palette.blue} strokeWidth="1.4" aria-hidden="true"><path d="M1 9h3l2-5 3 9 2-6 1 2h3" /></svg>{t('SCIENCE & LONGEVITY')}</div>
            <h2>{t('Numbers with a source trail.')}</h2>
            <div className="teaser"><span>{hi ? <>मंगल पर आपकी उम्र <b>{marsYears.toFixed(1)}</b> साल है — मंगल का यह साल <b>{marsPctThisYear}</b>% बीत चुका है।</> : <>You're <b>{marsYears.toFixed(1)}</b> years old on Mars — <b>{marsPctThisYear}</b>% through your current Mars year.</>}</span></div>
            <ToolList tools={SCIENCE_TOOLS} hi={hi} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
              {['WHO', 'Harvard', 'NIH', 'UN WPP 2024', 'NASA 2023'].map(s => <span className="chip" key={s}>{s}</span>)}
            </div>
            <div style={{ fontSize: 11, color: brandVar.greenInk, fontWeight: 600 }}>{t('Estimates, not predictions — limits stated on every page.')}</div>
            <Link className="explore" to="/life-expectancy/" style={{ color: brandVar.blue }}>{t('Explore Science & Longevity →')}</Link>
          </div>
        </div>

        <div style={{ padding: '14px 24px' }}>
          {!hi && <Rashi2027Links lang="en" />}
          <Rashi2027Links lang="hi" />
        </div>

        {/* FOOTER SITEMAP (real routes; extended so every current-homepage link stays reachable) */}
        <div style={{ background: brandVar.navy, padding: '22px 24px 16px' }}>
          <div className="foot" style={{ display: 'flex', gap: 28 }}>
            <FootCol hi={hi} color={ui.goldOnDark} title="VEDIC" links={[['Rashifal 2027', '/rashifal-2027/'], ['राशिफल 2027', '/hi/rashifal-2027/'], ['Festivals 2027', '/hindu-calendar-2027/'], ['Kundli', '/kundali'], ['Matching', '/kundali-match'], ['Sade Sati', '/sade-sati'], ['Muhurat', '/muhurat'], ['Gemstones', '/gemstones'], ['Rashi Ratna', '/rashi-ratna'], ['Career', '/career-report'], ['AI Astrologer', '/astrologer']]} />
            <FootCol hi={hi} color={ui.coralOnDark} title="BIRTHDAY" links={[['Who Shares My Birthday?', '/celebrity-birthday/'], ["Today's Birthdays", '/todays-birthdays'], ['Age Calculator', '/age-calculator'], ['Birthstone', '/birthstone'], ['Indian Celebrities', '/born-on/india'], ['Celebrity Profiles', '/celebrity/'], ['Blueprint', '/birthday-report']]} />
            <FootCol hi={hi} color={ui.purpleOnDark} title="MYSTIC" links={[['Numerology', '/numerology'], ['Numerology 2027', '/numerology-2027/'], ['Name Numerology', '/name-numerology'], ['Western Zodiac', '/zodiac'], ['Horoscope 2027', '/horoscope-2027/'], ['Chinese Zodiac', '/chinese-zodiac'], ['Tarot', '/tarot-card-by-birthday'], ['Compatibility', '/compatibility'], ['Biorhythm', '/biorhythm']]} />
            <FootCol hi={hi} color={ui.blueOnDark} title="SCIENCE" links={[['Life Expectancy', '/life-expectancy'], ['Biological Age', '/biological-age'], ['Country Comparison', '/country-comparison'], ['Planetary Age', '/planetary-age'], ['Planetary Weight', '/weight-on-planets']]} />
            <FootCol hi={hi} color="white" title="BORNCLOCK" links={[['Why trust us', '/why-bornclock'], ['How it works', '/how-it-works'], ['Accuracy', '/accuracy'], ['Answers', '/answers'], ['Articles', '/articles'], ['About', '/about'], ['Editorial Policy', '/editorial-policy'], ['Pricing', '/pricing'], ['Privacy', '/privacy'], ['Contact', '/contact']]} />
          </div>
          <nav aria-label="Featured on" data-testid="footer-featured-on" style={{ fontSize: 11, marginTop: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px' }}>
            <span style={{ fontWeight: 700, color: 'white' }}>{t('Featured on:')}</span>
            <FeaturedOnLinks limit={3} linkStyle={{ color: ui.homeFooterLink }} />
            <a href="/featured/" style={{ color: ui.homeFooterLink }}>{t('All listings →')}</a>
          </nav>
        </div>
      </div>
    </div>
  );
}

function FootCol({ hi, color, title, links }: { hi: boolean; color: string; title: string; links: Array<[string, string]> }) {
  const t = tr(hi);
  return (
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color, marginBottom: 8 }}>{t(title)}</div>
      <div style={{ fontSize: 11.5, lineHeight: 1.9 }}>
        {links.map(([label, to], i) => (
          <span key={to}>{i > 0 && <span style={{ color: brandVar.muted }}> · </span>}<Link to={go(hi, to)} style={{ color: ui.homeFooterLink }}>{t(label)}</Link></span>
        ))}
      </div>
    </div>
  );
}
