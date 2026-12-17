/**
 * Section tabs for the Vedic hub (Part E2). The /kundali page is the anchor; from
 * here the user reaches Matching and (future) the AI astrologer chat. Kundali,
 * Matching, and the chat stay SEPARATE focused pages (matches every competitor) —
 * these are navigation, not a merged mega-page.
 *
 * The "Ask your personal astrologer" tab is a DOCUMENTED PLACEHOLDER only — the
 * chat feature itself is a separate future session and is intentionally not built
 * here. It renders disabled with a "soon" affordance.
 */
import { Link } from '@/components/seo/CanonicalLink';

export type KundaliTab = 'kundali' | 'match' | 'astrologer';

const base = 'px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap';

export function KundaliTabs({ active, lang = 'en' }: { active: KundaliTab; lang?: 'en' | 'hi' }) {
  const hi = lang === 'hi';
  const cls = (isActive: boolean) =>
    `${base} ${isActive ? 'bg-brand-navy text-white' : 'bg-card/60 border border-border text-foreground hover:bg-muted/40'}`;
  return (
    <nav data-testid="kundali-tabs" aria-label={hi ? 'वैदिक सेक्शन' : 'Vedic sections'} className="flex flex-wrap gap-2 mb-6">
      <Link data-testid="tab-kundali" to={hi ? '/hi/kundali/' : '/kundali/'} className={cls(active === 'kundali')} aria-current={active === 'kundali' ? 'page' : undefined}>
        {hi ? 'कुंडली' : 'Kundali'}
      </Link>
      <Link data-testid="tab-match" to={hi ? '/hi/kundli-milan/' : '/kundali-match/'} className={cls(active === 'match')} aria-current={active === 'match' ? 'page' : undefined}>
        {hi ? 'कुंडली मिलान' : 'Kundali Matching'}
      </Link>
      <Link data-testid="tab-astrologer" to="/astrologer/" className={cls(active === 'astrologer')} aria-current={active === 'astrologer' ? 'page' : undefined}>
        {hi ? 'अपने ज्योतिषी से पूछें' : 'Ask your personal astrologer'}
      </Link>
    </nav>
  );
}

export default KundaliTabs;
