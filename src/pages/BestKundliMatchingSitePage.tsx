/**
 * /best-kundli-matching-site — hands-on comparison (Dec 2026 search strategy, page 1 of 2).
 * Target searches: "best kundli matching site", "best kundli matching by date of birth",
 * "best kundli matching app for marriage". Every number comes from src/lib/comparisons/
 * matchingSitesTest.ts (recorded 24 Dec 2026). Wording rules: our own interest disclosed first,
 * method and limits shown, "our pick" with stated reasons (never "#1"/"most accurate"),
 * competitors described only by what we saw, and where they do better is said plainly.
 */
import { Link } from '@/components/seo/CanonicalLink';
import { ScrollTable } from '@/components/ScrollTable';
import { ArticleLayout } from '@/components/central';
import { SEO } from '@/components/SEO';
import { JsonLd } from '@/components/JsonLd';
import { TermTip } from '@/components/vedic/TermTip';
import { paidPriceLabel } from '@/lib/kundliReportPrice';
import {
  MATCH_RESULTS, TEST_COUPLE, KOOTA_NAMES, KOOTA_MAX, MATCH_TEST_DATE, MATCH_TEST_DATE_ISO,
} from '@/lib/comparisons/matchingSitesTest';

const link = 'text-primary underline hover:opacity-80';
const th = 'text-left px-3 py-2 font-semibold align-bottom';
const td = 'px-3 py-2 align-top';

const MATCH_PRICE = paidPriceLabel('match_report', 'INR');

export const MATCHING_FAQ: Array<{ q: string; a: string }> = [
  {
    q: 'Why do Kundli matching sites give different Guna Milan scores for the same couple?',
    a: 'Mostly because of Yoni koota tables. The classical texts leave room for interpretation, so sites use slightly different 14-animal tables. In our test, AstroSage and BornClock gave Yoni 3 out of 4 (Elephant groom, Rat bride) and Prokerala, Astroyogi and KundliGPT gave 2. KundliGPT also gave Gana 5 where the others gave 6 — a different Gana table. So the totals were 25.5, 24.5 and 23.5. Some tables also score a pair differently depending on who is the groom. Sites can also differ when the Moon is very close to the edge of a Nakshatra, or when they use a different ayanamsa.',
  },
  {
    q: 'Which matching method does BornClock follow?',
    a: `BornClock follows AstroSage's Ashtakoota tables, because most families cross-check a match there. On ${MATCH_TEST_DATE} we entered 31 couples on AstroSage (30 random couples plus the test couple on this page) and BornClock gave the same score in all 8 kootas and the same total for every one. Those couples are re-checked automatically before every release.`,
  },
  {
    q: 'Is a Guna Milan score of 18 enough for marriage?',
    a: 'Most families treat 18 out of 36 as the minimum, 18–24 as acceptable, 25–32 as good and above 32 as excellent. But the total is only a starting point: Nadi and Bhakoot dosha (and whether they are cancelled), Manglik status and the two full birth charts matter too. No score should be the only reason to say yes or no to a marriage.',
  },
  {
    q: 'Can I do Kundli matching by date of birth only, without the birth time?',
    a: 'Partly. Guna Milan depends on the Moon, which moves about 13 degrees a day, so a date-only match is usually right but can be wrong if the Moon changed Nakshatra that day. Manglik and the 7th-house checks need the birth time. Use the best time you have and treat the result as approximate if the time is a guess.',
  },
  {
    q: 'Is BornClock Kundli matching free?',
    a: `Yes. The full result — all 8 kootas with their meanings, Manglik check, dosha cancellations, 10 Porutham and Kerala porutham — is free, with no sign-in. There is one optional paid product: a detailed Kundli Matching Report for ${MATCH_PRICE}.`,
  },
  {
    q: 'Is there a Kundli matching app?',
    a: 'AstroSage, among others, has Android and iPhone apps. BornClock is a website that works in any phone browser, with nothing to install — open bornclock.com/kundali-match on your phone and add it to your home screen if you use it often.',
  },
];

