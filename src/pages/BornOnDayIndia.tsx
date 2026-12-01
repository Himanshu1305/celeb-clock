import { useState, useEffect } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import { Link } from '@/components/seo/CanonicalLink';
import { ToolLayout } from '@/components/central';
import { SEO } from '@/components/SEO';
import { CelebrityCard, DisplayCelebrity } from '@/components/CelebrityCard';
import { BirthdayReportCTA } from '@/components/BirthdayReportCTA';
import { WhatsAppShareButton } from '@/components/WhatsAppShareButton';
import { PageFAQ } from '@/components/PageFAQ';
import { getNationalityCelebritiesForDate, CelebrityBirthdayResult } from '@/services/BirthdaySearchService';
import { generateBornOnIndiaTitle, generateBornOnIndiaMeta } from '@/utils/seoHelpers';
import { generateAllSlugs } from '@/utils/celebrityUtils';
import { indianCelebrities } from '@/data/indianCelebrities';
import { ArrowLeft, ArrowRight, ArrowRightCircle } from 'lucide-react';
import indiaDates from '@/data/indiaBornOnDates.json';

// Day-8: name → celebrity-profile slug map, so born-on names link to /celebrity/[slug]/.
const NAME_TO_SLUG = new Map<string, string>();
generateAllSlugs(indianCelebrities as unknown as Record<string, unknown>[]).forEach((celeb, slug) => {
  const nm = String((celeb as Record<string, unknown>).name || '');
  if (nm && !NAME_TO_SLUG.has(nm)) NAME_TO_SLUG.set(nm, slug);
});

const MONTH_NAMES = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_DAYS = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const CURRENT_YEAR = new Date().getFullYear();

interface IndiaDate { slug: string; mmdd: string; month: number; day: number; count: number; top3: string[]; }
const DATES = indiaDates as IndiaDate[];
const SLUG_SET = new Set(DATES.map(d => d.slug));

function slugToMonthDay(slug: string): { month: number; day: number } | null {
  const parts = slug.split('-');
  if (parts.length < 2) return null;
  const dayStr = parts[parts.length - 1];
  const monthStr = parts.slice(0, -1).join('-');
  const monthIdx = MONTH_NAMES.findIndex(m => m.toLowerCase() === monthStr.toLowerCase());
  if (monthIdx < 1) return null;
  const day = parseInt(dayStr, 10);
  if (isNaN(day) || day < 1 || day > MONTH_DAYS[monthIdx]) return null;
  return { month: monthIdx, day };
}

