import { useTranslation } from 'react-i18next';
import '@/i18n';
import { ALL_LANGS } from '@/lib/lang/langs.js';
import { canonicalHref } from '@/lib/seo/canonicalPath.js';
import { uiLangOf, equivalentPath, landingPath, isUiLang, type UiLang } from '@/lib/lang/chrome';
import { savePref, rendersInPlace, useSavedLang, effectiveLang } from '@/lib/lang/pref';

const here = () => (typeof window !== 'undefined' ? window.location.pathname : '/');

/**
 * Dec 2026: the switch keeps the page's query string (birth details on /kundali, /varshphal,
 * /lal-kitab …) when it lands on the SAME page in the other language, so the chart is kept.
 * A fallback to the language's home page drops it.
 */
export function withQuery(target: string, lang: string): string {
  const href = canonicalHref(target);
  const search = typeof window !== 'undefined' ? window.location.search : '';
  if (!search || !isUiLang(lang) || target === landingPath(lang as UiLang)) return href;
  return href + search;
}

/** The same page in `lang` (the page's declared translations included), else the page itself. */
export function switchTo(pathname: string, lang: string): string {
  if (!isUiLang(lang)) return '/';
  if (uiLangOf(pathname) === lang) return pathname;
  // Dec 2026: pages that render in the chosen language at the same address stay where they are.
  if (rendersInPlace(pathname, lang as UiLang)) return pathname;
  const same = equivalentPath(pathname, lang as UiLang, true);
  if (same) return same;
  // Jan 2027: no translation → stay on this page (the menu changes language and LangNote says the
  // page is in English) instead of jumping somewhere else. Only the home page, and a language
  // page with no English version, go to the chosen language's home.
  const p = pathname.replace(/\/+$/, '') || '/';
  return p === '/' || uiLangOf(pathname) !== 'en' ? landingPath(lang as UiLang) : pathname;
}

/**
 * EN / हि go to the same page in English / Hindi (or that language's home page when the page has
 * no translation). They used to only flip an i18n flag that no page reads, so choosing हि left
 * the page in English. B18: a compact "भाषा ▾"
 * dropdown lists every language — English, Hindi and the eight regional languages — and
 * links to the SAME page in that language when it exists (src/lib/lang/langs.js
 * switchTarget), else to that language's landing page. The target is re-read on click so
 * it always follows the current route.
 */
export function LanguageToggle() {
  const { i18n } = useTranslation();
  const pageLang = effectiveLang(here(), useSavedLang()); // the URL's language, else the remembered one
  const current = pageLang === 'hi' ? 'hi' : pageLang === 'en' ? 'en' : null;
  const set = (lng: 'en' | 'hi') => {
    i18n.changeLanguage(lng);
    savePref(lng); // remembered on this device
    const target = switchTo(here(), lng);
    if (target !== here()) window.location.assign(withQuery(target, lng));
  };

  const btn = (active: boolean) =>
    // Rendered only inside AuthNav's navy site-header, so the inactive state uses a
    // light ink (white/75) that meets WCAG AA on navy — muted-foreground is dark and
    // was invisible there (RC2 a11y).
    `px-2 py-1 text-xs font-semibold rounded ${active ? 'bg-primary text-primary-foreground' : 'text-white/75 hover:text-white'}`;

  return (
    <div data-testid="language-toggle" className="relative inline-flex items-center gap-1 border border-border rounded-lg p-0.5" role="group" aria-label="Language">
      <button type="button" onClick={() => set('en')} className={btn(current === 'en')} aria-pressed={current === 'en'}>EN</button>
      <button type="button" onClick={() => set('hi')} className={btn(current === 'hi')} aria-pressed={current === 'hi'}>हि</button>
      <details data-testid="language-menu" className="relative">
        <summary className="list-none cursor-pointer !min-h-0 !gap-0 !px-2 !py-1 !text-xs font-semibold whitespace-nowrap rounded text-white/75 hover:text-white after:!hidden" aria-label="More languages" title="More languages">🌐 ▾</summary>
        <ul className="absolute right-0 z-50 mt-1 w-40 rounded-lg border border-border bg-white p-1 shadow-lg">
          {ALL_LANGS.map(l => (
            <li key={l.code}>
              <a
                href={withQuery(switchTo(here(), l.code), l.code)}
                lang={l.code}
                hrefLang={l.code}
                data-lang={l.code}
                onClick={e => { e.preventDefault(); savePref(l.code); i18n.changeLanguage(l.code === 'hi' ? 'hi' : 'en'); const to = switchTo(here(), l.code); e.currentTarget.closest('details')?.removeAttribute('open'); if (to !== here()) window.location.assign(withQuery(to, l.code)); }}
                className="block rounded px-2 py-1.5 text-sm text-brand-ink hover:bg-brand-gold/10"
              >
                {l.native}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export default LanguageToggle;
