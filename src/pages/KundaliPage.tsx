import { QuickFeedback } from '@/components/QuickFeedback';
import { Rashi2027Links } from '@/components/Rashi2027Links';
import { ComparedWithLeaders } from '@/components/vedic/ComparedWithLeaders';
import { BirthPanchangCard } from '@/components/vedic/BirthPanchangCard';
import { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import { Link } from '@/components/seo/CanonicalLink';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
// TBT fix: the chart + the reading render only AFTER the visitor generates a chart
// (behind `data`/`reading`), so split them into their own chunks that load on demand.
// This keeps them out of the initial /kundali route bundle (lower TBT) without changing
// the chart output; the prerendered intro/form/H1 (eager imports below) are untouched.
const KundaliChart = lazy(() => import('@/components/KundaliChart').then(m => ({ default: m.KundaliChart })));
import { KundaliTabs } from '@/components/KundaliTabs';
import { BirthDetailsForm, type BirthDetails } from '@/components/BirthDetailsForm';
import { useSavedProfile } from '@/hooks/useSavedProfile';
import { ChartEventNotice } from '@/components/ChartEventNotice';
import { ReadingHistory } from '@/components/ReadingHistory';
import { recordReading, getReadingHistory } from '@/services/readingHistory';
import { syncHistoryToAccount, isHistorySyncEligible } from '@/services/readingHistorySync';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { mergeProfile, maritalStatusOf, type MaritalStatusChoice } from '@/services/savedProfile';
import { SoftwareCompareBox } from '@/components/vedic/SoftwareCompareBox';
import { DashaTransit } from '@/components/vedic/DashaTransit';
import TRANSIT_SERIES from '@/data/transitSeries.json'; // built per deploy (scripts/gen-transits.mts)
import { fetchKundali, buildInterpretationBlocks, kundaliBasis, AYANAMSA_OPTIONS, type KundaliData, type AyanamsaId, type NodeMethod } from '@/services/kundaliService';
import { birthTimeEdgeNote, birthTimeEdgeNoteHi } from '@/lib/vedic/birthTimeEdgeNote';
import { planetHi } from '@/lib/vedic/reportHi';
import { BirthDataUsed } from '@/components/vedic/BirthDataUsed';
import { DashaDeepDive } from '@/components/vedic/DashaDeepDive';
import { WhatsAhead } from '@/components/vedic/WhatsAhead';
import { PeriodForecast } from '@/components/vedic/PeriodForecast';
import { printHtmlViaIframe } from '@/lib/pdf/printHtml';
import { fetchReading, fetchHindiUpdate, type ReadingPayload } from '@/services/readingService';
import { useAnalytics } from '@/hooks/useAnalytics';
const VedicReading = lazy(() => import('@/components/reading/VedicReading').then(m => ({ default: m.VedicReading })));
const PastPeriodReflection = lazy(() => import('@/components/reading/PastPeriodReflection').then(m => ({ default: m.PastPeriodReflection })));
import { TermTip, NumberNote } from '@/components/vedic/TermTip';
import { KNOWN_TERM, getTermDef } from '@/lib/vedic/termDefinitions';
import { NakshatraNameLetters } from '@/components/vedic/NakshatraNameLetters';
import { degreeNote, padaNote, dashaPairNote } from '@/lib/vedic/numberNotes';
import { formatDegreeInSign } from '@/lib/vedic/formatDegree';
import { TrustStrip } from '@/components/paj/TrustStrip';
import { reportPrice, resolveCurrency } from '@/lib/pricing';
import { RemediesForFindings } from '@/components/vedic/Remedies';
// Batch 7 W3: rendered only after a chart is generated — its own chunk, like KundaliChart.
// Batch 9b: share-image card — only after a chart exists, its own chunk.
const KundaliShareCard = lazy(() => import('@/components/vedic/KundaliShareCard'));
const ShodashvargaCharts = lazy(() => import('@/components/vedic/ShodashvargaCharts').then(m => ({ default: m.ShodashvargaCharts })));
// Batch 10: Yogini Dasha + Ashtakavarga — after a chart exists only, each in its own chunk.
const YoginiDashaSection = lazy(() => import('@/components/vedic/YoginiDashaSection'));
const AshtakavargaSection = lazy(() => import('@/components/vedic/AshtakavargaSection'));
// B21: Avkahada + Ghatak Chakra (pure, client-side).
/** B21: 0-based sidereal signs of the 7 planets + Lagna, for the Prastarashtakavarga grid. */
function avSigns(d: { lagna: { signIndex: number }; planets: Array<{ name: string; signIndex: number }> }) {
  const out: Record<string, number> = { Lagna: d.lagna.signIndex - 1 };
  for (const p of d.planets) out[p.name] = p.signIndex - 1;
  return ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].every(n => n in out) ? out as Record<'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Lagna', number> : undefined;
}
const AvakahadaSection = lazy(() => import('@/components/vedic/AvakahadaSection'));
// Batch 10: Bhava Chalit, KP and Jaimini — computed in the browser, own lazy chunk.
const AdvancedSystems = lazy(() => import('@/components/vedic/advanced/AdvancedSystems'));
import { findingsFromKundali, type KundaliLike } from '@/lib/vedic/remedies';
import { brandVar, ui } from '../theme/palette';
import { GUIDE_META } from '@/lib/seo/guideMeta.js';
import { KundaliGuide } from '@/content/guides/KundaliGuide';
import { HiKundaliGuide } from '@/content/guides/HiKundaliGuide';
import { PlanetTable } from '@/components/vedic/PlanetTable';
import { RASHI_HI, NAKSHATRA_HI } from '@/lib/vedic/planetTableExtras';
import { KundaliReportOffer } from '@/components/vedic/KundaliReportOffer';
import { YearAheadOffer } from '@/components/vedic/YearAheadOffer';
import { saveChart, readChart, takeReturnChart, stripBirth, hasBirth } from '@/lib/chartCarry';
import { MonthAheadSignup } from '@/components/vedic/MonthAheadSignup';

const SITE = 'https://bornclock.com';

