import { Link } from '@/components/seo/CanonicalLink';
import { p2027, RASHI_NAME_EN, RASHI_NAME_HI } from '@/lib/year2027/meta.js';

/** Links to all 12 rashi 2027 pages, so they are found from the pages people already visit. */
export function Rashi2027Links({ lang, style }: { lang: 'en' | 'hi'; style?: React.CSSProperties }) {
  const hi = lang === 'hi';
  return (
    <nav data-testid={`rashi2027-links-${lang}`} lang={lang} aria-label={hi ? 'राशिफल 2027' : 'Rashifal 2027'} style={{ fontSize: 14, lineHeight: 2, ...style }}>
      <strong style={{ marginRight: 8 }}>{hi ? '2027 का राशिफल (अपनी राशि चुनें):' : 'Rashifal 2027 by Moon sign:'}</strong>
      {(hi ? RASHI_NAME_HI : RASHI_NAME_EN).map((name: string, i: number) => (
        <Link key={name} to={`${hi ? p2027.rashifalHi(i) : p2027.rashifal(i)}/`} className="underline" style={{ marginRight: 12, display: 'inline-block' }}>{name}</Link>
      ))}
    </nav>
  );
}
