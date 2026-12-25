/**
 * /best-ai-for-kundli-analysis — hands-on comparison (Dec 2026 search strategy, page 2 of 2).
 * Target searches: "best ai for kundli analysis", "ai kundli", "ai astrologer accurate",
 * "is kundligpt accurate". Every value comes from src/lib/comparisons/aiKundliTest.ts
 * (recorded 24 Dec 2026). Same wording rules as /best-kundli-matching-site: interest disclosed,
 * method and limits shown, "our pick" with stated reasons, competitors described only by what we
 * saw, and where they do better said plainly. Kundali AI is named but not linked.
 */
import { Link } from '@/components/seo/CanonicalLink';
import { ScrollTable } from '@/components/ScrollTable';
import { ArticleLayout } from '@/components/central';
import { SEO } from '@/components/SEO';
import { JsonLd } from '@/components/JsonLd';
import { TermTip } from '@/components/vedic/TermTip';
import {
  AI_RESULTS, AI_QUESTIONS, ANSWER_KEY, AI_TEST_CHART, AI_TEST_DATE, AI_TEST_DATE_ISO,
  AI_TEST_MODIFIED, AI_TEST_MODIFIED_ISO,
} from '@/lib/comparisons/aiKundliTest';

const link = 'text-primary underline hover:opacity-80';
const th = 'text-left px-3 py-2 font-semibold align-bottom';
const td = 'px-3 py-2 align-top';

export const AI_KUNDLI_FAQ: Array<{ q: string; a: string }> = [
  {
    q: 'Which AI is best for Kundli analysis?',
    a: `In our December 2026 test, BornClock's AI astrologer, KundliGPT and Melooha all got every chart fact right — Lagna, Moon and the running Dasha. BornClock added exact dated best and hardest stretches for the next 18 months and is the only one of the three with free daily questions and no sign-in. Kundali AI got the Lagna and the running sub-period wrong, so its answers could not be trusted for that chart.`,
  },
  {
    q: 'Is KundliGPT accurate?',
    a: 'On our test chart, yes. KundliGPT gave the correct Lagna (Virgo), the correct running Dasha (Venus Mahadasha, Mercury Antardasha until 3 December 2027) and exact transit dates. Its Kundli matching total for our test couple (23.5) did not match AstroSage (25.5), because it uses different Yoni and Gana tables.',
  },
  {
    q: 'Is Melooha accurate?',
    a: 'On our test chart, yes. Melooha gave the correct Lagna (Virgo, Chitra Nakshatra), Saturn in its own sign, Mars in the 1st house, the Sade Sati peak ending 3 June 2027, the correct D10 placements and the correct running Dasha (Venus–Mercury to December 2027). It gave 1 free question, then asked us to buy a question pack.',
  },
  {
    q: 'Can AI read a Kundli correctly?',
    a: 'Only if the chart maths underneath is right. An AI reading is built on the Lagna, planet positions and Dasha dates. If the Lagna is wrong, every house is wrong — career, marriage and money all get read from the wrong place — so even a well-written answer will be wrong. Check the facts first, then judge the advice.',
  },
  {
    q: 'How do I check if an AI astrologer is accurate?',
    a: 'Ask it three things: your Lagna, your Moon Nakshatra and your running Mahadasha and Antardasha with their end dates. Then make your free Kundli on AstroSage or BornClock with the same birth details and compare. If any of the three is different, do not trust its predictions for your chart.',
  },
  {
    q: "Is BornClock's AI astrologer free?",
    a: 'Yes. You can ask 3 questions a day for free, with no sign-in. It reads your full chart — Dasha periods down to the sub-sub-period, transits and yogas — and answers with dates. Your free Kundli on BornClock also shows the same chart facts, so you can check them yourself.',
  },
  {
    q: 'How did you test?',
    a: `On ${AI_TEST_DATE} we entered the same made-up birth details (${AI_TEST_CHART.born}, ${AI_TEST_CHART.place}) in each AI tool and asked the same two questions word for word. We checked every answer against an answer key computed with Swiss Ephemeris (Lahiri ayanamsa) and confirmed on AstroSage, and kept screenshots.`,
  },
];