export default function BestKundliMatchingSitePage() {
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'Best Kundli matching site? We tested 5 with the same couple',
    datePublished: MATCH_TEST_DATE_ISO,
    dateModified: MATCH_TEST_DATE_ISO,
    author: { '@type': 'Organization', name: 'BornClock', url: 'https://bornclock.com/' },
    publisher: { '@type': 'Organization', name: 'BornClock', url: 'https://bornclock.com/' },
    mainEntityOfPage: 'https://bornclock.com/best-kundli-matching-site/',
    about: 'Kundli matching (Guna Milan) websites compared',
  };
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: MATCHING_FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <ArticleLayout
      theme="vedic"
      testId="best-matching-page"
      seo={(
        <SEO
          title="Best Kundli Matching Site? 5 Tested, Same Couple | BornClock"
          description="Same couple on BornClock, AstroSage, Prokerala, Astroyogi and KundliGPT (24 Dec 2026): all 8 Guna Milan scores, Manglik, sign-in and why totals differ."
          keywords="best kundli matching site, best kundli matching website, kundli matching comparison, guna milan comparison, kundli matching by date of birth, best kundli matching app for marriage, astrosage vs prokerala kundli matching, kundligpt kundli matching"
          canonicalUrl="/best-kundli-matching-site"
          ogImage="https://bornclock.com/og/vedic.png"
          modifiedTime={MATCH_TEST_DATE_ISO}
        />
      )}
      breadcrumb={{ trail: [{ label: 'Kundali Matching', to: '/kundali-match/' }], current: 'Best matching site' }}
      footer={{
        tagline: 'One couple, five sites, every score shown.',
        nav: [
          { label: 'Kundali Matching', to: '/kundali-match/' },
          { label: 'कुंडली मिलान', to: '/hi/kundli-milan/' },
          { label: 'Free Kundali', to: '/kundali/' },
          { label: 'Best AI for Kundli', to: '/best-ai-for-kundli-analysis/' },
          { label: 'How we check accuracy', to: '/accuracy/' },
          { label: 'Pricing', to: '/pricing/' },
        ],
      }}
      eyebrow={`Tested ${MATCH_TEST_DATE}`}
      h1="Best Kundli matching site? We tested 5 with the same couple."
      lead="We entered one made-up couple on five popular Kundli matching sites and wrote down everything each one showed: all 8 Guna Milan scores, the Manglik result, what needed a sign-in, and what they tried to sell."
    >
      <JsonLd data={articleJsonLd} id="best-matching-article" />
      <JsonLd data={faqJsonLd} id="best-matching-faq" />
      <section className="section">
        <div className="container mx-auto px-4 py-6 max-w-4xl text-muted-foreground leading-relaxed">

          <p className="mb-6 rounded-lg border border-border bg-muted/40 p-4 text-sm" data-testid="best-matching-disclosure">
            <strong className="text-foreground">Who wrote this:</strong> BornClock publishes this guide, and BornClock is one of the
            five sites tested. Our matching is free; we also sell an optional {MATCH_PRICE} Kundli Matching Report. We tested the
            free version of every site on {MATCH_TEST_DATE} — without signing in, except KundliGPT, which is an app we used signed in. Method and limits are below — if a site has
            changed since, tell us at <a href="mailto:hello@bornclock.com" className={link}>hello@bornclock.com</a> and we will re-test.
          </p>

          <h2 className="text-2xl font-bold text-foreground mb-3">The short answer</h2>
          <ul className="list-disc pl-5 space-y-2 mb-8" data-testid="best-matching-verdict">
            <li>
              <strong className="text-foreground">Our pick for a free, complete, easy-to-read match: BornClock.</strong> All 8 scores
              and what each one means are on the first screen, the scores matched AstroSage’s exactly, the South Indian 10 Porutham
              and Kerala checks come in the same result, it works in Hindi, and there is no sign-in and no consultation pop-up.
            </li>
            <li><strong className="text-foreground">Best if you want an app and many languages: AstroSage.</strong> It has Android and iPhone apps, a downloadable match PDF and a long track record.</li>
            <li><strong className="text-foreground">Best for a detailed Mangal Dosha explanation: Prokerala.</strong> It explains step by step why a Manglik placement is cancelled.</li>
            <li><strong className="text-foreground">Best if you want to talk to a live astrologer next: Astroyogi.</strong> Its result leads straight into paid astrologer consultations.</li>
            <li><strong className="text-foreground">Also good for an AI reading of the match: KundliGPT.</strong> It writes a friendly reading and lets you chat with an AI about it — but its total (23.5) did not match AstroSage’s. Since 25 December 2026 BornClock also lets you ask its AI about the match, using the AstroSage-matching scores.</li>
          </ul>

          <h2 className="text-2xl font-bold text-foreground mb-3">The test couple</h2>
          <p className="mb-3">Both people are made up, so no real person’s birth details are published here.</p>
          <ul className="list-disc pl-5 space-y-1 mb-8" data-testid="best-matching-couple">
            {[TEST_COUPLE.groom, TEST_COUPLE.bride].map(p => (
              <li key={p.name}><strong className="text-foreground">{p.name}:</strong> born {p.born}, {p.place} — {p.moon}</li>
            ))}
          </ul>

          <h2 className="text-2xl font-bold text-foreground mb-3">Every score, side by side</h2>
          <ScrollTable className="mb-3" boxClassName="rounded-lg border border-border">
            <table className="w-full text-sm" data-testid="best-matching-scores">
              <thead className="bg-muted text-foreground">
                <tr>
                  <th scope="col" className={th}>Koota (out of)</th>
                  {MATCH_RESULTS.map(r => <th key={r.id} scope="col" className={th}>{r.site}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {KOOTA_NAMES.map((k, i) => {
                  const vals = MATCH_RESULTS.map(r => r.kootas[i]);
                  const differs = new Set(vals).size > 1;
                  return (
                    <tr key={k} className={differs ? 'bg-amber-50/60' : undefined}>
                      <td className={`${td} font-medium text-foreground`}>{k} ({KOOTA_MAX[i]})</td>
                      {vals.map((v, j) => <td key={j} className={td}>{v}</td>)}
                    </tr>
                  );
                })}
                <tr className="font-semibold text-foreground">
                  <td className={td}>Total (36)</td>
                  {MATCH_RESULTS.map(r => <td key={r.id} className={td} data-testid={`best-matching-total-${r.id}`}>{r.total}</td>)}
                </tr>
              </tbody>
            </table>
          </ScrollTable>
          <p className="text-sm mb-8">
            The main difference is <TermTip id="yoni">Yoni</TermTip>. The groom’s Revati Nakshatra is an Elephant
            and the bride’s Purva Phalguni is a Rat. AstroSage and BornClock score that pair 3 out of 4; Prokerala and Astroyogi
            score it 2, and so does KundliGPT. None of this is a mistake — the traditional 14-animal tables differ. KundliGPT also scored Gana 5 where the other four gave 6 (a different Gana table, not a calculation error). BornClock follows AstroSage’s table because
            most families cross-check a match there; see <Link to="/accuracy/" className={link}>how we check this</Link>.
          </p>

          <h2 className="text-2xl font-bold text-foreground mb-3">What else each site showed</h2>
          <ScrollTable className="mb-8" boxClassName="rounded-lg border border-border">
            <table className="w-full text-sm" data-testid="best-matching-features">
              <thead className="bg-muted text-foreground">
                <tr>
                  <th scope="col" className={th}>Site</th>
                  <th scope="col" className={th}>All 8 scores shown?</th>
                  <th scope="col" className={th}>Manglik result</th>
                  <th scope="col" className={th}>Extra checks</th>
                  <th scope="col" className={th}>Sign-in</th>
                  <th scope="col" className={th}>Hindi</th>
                  <th scope="col" className={th}>Paid prompts we saw</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {MATCH_RESULTS.map(r => (
                  <tr key={r.id}>
                    <td className={`${td} font-medium text-foreground`}>
                      {r.ownSite ? <Link to="/kundali-match/" className={link}>{r.site}</Link> : <a href={r.url} className={link} target="_blank" rel="noopener nofollow">{r.site}</a>}
                    </td>
                    <td className={td}>{r.allEightShown}</td>
                    <td className={td}>{r.manglik}</td>
                    <td className={td}>{r.extras}</td>
                    <td className={td}>{r.signIn}</td>
                    <td className={td}>{r.hindi}</td>
                    <td className={td}>{r.paidPrompts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollTable>

          <h2 className="text-2xl font-bold text-foreground mb-3">Where the others do better than BornClock</h2>
          <ul className="list-disc pl-5 space-y-2 mb-8" data-testid="best-matching-others-win">
            <li><strong className="text-foreground">AstroSage</strong> has native phone apps and more Indian languages, and links to a full set of paid and free reports for each person. BornClock is a website only (it can be added to your phone’s home screen).</li>
            <li><strong className="text-foreground">Prokerala</strong> offers a downloadable Manglik report, and folds its wider Mangal Dosha cancellation rules into the verdict (BornClock shows those rules separately and keeps the AstroSage verdict).</li>
            <li><strong className="text-foreground">Astroyogi</strong> offers live astrologers if you want a human to read the match.</li>
            <li><strong className="text-foreground">KundliGPT</strong> is a polished app with saved family profiles.</li>
            <li>We did not test Hindi on Prokerala, Astroyogi or KundliGPT, so we do not mark it as missing.</li>
          </ul>

          <p className="mb-8 text-sm" data-testid="best-matching-update">
            <strong className="text-foreground">Updated 25 December 2026:</strong> after this test BornClock added what the others did better — Rajju and
            Vedha shown next to the score (as Astroyogi does), a step-by-step Mangal Dosha checklist and a choice of North or South Indian
            system (as Prokerala does), an AI reading in sections and “Ask the AI about this match” (as KundliGPT does), and a link to each
            person’s full Kundli (as AstroSage does). The scores above did not change.
          </p>

          <h2 className="text-2xl font-bold text-foreground mb-3">How we tested</h2>
          <ul className="list-disc pl-5 space-y-2 mb-8" data-testid="best-matching-method">
            <li>Same couple, same birth details, entered on each site’s free Kundli matching page on {MATCH_TEST_DATE}, on a desktop browser, without signing in (KundliGPT: signed in, because it is an app with saved profiles). The boy/groom field was Test A.</li>
            <li>Default settings on every site (Lahiri ayanamsa).</li>
            <li>We copied each site’s 8 scores and total exactly as shown, and noted what was on the result page.</li>
            <li>To make sure BornClock follows AstroSage on more than one couple, we also entered 30 random couples on AstroSage the same day: BornClock matched every koota for all of them.</li>
          </ul>

          <h2 className="text-2xl font-bold text-foreground mb-3">Limits of this test</h2>
          <ul className="list-disc pl-5 space-y-2 mb-8">
            <li>One couple, one day. Sites change; scores can differ for couples whose Moon is close to a Nakshatra boundary.</li>
            <li>We compared calculations and what each page shows — not whether any prediction comes true.</li>
            <li>Only free versions were tested. Paid reports were not bought.</li>
          </ul>

          <div className="rounded-xl border border-border p-5 mb-8 text-center" data-testid="best-matching-cta">
            <p className="text-foreground font-semibold mb-2">See all 8 scores for your own match — free, no sign-in.</p>
            <p className="mb-3 text-sm">Enter both birth details and get Guna Milan, Manglik, doshas and 10 Porutham in one result.</p>
            <Link to="/kundali-match/" className="inline-block rounded-lg bg-primary text-primary-foreground px-5 py-2 font-semibold">Match two Kundlis →</Link>
            <p className="mt-3 text-sm"><Link to="/hi/kundli-milan/" className={link}>हिंदी में कुंडली मिलान करें →</Link></p>
            <p className="mt-2 text-sm">Looking for an AI to read your Kundli? See <Link to="/best-ai-for-kundli-analysis/" className={link}>3 AI astrologers tested on the same chart</Link>.</p>
          </div>

          <h2 className="text-2xl font-bold text-foreground mb-3">Questions</h2>
          <div className="space-y-4 mb-8" data-testid="best-matching-faq">
            {MATCHING_FAQ.map(f => (
              <div key={f.q}>
                <h3 className="font-semibold text-foreground">{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </div>

          <p className="text-xs">
            Tested and written by the BornClock team. Last checked {MATCH_TEST_DATE}. Corrections:{' '}
            <a href="mailto:hello@bornclock.com" className={link}>hello@bornclock.com</a>. AstroSage, Prokerala, Astroyogi and KundliGPT are
            trademarks of their owners; they did not review or endorse this page.
          </p>
        </div>
      </section>
    </ArticleLayout>
  );
}

