/**
 * /why-bornclock — "Why trust BornClock" (Dec 2026, founder request).
 *
 * The plain-language front door to our accuracy record: what we calculate, how, what we
 * tested and against whom, what we never do, and our honest limits. Every number comes from
 * src/lib/accuracy/evidence.ts (re-derived from fixtures by accuracyEvidence.test.ts), so the
 * page can never drift from the published evidence on /accuracy.
 *
 * Wording rules (India ASCI code, Chapters I and IV): every claim is backed by the evidence
 * shown; competitors are named only as what we compared with, never as being wrong; no
 * "best" or "No. 1"; astrology is "rigorously computed", never "scientifically validated".
 */
import { Link } from '@/components/seo/CanonicalLink';
import { ArticleLayout } from '@/components/central';
import { SEO } from '@/components/SEO';
import { JsonLd } from '@/components/JsonLd';
import { COUNTS, TESTED_MONTH, PAGE_UPDATED_ISO } from '@/lib/accuracy/evidence';

const link = 'text-primary underline hover:opacity-80';
const fmt = (n: number) => n.toLocaleString('en-IN');

/** The record, as tiles: a big number and what it means in plain words. */
const RECORD: Array<{ big: string; what: string; testId: string }> = [
  { big: `${COUNTS.kundaliPositions}/${COUNTS.kundaliPositions}`, what: `planet and Lagna positions, across ${COUNTS.kundaliBirths} test births, matched the professional reference to a tiny fraction of a degree`, testId: 'why-record-positions' },
  { big: `${COUNTS.couples + COUNTS.couplesDec}/${COUNTS.couples + COUNTS.couplesDec}`, what: 'couples got the same Kundli-matching (Guna Milan) score as AstroSage', testId: 'why-record-matching' },
  { big: `${COUNTS.manglikCharts}/${COUNTS.manglikCharts}`, what: 'charts got the same Manglik result as AstroSage', testId: 'why-record-manglik' },
  { big: fmt(COUNTS.panchangSwissTimes), what: 'Panchang timings for every day of 2027 (sunrise, sunset, when each tithi and nakshatra ends) — every one within a minute', testId: 'why-record-panchang' },
  { big: `${fmt(COUNTS.keralaAgree + COUNTS.keralaSweepAgree)}/${fmt(COUNTS.keralaChecks + COUNTS.keralaSweepChecks)}`, what: 'Kerala-style matching scores were the same as ProKerala’s, down to every half point', testId: 'why-record-kerala' },
  { big: '5,000+', what: 'automated checks run before every single update to this website', testId: 'why-record-tests' },
];

const STEPS: Array<[string, string]> = [
  ['Your exact birth moment', 'We take your birth date, time and place and work out the exact moment in time — including the right time zone and summer-time rules, even for births outside India.'],
  ['Where every planet really was', 'We calculate the real position of the Sun, Moon, planets, Rahu and Ketu at that moment, and your rising sign (Lagna). We check these against the astronomical reference professional astrology software is built on.'],
  ['India’s standard method', 'We use the Lahiri ayanamsa, the method adopted for India’s official calendar, so your signs and birth star line up with what most Indian astrologers use.'],
  ['Classical rules, shown openly', 'Dasha periods, doshas, yogas and matching scores follow the classical rules. We show you which rule applied and why — and when a dosha is cancelled, we say so and give the reason.'],
];

const NEVER: string[] = [
  'No ads on your results.',
  'No login or phone number needed to make your Kundli.',
  'No fear-based predictions — never death, disease or doom.',
  'No paid pujas pushed at you. Free remedies always come first.',
  'No per-minute astrologer meter running while you read.',
];

const FAQ: Array<{ q: string; a: string }> = [
  { q: 'How accurate is BornClock?', a: `Our calculations are tested against professional references and we publish the results. In our tests (${TESTED_MONTH}), all ${COUNTS.kundaliPositions} planet and Lagna positions across ${COUNTS.kundaliBirths} test births matched the Swiss Ephemeris to within a tiny fraction of a degree, and our Kundli-matching totals matched AstroSage for all ${COUNTS.couples + COUNTS.couplesDec} test couples.` },
  { q: 'Will my Kundli match other websites?', a: 'For the same birth details and the same method (Lahiri ayanamsa), your signs, birth star and Dasha should match. Small differences usually come from a different birth time, place or method — and if your Lagna sits near a sign boundary, we warn you.' },
  { q: 'Does accurate calculation mean accurate predictions?', a: 'No. We can prove the astronomy and the classical rules are applied correctly. Astrology’s readings are a tradition, not a science, so we present them as guidance, never as certainty.' },
  { q: 'Is BornClock free?', a: 'Yes. Your Kundli, matching, Manglik, Sade Sati, Panchang and readings are free, with no ads and no login.' },
];

