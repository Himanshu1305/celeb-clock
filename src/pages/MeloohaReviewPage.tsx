/**
 * /melooha-review — hands-on review of Melooha (tested 25 Dec 2026, web "Ask Vaani", signed in).
 * Target searches: "melooha review", "is melooha accurate", "is melooha free", "melooha app is
 * real or fake", "apps like melooha", "melooha alternative", "astrotalk vs melooha".
 * Same wording rules as /best-ai-for-kundli-analysis: interest disclosed, dated, method and limits
 * shown, competitor described only by what we saw, where it does better said plainly, no
 * "#1 / most accurate". Chart facts in MELOOHA_CHECKS were checked against our engine.
 */
import { Link } from '@/components/seo/CanonicalLink';
import { ScrollTable } from '@/components/ScrollTable';
import { ArticleLayout } from '@/components/central';
import { SEO } from '@/components/SEO';
import { JsonLd } from '@/components/JsonLd';
import { AI_TEST_CHART, ANSWER_KEY, AI_QUESTIONS, MELOOHA_CHECKS } from '@/lib/comparisons/aiKundliTest';

const TESTED = '25 December 2026';
const TESTED_ISO = '2026-12-25';
const link = 'text-primary underline hover:opacity-80';
const th = 'text-left px-3 py-2 font-semibold align-bottom';
const td = 'px-3 py-2 align-top';

const VS_ROWS: Array<{ label: string; melooha: string; bornclock: string }> = [
  { label: 'Chart facts on our test chart', melooha: 'All 6 correct', bornclock: 'All correct (Lagna, Moon, Dasha, transits)' },
  { label: 'Free AI questions', melooha: '1, then paid question packs', bornclock: '3 every day' },
  { label: 'Sign-in needed', melooha: 'Yes (we used it signed in)', bornclock: 'No' },
  { label: 'Dated timing in the answer', melooha: 'Yes (e.g. offer window Feb–June 2027)', bornclock: 'Yes (dated best and hardest stretches for 18 months)' },
  { label: 'Free full Kundli with PDF', melooha: 'Not checked', bornclock: 'Yes — Dasha to 5 levels, yogas, Varshphal, Lal Kitab, KP' },
  { label: 'Free Kundli matching', melooha: 'Not checked', bornclock: 'Yes — same score as AstroSage in all 8 kootas for 31 test couples' },
  { label: 'Daily Panchang, Rashifal 2027, Manglik, Sade Sati', melooha: 'Not checked', bornclock: 'Yes, free, in English and Hindi' },
  { label: 'Phone app', melooha: 'Android and iPhone', bornclock: 'Website only (works in any phone browser)' },
];

export const MELOOHA_FAQ: Array<{ q: string; a: string }> = [
  {
    q: 'Is Melooha accurate?',
    a: `On our test chart, yes. On ${TESTED} we checked 6 chart facts in Melooha’s first answer — Lagna and its Nakshatra, Saturn, Mars, the Sade Sati dates, the D10 career chart and the running Dasha — and all 6 were correct. One chart cannot prove any app is “the most accurate”, and we did not check whether its predictions come true.`,
  },
  {
    q: 'Is Melooha free?',
    a: 'Partly. In our test Melooha answered 1 question for free, then showed a zero question balance and an offer to buy 10 questions at a discount, with a countdown timer. Its App Store listing shows question packs and report packs as in-app purchases. BornClock’s AI astrologer gives 3 free questions every day with no sign-in.',
  },
  {
    q: 'Is the Melooha app real or fake?',
    a: 'It is a real product. Melooha is made by Astroverse Technologies Pvt. Ltd., an Indian company founded in 2022, and it is listed on Google Play and the App Store. In our test it calculated our test chart correctly.',
  },
  {
    q: 'What are some apps like Melooha?',
    a: 'Other AI astrologers include BornClock’s AI astrologer (free, 3 questions a day, no sign-in) and KundliGPT. Both got every chart fact right in our test. Kundali AI got the Lagna wrong on the same chart. See our test of 4 AI astrologers for the full results.',
  },
  {
    q: 'Melooha or Astrotalk — which is better?',
    a: 'They are different kinds of service. Astrotalk connects you to human astrologers and charges by the minute. Melooha and BornClock answer with AI built on your birth chart. We have not tested Astrotalk. If you choose an AI astrologer, first check that it gets your Lagna and running Dasha right.',
  },
  {
    q: 'How can I check Melooha (or any AI astrologer) myself?',
    a: 'Ask it three things: your Lagna, your Moon Nakshatra and your running Mahadasha and Antardasha with end dates. Then make your free Kundli on BornClock or AstroSage with the same birth details and compare. If all three match, the chart underneath is right.',
  },
];