/** Dec 2026: the page chrome in English and native Hindi (/hi/kundali/). Deep expert tables stay English. */
const COPY = {
  en: {
    eyebrow: 'Janam Kundali', crumbHub: 'Vedic Astrology', crumb: 'Kundali',
    formTitle: 'Birth details', formNote: 'Date, time and place — carried over automatically when you arrive from the Vedic hub.',
    submit: 'Generate my Kundali →', loadingLabel: 'Generating…',
    trust: <>✓ Tested accuracy · free · no ads · no login — <a href="/why-bornclock/" className="underline">why trust us</a></>,
    futureDate: 'A birth date cannot be in the future.', earlyDate: 'Please enter a birth year from 1800 onwards.',
    failed: 'Kundali service is temporarily unavailable. Please try again shortly.',
    chartEyebrow: 'The chart', chartH2: 'Your birth chart.', moonChartH2: 'Your Moon chart (Chandra Kundli).',
    north: 'North Indian', south: 'South Indian', east: 'East Indian',
    lagna: 'Lagna', rashi: 'Rashi', nakshatra: 'Nakshatra', pada: 'Pada', dasha: 'Dasha', manglik: 'Manglik', sadeSati: 'Sade Sati',
    running: 'Running', notNow: 'Not now',
    pdf: 'Download Kundli (PDF) — free', whatsapp: 'Share on WhatsApp', lalKitab: 'See your Lal Kitab chart →',
    readEyebrow: 'Read the chart', readH2: (n: string) => n ? `${n}’s chart, interpreted` : 'Your chart, interpreted',
    readingEyebrow: 'Your personal reading', readingH2: 'Your chart, in plain language.',
    readingNote: 'A reading organised by life area — based on the rules of Vedic astrology.',
    readingLoading: 'Preparing your reading…',
    readingFailed: 'Your written reading couldn’t be loaded just now, but your full chart above is ready. Please try again in a little while for the narrated version.',
    readingLangNote: null as React.ReactNode,
    remediesEyebrow: 'Findings & remedies', remediesH2: 'What your chart shows — and what you can do.',
    remediesNote: 'Plain explanations and the remedies of Vedic astrology, free ones first. Take up whichever suit your faith and routine.',
    aheadEyebrow: 'Timing', aheadH2: 'What’s ahead for you.',
    advanced: 'For astrologers: full technical details',
    advancedNote: '16 divisional charts, KP, Jaimini, Bhava Chalit, Avkahada, Yogini Dasha, Ashtakavarga',
    tuBanner: <>Without a birth time we can’t know your rising sign (<strong>Lagna</strong>) — it changes about every two hours. So this is your <strong>Chandra Kundli</strong>: houses are counted from your Moon sign, which classical astrology uses for exactly this situation. Everything shown here is accurate; parts that need the time (Lagna, houses from Lagna, Dasha dates, divisional charts, the written reading) are hidden rather than guessed. Found your time (birth certificate, hospital record, family)? Enter it and your full chart appears.</>,
    tuMoonCertain: (r: string) => `Your Moon sign is ${r} for the whole day — it does not depend on your birth time.`,
    tuMoonEither: (a: string[]) => `The Moon changed sign on your birth day: your Moon sign is ${a.join(' or ')}, depending on your birth time. The chart below uses the noon position.`,
    tuNkEither: (a: string[]) => `Your Nakshatra is ${a.join(' or ')}, depending on your birth time.`,
    tuDasha: 'Dasha dates need the birth time (a few hours can move them by a year or more), so they are not shown.',
    tuManglik: 'Needs birth time',
  },
  hi: {
    eyebrow: 'जन्म कुंडली', crumbHub: 'वैदिक ज्योतिष', crumb: 'कुंडली',
    formTitle: 'जन्म की जानकारी', formNote: 'जन्म तिथि, समय और स्थान — समय पता न हो तो नीचे का विकल्प चुनें।',
    submit: 'मेरी कुंडली बनाएं →', loadingLabel: 'बन रही है…',
    trust: <>✓ जाँचा हुआ सही हिसाब · मुफ़्त · कोई विज्ञापन नहीं · लॉगिन नहीं — <a href="/why-bornclock/" className="underline">हम पर भरोसा क्यों करें</a></>,
    futureDate: 'जन्म तिथि भविष्य की नहीं हो सकती।', earlyDate: 'कृपया 1800 या उसके बाद का जन्म का साल भरें।',
    failed: 'कुंडली अभी नहीं बन पा रही है। कृपया थोड़ी देर बाद फिर कोशिश करें।',
    chartEyebrow: 'कुंडली', chartH2: 'आपकी लग्न कुंडली', moonChartH2: 'आपकी चंद्र कुंडली',
    north: 'उत्तर भारतीय', south: 'दक्षिण भारतीय', east: 'पूर्व भारतीय',
    lagna: 'लग्न', rashi: 'राशि', nakshatra: 'नक्षत्र', pada: 'चरण', dasha: 'महादशा', manglik: 'मांगलिक', sadeSati: 'साढ़ेसाती',
    running: 'चल रही है', notNow: 'अभी नहीं',
    pdf: 'कुंडली PDF डाउनलोड करें — मुफ़्त', whatsapp: 'WhatsApp पर भेजें', lalKitab: 'अपनी लाल किताब कुंडली देखें →',
    readEyebrow: 'कुंडली का अर्थ', readH2: (n: string) => n ? `${n} की कुंडली का अर्थ` : 'आपकी कुंडली का अर्थ',
    readingEyebrow: 'आपका कुंडली फल', readingH2: 'आपकी कुंडली, सरल भाषा में',
    readingNote: 'ज़िंदगी के हर हिस्से का फल — वैदिक ज्योतिष के नियमों पर आधारित।',
    readingLoading: 'आपका फल तैयार हो रहा है…',
    readingFailed: 'लिखित फल अभी लोड नहीं हो सका, पर ऊपर आपकी पूरी कुंडली तैयार है। थोड़ी देर बाद फिर कोशिश करें।',
    readingLangNote: null as React.ReactNode,
    remediesEyebrow: 'दोष और उपाय', remediesH2: 'आपकी कुंडली क्या दिखाती है — और आप क्या कर सकते हैं',
    remediesNote: 'आसान भाषा में मतलब और शास्त्रों में बताए गए उपाय — पहले मुफ़्त वाले। आप अपनी श्रद्धा और सुविधा के अनुसार इन्हें अपना सकते हैं।',
    aheadEyebrow: 'समय', aheadH2: 'आगे क्या है',
    advanced: 'ज्योतिषियों के लिए: पूरी तकनीकी जानकारी',
    advancedNote: '16 वर्ग कुंडलियाँ, KP, जैमिनी, भाव चलित, अवकहड़ा, योगिनी दशा, अष्टकवर्ग (अंग्रेज़ी में)',
    tuBanner: <>जन्म समय के बिना आपका <strong>लग्न</strong> नहीं जाना जा सकता — यह लगभग हर दो घंटे में बदलता है। इसलिए यह आपकी <strong>चंद्र कुंडली</strong> है: भाव आपकी चंद्र राशि से गिने गए हैं, जैसा शास्त्र में इसी स्थिति के लिए बताया गया है। यहाँ दिखाई गई हर बात सही है; जो भाग समय पर निर्भर हैं (लग्न, लग्न से भाव, दशा की तारीखें, वर्ग कुंडलियाँ, लिखित फल) उन्हें अनुमान से नहीं भरा, छिपा दिया है। जन्म समय मिल जाए (जन्म प्रमाण-पत्र, अस्पताल, परिवार) तो भरें — पूरी कुंडली दिख जाएगी।</>,
    tuMoonCertain: (r: string) => `आपकी चंद्र राशि पूरे दिन ${r} रही — यह जन्म समय पर निर्भर नहीं है।`,
    tuMoonEither: (a: string[]) => `आपके जन्म के दिन चंद्रमा ने राशि बदली: आपकी चंद्र राशि ${a.join(' या ')} है, जन्म समय के अनुसार। नीचे की कुंडली दोपहर 12 बजे की स्थिति से बनी है।`,
    tuNkEither: (a: string[]) => `आपका नक्षत्र ${a.join(' या ')} है, जन्म समय के अनुसार।`,
    tuDasha: 'दशा की तारीखें जन्म समय पर निर्भर हैं (कुछ घंटे से एक साल तक का अंतर), इसलिए नहीं दिखाई गईं।',
    tuManglik: 'जन्म समय चाहिए',
  },
};

const AYANAMSA_HI: Record<string, string> = { lahiri: 'लाहिड़ी (चित्रपक्ष) — भारत का मानक', raman: 'बी.वी. रमन', kp: 'कृष्णमूर्ति (KP)', tropical: 'सायन (पश्चिमी राशिचक्र)' };