export default function WhyBornClockPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <ArticleLayout
      theme="vedic"
      testId="why-bornclock-page"
      seo={(
        <SEO
          title="Why Trust BornClock — Tested, Free, No Ads | BornClock"
          description={`Professional-grade accuracy, free. ${COUNTS.kundaliPositions}/${COUNTS.kundaliPositions} planet positions matched the professional reference; Kundli matching matched AstroSage for ${COUNTS.couples + COUNTS.couplesDec}/${COUNTS.couples + COUNTS.couplesDec} couples. How we calculate, what we test and what we never do.`}
          keywords="why trust BornClock, accurate kundli, kundli accuracy, free kundli no ads, how kundli is calculated"
          canonicalUrl="/why-bornclock"
          ogImage="https://bornclock.com/og/vedic.png"
          modifiedTime={PAGE_UPDATED_ISO}
        />
      )}
      breadcrumb={{ trail: [{ label: 'How it works', to: '/how-it-works/' }], current: 'Why trust us' }}
      footer={{
        tagline: 'Tested, published and free — your chart, calculated with care.',
        nav: [
          { label: 'Free Kundali', to: '/kundali/' },
          { label: 'Kundali Matching', to: '/kundali-match/' },
          { label: 'Accuracy tests', to: '/accuracy/' },
          { label: 'How it works', to: '/how-it-works/' },
          { label: 'Privacy', to: '/privacy/' },
          { label: 'Contact', to: '/contact/' },
        ],
      }}
      eyebrow="Why trust us"
      h1="Professional-grade accuracy, free."
      lead="We test our calculations against professional references and publish the results — so you don’t have to take our word for it."
    >
      <JsonLd data={faqJsonLd} id="why-bornclock-faq" />
      <section className="section">
        <div className="container mx-auto px-4 py-6 max-w-4xl text-muted-foreground leading-relaxed">

          <h2 className="text-2xl font-bold text-foreground mb-4">Our record, in numbers</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-3" data-testid="why-record">
            {RECORD.map(r => (
              <div key={r.testId} data-testid={r.testId} className="rounded-xl border border-border bg-background p-4">
                <div className="text-3xl font-black text-foreground">{r.big}</div>
                <p className="text-sm mt-1">{r.what}</p>
              </div>
            ))}
          </div>
          <p className="text-xs mb-10">
            Tests run in {TESTED_MONTH}. The full list — what we compared, with which reference, how many cases and the
            date — is on <Link to="/accuracy/" className={link}>our accuracy page</Link>.
          </p>

          <h2 className="text-2xl font-bold text-foreground mb-4">How we calculate your chart</h2>
          <ol className="space-y-4 mb-10" data-testid="why-steps">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="flex gap-3">
                <span className="flex-none w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold flex items-center justify-center">{i + 1}</span>
                <div><h3 className="font-semibold text-foreground">{title}</h3><p>{body}</p></div>
              </li>
            ))}
          </ol>

          <h2 className="text-2xl font-bold text-foreground mb-4">What we never do</h2>
          <ul className="space-y-2 mb-10" data-testid="why-never">
            {NEVER.map(n => (
              <li key={n} className="flex gap-2"><span aria-hidden="true" className="text-primary font-bold">✓</span><span className="text-foreground">{n}</span></li>
            ))}
          </ul>

          <h2 className="text-2xl font-bold text-foreground mb-4">Honest about the limits</h2>
          <ul className="list-disc pl-5 space-y-2 mb-10" data-testid="why-limits">
            <li><strong className="text-foreground">Your birth time matters.</strong> A few minutes can change your Lagna. If yours is close to a boundary, we tell you.</li>
            <li><strong className="text-foreground">We test calculations, not predictions.</strong> Astrology is a tradition, not a science. We offer its readings as guidance, never as certainty.</li>
            <li><strong className="text-foreground">Traditions differ.</strong> Where astrologers disagree on a rule, we say which one we follow — see <Link to="/accuracy/" className={link}>our conventions</Link>.</li>
          </ul>

          <h2 className="text-2xl font-bold text-foreground mb-4">Questions</h2>
          <div className="space-y-4 mb-10">
            {FAQ.map(f => (
              <div key={f.q}><h3 className="font-semibold text-foreground">{f.q}</h3><p>{f.a}</p></div>
            ))}
          </div>

          <div className="rounded-xl border border-border bg-background p-5 flex flex-wrap items-center gap-3 justify-between">
            <p className="text-foreground font-semibold">See it for yourself — make your free Kundli.</p>
            <div className="flex flex-wrap gap-2">
              <Link to="/kundali/" className="btn">Free Kundli →</Link>
              <Link to="/kundali-match/" className="btn secondary">Kundli Matching →</Link>
            </div>
          </div>
        </div>
      </section>
    </ArticleLayout>
  );
}