export default function BestAiForKundliPage() {
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'Best AI for Kundli analysis — we tested 4 AI astrologers on the same chart',
    datePublished: AI_TEST_DATE_ISO,
    dateModified: AI_TEST_MODIFIED_ISO,
    author: { '@type': 'Organization', name: 'BornClock team', url: 'https://bornclock.com/' },
    publisher: { '@type': 'Organization', name: 'BornClock', url: 'https://bornclock.com/' },
    mainEntityOfPage: 'https://bornclock.com/best-ai-for-kundli-analysis/',
    about: 'AI astrologers for Vedic Kundli analysis compared',
  };
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: AI_KUNDLI_FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <ArticleLayout
      theme="vedic"
      testId="best-ai-page"
      seo={(
        <SEO
          title="Best AI for Kundli Analysis? We Tested 4 | BornClock"
          description={`We tested 4 AI astrologers — BornClock, KundliGPT, Melooha, Kundali AI — on the same Kundli (December 2026): who got the Lagna, Dasha and dates right, and who is free.`}
          keywords="best ai for kundli analysis, ai kundli, ai astrologer, ai kundli analysis, is kundligpt accurate, kundligpt alternative, is melooha accurate, melooha alternative, apps like melooha, free ai astrologer, ai vedic astrology"
          canonicalUrl="/best-ai-for-kundli-analysis"
          ogImage="https://bornclock.com/og/vedic.png"
          modifiedTime={AI_TEST_MODIFIED_ISO}
        />
      )}
      breadcrumb={{ trail: [{ label: 'AI Astrologer', to: '/astrologer/' }], current: 'Best AI for Kundli' }}
      footer={{
        tagline: 'One chart, four AI astrologers, every answer checked.',
        nav: [
          { label: 'AI Astrologer', to: '/astrologer/' },
          { label: 'Free Kundali', to: '/kundali/' },
          { label: 'Matching sites compared', to: '/best-kundli-matching-site/' },
          { label: 'Melooha review', to: '/melooha-review/' },
          { label: 'How we check accuracy', to: '/accuracy/' },
          { label: 'Why BornClock', to: '/why-bornclock/' },
        ],
      }}
      eyebrow={`Last updated ${AI_TEST_MODIFIED}`}
      h1="Best AI for Kundli analysis — we tested 4 AI astrologers on the same chart"
      lead="BornClock’s AI astrologer, KundliGPT and Melooha got every chart fact right. BornClock gave exact dated best and hardest stretches for the year ahead and is the only one with free daily questions and no sign-in. Kundali AI got the Lagna and the running Dasha wrong — and an answer built on the wrong Lagna cannot be right."
    >
      <JsonLd data={articleJsonLd} id="best-ai-article" />
      <JsonLd data={faqJsonLd} id="best-ai-faq" />
      <section className="section">
        <div className="container mx-auto px-4 py-6 max-w-4xl text-muted-foreground leading-relaxed">

          <p className="mb-6 rounded-lg border border-border bg-muted/40 p-4 text-sm" data-testid="best-ai-disclosure">
            <strong className="text-foreground">Who wrote this:</strong> BornClock publishes this guide, and BornClock’s AI
            astrologer is one of the four tools tested. Our AI astrologer is free for 3 questions a day. We tested on {AI_TEST_DATE} (Melooha on {AI_TEST_MODIFIED});
            method and limits are below. If a tool has changed since, tell us at{' '}
            <a href="mailto:hello@bornclock.com" className={link}>hello@bornclock.com</a> and we will re-test.
          </p>

          <h2 className="text-2xl font-bold text-foreground mb-3">The short answer</h2>
          <ul className="list-disc pl-5 space-y-2 mb-8" data-testid="best-ai-verdict">
            <li>
              <strong className="text-foreground">Our pick for correct chart facts plus dated timing: BornClock.</strong> Correct
              Lagna and Dasha, exact dated best and hardest stretches for the next 18 months, and its Kundli matching gave the same
              score as AstroSage in all 8 kootas for 31 test couples. Free Kundli and 3 free AI questions a day, no sign-in.
            </li>
            <li><strong className="text-foreground">Also strong: KundliGPT.</strong> Correct chart facts, exact dates, decisive answers and a polished app.</li>
            <li><strong className="text-foreground">Also correct: Melooha.</strong> Every chart fact right, including the D10 career chart — but only 1 free question before it asks you to buy a pack. <Link to="/melooha-review/" className={link}>Full Melooha review →</Link></li>
            <li><strong className="text-foreground">Not recommended for this test: Kundali AI.</strong> It gave Libra as the Lagna (the correct Lagna is Virgo) and the wrong running sub-period, on the same birth details.</li>
          </ul>

          <h2 className="text-2xl font-bold text-foreground mb-3">The answer key</h2>
          <p className="mb-3">
            Test chart: <strong className="text-foreground">{AI_TEST_CHART.name}</strong>, born {AI_TEST_CHART.born}, {AI_TEST_CHART.place} (a
            made-up person). These are the correct facts, computed with Swiss Ephemeris (Lahiri ayanamsa) and confirmed on AstroSage —
            use them to check any AI yourself.
          </p>
          <div className="mb-8 rounded-lg border border-border p-4" data-testid="best-ai-answer-key">
            <dl className="grid gap-2 sm:grid-cols-[12rem_1fr] text-sm">
              {ANSWER_KEY.map(r => (
                <div key={r.label} className="contents">
                  <dt className="font-semibold text-foreground">{r.label}</dt>
                  <dd>{r.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <h2 className="text-2xl font-bold text-foreground mb-3">What each AI said</h2>
          <p className="mb-3">We asked each tool the same two questions, word for word:</p>
          <ol className="list-decimal pl-5 space-y-1 mb-4">
            {AI_QUESTIONS.map(q => <li key={q}>“{q}”</li>)}
          </ol>
          <ScrollTable className="mb-8" boxClassName="rounded-lg border border-border">
            <table className="w-full text-sm" data-testid="best-ai-results">
              <thead className="bg-muted text-foreground">
                <tr>
                  <th scope="col" className={th}>AI tool</th>
                  <th scope="col" className={th}><TermTip id="lagna">Lagna</TermTip></th>
                  <th scope="col" className={th}>Running Dasha</th>
                  <th scope="col" className={th}>Exact dates?</th>
                  <th scope="col" className={th}>Answer style</th>
                  <th scope="col" className={th}>Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {AI_RESULTS.map(r => (
                  <tr key={r.id} data-testid={`best-ai-row-${r.id}`}>
                    <td className={`${td} font-medium text-foreground`}>
                      {r.ownSite ? <Link to="/astrologer/" className={link}>{r.tool}</Link>
                        : r.url ? <a href={r.url} className={link} target="_blank" rel="nofollow noopener">{r.tool}</a> : r.tool}
                    </td>
                    <td className={`${td} ${r.lagnaOk ? '' : 'text-red-700 font-semibold'}`}>{r.lagna}</td>
                    <td className={`${td} ${r.dashaOk ? '' : 'text-red-700 font-semibold'}`}>{r.dasha}</td>
                    <td className={td}>{r.dates}</td>
                    <td className={td}>{r.style}</td>
                    <td className={td}>{r.access}{r.testedOn ? <span className="block text-xs">Tested {r.testedOn}</span> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollTable>

          <h2 className="text-2xl font-bold text-foreground mb-3">Why the chart facts matter more than the writing</h2>
          <p className="mb-8">
            Every prediction is read from houses counted from the Lagna. With Virgo rising, career is read from Gemini (the 10th
            house); with Libra rising it is read from Cancer — a different sign, a different lord and a different story. So when an
            AI gets the Lagna wrong, a confident and well-written career answer is still about someone else’s chart. The same goes
            for the Dasha: the running period decides which part of the chart is “switched on” now.
          </p>

          <h2 className="text-2xl font-bold text-foreground mb-3">Where the others do better than BornClock</h2>
          <ul className="list-disc pl-5 space-y-2 mb-8" data-testid="best-ai-others-win">
            <li><strong className="text-foreground">KundliGPT</strong> is a polished app with saved family profiles, a Panchang, a North/South/East chart switch, and an AI-written Kundli matching reading split into bright spots, things to watch and remedies.</li>
            <li><strong className="text-foreground">Melooha</strong> read the D10 (career) chart in its first answer and has Android and iPhone apps.</li>
            <li>BornClock is a website only — there is no app to install (it works in any phone browser).</li>
          </ul>

          <h2 className="text-2xl font-bold text-foreground mb-3">How we tested</h2>
          <ul className="list-disc pl-5 space-y-2 mb-4" data-testid="best-ai-method">
            <li>Same made-up birth details typed into each tool’s standard flow on {AI_TEST_DATE} (Melooha on {AI_TEST_MODIFIED}).</li>
            <li>Melooha gave 1 free question, so only question 1 was asked there; we did not buy a pack.</li>
            <li>The same two questions, word for word, as the first questions of a new chat.</li>
            <li>Every answer checked against the answer key above; screenshots kept on file.</li>
          </ul>
          <h2 className="text-2xl font-bold text-foreground mb-3">Limits of this test</h2>
          <ul className="list-disc pl-5 space-y-2 mb-8">
            <li>One chart, one day. AI answers can change from one run to the next.</li>
            <li>We checked chart facts and dates — not whether any prediction comes true.</li>
            <li>We re-test every 3 months; results may change as these tools update.</li>
          </ul>

          <div className="rounded-xl border border-border p-5 mb-8 text-center" data-testid="best-ai-cta">
            <p className="text-foreground font-semibold mb-2">Check your own chart facts first — then ask.</p>
            <p className="mb-3 text-sm">Make your free Kundli, then ask the AI astrologer about career, money or marriage — with dates.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/kundali/" className="inline-block rounded-lg bg-primary text-primary-foreground px-5 py-2 font-semibold">Get my free Kundli →</Link>
              <Link to="/astrologer/" className="inline-block rounded-lg border border-primary text-primary px-5 py-2 font-semibold">Ask the AI astrologer — 3 free questions a day</Link>
            </div>
            <p className="mt-3 text-sm">Comparing matching sites? See <Link to="/best-kundli-matching-site/" className={link}>5 Kundli matching sites tested with the same couple</Link>.</p>
          </div>

          <h2 className="text-2xl font-bold text-foreground mb-3">Questions</h2>
          <div className="space-y-4 mb-8" data-testid="best-ai-faq">
            {AI_KUNDLI_FAQ.map(f => (
              <div key={f.q}>
                <h3 className="font-semibold text-foreground">{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </div>

          <p className="text-xs">
            Tested and written by the BornClock team. Last checked {AI_TEST_MODIFIED}. Corrections:{' '}
            <a href="mailto:hello@bornclock.com" className={link}>hello@bornclock.com</a>. KundliGPT, Melooha and Kundali AI are
            trademarks of their owners; they did not review or endorse this page. See also{' '}
            <Link to="/accuracy/" className={link}>how we check accuracy</Link> and <Link to="/why-bornclock/" className={link}>why BornClock</Link>.
          </p>
        </div>
      </section>
    </ArticleLayout>
  );
}
