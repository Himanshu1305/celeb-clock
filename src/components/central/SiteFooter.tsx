import { Link } from '@/components/seo/CanonicalLink';
import { LANGS } from '@/lib/lang/langs.js';
import { POPULAR_TOOLS } from './popularTools';
import { useLocation } from 'react-router-dom';
import { t, uiLangOf, menuTarget } from '@/lib/lang/chrome';
import { FeaturedOnLinks } from '@/components/FeaturedOnLinks';

export type FooterLink = { label: string; to: string };

export const DEFAULT_NAV: FooterLink[] = [
  { label: 'Vedic Astrology', to: '/vedic-astrology/' },
  { label: 'Rashifal 2027', to: '/rashifal-2027/' },
  { label: 'Festivals 2027', to: '/hindu-calendar-2027/' },
  { label: 'Birthday & Celebrity', to: '/celebrity-birthday/' },
  { label: 'Mystic Corner', to: '/mystic-corner/' },
  { label: 'Science & Longevity', to: '/life-expectancy/' },
  { label: 'Methodology', to: '/how-it-works/' },
  { label: 'Why trust us', to: '/why-bornclock/' },
  { label: 'Accuracy', to: '/accuracy/' },
  { label: 'Privacy', to: '/privacy/' },
  { label: 'Contact', to: '/contact/' },
];

/**
 * Central navy site footer (`.paj .site-footer`). Defaults to the standard
 * cross-category nav; pages may pass their own `nav`, `tagline` and `note`.
 */
export const DEFAULT_TAGLINE = 'One birth date. Different kinds of discovery. Facts, traditions and research — with the difference made clear.';

export function SiteFooter({
  tagline = 'One birth date. Different kinds of discovery. Facts, traditions and research — with the difference made clear.',
  nav = DEFAULT_NAV,
  note = '© 2026 BornClock',
}: {
  tagline?: string;
  nav?: FooterLink[];
  note?: string;
}) {
  // Language pages: the footer in the page's language, links to that language's pages where they exist.
  const lang = uiLangOf(useLocation().pathname);
  const to = (path: string) => (lang === 'en' ? path : menuTarget(path, lang).to);
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div>
          <Link className="brand" to="/">bornclock<span className="brand-dot">.</span></Link>
          <p className="subtle">{t(tagline, lang)}</p>
        </div>
        <nav className="footer-nav" aria-label="Footer navigation">
          {nav.map((l) => <Link key={l.to + l.label} to={to(l.to)}>{t(l.label, lang)}</Link>)}
        </nav>
      </div>
      <nav className="footer-nav" aria-label="Popular free tools" data-testid="footer-popular" style={{ display: 'flex', padding: '0 0 12px', flexWrap: 'wrap', gap: '4px 14px' }}>
        <span>{t('Free tools:', lang)}</span>
        {POPULAR_TOOLS.map(l => <Link key={l.to} to={to(l.to)}>{t(l.label, lang)}</Link>)}
      </nav>
      {/* B18: "Read in" — the language landing pages (src/lib/lang/langs.js). */}
      <nav className="footer-nav" aria-label="Read in" data-testid="footer-read-in" style={{ display: 'flex', padding: '0 0 12px', flexWrap: 'wrap' }}>
        <span>{t('Read in:', lang)}</span>
        <Link to="/" lang="en">English</Link>
        <Link to="/hi/rashifal/" lang="hi">हिन्दी</Link>
        {LANGS.map(l => <Link key={l.code} to={`/${l.code}/`} lang={l.code}>{l.native}</Link>)}
      </nav>
      {/* Directory listings that ask for a link back (src/config/featuredOn.ts). */}
      <nav className="footer-nav" aria-label="Featured on" data-testid="footer-featured-on" style={{ display: 'flex', padding: '0 0 12px', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px' }}>
        <span>{t('Featured on:', lang)}</span>
        <FeaturedOnLinks />
      </nav>
      <div className="footer-bottom"><span>{t(note, lang)}</span></div>
    </footer>
  );
}
