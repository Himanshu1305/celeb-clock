/**
 * B14 — the 2027 yearly forecast for one sign:
 *   /rashifal/:rashi/2027      (Vedic, English)
 *   /hi/rashifal/:rashi/2027   (Vedic, Hindi — legacy Hindi slugs)
 *   /horoscope/:sign/2027      (Western, tropical)
 *
 * Everything on the page is computed from the real 2027 sky (src/lib/year2027/reading.ts).
 * The page is fixed to the calendar year 2027 (no "today" content), so the prerendered HTML
 * never goes stale.
 */
import { ComparedWithLeaders } from '@/components/vedic/ComparedWithLeaders';
import { paidPriceLabel } from '@/lib/kundliReportPrice';
import { PLACE_HI } from '@/lib/vedic/remedies/temples';
import { OtherLanguages } from '@/components/lang/OtherLanguages';
import { useMemo } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { Link } from '@/components/seo/CanonicalLink';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { ScrollTable } from '@/components/ScrollTable';
import { RASHIS } from '@/lib/vedic/rashifal';
import { remedyByKey, TEMPLES, GEM_CAUTION } from '@/lib/vedic/remedies';
import { computeYearReading, type System } from '@/lib/year2027/reading';
import { longDate, range, TONE_WORD, type Lang } from '@/lib/year2027/text';
import {
  RASHI_SLUGS_2027, RASHI_SLUGS_HI_2027, SIGN_SLUGS_2027, SIGN_EN, RASHI_NAME_EN, RASHI_NAME_HI,
  p2027, year2027Meta, Y2027_PUBLISHED, Y2027_UPDATED,
} from '@/lib/year2027/meta.js';
import { WESTERN_DATES } from '@/lib/year2027/western';
import { ToneBadge, H2, Card, FaqList, LinkChips, KV, YearJsonLd } from './parts';

/** Dec 2026: Rashifal → personal Year-Ahead Report (₹ from kundliReportPrice.ts, same as checkout). */
const YR_PRICE = paidPriceLabel('year_report', 'INR');
const yearReportHref = (l: string) => `${l === 'hi' ? '/hi' : ''}/kundali/?for=year-report`;
const SITE = 'https://bornclock.com';

