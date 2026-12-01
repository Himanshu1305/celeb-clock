import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { palette } from '../theme/palette';
import { hreflangCluster } from '../lib/lang/langs.js';

interface SEOProps {
  title: string;
  description?: string;
  keywords?: string;
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: 'website' | 'article' | 'profile';
  twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player';
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  tags?: string[];
  noindex?: boolean;
  /** Part AD (SEO): emit `noindex, follow` (NOT nofollow) — keeps the page out of the
   * index while STILL letting link equity flow to the pages it links to. Used for thin
   * blog tag-archive views so the real articles they link to stay fully indexable. */
  noindexFollow?: boolean;
  hreflang?: Array<{ lang: string; url: string }>;
  /** Batch 9b: false when the page renders its OWN Article JSON-LD (richer: real dates,
   * author, headline). SEO then emits no main Article/WebPage block, so the page carries
   * exactly one Article. scripts/lib/headDedupe.mjs merges any leftover pair at prerender
   * and scripts/validate-dist.mjs fails the build on >1 Article. */
  articleSchema?: boolean;
  /** B14: explicit BreadcrumbList (name + path) instead of one derived from the canonical
   * path — for URLs whose intermediate segments are not pages (e.g. /horoscope/aries/2027). */
  breadcrumbItems?: Array<{ name: string; path: string }>;
}

const SITE_NAME = 'BornClock - Age & Birthday Calculator';
const SITE_URL = 'https://bornclock.com';
const DEFAULT_OG_IMAGE = `${SITE_URL}/og/default.png`;
const TWITTER_HANDLE = '@bornclock';
const DEFAULT_DESCRIPTION = 'Know your time. Live it well. Life expectancy, birthday insights, and the science of a longer life — all from your date of birth. Free at BornClock.';

/**
 * The head a prerendered page was SERVED with (title, description, social title/description),
 * captured once at boot before react-helmet rewrites anything.
 *
 * Why: scripts/prerender.mjs writes CTR-tuned titles/descriptions from prerender-titles.mjs, and
 * the Worker injects today's values into the daily pages (Panchang, Rahu Kaal, …) — but each page
 * component passes its own (older, longer) strings to <SEO>, and Helmet used to overwrite the
 * served head as soon as the app loaded. Google reads the rendered page, so it saw the old titles.
 * The prerender stamps <meta name="bc-head" content="/route"> on every page it writes; on the first
 * render of THAT route the served values win. Client-side navigation to other routes is unaffected.
 */
type ServedHead = { path: string; title: string; description: string; ogTitle: string; ogDescription: string };
const normPath = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
const SERVED_HEAD: ServedHead | null = (() => {
  if (typeof document === 'undefined') return null;
  const marker = document.querySelector('meta[name="bc-head"]')?.getAttribute('content');
  if (!marker) return null;
  const content = (sel: string) => document.head.querySelector(sel)?.getAttribute('content') || '';
  const title = document.title;
  const description = content('meta[name="description"]');
  if (!title) return null;
  return {
    path: normPath(marker), title, description,
    ogTitle: content('meta[property="og:title"]') || title,
    ogDescription: content('meta[property="og:description"]') || description,
  };
})();
function servedHeadForCurrentPage(): ServedHead | null {
  if (!SERVED_HEAD || typeof window === 'undefined') return null;
  return normPath(window.location.pathname) === SERVED_HEAD.path ? SERVED_HEAD : null;
}

