import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Link } from '@/components/seo/CanonicalLink';
import { Button } from '@/components/ui/button';
import { Sparkles, Home, Crown, Cake, Menu, Star, Activity, X, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { isAdminEmail } from '@/components/AdminRoute';
import { t, tTrigger, uiLangOf, menuTarget, landingPath } from '@/lib/lang/chrome';
import { useSiteLang } from '@/lib/lang/pref';

// ── Part U: FOUR-CATEGORY navigation (+ a small fifth "More/Resources" group) ──
// This is a PRESENTATION-LAYER regrouping only — every route below is unchanged
// from the previous navItems/exploreItems/astrologyItems arrays; items were only
// relabeled into categories. "Compatibility" (/compatibility) was de-duplicated —
// it previously appeared in BOTH the old Astrology and Explore lists; it now lives
// in Vedic Astrology only. See docs/part-u-before-state.md for the full mapping.
type NavItem = { path: string; label: string; emoji: string; premium?: boolean };
type NavCategory = { key: string; trigger: string; heading: string; icon: LucideIcon; items: NavItem[] };

// Part AE positioning decision — category order now leads with Birthday & Celebrity
// (broadest-appeal entry point), Vedic Astrology second (most differentiated), then
// Mystic, Science, and the small Resources "More" group. This is a SITE-WIDE nav change
// (every page). (Superseding the earlier Part V "Vedic first" order.) The homepage
// "choose your path" cards are intentionally left as-is unless a later part changes them.
export const NAV_CATEGORIES: NavCategory[] = [
  {
    key: 'birthday', trigger: 'Birthday Fun', heading: 'Birthday Fun & Celebrity Twins', icon: Cake,
    items: [
      { path: '/birthday-fun/', label: 'Birthday Fun — overview', emoji: '🎈' },
      { path: '/age-calculator/', label: 'Age Calculator', emoji: '⏰' },
      { path: '/todays-birthdays/', label: "Today's Birthdays", emoji: '🎂' },
      { path: '/celebrity-birthday/', label: 'Who Shares My Birthday?', emoji: '🌟' },
      { path: '/birthday-report/', label: 'Birthday Report', emoji: '📋' },
      { path: '/planetary-age/', label: 'Planetary Age', emoji: '🌏' },
      { path: '/age-in-days/', label: 'Age in Days', emoji: '📅' },
      { path: '/age-in-seconds/', label: 'Age in Seconds', emoji: '⏱️' },
      { path: '/birthday-countdown/', label: 'Birthday Countdown', emoji: '🎉' },
      { path: '/celebrity/', label: 'Celebrity Birthday Profiles', emoji: '⭐' },
      { path: '/born-in/', label: 'Born in Each Month', emoji: '📆' },
      { path: '/born-on/india/', label: 'Indian Celebrities by Date', emoji: '🇮🇳' },
      { path: '/weight-on-planets/', label: 'Weight on Planets', emoji: '⚖️' },
      { path: '/gift/', label: 'Gift a Report', emoji: '🎁' },
      { path: '/birthstone/', label: 'Birthstone', emoji: '💠' },
      { path: '/born-on/', label: 'Birthdays by Date', emoji: '🎈' },
    ],
  },
  {
    key: 'vedic', trigger: 'Vedic Astrology', heading: 'Vedic Astrology', icon: Sparkles,
    items: [
      { path: '/vedic-astrology/', label: 'Vedic Astrology — overview', emoji: '🕉️' },
      { path: '/why-bornclock/', label: 'Why trust us', emoji: '✅' },
      { path: '/rashifal-2027/', label: 'Rashifal 2027 (Yearly)', emoji: '✨' },
      { path: '/varshphal/', label: 'Varshphal (Annual Horoscope)', emoji: '🌅' },
      { path: '/rashifal/', label: 'Daily Rashifal', emoji: '☀️' },
      { path: '/panchang/', label: "Today's Panchang", emoji: '📿' },
      { path: '/hindu-calendar-2027/', label: 'Hindu Calendar & Festivals 2027', emoji: '📅' },
      { path: '/kundali/', label: 'Free Kundali (Birth Chart)', emoji: '🪔' },
      { path: '/kundali-match/', label: 'Kundali Matching', emoji: '💑' },
      { path: '/lal-kitab/', label: 'Lal Kitab Kundli', emoji: '📕' },
      { path: '/astrologer/', label: 'Ask an Astrologer (AI)', emoji: '💬' },
      { path: '/sade-sati/', label: 'Sade Sati Calculator', emoji: '🪐' },
      { path: '/muhurat/', label: 'Muhurat Finder', emoji: '🗓️' },
      { path: '/career-report/', label: 'Career Analysis (Vedic)', emoji: '💼' },
      { path: '/gemstones/', label: 'Gemstone Suggestions', emoji: '💍' },
      { path: '/zodiac/', label: 'Western Zodiac', emoji: '♈' },
      { path: '/horoscope-2027/', label: 'Horoscope 2027', emoji: '🌠' },
      { path: '/chinese-zodiac/', label: 'Chinese Zodiac', emoji: '🐉' },
      { path: '/chinese-horoscope-2027/', label: 'Chinese Horoscope 2027', emoji: '🐐' },
      { path: '/vedic-zodiac/', label: 'Indian Zodiac (Vedic)', emoji: '🕉️' },
      { path: '/moon-sign/', label: 'Moon Sign Calculator', emoji: '🌙' },
      { path: '/compatibility/', label: 'Compatibility Calculator', emoji: '💕' },
      { path: '/rashi-ratna/', label: 'Rashi Ratna', emoji: '💎' },
      { path: '/sun-vs-moon-sign/', label: 'Sun Sign vs Moon Sign', emoji: '☀️' },
    ],
  },
  {
    key: 'mystic', trigger: 'Mystic Corner', heading: 'Mystic Corner', icon: Star,
    items: [
      { path: '/mystic-corner/', label: 'Mystic Corner — overview', emoji: '🔮' },
      { path: '/numerology/', label: 'Numerology by Birthday', emoji: '🔢' },
      { path: '/numerology-2027/', label: 'Numerology 2027', emoji: '🗝️' },
      { path: '/name-numerology/', label: 'Name Numerology', emoji: '✍️' },
      { path: '/tarot-card-by-birthday/', label: 'Tarot by Birthday', emoji: '🃏' },
    ],
  },
  {
    key: 'science', trigger: 'Science & Longevity', heading: 'Science & Longevity', icon: Activity,
    items: [
      { path: '/science-longevity/', label: 'Science & Longevity — overview', emoji: '🔬' },
      { path: '/life-expectancy/', label: 'Life Expectancy', emoji: '⏳', premium: true },
      { path: '/biological-age/', label: 'Biological Age', emoji: '🧬' },
      { path: '/biological-age-vs-chronological-age/', label: 'Biological vs Chronological Age', emoji: '📈' },
      { path: '/coach/', label: 'Longevity Coach', emoji: '🧘' },
      { path: '/country-comparison/', label: 'Life Expectancy by Country', emoji: '🌍' },
      { path: '/biorhythm/', label: 'Biorhythm Calculator', emoji: '🌀' },
      { path: '/biorhythm-workout-calculator/', label: 'Biorhythm Workout', emoji: '🏃' },
      { path: '/energy-forecast/', label: 'Energy Forecast', emoji: '⚡' },
    ],
  },
  {
    key: 'more', trigger: 'More', heading: 'Resources', icon: Menu,
    items: [
      { path: '/articles/', label: 'Articles', emoji: '📰' },
      { path: '/answers/', label: 'Answers', emoji: '❓' },
      { path: '/blog/', label: 'Blog', emoji: '📝' },
      { path: '/leaderboard/', label: 'Leaderboard', emoji: '🏆' },
      { path: '/pricing/', label: 'Pricing', emoji: '🏷️' },
      { path: '/embed/', label: 'Embed Our Widget', emoji: '🔗' },
    ],
  },
];

// PRO badge (kept identical to the previous Life Expectancy treatment).
const ProBadge = ({ className = '' }: { className?: string }) => (
  <Badge className={`bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20 hover:bg-amber-500/15 text-[10px] px-1.5 py-0 h-4 ${className}`}>
    <Crown className="w-2.5 h-2.5 mr-0.5" />
    PRO
  </Badge>
);

export const Navigation = () => {
  const location = useLocation();
  const { user, isPremium, isInTrial, trialDaysRemaining, isPaidSubscriber, profile, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Paths are compared without a trailing slash: links use the canonical /x/ form, and a
  // visitor can arrive at either spelling.
  const noSlash = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
  const isActive = (path: string) => noSlash(location.pathname) === noSlash(path);
  const isHomePage = location.pathname === '/';
  // Language pages (Hindi / regional) get the menus in their language, and each link goes to
  // that language's version of the page when one exists (else the English page, marked EN).
  const lang = useSiteLang(); // Dec 2026: the remembered language, not only the URL's
  const homeTo = lang === 'en' ? '/' : `${landingPath(lang)}/`;
  const enTag = (
    <span className="ml-auto text-[9px] font-semibold tracking-wide text-muted-foreground border border-border rounded px-1" title={t('This page is in English', lang)}>EN</span>
  );

  // Trial UI is account-age driven; a paid subscriber must never see it. Gate
  // every trial surface on !isPaidSubscriber (premium_status also excludes them,
  // but this is explicit and survives any premium_status timing gap).
  const showTrialPill = isInTrial && !isPaidSubscriber;
  const showTrialBanner = isInTrial && !profile?.premium_status && !isPaidSubscriber;

  const closeMobile = () => setMobileOpen(false);
  const categoryActive = (cat: NavCategory) => cat.items.some(i => isActive(i.path));

  const mobileLinkClass = (path: string) =>
    `flex items-center gap-3 px-4 py-3.5 min-h-[44px] rounded-lg text-sm font-medium transition-colors ${
      isActive(path)
        ? 'bg-brand-navy/8 text-brand-navy'
        : 'text-gray-700 hover:bg-brand-ivory'
    }`;

  const mobileSectionLabel = (label: string) => (
    <p className="px-4 pt-4 pb-1 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
      {label}
    </p>
  );

  return (
    <div>
      {/* ── Header row ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 relative z-50">
        <Link to="/" className="flex items-center flex-shrink-0">
          <img
            src="/bornclock-logo.png"
            alt="BornClock"
            className="h-10 md:h-12 w-auto"
            style={{ maxHeight: '48px' }}
          />
        </Link>

        {/* Mobile hamburger */}
        <button
          className="md:hidden ml-1 p-3 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors"
          onClick={() => setMobileOpen(o => !o)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {/* Desktop nav — hidden on mobile. Part U: four category dropdowns + a small
            fifth "More" (Resources) group. */}
        <nav className="hidden md:flex items-center gap-1 flex-wrap">
          {!isHomePage && (
            <Link to={homeTo}>
              <Button variant="ghost" size="sm" className="gap-2 transition-all">
                <Home className="w-4 h-4" />
                <span className="hidden sm:inline">{t('Home', lang)}</span>
              </Button>
            </Link>
          )}

          {NAV_CATEGORIES.map((cat) => (
            <DropdownMenu key={cat.key}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant={categoryActive(cat) ? 'default' : 'ghost'}
                  size="sm"
                  className="gap-1.5"
                  data-testid={`nav-cat-${cat.key}`}
                >
                  <cat.icon className="w-4 h-4" />
                  <span className="hidden md:inline">{tTrigger(cat.trigger, lang)}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-h-[80vh] overflow-y-auto">
                <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  {t(cat.heading, lang)}
                </DropdownMenuLabel>
                {cat.items.map((item) => {
                  const target = menuTarget(item.path, lang);
                  return (
                    <Link key={item.path} to={target.to}>
                      <DropdownMenuItem className={`gap-2 cursor-pointer ${isActive(item.path) ? 'bg-accent' : ''}`}>
                        <span className="text-base leading-none">{item.emoji}</span>
                        <span className="flex-1">{t(item.label, lang)}</span>
                        {item.premium && <ProBadge className="ml-auto" />}
                        {target.english && enTag}
                      </DropdownMenuItem>
                    </Link>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          ))}

          {isAdminEmail(user?.email) && (
            <Link to="/admin/" className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1 rounded transition-colors">
              Admin
            </Link>
          )}

          {!loading && isPremium && !showTrialPill && (
            <Link
              to="/upgrade/"
              className="text-brand-gold-text border border-brand-gold/50 bg-brand-gold/20 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-brand-gold/30 transition-colors"
            >
              ⭐ Premium
            </Link>
          )}

          {!loading && !isPremium && !showTrialPill && (
            <Link
              to="/upgrade/"
              className="bg-brand-gold !text-brand-navy px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-gold-hover transition-colors"
            >
              {t('Upgrade', lang)}
            </Link>
          )}

          {!loading && showTrialPill && (
            <Link
              to="/upgrade/"
              className="bg-brand-gold !text-brand-navy px-4 py-2 rounded-lg text-sm font-semibold hover:bg-brand-gold-hover transition-colors"
            >
              Trial: {trialDaysRemaining}d left
            </Link>
          )}
        </nav>
      </div>

      {/* ── Mobile menu panel (fixed overlay) ──────────────────────── */}
      {mobileOpen && (
        <>
          {/* Backdrop — click to close */}
          <div
            className="fixed inset-0 z-40 bg-black/20 md:hidden"
            style={{ top: '56px' }}
            onClick={closeMobile}
          />

          {/* Menu panel — same expandable-section pattern, now four categories + More */}
          <div
            className="fixed inset-x-0 z-50 md:hidden bg-white shadow-xl border-t border-gray-100 overflow-y-auto"
            style={{ top: '56px', maxHeight: 'calc(100vh - 56px)' }}
          >
            <div className="py-2 px-2 pb-8">
              {!isHomePage && (
                <Link to={homeTo} onClick={closeMobile} className={mobileLinkClass('/')}>
                  <Home className="w-4 h-4 text-gray-500 flex-shrink-0" />
                  {t('Home', lang)}
                </Link>
              )}
              {/* Dec 2026: trust page reachable in one tap on phones. */}
              <Link to="/why-bornclock/" onClick={closeMobile} className={mobileLinkClass('/why-bornclock')} data-testid="mobile-why-trust">
                <span className="w-4 text-center text-base leading-none flex-shrink-0">✅</span>
                <span className="flex-1">{t('Why trust us', lang)}</span>
              </Link>

              {NAV_CATEGORIES.map((cat) => (
                <div key={cat.key} data-testid={`mobile-cat-${cat.key}`}>
                  {mobileSectionLabel(t(cat.heading, lang))}
                  {cat.items.map(item => {
                    const target = menuTarget(item.path, lang);
                    return (
                      <Link key={item.path} to={target.to} onClick={closeMobile} className={mobileLinkClass(item.path)}>
                        <span className="w-4 text-center text-base leading-none flex-shrink-0">{item.emoji}</span>
                        <span className="flex-1">{t(item.label, lang)}</span>
                        {item.premium && (
                          <Badge className="bg-amber-500/15 text-amber-700 border-amber-500/20 text-[10px] px-1.5 py-0 h-4">
                            <Crown className="w-2.5 h-2.5 mr-0.5" />PRO
                          </Badge>
                        )}
                        {target.english && enTag}
                      </Link>
                    );
                  })}
                </div>
              ))}

              {isAdminEmail(user?.email) && (
                <Link to="/admin/" onClick={closeMobile} className={mobileLinkClass('/admin')}>
                  <span className="w-4 text-center flex-shrink-0">🛡️</span>
                  Admin Dashboard
                </Link>
              )}

              {/* Upgrade CTA for mobile — only for logged-in non-premium users */}
              {!loading && user && !isPremium && !showTrialPill && (
                <div className="mx-2 mt-4">
                  <Link
                    to="/upgrade/"
                    onClick={closeMobile}
                    className="flex items-center justify-center gap-2 w-full bg-brand-gold !text-brand-navy py-3 rounded-lg text-sm font-semibold hover:bg-brand-gold-hover transition-colors"
                  >
                    <Crown className="w-4 h-4" /> Upgrade to Premium
                  </Link>
                </div>
              )}
              {!loading && showTrialPill && (
                <div className="mx-2 mt-4">
                  <Link
                    to="/upgrade/"
                    onClick={closeMobile}
                    className="flex items-center justify-center gap-2 w-full bg-amber-500 text-white py-3 rounded-xl text-sm font-semibold hover:bg-amber-600 transition-colors"
                  >
                    Trial: {trialDaysRemaining} day{trialDaysRemaining !== 1 ? 's' : ''} left — Upgrade
                  </Link>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ── Trial banner ─────────────────────────────────────────────── */}
      {showTrialBanner && trialDaysRemaining > 1 && (
        <div className="bg-amber-50 border-b border-amber-200 py-1.5 px-4 text-center text-sm text-amber-800 rounded-lg mt-1">
          🎁 Free Premium week — {trialDaysRemaining} days left ·{' '}
          <Link to="/pricing/#free-week" className="font-medium underline ml-1">What’s included</Link>
        </div>
      )}
      {/* Dec 2026: the last day — say what changes tomorrow and the two ways to keep going. */}
      {showTrialBanner && trialDaysRemaining <= 1 && (
        <div data-testid="trial-ending-banner" className="bg-amber-100 border border-amber-300 py-2 px-4 text-center text-sm text-amber-900 rounded-lg mt-1">
          ⏳ Your free Premium week ends within a day. Tomorrow the AI astrologer goes back to 3 questions a day — everything else free stays free.{' '}
          <Link to="/upgrade/" className="font-semibold underline">Keep Premium →</Link>
          {' '}or{' '}
          <Link to="/astrologer/" className="font-semibold underline">buy a 30-question pack when you need one</Link>
        </div>
      )}
    </div>
  );
};