const T = {
  en: {
    brief: '2027 in brief', facts: 'At a glance', transits: 'The big planetary moves of 2027 for you',
    th: ['Planet', 'Sign', 'Your house', 'When', 'Effect'],
    areas: 'Every area of 2027: love, career, money, health, business, studies, family and property', why: 'Why', todo: 'What to do',
    months: 'Month-by-month 2027', best: 'Best periods of 2027', hard: 'Periods that need care', love: 'Relationship and marriage windows',
    loveLead: 'Windows when Venus or Jupiter supports your houses of love. Use them for important conversations; any marriage date (muhurat) should come from both partners’ full charts.',
    bestLead: 'The stretches where the planets lean most in your favour — good for starting, asking and planning.',
    hardLead: 'The stretches where more planets ask for care. They are not “bad luck” — use them to finish, review and rest.',
    because: 'Because', ecl: 'Eclipses of 2027 and the houses they touch',
    eclLead: 'Dates and times IST (checked against NASA). Tradition keeps the eclipse day quiet — prayer, then charity — and starts nothing new on it.',
    eclTh: ['Eclipse', 'Date & time (IST)', 'House', 'What it means'],
    lucky: 'Lucky months, colours and numbers', luckyMonths: 'Lucky months', colours: 'Colours', numbers: 'Numbers', day: 'Day',
    rem: 'Remedies for 2027 — free practices first', remLead: 'Remedies for this year’s most demanding influences, based on the Vedic astrology texts. Take up whichever suit your faith and routine.',
    mantra: 'Mantra', fasting: 'Fasting (optional)', daan: 'Daan (charity)', temple: 'Temple visit (optional)', gem: 'Gemstone — optional, with caution', fullRem: 'Full remedies page →',
    faq: 'Questions about', method: 'How this forecast is made',
    methodText: 'Rigorously computed: the real sidereal (Lahiri) position of every planet through 2027, split at each exact sign change and read by classical gochar rules from your Moon sign — so every rashi’s page is different. It describes tendencies, not certainties.',
    cta: 'Your Moon sign decides which page is yours. Not sure of it?', ctaBtn: 'Free Kundli — find your Moon sign →',
    others: 'Rashifal 2027 for the other rashis', other: 'हिंदी में पढ़ें', sadeSati: 'Sade Sati and Shani Dhaiya in 2027', ssLink: 'All Sade Sati dates for',
    updated: 'Updated', moonSign: 'Moon sign', also: 'Also see',
  },
  hi: {
    brief: '2027 संक्षेप में', facts: 'एक नज़र में', transits: '2027 में आपके लिए ग्रहों के बड़े बदलाव',
    th: ['ग्रह', 'राशि', 'आपका भाव', 'कब', 'प्रभाव'],
    areas: '2027 में जीवन के हर क्षेत्र का हाल: प्यार, करियर, पैसा, सेहत, व्यापार, पढ़ाई, परिवार और ज़मीन-मकान', why: 'क्यों', todo: 'क्या करें',
    months: '2027 का महीनेवार राशिफल', best: '2027 का सबसे अच्छा समय', hard: 'सावधानी वाला समय', love: 'रिश्तों और शादी के लिए अच्छा समय',
    loveLead: 'वे समय जब शुक्र या गुरु आपके प्यार वाले भावों का साथ देते हैं। ज़रूरी बातचीत इन दिनों में करें; शादी की तारीख़ (मुहूर्त) दोनों की पूरी कुंडली से निकलवाएँ।',
    bestLead: 'वे समय जब ग्रह सबसे ज़्यादा आपके पक्ष में होते हैं — शुरुआत, माँग और योजना के लिए अच्छे।',
    hardLead: 'वे समय जब ज़्यादा ग्रह सावधानी माँगते हैं। यह "दुर्भाग्य" नहीं है — इनमें काम पूरे करें, समीक्षा करें और आराम करें।',
    because: 'कारण', ecl: '2027 के ग्रहण और वे किन भावों को छूते हैं',
    eclLead: 'तारीख़ और समय IST (नासा से मिलान)। परंपरा में ग्रहण के दिन शांति — प्रार्थना, फिर दान — और कोई नई शुरुआत नहीं।',
    eclTh: ['ग्रहण', 'तारीख़ व समय (IST)', 'भाव', 'अर्थ'],
    lucky: 'शुभ महीने, रंग और अंक', luckyMonths: 'शुभ महीने', colours: 'रंग', numbers: 'अंक', day: 'दिन',
    rem: '2027 के उपाय — पहले बिना ख़र्च वाले', remLead: 'इस साल के सबसे ज़्यादा मेहनत माँगने वाले ग्रहों के लिए उपाय, जो वैदिक ज्योतिष की किताबों पर आधारित हैं। अपनी श्रद्धा और सुविधा के अनुसार इन्हें अपनाएँ।',
    mantra: 'मंत्र', fasting: 'व्रत (वैकल्पिक)', daan: 'दान', temple: 'मंदिर दर्शन (वैकल्पिक)', gem: 'रत्न — वैकल्पिक, सावधानी के साथ', fullRem: 'पूरा उपाय पेज →',
    faq: 'प्रश्न —', method: 'यह भविष्यफल कैसे बनाया गया',
    methodText: 'सटीक गणना: 2027 में हर ग्रह की वास्तविक निरयन (लाहिड़ी) स्थिति, राशि-परिवर्तन की सटीक तारीख़ पर बाँटकर, आपकी चंद्र राशि से शास्त्रीय गोचर नियमों से पढ़ी गई — इसलिए हर राशि का पेज अलग है। यह प्रवृत्तियाँ बताता है, निश्चितता नहीं।',
    cta: 'आपकी चंद्र राशि तय करती है कि कौन-सा पेज आपका है। पक्का नहीं पता?', ctaBtn: 'मुफ़्त कुंडली — अपनी चंद्र राशि जानें →',
    others: 'दूसरी राशियों का राशिफल 2027', other: 'Read in English', sadeSati: '2027 में साढ़ेसाती और शनि ढैया', ssLink: 'साढ़ेसाती की सभी तारीख़ें —',
    updated: 'अपडेट', moonSign: 'चंद्र राशि', also: 'यह भी देखें',
  },
} as const;

const W = {
  saturn: 'Saturn in 2027', rem: 'Practical steps for 2027', remLead: 'Simple, practical things to do with this year’s influences — no rituals or purchases needed.',
  method: 'How this horoscope is made',
  methodText: 'Rigorously computed: we take the real tropical (Western) positions of the Sun, Mercury, Venus, Mars, Jupiter and Saturn through 2027, split each planet’s year at its exact sign changes, and count houses from your Sun sign (the “solar houses” used for sun-sign horoscopes). Each placement is read by the classical rule that Jupiter and Venus help most in the angles, trines and the house of gains, while Saturn and Mars give their best results in the 3rd, 6th, 10th and 11th. It describes tendencies, not certainties.',
  cta: 'Want the Vedic view, read from your Moon sign?', ctaBtn: 'Rashifal 2027 →', others: 'Horoscope 2027 for the other signs',
};