function toMmDd(month: number, day: number): string {
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function toDisplay(c: CelebrityBirthdayResult): DisplayCelebrity {
  const birthYear = c.birthDate ? new Date(c.birthDate + 'T12:00:00').getFullYear() : null;
  const deathYear = c.deathDate ? new Date(c.deathDate + 'T12:00:00').getFullYear() : null;
  return {
    name: c.name,
    birthYear,
    deathYear,
    age: birthYear ? (c.isLiving ? CURRENT_YEAR - birthYear : (deathYear ? deathYear - birthYear : null)) : null,
    isLiving: c.isLiving,
    occupation: c.occupation ?? 'Personality',
    knownFor: c.knownFor,
    imageUrl: null,
    wikipediaUrl: c.wikipediaUrl,
    sitelinks: c.sitelinks,
  };
}

export default function BornOnDayIndia() {
  const { slug } = useParams<{ slug: string }>();
  const parsed = slug ? slugToMonthDay(slug) : null;

  const [celebs, setCelebs] = useState<CelebrityBirthdayResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!parsed) return;
    setLoading(true);
    // Indian-only, ranked by sitelinks — nationality filtered in the query so the
    // count matches the date index (getCountryExtras would miss low-ranked IN on
    // high-volume dates like 01-01).
    getNationalityCelebritiesForDate(toMmDd(parsed.month, parsed.day), 'IN', 30)
      .then(rows => { setCelebs(rows); setLoading(false); })
      .catch(() => setLoading(false));
  }, [slug]);

  // Only render India pages for slugs we generate (>=3 IN celebs); otherwise
  // send the visitor to the parent born-on page.
  if (!parsed) return <Navigate to="/born-on/" replace />;
  if (slug && !SLUG_SET.has(slug)) return <Navigate to={`/born-on/${slug}`} replace />;

  const { month, day } = parsed;
  const monthName = MONTH_NAMES[month];
  const dateLabel = `${monthName} ${day}`;
  // B23: Indian searchers write the day first ("6 August birthday", "6 August ko kiska birthday hai").
  const dmLabel = `${day} ${monthName}`;
  const display = celebs.map(toDisplay);
  // Title/meta come from the same build-time list the prerender uses (indiaBornOnDates.json), so
  // the HTML Google fetches and the page after it loads carry one title — not "— M. Night
  // Shyamalan & More" first and "Born on August 6" once the live list arrives.
  const seoEntry = DATES.find(d => d.slug === slug);
  const seoTop = (seoEntry?.top3 ?? []).map(name => ({ name }));
  const topNames = celebs.slice(0, 3).map(c => c.name);

  // Prev/next among generated India dates (calendar order).
  const idx = DATES.findIndex(d => d.slug === slug);
  const prev = idx > 0 ? DATES[idx - 1] : DATES[DATES.length - 1];
  const next = idx < DATES.length - 1 ? DATES[idx + 1] : DATES[0];

  const answer = topNames.length >= 1
    ? `Famous Indians born on ${dateLabel} include ${topNames.join(', ')}. ${celebs.length} notable Indian personalities — actors, cricketers, leaders, musicians and more — share this birthday, ranked below by global recognition.`
    : `Explore the Indian celebrities born on ${dateLabel}, ranked by global recognition, with ages, professions and birthday facts.`;

  const faqItems = [
    {
      question: `${dmLabel} ko kiska birthday hai?`,
      answer: topNames.length
        ? `${dmLabel} ko ${topNames.join(', ')} ka birthday hai${celebs.length > 3 ? ` — aur ${celebs.length - 3} aur jaane-maane Indians ka bhi` : ''}. (${dmLabel} is the birthday of ${topNames.join(', ')}.) Poori list is page par hai.`
        : `${dmLabel} ko janme Indian celebrities ki list is page par hai.`,
    },
    {
      question: `Which Indian celebrities were born on ${dateLabel}?`,
      answer: topNames.length
        ? `Notable Indians born on ${dateLabel} include ${topNames.join(', ')}${celebs.length > 3 ? `, and ${celebs.length - 3} more` : ''}. The full list, ranked by global recognition, is on this page.`
        : `See the ranked list of Indian personalities born on ${dateLabel} on this page.`,
    },
    // B23: never print "0 well-known Indians" when the list failed to load.
    ...(celebs.length ? [{
      question: `How many notable Indians share the ${dateLabel} birthday?`,
      answer: `Our database records ${celebs.length} well-known Indian personalities born on ${dateLabel}, spanning film, sport, politics, science and the arts.`,
    }] : []),
    {
      question: `Who is the most famous Indian born on ${dateLabel}?`,
      answer: topNames.length
        ? `By global recognition (Wikipedia language coverage), ${topNames[0]} ranks first among Indians born on ${dateLabel}.`
        : `See the top-ranked Indian personality for ${dateLabel} on this page.`,
    },
  ];

  const itemListJsonLd = display.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Indian Celebrities Born on ${dateLabel}`,
    itemListElement: display.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Person',
        name: c.name,
        nationality: 'Indian',
        birthDate: c.birthYear ? `${c.birthYear}-${toMmDd(month, day)}` : undefined,
        url: c.wikipediaUrl ?? undefined,
      },
    })),
  } : null;

  return (
    <ToolLayout
      theme="birthday"
      testId="born-on-india-page"
      seo={(
        <>
          <SEO
            title={generateBornOnIndiaTitle(monthName, day, seoTop)}
            description={generateBornOnIndiaMeta(monthName, day, seoTop, seoEntry?.count)}
            canonicalUrl={`/born-on/${slug}/india`}
            ogType="website"
            ogImage="https://bornclock.com/og/born-on.png"
          />
          {itemListJsonLd && (
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
          )}
        </>
      )}
      breadcrumb={{ trail: [{ label: 'Born On', to: '/born-on/' }, { label: dateLabel, to: `/born-on/${slug}` }], current: 'India 🇮🇳' }}
      footer={{
        tagline: `Indian celebrities born on ${dateLabel}, ranked by global recognition.`,
        nav: [
          { label: 'Born On', to: '/born-on/' },
          { label: 'Born In (months)', to: '/born-in/' },
          { label: 'Celebrities', to: '/celebrity/' },
          { label: 'Privacy', to: '/privacy/' },
        ],
        note: '© 2026 BornClock · Born-on dates.',
      }}
      eyebrow="Born in India"
      h1={<>{dmLabel} Birthday: Indian Celebrities Born on {dateLabel}</>}
      lead={<>{answer}</>}
    >
      <section className="section">
        {/* Celebrity grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-32 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        ) : display.length > 0 ? (
          <div data-testid="celebrity-list" className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            {display.map((celeb, i) => (
              <CelebrityCard key={celeb.name} celebrity={celeb} index={i} profileSlug={NAME_TO_SLUG.get(celeb.name)} showRank />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground mb-8">No Indian celebrities found in our database for this date.</p>
        )}
        <p className="text-xs text-muted-foreground mb-10">Biographical details from Wikipedia · ranked by global recognition (sitelinks).</p>

        {/* Day 7A — WhatsApp share. Built from live celeb names (topNames) + the page URL. */}
        <div data-testid="born-on-whatsapp-share" className="flex flex-col items-center gap-2 mb-10">
          <p className="text-sm text-muted-foreground">Know someone born on {dateLabel}? Share it:</p>
          <WhatsAppShareButton
            message={
              topNames.length > 0
                ? `I found my celebrity birthday twins on BornClock! 🎂\n${topNames.join(', ')} ${topNames.length === 1 ? 'shares' : 'share'} my birthday (${dateLabel}).\nFind YOUR birthday twins → https://bornclock.com/born-on/${slug}/india/`
                : `Discover who shares your birthday on BornClock! 🎂\nhttps://bornclock.com/born-on/${slug}/india/`
            }
          />
        </div>

        {/* Birthday Report CTA — Day 2 growth plan. Converts born-on traffic into
            report generations. Rendered from the live celeb list; on prerender the
            Supabase fetch has resolved by networkidle0 so the celebrity name is baked
            into the static HTML. */}
        <BirthdayReportCTA celebrities={celebs} month={monthName} day={day} />

        {/* Parent link */}
        <div className="bg-card border border-border rounded-xl p-6 mb-6">
          <h2 className="font-semibold text-lg text-foreground mb-2">All celebrities born on {dateLabel}</h2>
          <p className="text-muted-foreground text-sm mb-3">
            See the full global list — plus zodiac sign, birthstone, numerology and calendar facts for {dateLabel}.
          </p>
          <Link to={`/born-on/${slug}/`} className="text-primary hover:underline text-sm">
            Born on {dateLabel} — full guide →
          </Link>
          <p className="mt-2 text-sm">
            <Link to={`/on-this-day/${monthName.toLowerCase()}/${day}/`} className="text-primary hover:underline">
              What happened on {dateLabel} in history →
            </Link>
          </p>
        </div>

        {/* FAQ (reuses PageFAQ; JSON-LD prerenders via body script) */}
        <PageFAQ title={`${dateLabel} — Indian Birthday FAQ`} items={faqItems} />

        {/* CTA */}
        <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 mb-10 text-center">
          <h2 className="font-bold text-xl text-foreground mb-2">Is {dateLabel} YOUR birthday?</h2>
          <p className="text-muted-foreground mb-4">
            Get your complete birthday report — celebrity twins, zodiac deep-dive, numerology and life insights.
          </p>
          <Link
            to={`/birthday-report/`}
            className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-lg px-6 py-3 font-semibold hover:opacity-90 transition-opacity"
          >
            <ArrowRightCircle className="w-4 h-4" />
            Generate my birthday report
          </Link>
        </div>

        {/* Prev / Next India date navigation */}
        <div className="flex justify-between items-center mb-8 gap-2">
          <Link
            to={`/born-on/${prev.slug}/india`}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {MONTH_NAMES[prev.month]} {prev.day}
          </Link>
          <Link to="/born-on/" className="text-sm text-muted-foreground hover:text-foreground">All dates</Link>
          <Link
            to={`/born-on/${next.slug}/india`}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            {MONTH_NAMES[next.month]} {next.day}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Cross-links to viral tools (Task 19 internal linking) */}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/wish/" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            🎂 Send a birthday wish →
          </Link>
          <Link to="/compatibility/" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            💞 Check birthday compatibility →
          </Link>
        </div>
      </section>
    </ToolLayout>
  );
}