export const SEO = ({
  title,
  description = DEFAULT_DESCRIPTION,
  keywords, 
  canonicalUrl,
  ogImage = DEFAULT_OG_IMAGE,
  ogType = 'website',
  twitterCard = 'summary_large_image',
  author,
  publishedTime,
  modifiedTime,
  section,
  tags = [],
  noindex = false,
  noindexFollow = false,
  hreflang,
  articleSchema = true,
  breadcrumbItems,
}: SEOProps) => {
  // Brand exactly once. Most page titles already end with "… | BornClock"; appending
  // SITE_NAME again produced the doubled tab title "… | BornClock | BornClock - Age &
  // Birthday Calculator". If the title already carries the brand, use it as-is; only
  // the un-branded titles (e.g. the homepage) get the full SITE_NAME suffix.
  const served = servedHeadForCurrentPage();
  const fullTitle = served?.title || (/\bBornClock\b/i.test(title) ? title : `${title} | ${SITE_NAME}`);
  if (served?.description) description = served.description;
  const socialTitle = served?.ogTitle || fullTitle;
  const socialDescription = served?.ogDescription || description;
  // Canonical must be the final 200 URL. The Worker 307-redirects non-slash →
  // trailing-slash, so emit the trailing-slash form (matches the sitemap) — a
  // non-slash canonical points at a URL that redirects, which is a weaker signal.
  const canonicalPath = canonicalUrl
    ? (canonicalUrl === '/' ? '/' : canonicalUrl.replace(/\/+$/, '') + '/')
    : undefined;
  const fullCanonicalUrl = canonicalPath ? `${SITE_URL}${canonicalPath}` : undefined;
  // B18: the Rashifal / Rashifal 2027 / Panchang / Kundali-matching pages exist in English,
  // Hindi and eight regional languages — every member of a cluster declares the SAME full,
  // reciprocal hreflang set (src/lib/lang/langs.js hreflangCluster), whatever a page passed.
  const cluster = canonicalPath && !noindex ? hreflangCluster(canonicalPath) : [];
  const alternates = cluster.length > 1 ? cluster : hreflang;

  // Batch 11 (GSC "Duplicate without user-selected canonical"): a URL that has no
  // prerendered file is served the SPA shell (index.html), whose static head carries the
  // HOMEPAGE canonical + og:url. Helmet adds this page's own (data-rh) tags next to them,
  // so the rendered page declared two different canonicals — which Google treats as none.
  // Once this page has its own canonical, drop the static leftovers.
  useEffect(() => {
    if (!fullCanonicalUrl || typeof document === 'undefined') return;
    document.head.querySelectorAll('link[rel="canonical"]:not([data-rh]), meta[property="og:url"]:not([data-rh])')
      .forEach(el => el.remove());
  }, [fullCanonicalUrl]);
  
  // Generate JSON-LD structured data
  const generateStructuredData = () => {
    const baseData: any = {
      '@context': 'https://schema.org',
      '@type': ogType === 'article' ? 'Article' : 'WebPage',
      headline: fullTitle.replace(/\s*[|·]\s*BornClock.*$/i, ''),
      description: description,
      url: fullCanonicalUrl || SITE_URL,
      image: ogImage,
      publisher: {
        '@type': 'Organization',
        // B23: same name as the site Organization; /logo.png never existed.
        name: 'BornClock',
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/bornclock-logo.png`
        }
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': fullCanonicalUrl || SITE_URL
      }
    };

    if (ogType === 'article') {
      baseData.author = author && !/bornclock/i.test(author)
        ? { '@type': 'Person', name: author }
        : { '@type': 'Organization', name: 'BornClock Editorial Team', url: `${SITE_URL}/editorial-policy/` };
      if (publishedTime) {
        baseData.datePublished = publishedTime;
      }
      if (modifiedTime) {
        baseData.dateModified = modifiedTime;
      }
      if (section) {
        baseData.articleSection = section;
      }
      if (tags.length > 0) {
        baseData.keywords = tags.join(', ');
      }
    }

    return JSON.stringify(baseData);
  };

  // Generate BreadcrumbList structured data
  const generateBreadcrumbData = () => {
    if (breadcrumbItems?.length) {
      return JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [{ name: 'Home', path: '/' }, ...breadcrumbItems].map((b, i) => ({
          '@type': 'ListItem', position: i + 1, name: b.name,
          item: b.path === '/' ? SITE_URL : `${SITE_URL}${b.path.replace(/\/+$/, '')}/`,
        })),
      });
    }
    if (!canonicalUrl) return null;
    const pathParts = canonicalUrl.split('/').filter(Boolean);
    const items = [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL }
    ];

    const ZODIAC = new Set(['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces']);
    if (pathParts.length === 3 && pathParts[0] === 'compatibility' && ZODIAC.has(pathParts[1]) && ZODIAC.has(pathParts[2])) {
      // Compatibility pair: collapse the fake middle single-sign segment (not a real page)
      // to Home > Compatibility > "Sign1 & Sign2" so no breadcrumb item 404s.
      const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
      items.push({ '@type': 'ListItem', position: 2, name: 'Compatibility', item: `${SITE_URL}/compatibility` });
      items.push({ '@type': 'ListItem', position: 3, name: `${cap(pathParts[1])} & ${cap(pathParts[2])}`, item: `${SITE_URL}/${pathParts.join('/')}` });
    } else {
      let currentPath = '';
      pathParts.forEach((part, index) => {
        currentPath += `/${part}`;
        items.push({
          '@type': 'ListItem',
          position: index + 2,
          name: part.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
          item: `${SITE_URL}${currentPath}`
        });
      });
    }

    return JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items
    });
  };

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      {author && <meta name="author" content={author} />}
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      {!noindex && noindexFollow && <meta name="robots" content="noindex, follow" />}
      
      {/* Canonical URL */}
      {fullCanonicalUrl && <link rel="canonical" href={fullCanonicalUrl} />}

      {/* hreflang alternates — international SEO */}
      {alternates && alternates.map(h => (
        <link key={h.lang} rel="alternate" hrefLang={h.lang} href={h.url} />
      ))}
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={fullCanonicalUrl || SITE_URL} />
      <meta property="og:title" content={socialTitle} />
      <meta property="og:description" content={socialDescription} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_US" />
      
      {/* Article-specific Open Graph */}
      {ogType === 'article' && publishedTime && (
        <meta property="article:published_time" content={publishedTime} />
      )}
      {ogType === 'article' && modifiedTime && (
        <meta property="article:modified_time" content={modifiedTime} />
      )}
      {ogType === 'article' && author && (
        <meta property="article:author" content={author} />
      )}
      {ogType === 'article' && section && (
        <meta property="article:section" content={section} />
      )}
      {ogType === 'article' && tags.map((tag, index) => (
        <meta key={index} property="article:tag" content={tag} />
      ))}
      
      {/* Twitter */}
      <meta name="twitter:card" content={twitterCard} />
      <meta name="twitter:site" content={TWITTER_HANDLE} />
      <meta name="twitter:creator" content={TWITTER_HANDLE} />
      <meta name="twitter:url" content={fullCanonicalUrl || SITE_URL} />
      <meta name="twitter:title" content={socialTitle} />
      <meta name="twitter:description" content={socialDescription} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={title} />
      
      {/* Additional SEO Meta Tags */}
      <meta name="theme-color" content={palette.purple} />
      <meta name="apple-mobile-web-app-title" content={SITE_NAME} />
      <meta name="application-name" content={SITE_NAME} />
      
      {/* Structured Data - JSON-LD */}
      {articleSchema && (
        <script type="application/ld+json">
          {generateStructuredData()}
        </script>
      )}
      
      {/* Breadcrumb Structured Data */}
      {canonicalUrl && (
        <script type="application/ld+json">
          {generateBreadcrumbData()}
        </script>
      )}
    </Helmet>
  );
};

// Specific SEO component for Blog Articles
interface ArticleSEOProps {
  title: string;
  description: string;
  slug: string;
  author: string;
  publishedDate: string;
  modifiedDate?: string;
  category: string;
  tags: string[];
  featuredImage?: string;
}

export const ArticleSEO = ({
  title,
  description,
  slug,
  author,
  publishedDate,
  modifiedDate,
  category,
  tags,
  featuredImage
}: ArticleSEOProps) => {
  return (
    <SEO
      title={title}
      description={description}
      keywords={tags.join(', ')}
      canonicalUrl={`/blog/${slug}`}
      ogType="article"
      ogImage={featuredImage}
      author={author}
      publishedTime={publishedDate}
      modifiedTime={modifiedDate}
      section={category}
      tags={tags}
    />
  );
};

// FAQ Schema for FAQ pages
interface FAQItem {
  question: string;
  answer: string;
}

export const FAQSchema = ({ items }: { items: FAQItem[] }) => {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(item => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer
      }
    }))
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};

// WebSite + Organization schema for homepage
export const WebSiteSchema = () => {
  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'BornClock',
      url: SITE_URL,
      description: DEFAULT_DESCRIPTION,
      // No SearchAction: no page reads a ?q= search parameter, so advertising one to
      // search engines would point at a search that does nothing (batch 8 review).
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'BornClock',
      url: SITE_URL,
      logo: `${SITE_URL}/bornclock-logo.png`,
      sameAs: ['https://twitter.com/bornclock'],
    },
  ];

  return (
    <Helmet>
      {schema.map((s, i) => (
        <script key={i} type="application/ld+json">{JSON.stringify(s)}</script>
      ))}
    </Helmet>
  );
};

// WebApplication schema for calculator/tool pages
export const WebApplicationSchema = ({ name, description, url }: { name: string; description: string; url: string }) => {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    description,
    url: `${SITE_URL}${url}`,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    provider: { '@type': 'Organization', name: 'BornClock', url: SITE_URL },
  };

  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </Helmet>
  );
};

// HowTo Schema for calculator pages
interface HowToStep {
  name: string;
  text: string;
}

export const HowToSchema = ({ 
  name, 
  description, 
  steps 
}: { 
  name: string; 
  description: string; 
  steps: HowToStep[] 
}) => {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name,
    description,
    step: steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text
    }))
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};