export default function MeloohaReviewPage() {
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'Melooha review: is it accurate and free? We tested it on a known chart',
    datePublished: TESTED_ISO,
    dateModified: TESTED_ISO,
    author: { '@type': 'Organization', name: 'BornClock team', url: 'https://bornclock.com/' },
    publisher: { '@type': 'Organization', name: 'BornClock', url: 'https://bornclock.com/' },
    mainEntityOfPage: 'https://bornclock.com/melooha-review/',
    about: 'Melooha AI astrology app — hands-on accuracy and access test',
  };
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: MELOOHA_FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <ArticleLayout
      theme="vedic"
      testId="melooha-page"
      seo={(
        <SEO
          title="Melooha Review: Is It Accurate & Free? Tested (2026) | BornClock"
          description={`We tested Melooha on a known chart (${TESTED}): all 6 chart facts correct, but 1 free question then paid packs. Fair verdict and a free alternative.`}
          keywords="melooha review, is melooha accurate, is melooha free, melooha app, melooha app real or fake, apps like melooha, melooha alternative, melooha astrology, astrotalk vs melooha, free ai astrologer"
          canonicalUrl="/melooha-review"
          ogImage="https://bornclock.com/og/vedic.png"
          modifiedTime={TESTED_ISO}
        />
      )}
      breadcrumb={{ trail: [{ label: 'AI Astrologer', to: '/astrologer/' }, { label: 'Best AI for Kundli', to: '/best-ai-for-kundli-analysis/' }], current: 'Melooha review' }}
      footer={{
        tagline: 'Every chart fact checked, every claim dated.',
        nav: [
          { label: 'AI Astrologer', to: '/astrologer/' },
          { label: 'Free Kundali', to: '/kundali/' },
          { label: '4 AI astrologers tested', to: '/best-ai-for-kundli-analysis/' },
          { label: 'Matching sites compared', to: '/best-kundli-matching-site/' },
          { label: 'How we check accuracy', to: '/accuracy/' },
        ],
      }}
      eyebrow={`Tested ${TESTED}`}
      h1="Melooha review: is it accurate, and is it free?"
      lead="We gave Melooha a birth chart whose answers we already knew. It got all 6 chart facts right — a good result. But it gave only 1 free question before asking us to buy a pack. Here is exactly what we saw, what it does well, and a free alternative."
    >
      <JsonLd data={articleJsonLd} id="melooha-article" />
      <JsonLd data={faqJsonLd} id="melooha-faq" />
      <section className="section">
        <div className="container mx-auto px-4 py-6 max-w-4xl text-muted-foreground leading-relaxed">

          <p className="mb-6 rounded-lg border border-border bg-muted/40 p-4 text-sm" data-testid="melooha-disclosure">
            <strong className="text-foreground">Who wrote this:</strong> BornClock publishes this review, and BornClock also runs an
            AI astrologer — so we are a competitor. That is why we show the method, the answer key and where Melooha does better.
            Tested on {TESTED}. If Melooha has changed since, tell us at{' '}
            <a href="mailto:hello@bornclock.com" className={link}>hello@bornclock.com</a> and we will re-test.
          </p>

          <h2 className="text-2xl font-bold text-foreground mb-3">The short answer</h2>
          <ul className="list-disc pl-5 space-y-2 mb-8" data-testid="melooha-verdict">
            <li><strong className="text-foreground">Accurate on our test chart: yes.</strong> 6 of 6 chart facts correct, including the D10 career chart.</li>
            <li><strong className="text-foreground">Free: only 1 question.</strong> Then the balance showed zero and an offer to buy 10 questions, with a countdown timer.</li>
            <li><strong className="text-foreground">Real or fake: real.</strong> Made by Astroverse Technologies Pvt. Ltd., on Google Play and the App Store.</li>
            <li>
              <strong className="text-foreground">If you want a free alternative:</strong> BornClock’s{' '}
              <Link to="/astrologer/" className={link}>AI astrologer</Link> also got every chart fact right, gives 3 free questions
              every day, needs no sign-in, and comes with a free Kundli, Kundli matching and daily Panchang.
            </li>
          </ul>

          <h2 className="text-2xl font-bold text-foreground mb-3">“World’s most accurate”? What one chart can and can’t show</h2>
          <p className="mb-8">
            Melooha’s App Store listing calls it the “World’s Most Accurate Astrology Engine”. On our test chart its facts were
            all correct — and so were BornClock’s and KundliGPT’s. Getting the chart right is the minimum, not a ranking: one
            chart cannot show that any app is the most accurate. What you <em>can</em> do is check the facts yourself, which is
            why we publish the answer key below.
          </p>

          <h2 className="text-2xl font-bold text-foreground mb-3">What Melooha said — and our check</h2>
          <p className="mb-3">
            Test chart: <strong className="text-foreground">{AI_TEST_CHART.name}</strong>, born {AI_TEST_CHART.born},{' '}
            {AI_TEST_CHART.place} (a made-up person). Question asked: “{AI_QUESTIONS[0]}”
          </p>
          <ScrollTable className="mb-8" boxClassName="rounded-lg border border-border">
            <table className="w-full text-sm" data-testid="melooha-checks">
              <thead className="bg-muted text-foreground">
                <tr>
                  <th scope="col" className={th}>Melooha said</th>
                  <th scope="col" className={th}>Correct chart (Swiss Ephemeris, Lahiri)</th>
                  <th scope="col" className={th}>Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {MELOOHA_CHECKS.map(c => (
                  <tr key={c.claim}>
                    <td className={td}>{c.claim}</td>
                    <td className={td}>{c.truth}</td>
                    <td className={`${td} font-semibold ${c.ok ? 'text-green-700' : 'text-red-700'}`}>{c.ok ? 'Correct' : 'Wrong'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollTable>
          <p className="mb-8">
            The career part of the answer was short and specific: 2027 as a year of consolidation, an offer or role change
            between February and June 2027, and recognition through pressure rather than the quiet route. It ended by offering to
            read “who clears out in 2028” — a paid follow-up once the free question is used. We could not ask our second question
            (about a small IT business) without buying a pack, and we did not buy one.
          </p>

          <h2 className="text-2xl font-bold text-foreground mb-3">Melooha vs BornClock</h2>
          <ScrollTable className="mb-3" boxClassName="rounded-lg border border-border">
            <table className="w-full text-sm" data-testid="melooha-vs">
              <thead className="bg-muted text-foreground">
                <tr>
                  <th scope="col" className={th}>&nbsp;</th>
                  <th scope="col" className={th}>Melooha</th>
                  <th scope="col" className={th}>BornClock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {VS_ROWS.map(r => (
                  <tr key={r.label}>
                    <td className={`${td} font-medium text-foreground`}>{r.label}</td>
                    <td className={td}>{r.melooha}</td>
                    <td className={td}>{r.bornclock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollTable>
          <p className="mb-8 text-sm">“Not checked” means we did not test that part of Melooha — not that it is missing.</p>

          <h2 className="text-2xl font-bold text-foreground mb-3">Where Melooha does better</h2>
          <ul className="list-disc pl-5 space-y-2 mb-8" data-testid="melooha-wins">
            <li>It read the D10 (career) chart in its very first answer, and got it right.</li>
            <li>Short, conversational answers that are easy to read on a phone.</li>
            <li>Apps for Android and iPhone. BornClock is a website only.</li>
          </ul>

          <h2 className="text-2xl font-bold text-foreground mb-3">Check any AI astrologer yourself</h2>
          <p className="mb-3">These are the correct facts for the test chart. Type the same birth details into any app and compare:</p>
          <div className="mb-8 rounded-lg border border-border p-4" data-testid="melooha-answer-key">
            <dl className="grid gap-2 sm:grid-cols-[12rem_1fr] text-sm">
              {ANSWER_KEY.map(r => (
                <div key={r.label} className="contents">
                  <dt className="font-semibold text-foreground">{r.label}</dt>
                  <dd>{r.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <h2 className="text-2xl font-bold text-foreground mb-3">How we tested, and the limits</h2>
          <ul className="list-disc pl-5 space-y-2 mb-8" data-testid="melooha-method">
            <li>Melooha website (“Ask Vaani”), signed in, on {TESTED}; the question asked word for word as the first question of a new chat.</li>
            <li>Every chart fact checked against Swiss Ephemeris (Lahiri ayanamsa); the Lagna, Moon and Dasha in the answer key are also confirmed on AstroSage. Screenshot kept on file.</li>
            <li>One chart, one answer. AI answers can change from one run to the next, and prices and offers change. We re-test every 3 months.</li>
            <li>We checked chart facts and dates — not whether any prediction comes true.</li>
          </ul>

          <div className="rounded-xl border border-border p-5 mb-8 text-center" data-testid="melooha-cta">
            <p className="text-foreground font-semibold mb-2">Try the free alternative — no sign-in, 3 questions a day.</p>
            <p className="mb-3 text-sm">Make your free Kundli, check your Lagna and Dasha, then ask about career, money or marriage — with dates.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/astrologer/" className="inline-block rounded-lg bg-primary text-primary-foreground px-5 py-2 font-semibold">Ask the AI astrologer free →</Link>
              <Link to="/kundali/" className="inline-block rounded-lg border border-primary text-primary px-5 py-2 font-semibold">Get my free Kundli</Link>
            </div>
            <p className="mt-3 text-sm">See all results: <Link to="/best-ai-for-kundli-analysis/" className={link}>4 AI astrologers tested on the same chart</Link>.</p>
          </div>

          <h2 className="text-2xl font-bold text-foreground mb-3">Questions</h2>
          <div className="space-y-4 mb-8" data-testid="melooha-faq">
            {MELOOHA_FAQ.map(f => (
              <div key={f.q}>
                <h3 className="font-semibold text-foreground">{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </div>

          <p className="text-xs">
            Tested and written by the BornClock team. Last checked {TESTED}. Corrections:{' '}
            <a href="mailto:hello@bornclock.com" className={link}>hello@bornclock.com</a>. Melooha is a trademark of its owner;
            it did not review or endorse this page. See also <Link to="/accuracy/" className={link}>how we check accuracy</Link>.
          </p>
        </div>
      </section>
    </ArticleLayout>
  );
}