export default function KundaliPage({ lang = 'en' }: { lang?: 'en' | 'hi' } = {}) {
  const hi = lang === 'hi';
  const c = COPY[lang];
  const META = GUIDE_META[hi ? '/hi/kundali' : '/kundali'];
  const price = reportPrice(resolveCurrency(undefined));
  const { profile, save, loaded, isFull } = useSavedProfile();
  const { user } = useAuth();
  const location = useLocation();
  const autoRan = useRef(false);
  const { trackFunnel } = useAnalytics();
  const chartFunnelTracked = useRef(false);
  const [usingDifferent, setUsingDifferent] = useState(false);
  const [saveChecked, setSaveChecked] = useState(false);
  const [chartStyle, setChartStyle] = useState<'north' | 'south' | 'east'>('north');
  // B21: ayanamsa choice — re-fetches the chart only; readings stay on Lahiri.
  const [ayanamsa, setAyanamsa] = useState<AyanamsaId>('lahiri');
  const [ayLoading, setAyLoading] = useState(false);
  // Dec 2026: Rahu/Ketu method — mean node (default) or true node; re-fetches the chart like the ayanamsa.
  const [nodeMethod, setNodeMethod] = useState<NodeMethod>('mean');
  const refetchSettings = async (ay: AyanamsaId, node: NodeMethod) => {
    const l = lastLoc.current;
    if (!l) return;
    setAyLoading(true);
    try { setData(await fetchKundali(l.dob, l.time, l.loc, ay, node)); } catch { setFailed(true); } finally { setAyLoading(false); }
  };
  const changeAyanamsa = async (next: AyanamsaId) => { setAyanamsa(next); await refetchSettings(next, nodeMethod); };
  const changeNode = async (next: NodeMethod) => { setNodeMethod(next); await refetchSettings(ayanamsa, next); };

  const [data, setData] = useState<KundaliData | null>(null);
  const [readingDob, setReadingDob] = useState('');
  const [readingTime, setReadingTime] = useState('');
  const [usedPlace, setUsedPlace] = useState('');
  const [usedCoords, setUsedCoords] = useState<{ lat: number; lon: number } | null>(null);
  // B18: the same birth details, carried to the Lal Kitab chart (/lal-kitab/?dob=…&time=…&place=…&lat=…&lon=…&tz=…).
  const [lalKitabHref, setLalKitabHref] = useState('/lal-kitab/');
  const [displayName, setDisplayName] = useState('');
  const [historyKey, setHistoryKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dateError, setDateError] = useState('');
  const [reading, setReading] = useState<ReadingPayload | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  // Dec 2026: "I don't know my birth time" → Chandra Kundli mode (chart computed at noon, time-dependent parts hidden).
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [reportLoc, setReportLoc] = useState<BirthDetails['city'] | null>(null);
  const [moonRange, setMoonRange] = useState<{ signs: string[]; signIdx: number[]; nks: string[] } | null>(null);
  const scrollToResult = useRef(false);
  // Dec 2026: Rashifal 2027 pages send visitors here with ?for=year-report. The chart flow rewrites the
  // URL, so remember the intent for this tab; KundaliReportOffer reads it and highlights the 2027 report.
  useEffect(() => {
    try { if (new URLSearchParams(window.location.search).get('for') === 'year-report') sessionStorage.setItem('bc_focus', 'year-report'); } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    if (!data || !scrollToResult.current) return;
    scrollToResult.current = false;
    const id = window.setTimeout(() => { try { document.getElementById('kundali-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { /* ignore */ } }, 50);
    return () => window.clearTimeout(id);
  }, [data]);
  const [readingLoading, setReadingLoading] = useState(false);
  const [readingFailed, setReadingFailed] = useState(false);
  // Optional marital status (default "not said"). Kept in memory for this visit and,
  // when the user has saved their profile, stored inside that saved profile.
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatusChoice>('not-said');
  const msRef = useRef<MaritalStatusChoice>('not-said');
  const lastLoc = useRef<{ dob: string; time: string; loc: BirthDetails['city'] } | null>(null);
  useEffect(() => {
    if (profile?.maritalStatus) { setMaritalStatus(maritalStatusOf(profile)); msRef.current = maritalStatusOf(profile); }
  }, [profile?.maritalStatus]);

  // ── DOB carry-forward (Part AK) ─────────────────────────────────────────────
  // Extends Birthday's ?dob= pattern to carry ALL THREE fields a real chart needs:
  // date + time + place (with coordinates, since Lagna/Dasha need the exact place, not
  // just a name). /kundali?dob=…&time=…&place=…&lat=…&lon=…&tz=…[&name=…]
  const carried = useMemo(() => {
    // Dec 2026: the address no longer carries the chart. An old link with the details still
    // wins; otherwise the chart kept for a purchase return, then this tab's own chart.
    const fromUrl = new URLSearchParams(location.search);
    const kept = fromUrl.has('dob') || typeof window === 'undefined' ? null : ((fromUrl.has('krbuy') ? takeReturnChart() : null) ?? readChart());
    const sp = kept ? new URLSearchParams(kept) : fromUrl;
    if (kept && !readChart()) saveChart(kept);
    const dob = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('dob') || '') ? sp.get('dob')! : '' /* ISO only — never guess DD/MM vs MM/DD */;
    const time = sp.get('time') || '';
    const lat = sp.get('lat'), lon = sp.get('lon'), tz = sp.get('tz');
    // fix-timezone-accuracy: a manually-chosen IANA zone travels as ?tzid=…
    const tzid = sp.get('tzid');
    const zone = tzid ? { timezone: tzid, manualTimezone: true } : {};
    const place = sp.get('place') || '';
    const name = sp.get('name') || undefined;
    const tu = sp.get('tu') === '1';
    const hasCoords = lat != null && lon != null && tz != null;
    // Full = everything needed to compute straight away (incl. a known time).
    const full = !!dob && (!!time || tu) && hasCoords
      ? { dob, time: tu ? '12:00' : time, city: { name: place, lat: +lat!, lon: +lon!, tz: +tz!, ...zone }, name, ...(tu ? { timeUnknown: true } : {}) } as BirthDetails
      : null;
    // Partial = enough to pre-fill the form but not auto-run (e.g. unknown birth time).
    const prefill = dob
      ? { dob, time: time || undefined, city: hasCoords ? { name: place, lat: +lat!, lon: +lon!, tz: +tz!, ...zone } : undefined, name }
      : undefined;
    return { full, prefill };
  }, [location.search]);

  const usingSaved = isFull && !usingDifferent && !carried.full;
  const hasPartial = !!profile && !isFull && !usingDifferent;
  const initial = carried.full
    ? { dob: carried.full.dob, time: carried.full.timeUnknown ? '' : carried.full.time, city: carried.full.city, name: carried.full.name, timeUnknown: !!carried.full.timeUnknown }
    : carried.prefill
      ? { dob: carried.prefill.dob, time: carried.prefill.time, city: carried.prefill.city, name: carried.prefill.name }
      : (usingSaved || hasPartial)
        ? { dob: profile!.dob, time: profile!.time, city: profile!.city, name: profile!.name }
        : undefined;

  const generate = async (details: BirthDetails) => {
    // Same rule as Kundali Match: no future birth dates; and a sane earliest year
    // (the ephemeris and time-zone data are unreliable before 1800).
    const d = new Date(); const todayIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (details.dob > todayIso) { setData(null); setDateError(c.futureDate); return; }
    if (details.dob < '1800-01-01') { setData(null); setDateError(c.earlyDate); return; }
    const tu = !!details.timeUnknown;
    setTimeUnknown(tu); setMoonRange(null);
    setDateError('');
    setLoading(true); setFailed(false); setReading(null); setReadingFailed(false);
    setReadingDob(details.dob);
    setReadingTime(details.time);
    setDisplayName(details.name ?? '');
    const loc = details.city;
    setUsedPlace(details.city.name);
    setReportLoc(details.city);
    setUsedCoords({ lat: details.city.lat, lon: details.city.lon });
    {
      const q = new URLSearchParams({ dob: details.dob, time: details.time, place: details.city.name, lat: String(details.city.lat), lon: String(details.city.lon), tz: String(details.city.tz) });
      if (details.city.manualTimezone && details.city.timezone) q.set('tzid', details.city.timezone);
      if (details.name) q.set('name', details.name);
      setLalKitabHref(`/lal-kitab/?${q.toString()}`);
      // Dec 2026 (first-customer release): the chart is remembered on the device for this tab,
      // not written into the address (history, screenshots and copied links kept it before).
      // A reload or the EN/हि switch still shows the same chart; an old link is cleaned here.
      const own = new URLSearchParams(q);
      if (tu) { own.set('tu', '1'); own.delete('time'); }
      saveChart(own.toString());
      try { if (hasBirth(window.location.search)) window.history.replaceState(window.history.state, '', `${window.location.pathname}${stripBirth(window.location.search)}`); } catch { /* ignore */ }
    }
    if (tu) {
      void import('@/lib/vedic/dateOnlyMoonSign').then(({ moonSignsForDate }) => {
        const off = Math.round((details.city.tz ?? 5.5) * 60);
        const r = moonSignsForDate(details.dob, { minOffsetMin: off, maxOffsetMin: off, label: 'local time' });
        if (r) setMoonRange({ signs: r.signNames, signIdx: r.signIndices, nks: r.nakshatraNames });
      }).catch(() => { /* note is optional */ });
    }
    try {
      const k = await fetchKundali(details.dob, details.time, loc, ayanamsa, nodeMethod);
      setData(k);
      // Dec 2026 audit: on phones the result appeared below the fold with no cue. Bring it
      // into view once it has rendered (effect below).
      scrollToResult.current = true;
      // Funnel step: "generate chart" — the core activation event between a
      // visit (page_view) and a purchase (checkout_opened/purchase_completed).
      // Fires once per page session; consent-gated inside trackFunnel. No birth
      // details are sent — only that a chart was generated.
      if (!chartFunnelTracked.current) {
        chartFunnelTracked.current = true;
        trackFunnel('chart_generated', { tool: 'kundali' });
      }
      const hasSavedProfile = (saveChecked || usingSaved) && !tu;
      if (hasSavedProfile) {
        save({ dob: details.dob, time: details.time, city: details.city, name: details.name, notifyOptIn: profile?.notifyOptIn, maritalStatus: msRef.current });
      }
      recordReading({
        dob: details.dob, rashi: k.rashi ?? '—', lagna: tu ? '—' : k.lagna.sign,
        nakshatra: k.nakshatra?.nakshatra ?? '—',
        dasha: k.dasha && !tu ? `${k.dasha.mahadasha} / ${k.dasha.antardasha}` : '—',
      }, hasSavedProfile);
      if (hasSavedProfile && user?.id && isHistorySyncEligible(user.email)) {
        void syncHistoryToAccount(supabase as any, user.id, getReadingHistory());
      }
      setHistoryKey(x => x + 1);
      lastLoc.current = { dob: details.dob, time: details.time, loc };
      // The written reading is built on houses from the Lagna — not offered without a birth time.
      if (tu) return;
      setReadingLoading(true);
      try { setReading(await fetchReading(details.dob, details.time, loc, msRef.current, lang)); }
      catch { setReadingFailed(true); }
      finally { setReadingLoading(false); }
    } catch { setFailed(true); }
    finally { setLoading(false); }
  };

  // Precedence (Part AK): freshly-carried URL details (this session's hero submit) win over
  // a saved profile; then in-app router state; then a logged-in user's saved full profile
  // (skip asking entirely). Waits for `loaded` so the saved profile is known before deciding.
  useEffect(() => {
    if (autoRan.current || !loaded) return;
    if (carried.full) {
      autoRan.current = true;
      setUsingDifferent(true); // fresh details supersede any stale saved profile
      void generate(carried.full);
      return;
    }
    const incoming = (location.state as { autoGenerateBirth?: BirthDetails } | null)?.autoGenerateBirth;
    if (incoming) {
      autoRan.current = true;
      window.history.replaceState({}, '');
      void generate(incoming);
      return;
    }
    if (isFull && profile) {
      autoRan.current = true; // logged-in / saved: straight to their chart, no re-entry
      void generate({ dob: profile.dob, time: profile.time, city: profile.city, name: profile.name });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, carried.full, isFull, profile, location.state]);

  // Hindi still being written: ask once more after 10 s. If it does not come, stop saying it will.
  useEffect(() => {
    if (!reading?.hiPending || !reading.pollUrl) return;
    let live = true;
    const { pollUrl } = reading;
    const t = setTimeout(async () => {
      const update = await fetchHindiUpdate(pollUrl);
      if (live) setReading(prev => update ?? (prev ? { ...prev, hiPending: false } : prev));
    }, 10_000);
    return () => { live = false; clearTimeout(t); };
  }, [reading]);

  const changeMaritalStatus = async (v: MaritalStatusChoice) => {
    setMaritalStatus(v); msRef.current = v;
    if (profile && (usingSaved || saveChecked)) save(mergeProfile(profile, { maritalStatus: v }));
    // Re-read the written reading so its relationship wording matches the new status.
    if (data && lastLoc.current) {
      const { dob, time, loc } = lastLoc.current;
      setReadingLoading(true); setReadingFailed(false);
      try { setReading(await fetchReading(dob, time, loc, v, lang)); } catch { setReadingFailed(true); } finally { setReadingLoading(false); }
    }
  };

  const shareText = data
    ? `My Kundali: ${data.lagna.sign} Lagna, ${data.rashi} Rashi, ${data.nakshatra.nakshatra} Nakshatra. Get yours at https://bornclock.com/kundali/?ref=share`
    : '';
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareText).replace(/'/g, '%27')}`;
  const kundaliFindings = data && !timeUnknown ? findingsFromKundali(data as unknown as KundaliLike) : [];
  // Chandra Kundli (birth time unknown): houses counted from the Moon's sign.
  const moonSignIndex = data?.planets.find(p => p.name === 'Moon')?.signIndex ?? 1;
  const chartLagna = timeUnknown ? moonSignIndex : (data?.lagna.signIndex ?? 1);
  const chartPlanets = useMemo(() => !data ? [] : timeUnknown
    ? data.planets.map(p => ({ ...p, house: ((p.signIndex - moonSignIndex + 12) % 12) + 1 }))
    : data.planets, [data, timeUnknown, moonSignIndex]);
  const signLabel = (en: string | null | undefined, idx1?: number) => hi && idx1 ? RASHI_HI[idx1 - 1] : (en ?? '—');
  // B18: the Varshphal year offered from the result (current year; must be after the birth year).
  const varshphalYear = Math.max(new Date().getFullYear(), Number(readingDob.slice(0, 4) || 0) + 1);
  const shareBirth = useMemo(() => ({ name: displayName, dob: readingDob, time: readingTime, place: usedPlace }), [displayName, readingDob, readingTime, usedPlace]);
  // Batch 9b: the print builder (and its chart drawing) loads only when asked for.
  const downloadPdf = async () => {
    if (!data) return;
    const { buildKundaliPdfHtml } = await import('@/lib/pdf/kundaliPdfHtml');
    printHtmlViaIframe(buildKundaliPdfHtml(data, {
      name: displayName, dob: readingDob, time: readingTime, place: usedPlace,
      basis: kundaliBasis(data), chartStyle,
    }));
  };

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="kundali-page"
      seo={(
        <SEO
          title={META.title}
          description={META.description}
          canonicalUrl={hi ? '/hi/kundali' : '/kundali'}
          ogType="website"
          ogImage="https://bornclock.com/og/vedic.png"
          hreflang={[{ lang: 'en', url: `${SITE}/kundali/` }, { lang: 'hi', url: `${SITE}/hi/kundali/` }]}
        />
      )}
      breadcrumb={{ trail: [{ label: c.crumbHub, to: '/vedic-astrology/' }], current: c.crumb, edition: hi ? 'निरयण · लाहिड़ी' : 'Sidereal · Lahiri' }}
      footer={{
        tagline: 'Your Vedic birth chart, computed with care — accurate sidereal (Lahiri) astronomy.',
        nav: [
          { label: 'Vedic Astrology', to: '/vedic-astrology/' },
          { label: 'Glossary', to: '/glossary/' },
          { label: 'Kundali Matching', to: '/kundali-match/' },
          { label: 'Sade Sati', to: '/sade-sati/' },
          { label: 'Muhurat', to: '/muhurat/' },
          { label: 'AI Astrologer', to: '/astrologer/' },
          { label: 'Privacy', to: '/privacy/' },
        ],
        note: '© 2026 BornClock · Vedic astrology, computed with care.',
      }}
    >
        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">{c.eyebrow}</span>
              <h1 className="kundali-h1">{META.h1}</h1>
            </div>
            {hi ? (
              <p className="kundali-lead">अपनी लग्न कुंडली, चंद्र कुंडली, ग्रह स्थिति, नक्षत्र, महादशा, मांगलिक और साढ़ेसाती — सब एक जगह, मुफ़्त, सही निरयण (लाहिड़ी) हिसाब से। उपाय भी मुफ़्त। <a className="underline" href="/kundali/">Kundli in English</a></p>
            ) : <p className="kundali-lead">Your Vedic birth chart — planetary positions, <TermTip id="lagna">Lagna</TermTip>, <TermTip id="nakshatra">Nakshatra</TermTip> and <TermTip id="dasha">Dasha</TermTip>, in accurate sidereal (<TermTip id="ayanamsa">Lahiri</TermTip>) astronomy. Free. Prefer Hindi? <a className="underline" href="/hi/kundali/">हिंदी में कुंडली</a></p>}
          </div>

          <KundaliTabs active="kundali" lang={lang} />

          {loaded && isFull && (
            <div className="mb-4 space-y-3" style={{ marginTop: 16 }}>
              <ChartEventNotice profile={profile} />
              <label data-testid="kundali-notify-optin" className="check" style={{ fontSize: 13 }}>
                <input type="checkbox" checked={!!profile?.notifyOptIn}
                  onChange={e => save(mergeProfile(profile, { notifyOptIn: e.target.checked }))} />
                {hi ? '🔔 मेरी कुंडली की आने वाली बातों (दशा बदलना, साढ़ेसाती, अच्छा समय) की सूचना ऐप में दें' : '🔔 Notify me in-app about upcoming events in my chart (Dasha changes, Sade Sati, favourable windows)'}
              </label>
            </div>
          )}

          {loaded && usingSaved && (
            <div data-testid="saved-profile-banner" className="result-annotation" style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span>{hi ? '★ आपकी सेव की हुई जन्म की जानकारी इस्तेमाल हो रही है — ' : '★ Using your saved birth details — '}<strong>{profile!.dob}</strong>, {profile!.time}, {profile!.city.name}</span>
              <button data-testid="use-different-details" type="button" className="text-button"
                onClick={() => { setUsingDifferent(true); setSaveChecked(false); setData(null); autoRan.current = true; }}>
                {hi ? 'दूसरी जानकारी डालें' : 'Use different details'}
              </button>
            </div>
          )}

          {loaded && hasPartial && (
            <div data-testid="partial-profile-banner" className="result-annotation" style={{ marginTop: 16 }}>
              {hi ? <>★ आपकी सेव की हुई जन्म तारीख़ (<strong>{profile!.dob}</strong>) भर दी गई है — पूरी कुंडली के लिए नीचे जन्म समय और स्थान जोड़ें।</> : <>★ We’ve filled in your saved birth date (<strong>{profile!.dob}</strong>) — just add your birth time and place below to see your full Kundali.</>}
            </div>
          )}

          {carried.full && (
            <div className="result-annotation" style={{ marginTop: 16 }}>
              {hi ? '★ आपने अभी जो जन्म की जानकारी डाली, वही इस्तेमाल हो रही है — ' : '★ Using the birth details you just entered — '}<strong>{carried.full.dob}</strong>{carried.full.time ? `, ${carried.full.time}` : ''}{carried.full.city.name ? `, ${carried.full.city.name}` : ''}{hi ? '। दोबारा डालने की ज़रूरत नहीं।' : '. No need to re-enter them.'}
            </div>
          )}

          <div className="form-band" style={{ marginTop: 16 }}>
            <div><h3>{c.formTitle}</h3><p className="small muted">{c.formNote}</p></div>
            {/* Dec 2026: asked BEFORE the birth details, as three tap buttons — a married person who
                skips it gets "marriage timing" in the reading, which reads wrong to family testers. */}
            <div data-testid="kundali-marital-status" role="group" aria-label={hi ? 'क्या आपकी शादी हो चुकी है?' : 'Are you married?'} style={{ margin: '4px 0 14px' }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{hi ? 'क्या आपकी शादी हो चुकी है?' : 'Are you married?'}</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {(['married', 'single', 'not-said'] as MaritalStatusChoice[]).map(v => {
                  const on = maritalStatus === v;
                  const lbl = hi ? ({ married: 'हाँ, शादी हो चुकी है', single: 'नहीं', 'not-said': 'नहीं बताना' } as Record<string, string>)[v]
                    : ({ married: 'Yes, married', single: 'Not married', 'not-said': 'Prefer not to say' } as Record<string, string>)[v];
                  return (
                    <button key={v} type="button" data-testid={`kundali-ms-${v}`} aria-pressed={on} onClick={() => void changeMaritalStatus(v)}
                      style={{ padding: '8px 14px', borderRadius: 999, fontSize: 14, cursor: 'pointer',
                        border: `1px solid ${on ? 'var(--ink)' : `var(--line,${brandVar.line})`}`,
                        background: on ? 'var(--ink)' : 'var(--paper)', color: on ? 'var(--paper)' : 'var(--ink)' }}>
                      {lbl}
                    </button>
                  );
                })}
              </div>
              <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>{hi ? 'शादीशुदा लोगों को “शादी कब होगी” की जगह रिश्ते और परिवार के अच्छे समय दिखाए जाते हैं।' : 'If you are married, your reading talks about married life — not “when will I marry”.'}</p>
            </div>
            <BirthDetailsForm
              key={usingSaved ? 'saved' : carried.full ? 'carried' : 'new'}
              testIdPrefix="kundali"
              initial={initial}
              submitLabel={c.submit}
              loadingLabel={c.loadingLabel}
              lang={lang}
              allowUnknownTime
              loading={loading}
              onSubmit={generate}
              showSaveOption={!usingSaved}
              saveChecked={saveChecked}
              onSaveCheckedChange={setSaveChecked}
            />
            {/* Dec 2026: the trust line where people decide whether to enter their birth details. */}
            <p data-testid="kundali-why-trust" className="small" style={{ marginTop: 8 }}>
              {c.trust}
            </p>
          </div>

          {dateError && (
            <p data-testid="kundali-date-error" className="subtle" style={{ marginTop: 16 }}>{dateError}</p>
          )}
          {failed && (
            <p className="subtle" style={{ marginTop: 16 }}>{c.failed}</p>
          )}
          {/* Batch 8: dated claim backed by /accuracy. Dec 2026: moved under the form so the form is on the first phone screen. */}
          <div style={{ marginTop: 16 }}>
            <TrustStrip claim={hi ? 'आपकी कुंडली, प्रोफ़ेशनल ज्योतिष सॉफ़्टवेयर जितने सही हिसाब से। आपकी असली जन्म तारीख़, समय और जगह से बनी।' : "Your chart, calculated as precisely as professional astrologers' software. Built from your exact birth date, time and place."} href="/why-bornclock/" linkLabel={hi ? 'हम कैसे जाँचते हैं' : 'See how we test'} />
            {!hi && <ComparedWithLeaders id="kundali" />}
          </div>
        </section>

        {data && (
          <>
            <section className="section white" id="kundali-result" style={{ scrollMarginTop: 64 }}>
              <div className="section-head"><div><span className="eyebrow">{c.chartEyebrow}</span><h2 data-testid="kundali-chart-h2">{timeUnknown ? c.moonChartH2 : c.chartH2}</h2></div></div>
              {timeUnknown && (
                <div data-testid="kundali-tu-banner" className="rounded-xl border border-border bg-primary/5 p-4 text-sm space-y-2" style={{ marginBottom: 12 }}>
                  <p>{c.tuBanner}</p>
                  {moonRange && (
                    <p data-testid="kundali-moon-range"><strong>{moonRange.signs.length === 1
                      ? c.tuMoonCertain(hi ? RASHI_HI[moonRange.signIdx[0]] : moonRange.signs[0])
                      : c.tuMoonEither(hi ? moonRange.signIdx.map(i => RASHI_HI[i]) : moonRange.signs)}</strong>
                      {moonRange.nks.length > 1 ? ` ${c.tuNkEither(hi ? moonRange.nks.map(n => NAKSHATRA_HI[n] ?? n) : moonRange.nks)}` : ''}</p>
                  )}
                  <p className="muted">{c.tuDasha}</p>
                </div>
              )}
              <div className="inline-flex rounded-lg border border-border overflow-hidden mb-3 text-sm" role="group" aria-label="Chart style">
                <button data-testid="chart-style-north" type="button" onClick={() => setChartStyle('north')}
                  className={`px-4 py-1.5 font-medium ${chartStyle === 'north' ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground'}`}
                  aria-pressed={chartStyle === 'north'}>{c.north}</button>
                <button data-testid="chart-style-south" type="button" onClick={() => setChartStyle('south')}
                  className={`px-4 py-1.5 font-medium ${chartStyle === 'south' ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground'}`}
                  aria-pressed={chartStyle === 'south'}>{c.south}</button>
                <button data-testid="chart-style-east" type="button" onClick={() => setChartStyle('east')}
                  className={`px-4 py-1.5 font-medium ${chartStyle === 'east' ? 'bg-primary text-primary-foreground' : 'bg-background text-foreground'}`}
                  aria-pressed={chartStyle === 'east'} title="Bengali / Odia style">{c.east}</button>
              </div>
              <div className="mb-3 text-sm" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <label htmlFor="kundali-ayanamsa"><TermTip id="ayanamsaChoice" lang={lang}>{hi ? 'अयनांश' : 'Ayanamsa'}</TermTip></label>
                <select id="kundali-ayanamsa" data-testid="kundali-ayanamsa" value={ayanamsa} disabled={ayLoading}
                  onChange={e => { void changeAyanamsa(e.target.value as AyanamsaId); }} className="border rounded px-2 py-1">
                  {AYANAMSA_OPTIONS.map(o => <option key={o.id} value={o.id}>{hi ? (AYANAMSA_HI[o.id] ?? o.label) : o.label}</option>)}
                </select>
                <label htmlFor="kundali-node"><TermTip id="nodeMethod" lang={lang}>{hi ? 'राहु-केतु' : 'Rahu/Ketu'}</TermTip></label>
                <select id="kundali-node" data-testid="kundali-node" value={nodeMethod} disabled={ayLoading}
                  onChange={e => { void changeNode(e.target.value as NodeMethod); }} className="border rounded px-2 py-1">
                  <option value="mean">{hi ? 'मध्यम राहु (mean) — मानक' : 'Mean node — standard'}</option>
                  <option value="true">{hi ? 'सही राहु (true node)' : 'True node'}</option>
                </select>
                {ayLoading && <span className="text-muted-foreground">{hi ? 'फिर से हिसाब हो रहा है…' : 'Recalculating…'}</span>}
              </div>
              {data.nodeMethod === 'true' && (
                <p data-testid="kundali-node-note" className="text-sm rounded-lg border border-amber-500/60 bg-amber-50 text-amber-900 p-2 mb-3">
                  {hi ? <>इस कुंडली में राहु-केतु की <strong>सही (true)</strong> स्थिति ली गई है — यानी चंद्रमा की कक्षा जिस असली बिंदु पर क्रांतिवृत्त को काटती है। मध्यम राहु से यह लगभग 1.5° तक आगे-पीछे रहती है। नीचे के चार्ट और फल इसी के अनुसार हैं; KP, जैमिनी और भाव चलित तालिकाएँ, पेड रिपोर्ट और बाकी पेज मानक मध्यम राहु पर ही रहते हैं।</>
                  : <>This chart uses the <strong>true</strong> Rahu/Ketu — the actual point where the Moon’s orbit crosses the ecliptic at your birth. It swings up to about 1.5° either side of the mean node.
                  The charts and reading below follow it; the KP, Jaimini and Bhava Chalit tables, paid reports and other pages stay on the standard mean node.</>}
                </p>
              )}
              {data.ayanamsa && data.ayanamsa.id !== 'lahiri' && (
                <p data-testid="kundali-ayanamsa-note" className="text-sm rounded-lg border border-amber-500/60 bg-amber-50 text-amber-900 p-2 mb-3">
                  {hi ? <>यह कुंडली <strong>{AYANAMSA_HI[data.ayanamsa.id] ?? data.ayanamsa.name}</strong> {data.ayanamsa.id === 'tropical' ? 'राशिचक्र (बिना अयनांश)' : `अयनांश (आपके जन्म पर ${data.ayanamsa.valueDeg.toFixed(4)}°)`} से बनी है। नीचे की राशियाँ, नक्षत्र, दशा और फल इसी के अनुसार हैं; KP, जैमिनी और भाव चलित तालिकाएँ, पेड रिपोर्ट और बाकी पेज भारत के मानक लाहिड़ी पर ही रहते हैं।</>
                  : <>This chart uses the <strong>{data.ayanamsa.name}</strong> {data.ayanamsa.id === 'tropical' ? 'zodiac (no ayanamsa)' : `ayanamsa (${data.ayanamsa.valueDeg.toFixed(4)}° at your birth)`}.
                  Signs, stars, Dasha and the reading below follow it; the KP, Jaimini and Bhava Chalit tables, paid reports and other pages stay on Lahiri, India’s standard.</>}
                </p>
              )}
              <SoftwareCompareBox data={data} lang={lang} />
              <span className="ml-2 align-middle"><TermTip id="northSouthChart" iconOnly lang={lang} /></span>
              {(data.warnings || []).some(w => w.code === 'POLAR_LATITUDE') && (
                <div data-testid="kundali-polar-warning" className="rounded-xl border-2 border-amber-500/60 bg-amber-50 text-amber-900 p-4 text-sm" style={{ marginBottom: 12 }}>
                  {hi ? <><strong>इस जन्म स्थान के बारे में:</strong> यह जगह बहुत ऊपर उत्तर/दक्षिण (ध्रुव के पास) है, जहाँ लग्न और भावों का हिसाब भरोसेमंद नहीं होता। ग्रहों की राशियाँ, चंद्र राशि और जन्म नक्षत्र सही हैं, पर इस कुंडली के भावों को अंदाज़न मानें।</>
                  : <><strong>A note about this birth location:</strong> it is at an extreme (polar) latitude where the
                  rising sign (Lagna) and house positions are astronomically unreliable. The planets’ signs, the Moon
                  sign and birth star remain accurate, but treat the houses in this chart as approximate.</>}
                </div>
              )}
              <div className="chart-with-stats">
                <Suspense fallback={<div style={{ width: 300, height: 300 }} aria-hidden="true" />}>
                  <KundaliChart lagnaSignIndex={chartLagna} planets={chartPlanets} style={chartStyle} lang={lang} />
                </Suspense>
                {hi ? <p data-testid="kundali-chart-legend" className="text-xs text-muted-foreground" style={{ maxWidth: 320 }}>
                  कैसे पढ़ें: सू सूर्य · चं चंद्र · मं मंगल · बु बुध · गु गुरु · शु शुक्र · श शनि · रा राहु · के केतु · ल लग्न। छोटे अंक राशि-संख्या हैं (1 मेष … 12 मीन); हर ख़ाना एक <TermTip id="bhava" lang="hi">भाव</TermTip> है।
                </p> : <p data-testid="kundali-chart-legend" className="text-xs text-muted-foreground" style={{ maxWidth: 320 }}>
                  How to read it: Su Sun · Mo Moon · Ma Mars · Me Mercury · Ju Jupiter · Ve Venus · Sa Saturn · Ra <TermTip id="rahu">Rahu</TermTip> · Ke <TermTip id="ketu">Ketu</TermTip> · La <TermTip id="lagna">Lagna</TermTip>. The small numbers are sign numbers (1 Aries … 12 Pisces); each box is a <TermTip id="bhava">house</TermTip>.
                </p>}
                <div className="chart-stats">
                  {!timeUnknown && (
                    <div className="chart-stat" data-testid="kundali-lagna"><small><TermTip id="lagna" lang={lang}>{c.lagna}</TermTip></small><strong>{signLabel(data.lagna.sign, data.lagna.signIndex)}</strong><span>{formatDegreeInSign(data.lagna.degrees)}</span>{!hi && <NumberNote testid="kundali-lagna-note">{degreeNote(data.lagna.degrees, 'Your Lagna')}</NumberNote>}</div>
                  )}
                  <div className="chart-stat" data-testid="kundali-rashi"><small><TermTip id="rashi" lang={lang}>{c.rashi}</TermTip></small><strong>{hi ? (data.rashi_devanagari ?? data.rashi) : data.rashi}</strong>{!hi && <span>{data.rashi_devanagari}</span>}</div>
                  <div className="chart-stat"><small><TermTip id="nakshatra" lang={lang}>{c.nakshatra}</TermTip></small><strong>{hi ? data.nakshatra.nakshatra_devanagari : data.nakshatra.nakshatra}</strong><span><TermTip id="pada" lang={lang}>{c.pada}</TermTip> {data.nakshatra.pada}</span>{!hi && <NumberNote testid="kundali-pada-note">{padaNote(data.nakshatra.pada)}</NumberNote>}</div>
                  {data.dasha && !timeUnknown && (
                    <div className="chart-stat" data-testid="kundali-dasha"><small><TermTip id="dasha" lang={lang}>{c.dasha}</TermTip></small><strong className="mini-number">{hi ? `${planetHi(data.dasha.mahadasha)}/${planetHi(data.dasha.antardasha)}` : `${data.dasha.mahadasha}/${data.dasha.antardasha}`}</strong>{!hi && <NumberNote testid="kundali-dasha-note">{dashaPairNote(data.dasha.mahadasha, data.dasha.antardasha)}</NumberNote>}</div>
                  )}
                  {/* Dec 2026 audit: the two things Indian users check first, as one net verdict each. */}
                  {(() => {
                    const md = (data as unknown as { doshas?: { mangalDosha?: { hasDosha: boolean; severityLabel?: string; cancelled?: boolean } } }).doshas?.mangalDosha;
                    if (!md) return null;
                    if (timeUnknown) return <div className="chart-stat" data-testid="kundali-manglik-stat"><small><TermTip id="manglik" lang={lang}>{c.manglik}</TermTip></small><strong className="mini-number">{c.tuManglik}</strong></div>;
                    const v = hi ? (!md.hasDosha ? 'नहीं' : md.cancelled ? 'दोष कट गया' : `हाँ (${({ High: 'ज़्यादा', Medium: 'मध्यम', Low: 'हल्का' } as Record<string, string>)[md.severityLabel ?? ''] ?? md.severityLabel})`) : !md.hasDosha ? 'No' : md.cancelled ? 'Cancelled' : `Yes (${md.severityLabel})`;
                    const note = !md.hasDosha ? 'Mars is not in a Manglik house from your Lagna or Moon.' : md.cancelled ? `Manglik by the rule (${md.severityLabel}), cancelled in your chart — details below.` : 'Worth checking in matching — details below.';
                    return <div className="chart-stat" data-testid="kundali-manglik-stat"><small><TermTip id="manglik" lang={lang}>{c.manglik}</TermTip></small><strong>{v}</strong>{!hi && <NumberNote testid="kundali-manglik-note">{note}</NumberNote>}</div>;
                  })()}
                  {(() => {
                    const ss = (data as unknown as { doshas?: { sadeSati?: { active: boolean; phase?: string | null } } }).doshas?.sadeSati;
                    if (!ss || (timeUnknown && (moonRange?.signs.length ?? 1) > 1)) return null;
                    return <div className="chart-stat" data-testid="kundali-sadesati-stat"><small><TermTip id="sadeSati" lang={lang}>{c.sadeSati}</TermTip></small><strong>{ss.active ? c.running : c.notNow}</strong>{ss.active && ss.phase ? <span>{hi ? (ss.phase.startsWith('Rising') ? 'पहला चरण' : ss.phase.startsWith('Peak') ? 'बीच का चरण' : 'अंतिम चरण') : ss.phase}</span> : null}</div>;
                  })()}
                </div>
              </div>

              {/* Batch 8: calm note when the Lagna (±5 / ±15 min) or the Moon sign / birth star
                  (±5 min) would change with a slightly different birth time. */}
              {!data.requires_birth_time && !timeUnknown && (data.birthTimeEdges?.length ?? 0) > 0 && (
                <div data-testid="kundali-edge-notes" className="rounded-xl border border-amber-500/60 bg-amber-50 text-amber-900 p-3 text-sm space-y-1" style={{ marginTop: 12 }}>
                  {data.birthTimeEdges!.map((e, i) => (
                    <p key={i} data-testid={`kundali-edge-${e.point}`}>{hi ? birthTimeEdgeNoteHi(e) : birthTimeEdgeNote(e)}</p>
                  ))}
                </div>
              )}

              {/* Batch 7 (W8): Nakshatra → baby-name letters. */}
              <NakshatraNameLetters nakshatra={data.nakshatra.nakshatra} pada={data.nakshatra.pada} lang={lang} />

              <div style={{ marginTop: 16 }}>
                <BirthDataUsed testid="kundali-birth-data" place={usedPlace} basis={kundaliBasis(data)} lang={lang} />
              </div>

              <PlanetTable planets={data.planets} lang={lang} hideHouse={timeUnknown} />
              {(() => {
                const moon = data.planets.find(p => p.name === 'Moon');
                const nearEdge = data.planets.filter(p => { const d = ((p.longitude % 30) + 30) % 30; return d < 1 || d >= 29; }).map(p => p.name);
                return (
                  hi ? null : <div data-testid="kundali-degree-notes">
                    <NumberNote testid="kundali-degree-note">Degrees show how far each planet is into its 30° sign (0° = just entered, 29° = about to leave).{moon ? ` ${degreeNote(moon.longitude, 'Your Moon')}` : ''}</NumberNote>
                    {nearEdge.length > 0 && <NumberNote testid="kundali-edge-note">{nearEdge.join(', ')} {nearEdge.length === 1 ? 'is' : 'are'} within 1° of a sign boundary — if your birth time is approximate, {nearEdge.length === 1 ? 'its' : 'their'} sign could differ.</NumberNote>}
                  </div>
                );
              })()}

              {/* Dec 2026 (Prokerala-parity): birth Panchang + Gana/Yoni/Nadi up front. */}
              {!timeUnknown && (() => {
                const sun = data.planets.find(p => p.name === 'Sun'), moon = data.planets.find(p => p.name === 'Moon');
                return sun && moon ? <BirthPanchangCard sun={sun.longitude} moon={moon.longitude} lagnaSignIndex={data.lagna.signIndex - 1} dob={readingDob} lang={hi ? 'hi' : 'en'} samvat={data.birthSamvat} planets={data.planets} /> : null;
              })()}

              <div className="inline-actions" style={{ marginTop: 18 }}>
                <a data-testid="kundali-whatsapp-share" href={whatsappHref} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2" style={{ background: ui.green700, color: 'white', fontWeight: 600, borderRadius: 999, padding: '10px 18px', fontSize: 13 }}>
                  {c.whatsapp}
                </a>
                {!timeUnknown && <button data-testid="kundali-download-pdf" type="button" className="btn secondary"
                  onClick={() => void downloadPdf()}>
                  {c.pdf}
                </button>}
                {!timeUnknown && <Link data-testid="kundali-lal-kitab-link" className="btn secondary" to={hi ? lalKitabHref.replace('/lal-kitab/', '/hi/lal-kitab/') : lalKitabHref}>{c.lalKitab}</Link>}
              </div>
              {/* B18: the free Varshphal for this year, carried forward with the same birth details. */}
              {usedCoords && readingDob && readingTime && !timeUnknown && (
                <p data-testid="kundali-varshphal-link" className="text-sm" style={{ marginTop: 12 }}>
                  <Link className="textlink underline" to={`${hi ? '/hi' : ''}/varshphal/?${new URLSearchParams({
                    dob: readingDob, time: readingTime, place: usedPlace, lat: String(usedCoords.lat), lon: String(usedCoords.lon),
                    tz: String(lastLoc.current?.loc?.tz ?? ''), year: String(varshphalYear),
                    ...(lastLoc.current?.loc?.manualTimezone && lastLoc.current.loc.timezone ? { tzid: lastLoc.current.loc.timezone } : {}),
                    ...(displayName ? { name: displayName } : {}),
                  }).toString()}`}>{hi ? `अपना ${varshphalYear} का वर्षफल देखें (साल भर का फल, मुफ़्त) →` : `See your Varshphal for ${varshphalYear} (annual horoscope, free) →`}</Link>
                </p>
              )}
            </section>

            {!timeUnknown && <>
            {/* Dec 2026 (first-customer release): the one clear paid offer, right after the chart. */}
            {reportLoc && readingDob && readingTime && (
              <YearAheadOffer lang={lang} birth={{ dob: readingDob, time: readingTime, loc: reportLoc, name: displayName }} />
            )}
            <section className="section">
              <div data-testid="kundali-interpretation">
                <div className="section-head"><div><span className="eyebrow">{c.readEyebrow}</span><h2 data-testid="kundali-interp-heading" style={{ overflowWrap: 'anywhere' }}>{c.readH2(displayName)}</h2></div></div>
                <div className="honesty-items" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  {buildInterpretationBlocks(data, lang).map((b, i) => (
                    <div key={i} data-testid="kundali-interp-block">
                      <h3>{b.title}</h3>
                      {b.terms && b.terms.length > 0 && <p className="small muted" data-testid="kundali-interp-terms">{hi ? 'शब्द: ' : 'Words: '}{b.terms.map((t, ti) => <span key={t}>{ti > 0 ? ' · ' : ''}<TermTip id={KNOWN_TERM[t]} lang={lang}>{(hi ? getTermDef(t)?.hiTerm : getTermDef(t)?.term.split(' (')[0]) ?? t}</TermTip></span>)}</p>}
                      <p>{b.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="section white">
              <div className="section-head">
                <div><span className="eyebrow">{c.readingEyebrow}</span><h2>{c.readingH2}</h2></div>
                <p>{c.readingNote}</p>
              </div>
              {c.readingLangNote && <p data-testid="kundali-reading-lang-note" className="small muted" style={{ marginBottom: 8 }}>{c.readingLangNote}</p>}
              {readingLoading && <p data-testid="reading-loading" className="subtle">{c.readingLoading}</p>}
              {readingFailed && !readingLoading && (
                <p data-testid="reading-failed" className="result-annotation">{c.readingFailed}</p>
              )}
              <Suspense fallback={<p className="subtle" aria-hidden="true">{c.readingLoading}</p>}>
                {reading && <VedicReading payload={reading} lang={lang} />}
                {reading && (usingSaved || saveChecked) && (
                  <PastPeriodReflection reflections={reading.reflections} dob={readingDob} hasSavedProfile={usingSaved || saveChecked} />
                )}
              </Suspense>
              {loaded && !!profile && <ReadingHistory dob={profile.dob} refreshKey={historyKey} />}
            </section>
            {/* Dec 2026 (item 4): the paid Complete Kundli Report — a real preview, the depth locked. */}
            {reportLoc && readingDob && readingTime && (
              <KundaliReportOffer lang={lang} birth={{ dob: readingDob, time: readingTime, loc: reportLoc, name: displayName }} />
            )}
            <QuickFeedback tool="kundali" lang={lang} />
            {/* Dec 2026: the free monthly "Your month ahead" email from this chart. */}
            {reportLoc && readingDob && readingTime && (
              <MonthAheadSignup lang={lang} birth={{ dob: readingDob, time: readingTime, loc: reportLoc, name: displayName }} />
            )}
            {/* Batch 5 (goal d): every finding in this chart, with what it means + what you can do. */}
            {kundaliFindings.length > 0 && (
              <section className="section" data-testid="kundali-remedies">
                <div className="section-head">
                  <div><span className="eyebrow">{c.remediesEyebrow}</span><h2>{c.remediesH2}</h2></div>
                  <p>{c.remediesNote}</p>
                </div>
                <RemediesForFindings findings={kundaliFindings} lang={lang} />
              </section>
            )}

            {/* Dec 2026 audit: plain timing comes after the reading, before the expert layers. */}
            {data.dashaTimeline && data.dashaTimeline.length > 0 && (
              <section className="section white" data-testid="kundali-ahead">
                <div className="section-head"><div><span className="eyebrow">{c.aheadEyebrow}</span><h2>{c.aheadH2}</h2></div></div>
                <WhatsAhead
                  lagnaSignIndex={data.lagna.signIndex}
                  planets={data.planets.map(p => ({ name: p.name, house: p.house }))}
                  dashaTimeline={data.dashaTimeline}
                  maritalStatus={maritalStatus}
                  lang={lang}
                />
                {!data.requires_birth_time && <DashaTransit lagnaSignIndex={data.lagna.signIndex} moonSignIndex={data.planets.find(p => p.name === 'Moon')?.signIndex ?? data.lagna.signIndex}
                  planets={data.planets.map(p => ({ name: p.name, house: p.house }))} dashaTimeline={data.dashaTimeline} transits={TRANSIT_SERIES.points} lang={lang} />}
                <PeriodForecast dashaTimeline={data.dashaTimeline} lagnaSignIndex={data.lagna.signIndex} planets={data.planets} lang={lang} />
                <DashaDeepDive lang={lang} mahadashas={data.dashaTimeline.map(m => ({ lord: m.lord, start: m.start, end: m.end }))} />
              </section>
            )}

            {/* Dec 2026 audit: every expert table in one place, closed by default, so the plain
                reading is no longer ~13 phone screens down. Contents render only when opened. */}
            <section className="section">
              <details data-testid="kundali-advanced" className="rounded-xl border border-border p-4" onToggle={e => setAdvancedOpen((e.currentTarget as HTMLDetailsElement).open)}>
                <summary data-testid="kundali-advanced-toggle" className="cursor-pointer font-semibold" style={{ fontSize: 17 }}>
                  {c.advanced}
                  <span className="block text-sm font-normal text-muted-foreground">{c.advancedNote}</span>
                </summary>
                {advancedOpen && (
                  <div style={{ marginTop: 12 }}>
              {/* B21: Avkahada Chakra (birth summary) + Ghatak Chakra. */}
              {(() => {
                const sun = data.planets.find(p => p.name === 'Sun'), moon = data.planets.find(p => p.name === 'Moon');
                return sun && moon ? (
                  <Suspense fallback={null}>
                    <AvakahadaSection sun={sun.longitude} moon={moon.longitude} lagnaSignIndex={data.lagna.signIndex - 1} />
                  </Suspense>
                ) : null;
              })()}


              {/* Batch 7 W3: all sixteen vargas (D1…D60) with meaning, BPHS source and a ±5-minute
                  birth-time check — same drawing, same style toggle. */}
              {data.shodashvarga && data.shodashvarga.length > 0 && (
                <Suspense fallback={null}>
                  <ShodashvargaCharts charts={data.shodashvarga} chartStyle={chartStyle} birthTimeKnown={!data.requires_birth_time} lang={lang} nodeMethod={data.nodeMethod ?? 'mean'} />
                </Suspense>
              )}
              {/* Batch 10: Bhava Chalit (Sripati), KP tables and Jaimini (karakas, Karakamsha, Chara Dasha). */}
              {data.birthTimezone?.utcISO && usedCoords && !data.requires_birth_time && (
                <Suspense fallback={null}>
                  <AdvancedSystems birthUtcISO={data.birthTimezone.utcISO} lat={usedCoords.lat} lon={usedCoords.lon} chartStyle={chartStyle} mahadasha={data.dasha?.mahadasha} />
                </Suspense>
              )}
              {/* K13: D9/D10 only — kept as the fallback when a response has no 16-varga set. */}
              {!data.shodashvarga?.length && (data.divisionalCharts?.d9 || data.divisionalCharts?.d10) && (
                <div data-testid="kundali-divisional" style={{ marginTop: 20 }}>
                  <h3 style={{ marginBottom: 4 }}><TermTip id="navamsa">Navamsa (D9)</TermTip> and <TermTip id="dasamsa">Dasamsa (D10)</TermTip></h3>
                  <p className="text-sm text-muted-foreground" style={{ marginBottom: 8 }}>
                    <TermTip id="varga">Divisional charts</TermTip> refine the main chart: the <Link to="/divisional-charts/d9-navamsa/" className="underline">Navamsa</Link> for marriage and inner strength, the <Link to="/divisional-charts/d10-dasamsa/" className="underline">Dasamsa</Link> for career. The first house is each chart’s own Lagna. They are sensitive to birth time — a few minutes can move the Lagna.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {([['d9', 'Navamsa (D9)'], ['d10', 'Dasamsa (D10)']] as const).map(([key, title]) => {
                      const v = data.divisionalCharts?.[key];
                      if (!v) return null;
                      return (
                        <figure key={key} data-testid={`kundali-${key}-chart`} style={{ margin: 0 }}>
                          <figcaption className="text-sm font-semibold text-center" style={{ marginBottom: 4 }}>{title}</figcaption>
                          <Suspense fallback={<div style={{ width: 300, height: 300 }} aria-hidden="true" />}>
                            <KundaliChart lagnaSignIndex={v.lagnaSignIndex} planets={v.planets} style={chartStyle} label={`${title} chart`} lang={lang} />
                          </Suspense>
                        </figure>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Batch 10: second timing system + points chart (collapsed on phones). */}
              <Suspense fallback={null}>
                {data.yoginiDasha && data.yoginiDasha.mahadashas?.length > 0 && <YoginiDashaSection data={data.yoginiDasha} />}
                {data.ashtakavarga && <AshtakavargaSection data={data.ashtakavarga} signs={avSigns(data)} />}
              </Suspense>

                  </div>
                )}
              </details>
            </section>

            </>}
            {/* Dec 2026 audit: the share-image preview moved here from under the chart (it pushed the reading a screen further down). */}
            {!timeUnknown && <section className="section">
              <Suspense fallback={null}>
                <KundaliShareCard data={data} chartStyle={chartStyle} birth={shareBirth} shareText={shareText} whatsappHref={whatsappHref} lang={lang} />
              </Suspense>
            </section>}
          </>
        )}

        {!hi && <section className="report">
          <div><span className="eyebrow">Paid report · {price}</span><h2>The Birthday Blueprint.</h2></div>
          <p>A personalised birthday report — Western, Chinese and Vedic zodiac profiles, numerology and life path, and celebrity birthday twins — for yourself or as a gift. Your Kundali above (chart, doshas and reading) stays free; the Blueprint is a different report and does not add remedies or extra predictions.</p>
          <div className="report-actions">
            <Link className="btn light" to="/birthday-report/">Get the Birthday Blueprint →</Link>
            <p className="small"><Link className="textlink" to="/birthday-report/gift/">Gift a Birthday Blueprint ({price}) →</Link></p>
          </div>
        </section>}

        {/* B14: explanatory guide — always below the tool and its results. */}
        {hi ? <HiKundaliGuide /> : <KundaliGuide />}
      {lang === 'hi' && (
        <section className="section" data-testid="kundali-2027">
          <Rashi2027Links lang="hi" />
        </section>
      )}
    </PajPage>
  );
}