// Dec 2026: what a retrograde / combust planet means in 2027, in plain words.
const PLANET_HI_RC: Record<string, string> = { Mercury: 'बुध', Venus: 'शुक्र', Mars: 'मंगल', Jupiter: 'गुरु', Saturn: 'शनि' };
const STATE_MEANING_EN: Record<'retro' | 'combust', Record<string, string>> = {
  retro: {
    Mercury: 'Double-check messages, contracts, travel bookings and gadgets; good for revising and finishing old work.',
    Venus: 'Old relationships and spending habits come up for review; avoid big luxury purchases.',
    Mars: 'Energy turns inward: avoid starting quarrels or new risky ventures, drive with care, finish pending tasks.',
    Jupiter: 'Growth slows to a review: rethink plans, study, and seek advice before big money or family decisions.',
    Saturn: 'Pending duties return: finish old work, clear dues, and expect some delays in new starts.',
  },
  combust: {
    Mercury: 'Talk, trade and paperwork run a little quieter — read everything twice.',
    Venus: 'Shukra Asta: traditionally no weddings, engagements or griha pravesh; relationships and comforts go quiet.',
    Mars: 'Energy and drive dip — pace yourself.',
    Jupiter: 'Guru Asta: traditionally no weddings, mundan or griha pravesh; advice and growth go quiet.',
    Saturn: 'Saturn’s pressure eases a little, but work still needs patience.',
  },
};
const STATE_MEANING_HI: Record<'retro' | 'combust', Record<string, string>> = {
  retro: {
    Mercury: 'संदेश, अनुबंध, यात्रा बुकिंग और गैजेट दो बार जाँचें; पुराने काम दोहराने और पूरे करने के लिए अच्छा।',
    Venus: 'पुराने रिश्ते और ख़र्च की आदतें दोबारा सामने आती हैं; बड़ी विलासिता की ख़रीद टालें।',
    Mars: 'ऊर्जा भीतर मुड़ती है: झगड़े या जोखिम वाले नए काम शुरू न करें, वाहन सावधानी से चलाएँ, अधूरे काम पूरे करें।',
    Jupiter: 'बढ़त रुककर समीक्षा में बदलती है: योजनाएँ दोबारा सोचें, पढ़ें, और पैसे या परिवार के बड़े फ़ैसले सलाह से लें।',
    Saturn: 'अधूरी ज़िम्मेदारियाँ लौटती हैं: पुराने काम पूरे करें, बकाया चुकाएँ, नई शुरुआत में कुछ देरी की उम्मीद रखें।',
  },
  combust: {
    Mercury: 'बातचीत, व्यापार और काग़ज़ी काम थोड़ा धीमा — सब कुछ दो बार पढ़ें।',
    Venus: 'शुक्र अस्त: पारंपरिक रूप से विवाह, सगाई और गृह प्रवेश नहीं; रिश्ते और सुख-सुविधा के काम शांत।',
    Mars: 'ऊर्जा और जोश थोड़ा कम — अपनी गति संतुलित रखें।',
    Jupiter: 'गुरु अस्त: पारंपरिक रूप से विवाह, मुंडन और गृह प्रवेश नहीं; सलाह और बढ़त के काम शांत।',
    Saturn: 'शनि का दबाव थोड़ा कम, पर काम में धैर्य फिर भी ज़रूरी।',
  },
};

export default function YearForecastPage({ system, lang = 'en' }: { system: System; lang?: Lang }) {
  const { sign: slug } = useParams<{ sign: string }>();
  const slugs = system === 'western' ? SIGN_SLUGS_2027 : lang === 'hi' ? RASHI_SLUGS_HI_2027 : RASHI_SLUGS_2027;
  const idx = slug ? slugs.indexOf(slug) : -1;
  const r = useMemo(() => (idx < 0 ? null : computeYearReading(idx, system, lang)), [idx, system, lang]);
  if (idx < 0 || !r) return <Navigate to={system === 'western' ? p2027.horoscopeHub : lang === 'hi' ? p2027.rashifalHubHi : p2027.rashifalHub} replace />;

  const t = T[lang];
  const western = system === 'western';
  const path = western ? p2027.horoscope(idx) : lang === 'hi' ? p2027.rashifalHi(idx) : p2027.rashifal(idx);
  const meta = year2027Meta(path)!;
  const rashi = RASHIS[idx];
  const hubPath = western ? p2027.horoscopeHub : lang === 'hi' ? p2027.rashifalHubHi : p2027.rashifalHub;
  const name = western ? SIGN_EN[idx] : lang === 'hi' ? RASHI_NAME_HI[idx] : RASHI_NAME_EN[idx];
  const hreflang = western ? undefined : [
    { lang: 'en', url: `${SITE}${p2027.rashifal(idx)}/` },
    { lang: 'hi', url: `${SITE}${p2027.rashifalHi(idx)}/` },
    { lang: 'x-default', url: `${SITE}${p2027.rashifal(idx)}/` },
  ];
  const otherLang = western ? null : lang === 'en' ? p2027.rashifalHi(idx) : p2027.rashifal(idx);
  const L = lang === 'hi' && !western ? 'hi' : 'en';
  const crumbs = western
    ? [{ name: 'Horoscope 2027', path: p2027.horoscopeHub }, { name: `${name} 2027`, path }]
    : lang === 'hi'
      ? [{ name: 'राशिफल 2027', path: p2027.rashifalHubHi }, { name: `${name} राशिफल 2027`, path }]
      : [{ name: 'Rashifal 2027', path: p2027.rashifalHub }, { name: `${name} 2027`, path }];

  const facts: Array<{ label: string; value: string }> = western
    ? [
        { label: 'Sun-sign dates', value: WESTERN_DATES[idx] },
        { label: 'Year tone', value: r.headline },
        { label: 'Best stretch', value: r.best[0] ? range(r.best[0].from, r.best[0].to, 'en') : '—' },
        { label: 'Needs care', value: r.challenging[0] ? range(r.challenging[0].from, r.challenging[0].to, 'en') : '—' },
        { label: 'Strongest months', value: r.lucky.months.join(', ') },
      ]
    : [
        { label: t.moonSign, value: lang === 'en' ? `${rashi.sanskrit} (${rashi.english}), ruled by ${rashi.lord}` : `${rashi.hindi}, स्वामी ${rashi.lordHindi}` },
        { label: lang === 'en' ? 'Sade Sati / Dhaiya' : 'साढ़ेसाती / ढैया', value: r.saturn.status === 'sadeSati' ? (lang === 'en' ? 'Sade Sati in 2027' : '2027 में साढ़ेसाती') : r.saturn.status === 'dhaiya' ? (lang === 'en' ? 'Shani Dhaiya in 2027' : '2027 में शनि ढैया') : (lang === 'en' ? 'None in 2027' : '2027 में नहीं') },
        { label: lang === 'en' ? 'Best stretch' : 'सबसे अच्छा समय', value: r.best[0] ? range(r.best[0].from, r.best[0].to, L) : '—' },
        { label: lang === 'en' ? 'Needs most care' : 'सबसे ज़्यादा सावधानी', value: r.challenging[0] ? range(r.challenging[0].from, r.challenging[0].to, L) : '—' },
        { label: t.luckyMonths, value: r.lucky.months.join(', ') },
      ];

  // The three things a visitor wants first, before the long read.
  const good = r.areas.find(a => a.tone === 'favourable');
  const focus = good ?? r.areas.find(a => a.tone === 'challenging') ?? r.areas[0];
  const topThree = [
    r.best[0] && { label: L === 'hi' ? 'सबसे अच्छा समय' : 'Best stretch', text: `${range(r.best[0].from, r.best[0].to, L)} — ${L === 'hi' ? 'नए काम और ज़रूरी बातचीत इन दिनों में रखें।' : 'a good time to start things and have important conversations.'}` },
    r.challenging[0] && { label: L === 'hi' ? 'ध्यान वाला समय' : 'Take care', text: `${range(r.challenging[0].from, r.challenging[0].to, L)} — ${L === 'hi' ? 'धैर्य रखें और बड़े फ़ैसले सोचकर लें।' : 'stay patient and weigh big decisions carefully.'}` },
    { label: focus.title, text: focus.impact },
  ].filter((x): x is { label: string; text: string } => !!x);

  // The single most demanding influence's remedies (the full page links to the rest).
  const remEntries = western ? [] : r.remedyKeys.map(k => remedyByKey(k)).filter((e): e is NonNullable<typeof e> => !!e).slice(0, 1);

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="year2027-forecast"
      seo={(
        <>
          <SEO title={meta.title} description={meta.description} canonicalUrl={path} ogType="article" ogImage="https://bornclock.com/og/vedic.png"
            publishedTime={Y2027_PUBLISHED} modifiedTime={Y2027_UPDATED} section={western ? 'Horoscope 2027' : 'Rashifal 2027'}
            hreflang={hreflang} breadcrumbItems={crumbs} articleSchema={false} />
        </>
      )}
      breadcrumb={{
        trail: western
          ? [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }, { label: 'Horoscope 2027', to: `${p2027.horoscopeHub}/` }]
          : lang === 'hi'
            ? [{ label: 'राशिफल', to: '/hi/rashifal/' }, { label: 'राशिफल 2027', to: `${p2027.rashifalHubHi}/` }]
            : [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }, { label: 'Rashifal 2027', to: `${p2027.rashifalHub}/` }],
        current: western ? `${name} 2027` : lang === 'hi' ? `${name} 2027` : `${name} 2027`,
        edition: western ? 'Horoscope 2027' : lang === 'hi' ? 'वार्षिक राशिफल' : 'Yearly rashifal',
      }}
      footer={{
        tagline: western ? 'Computed horoscopes from the real sky.' : 'Computed Vedic horoscopes from your real Moon sign.',
        nav: western
          ? [{ label: 'Horoscope 2027', to: `${p2027.horoscopeHub}/` }, { label: 'Rashifal 2027', to: `${p2027.rashifalHub}/` }, { label: 'Festivals 2027', to: '/hindu-calendar-2027/' }]
          : [{ label: 'Rashifal 2027', to: `${p2027.rashifalHub}/` }, { label: 'राशिफल 2027', to: `${p2027.rashifalHubHi}/` }, { label: 'Free Kundli', to: '/kundali/' }],
        note: western ? 'Readings follow the astrological tradition — reflective guidance, not certainty.' : 'Readings are computed from sidereal planetary transits and attributed to the Vedic tradition — reflective guidance, not certainty.',
      }}
    >
      <YearJsonLd headline={meta.title} description={meta.description} path={path} crumbs={crumbs} faq={r.faq} lang={L} />
      <section className="section" lang={L}>
        <div className="section-head">
          <div><span className="eyebrow">{western ? 'Horoscope 2027' : lang === 'hi' ? 'राशिफल 2027' : 'Rashifal 2027'}</span><h1 data-testid="year2027-h1">{meta.h1}</h1></div>
          <p>
            <strong data-testid="year2027-headline">{r.headline}</strong>{' '}
            <span className="text-sm text-brand-muted">{t.updated}: {longDate(Y2027_UPDATED, L)}.</span>{' '}
            {otherLang && <Link to={otherLang} lang={lang === 'en' ? 'hi' : 'en'} className="underline" data-testid="year2027-lang-switch">{t.other}</Link>}
          </p>
        </div>

        <Card className="!mt-4" testId="year2027-top3">
          <h2 className="font-semibold text-brand-ink text-lg !mb-2">{L === 'hi' ? 'आपके लिए 2027 की 3 बड़ी बातें' : `3 big things for ${name} in 2027`}</h2>
          <ol className="list-decimal pl-5 space-y-1.5 text-brand-ink">
            {topThree.map(x => <li key={x.label}><strong>{x.label}:</strong> {x.text}</li>)}
          </ol>
          <Link to={L === 'hi' ? '/hi/kundali/' : '/kundali/'} data-testid="year2027-top-cta" className="!mt-3 inline-flex items-center bg-brand-navy text-white rounded-lg px-5 py-2.5 font-semibold">
            {L === 'hi' ? 'अपनी कुंडली से 2027 देखें (मुफ़्त)' : 'See your 2027 from your own chart (free)'}
          </Link>
          {!western && (
            <p className="text-sm !mt-2">
              <Link to={yearReportHref(L)} data-testid="year2027-top-report" className="underline font-semibold text-brand-ink">
                {L === 'hi' ? `या अपनी पूरी 2027 रिपोर्ट लें — ${YR_PRICE} →` : `Or get your personal 2027 report — ${YR_PRICE} →`}
              </Link>
            </p>
          )}
        </Card>

        {!western && <OtherLanguages label={lang === 'en' ? 'Read this in' : 'दूसरी भाषाओं में'} />}
        <H2 id="brief">{t.brief}</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed" data-testid="year2027-brief">
          {L === 'hi' ? (
            <>
              <p>{r.brief[0]}</p>
              <ul className="list-disc pl-5 space-y-2">{r.brief.slice(1).map(p => <li key={p.slice(0, 40)}>{p}</li>)}</ul>
            </>
          ) : r.brief.map(p => <p key={p.slice(0, 40)}>{p}</p>)}
        </div>
        <Card className="!mt-4" testId="year2027-facts">
          <div className="font-semibold text-brand-ink !mb-2">{t.facts}</div>
          <KV rows={facts} />
        </Card>

        <H2 id="transits">{western ? 'The big planetary moves of 2027 for you' : t.transits}</H2>
        <ScrollTable lang={L}>
          <table className="w-full text-sm" data-testid="year2027-transits">
            <thead><tr className="text-left text-brand-muted">{(western ? ['Planet', 'Sign', 'Solar house', 'When', 'Effect'] : t.th).map(h => <th key={h} className="py-1 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {r.transits.map(x => (
                <tr key={x.planet + x.from} className="border-t border-brand-line text-brand-ink">
                  <td className="py-1.5 pr-3 whitespace-nowrap font-medium">{x.planetLabel}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{x.sign}</td>
                  <td className="py-1.5 pr-3">{x.house}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{x.when}</td>
                  <td className="py-1.5 pr-3"><ToneBadge tone={x.tone} label={x.toneLabel} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollTable>

        {/* Dec 2026 (AstroSage-parity): retrograde and combust planets of the year, with what they mean. */}
        {r.planetStates.length > 0 && <>
          <H2 id="retro-combust">{L === 'hi' ? '2027 में वक्री और अस्त ग्रह' : 'Retrograde and combust planets in 2027'}</H2>
          <p className="text-sm text-brand-ink-soft !mb-2">{L === 'hi'
            ? 'वक्री ग्रह पीछे चलता हुआ दिखता है — उसके विषय दोबारा सामने आते हैं। अस्त ग्रह सूर्य के बहुत पास होने से कमज़ोर पड़ता है — उसके विषय धीमे चलते हैं। शुक्र और गुरु अस्त रहते विवाह और गृह प्रवेश के मुहूर्त पारंपरिक रूप से नहीं निकाले जाते।'
            : 'A retrograde planet appears to move backwards — its themes come back for review. A combust planet is too close to the Sun and runs weaker — its themes go quieter. Traditionally, no wedding or griha pravesh muhurta is fixed while Venus or Jupiter is combust.'}</p>
          <ScrollTable lang={L}>
            <table className="w-full text-sm" data-testid="year2027-retro-combust">
              <thead><tr className="text-left text-brand-muted">{(L === 'hi' ? ['ग्रह', 'स्थिति', 'कब', 'क्या करें'] : ['Planet', 'State', 'When', 'What it means']).map(h => <th key={h} className="py-1 pr-3 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {r.planetStates.map(x => (
                  <tr key={x.planet + x.kind + x.from} className="border-t border-brand-line text-brand-ink">
                    <td className="py-1.5 pr-3 whitespace-nowrap font-medium">{L === 'hi' ? PLANET_HI_RC[x.planet] ?? x.planet : x.planet}</td>
                    <td className="py-1.5 pr-3 whitespace-nowrap">{x.kind === 'retro' ? (L === 'hi' ? 'वक्री' : 'Retrograde') : (L === 'hi' ? 'अस्त' : 'Combust')}</td>
                    <td className="py-1.5 pr-3 whitespace-nowrap">{range(x.from, x.to, L)}</td>
                    <td className="py-1.5 pr-3">{(L === 'hi' ? STATE_MEANING_HI : STATE_MEANING_EN)[x.kind][x.planet] ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollTable>
          <p className="text-xs text-brand-muted !mt-1">{L === 'hi' ? 'अस्त की तारीख़ें अलग-अलग पंचांगों में एक-दो दिन अलग हो सकती हैं (अलग दूरी के नियम)।' : 'Combust dates can differ by a day or two between almanacs (they use slightly different distance rules).'}</p>
        </>}

        <H2 id="areas">{western ? 'Love, career, money and health in 2027' : t.areas}</H2>
        <div className="grid md:grid-cols-2 gap-4" data-testid="year2027-areas">
          {r.areas.map(a => (
            <Card key={a.key}>
              <div className="flex items-center justify-between gap-2 !mb-2">
                <h3 className="font-semibold text-brand-ink">{a.title}</h3>
                <ToneBadge tone={a.tone} label={TONE_WORD[L][a.tone]} />
              </div>
              <p className="text-brand-ink font-medium !mb-2">{a.impact}</p>
              <div className="text-sm text-brand-ink-soft"><strong className="text-brand-ink">{t.why}: </strong>
                <ul className="list-disc pl-5 !mt-1 space-y-1">{a.reasons.map(x => <li key={x}>{x}</li>)}</ul>
              </div>
              <p className="text-sm text-brand-ink-soft !mt-2"><strong className="text-brand-ink">{t.todo}: </strong>{a.todo}</p>
            </Card>
          ))}
        </div>

        <H2 id="months">{t.months}</H2>
        <div className="grid md:grid-cols-2 gap-3" data-testid="year2027-months">
          {r.months.map(m => (
            <Card key={m.month}>
              <div className="flex items-center justify-between gap-2 !mb-1">
                <h3 className="font-semibold text-brand-ink">{m.name} 2027</h3>
                <ToneBadge tone={m.tone} label={TONE_WORD[L][m.tone]} />
              </div>
              <p className="text-sm font-medium text-brand-ink">{m.verdict}.</p>
              <p className="text-sm text-brand-ink-soft !mt-1 leading-relaxed">{m.text}</p>
            </Card>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4 !mt-2">
          <div>
            <H2 id="best">{t.best}</H2>
            <p className="text-sm text-brand-muted !mb-2">{t.bestLead}</p>
            <ul className="space-y-2" data-testid="year2027-best">
              {r.best.map(w => <li key={w.from} className="text-sm text-brand-ink"><strong>{range(w.from, w.to, L)}</strong> — {t.because}: {w.why}.</li>)}
            </ul>
          </div>
          <div>
            <H2 id="care">{t.hard}</H2>
            <p className="text-sm text-brand-muted !mb-2">{t.hardLead}</p>
            <ul className="space-y-2" data-testid="year2027-hard">
              {r.challenging.map(w => <li key={w.from} className="text-sm text-brand-ink"><strong>{range(w.from, w.to, L)}</strong> — {t.because}: {w.why}.</li>)}
            </ul>
          </div>
        </div>

        {r.loveWindows.length > 0 && (
          <>
            <H2 id="love-windows">{t.love}</H2>
            <p className="text-sm text-brand-muted !mb-2">{t.loveLead}</p>
            <ul className="space-y-2" data-testid="year2027-love">
              {r.loveWindows.map(w => <li key={w.from} className="text-sm text-brand-ink"><strong>{range(w.from, w.to, L)}</strong> — {w.why}.</li>)}
            </ul>
          </>
        )}

        <H2 id="saturn">{western ? W.saturn : t.sadeSati}</H2>
        <Card testId="year2027-saturn">
          <p className="text-brand-ink leading-relaxed">{r.saturn.text}</p>
          <ul className="!mt-2 space-y-1 text-sm text-brand-ink-soft">
            {r.saturn.rows.map(x => <li key={x.from}><strong className="text-brand-ink">{x.when}</strong> — {x.label}</li>)}
          </ul>
          {!western && <p className="text-sm !mt-2"><Link to={lang === 'hi' ? `/hi/sade-sati/${RASHI_SLUGS_HI_2027[idx]}` : `/sade-sati/${RASHI_SLUGS_2027[idx]}`} className="underline">{t.ssLink} {name} →</Link></p>}
        </Card>

        <H2 id="eclipses">{t.ecl}</H2>
        <p className="text-sm text-brand-muted !mb-2">{western ? 'Every solar and lunar eclipse of 2027 (dates and times IST; checked against NASA’s eclipse tables), and the solar house each one activates for you.' : t.eclLead}</p>
        <ScrollTable lang={L}>
          <table className="w-full text-sm" data-testid="year2027-eclipses">
            <thead><tr className="text-left text-brand-muted">{t.eclTh.map(h => <th key={h} className="py-1 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {r.eclipses.map(e => (
                <tr key={e.date + e.name} className="border-t border-brand-line text-brand-ink align-top">
                  <td className="py-1.5 pr-3">{e.name}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{longDate(e.date, L)}, {e.time}</td>
                  <td className="py-1.5 pr-3">{e.house}</td>
                  <td className="py-1.5 pr-3 text-brand-ink-soft">{e.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollTable>
        <p className="text-sm !mt-2"><Link to="/eclipses/2027/" className="underline">{lang === 'hi' && !western ? 'ग्रहण 2027 — पूरा विवरण →' : 'Eclipses 2027 — full details →'}</Link></p>

        <H2 id="lucky">{t.lucky}</H2>
        <Card testId="year2027-lucky">
          <KV rows={[
            { label: t.luckyMonths, value: r.lucky.months.join(', ') },
            ...(r.lucky.colours.length ? [{ label: t.colours, value: r.lucky.colours.join(', ') }] : []),
            ...(r.lucky.numbers.length ? [{ label: t.numbers, value: r.lucky.numbers.join(', ') }] : []),
            { label: t.day, value: r.lucky.day },
          ]} />
          <p className="text-sm text-brand-ink-soft !mt-3">{r.lucky.text}</p>
        </Card>

        <div className="!mt-8 rounded-xl border border-brand-gold/40 bg-brand-gold/10 p-5" data-testid="year2027-report-card">
          <h2 className="font-semibold text-brand-ink text-lg !mb-1">{L === 'hi' ? `आपकी अपनी 2027 रिपोर्ट — ${YR_PRICE}` : `Your own 2027 report — ${YR_PRICE}`}</h2>
          <p className="text-sm text-brand-ink !mb-2">{L === 'hi'
            ? 'यह पेज इस राशि वाले सभी लोगों के लिए है। रिपोर्ट आपकी जन्म तारीख़, समय और जगह से बनती है — हर महीने आपकी अपनी दशा, ग्रहों की चाल आपकी अपनी चंद्र राशि से, और आपके जन्मदिन वाले साल का चार्ट।'
            : 'This page is for everyone with this sign. The report is built from your own birth date, time and place — the Dasha you run each month, how the planets move from your own Moon, and your birthday-year chart.'}</p>
          <p className="text-sm text-brand-ink !mb-3">{L === 'hi'
            ? `एक बार का भुगतान, कोई सदस्यता नहीं। पहले मुफ़्त कुंडली बनाएँ (1 मिनट), फिर "2027 रिपोर्ट" चुनें।`
            : 'One-time payment, no subscription. Make your free Kundli first (1 minute), then pick the 2027 report.'}</p>
          <Link to={yearReportHref(L)} data-testid="year2027-report-buy" className="inline-flex items-center bg-brand-navy text-white rounded-lg px-5 py-2.5 font-semibold">
            {L === 'hi' ? `मेरी 2027 रिपोर्ट — ${YR_PRICE}` : `Get my 2027 report — ${YR_PRICE}`}
          </Link>{' '}
          <Link to={L === 'hi' ? '/hi/year-ahead-report/' : '/year-ahead-report/'} className="underline font-semibold text-brand-ink ml-3">{L === 'hi' ? 'पहले नमूना देखें →' : 'See a sample first →'}</Link>
        </div>

        <H2 id="remedies">{western ? W.rem : t.rem}</H2>
        <p className="text-sm text-brand-muted !mb-3">{western ? W.remLead : t.remLead}</p>
        {western ? (
          <ul className="list-disc pl-5 space-y-1 text-sm text-brand-ink" data-testid="year2027-steps">
            {r.areas.map(a => <li key={a.key}><strong>{a.title}:</strong> {a.todo}</li>)}
          </ul>
        ) : (
          <div className="grid md:grid-cols-2 gap-4" data-testid="year2027-remedies">
            {remEntries.map(e => {
              const mantra = e.free.mantras[0];
              const temple = e.temples.map(id => TEMPLES[id]).find(Boolean);
              return (
                <Card key={e.key}>
                  <h3 className="font-semibold text-brand-ink !mb-2">{e.name[lang]}</h3>
                  <KV rows={[
                    ...(mantra ? [{ label: t.mantra, value: <><span lang="sa">{mantra.devanagari}</span>{lang === 'en' ? <><br /><em>{mantra.transliteration}</em></> : null} — {mantra.count[lang]}, {mantra.when[lang]}</> }] : []),
                    { label: t.fasting, value: e.free.fasting.text[lang] },
                    ...(e.daan[0] ? [{ label: t.daan, value: `${e.daan[0].what[lang]} — ${e.daan[0].toWhom[lang]}, ${e.daan[0].day[lang]}` }] : []),
                    ...(temple ? [{ label: t.temple, value: lang === 'hi' ? `${temple.name.hi} (${PLACE_HI[temple.town] ?? temple.town}, ${PLACE_HI[temple.state] ?? temple.state})` : `${temple.name[lang]} (${temple.town}, ${temple.state})` }] : []),
                  ]} />
                  <p className="text-sm !mt-2"><Link to={lang === 'hi' ? `/hi/upay/${e.slug}` : `/remedies/${e.slug}`} className="underline">{t.fullRem}</Link></p>
                </Card>
              );
            })}
          </div>
        )}
        {!western && <p className="text-sm text-brand-ink-soft !mt-3" data-testid="year2027-gem-note"><strong className="text-brand-ink">{t.gem}: </strong>{GEM_CAUTION[lang].split(/(?<=[.।])\s/)[0]} <Link to={lang === 'hi' ? '/hi/upay/' : '/remedies/'} className="underline">{lang === 'hi' ? 'सभी उपाय →' : 'All remedies →'}</Link></p>}

        {!western && lang !== 'hi' && <ComparedWithLeaders id="rashifal2027" />}
        <H2 id="faq">{western ? `Questions about ${name} in 2027` : lang === 'hi' ? `${t.faq} ${name} राशिफल 2027` : `${t.faq} ${name} rashifal 2027`}</H2>
        <FaqList items={r.faq} testId="year2027-faq" />

        <div className="!mt-8 rounded-xl border border-brand-purple/30 bg-brand-purple/10 p-4" data-testid="year2027-method">
          <div className="font-semibold text-brand-ink !mb-1">{western ? W.method : t.method}</div>
          <p className="text-sm text-brand-ink">{western ? W.methodText : t.methodText} <Link to="/how-it-works/#vedic" className="underline">{lang === 'hi' && !western ? 'गणना पद्धति →' : 'Methodology →'}</Link></p>
        </div>

        <div className="!mt-6 rounded-xl border border-brand-gold/40 bg-brand-gold/10 p-5 text-center">
          <p className="text-brand-ink !mb-3">{western ? W.cta : t.cta}</p>
          <Link to={western ? `${p2027.rashifalHub}/` : '/kundali/'} className="inline-flex items-center gap-2 bg-brand-navy text-white rounded-lg px-5 py-2.5 font-semibold">{western ? W.ctaBtn : t.ctaBtn}</Link>
        </div>

        <H2 id="others">{western ? W.others : t.others}</H2>
        <LinkChips testId="year2027-others" items={slugs.map((_, i) => i).filter(i => i !== idx).map(i => ({
          to: western ? `${p2027.horoscope(i)}/` : lang === 'hi' ? `${p2027.rashifalHi(i)}/` : `${p2027.rashifal(i)}/`,
          label: western ? SIGN_EN[i] : lang === 'hi' ? `${RASHI_NAME_HI[i]} राशिफल 2027` : `${RASHI_NAME_EN[i]} 2027`,
        }))} />
        <p className="text-sm text-brand-muted !mt-4" data-testid="year2027-also">
          {t.also}: <Link to={`${hubPath}/`} className="underline">{western ? 'Horoscope 2027 (all signs)' : lang === 'hi' ? 'राशिफल 2027 (सभी राशियाँ)' : 'Rashifal 2027 (all rashis)'}</Link>
          {' · '}<Link to={western ? `/zodiac/${SIGN_SLUGS_2027[idx]}/` : lang === 'hi' ? `/hi/rashifal/${RASHI_SLUGS_HI_2027[idx]}/` : `/rashifal/${RASHI_SLUGS_2027[idx]}/today/`} className="underline">{western ? `${name} sign guide` : lang === 'hi' ? `आज का ${name} राशिफल` : `${name} rashifal today`}</Link>
          {' · '}<Link to="/hindu-calendar-2027/" className="underline">{lang === 'hi' && !western ? 'हिंदू कैलेंडर 2027 (अंग्रेज़ी में)' : 'Hindu calendar 2027'}</Link>
          {' · '}<Link to="/numerology-2027/" className="underline">{lang === 'hi' && !western ? 'अंक ज्योतिष 2027' : 'Numerology 2027'}</Link>
          {!western && <>{' · '}<Link to={`${p2027.horoscope(idx)}/`} className="underline">{lang === 'hi' ? 'पश्चिमी होरोस्कोप 2027 (अंग्रेज़ी में)' : `${SIGN_EN[idx]} horoscope 2027 (Western)`}</Link></>}
        </p>
      </section>
    </PajPage>
  );
}
