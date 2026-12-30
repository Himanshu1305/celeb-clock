import { useLocation } from 'react-router-dom';
import { t, uiLangOf, equivalentPath, landingPath } from '@/lib/lang/chrome';
import { useSiteLang, rendersInPlace } from '@/lib/lang/pref';
import { canonicalHref } from '@/lib/seo/canonicalPath.js';

/**
 * Dec 2026 — a one-line note for a reader who chose another language and has landed on a page
 * that is in English: a link to the same page in their language when one exists, otherwise a
 * plain "this page is in English" with a way back to their language's pages.
 * Renders nothing for English readers, on language pages, and on pages that already render in
 * the chosen language (Upgrade, Pricing, Sign-up …), so the prerendered HTML is unchanged.
 */
export function LangNote() {
  const { pathname, search } = useLocation();
  const lang = useSiteLang();
  if (lang === 'en' || uiLangOf(pathname) !== 'en' || rendersInPlace(pathname, lang)) return null;
  const same = equivalentPath(pathname, lang, true);
  return (
    <div data-testid="lang-note" lang={lang} role="note"
         className="w-full bg-brand-gold/15 border-b border-brand-gold/40 text-brand-ink text-sm px-4 py-2 text-center">
      {same ? (
        <a data-testid="lang-note-same" href={canonicalHref(same) + search} className="font-semibold underline">
          {t('Read this page in your language', lang)} →
        </a>
      ) : (
        <>
          <span data-testid="lang-note-english">{t('This page is in English', lang)}</span>
          {' · '}
          <a data-testid="lang-note-home" href={canonicalHref(landingPath(lang))} className="font-semibold underline">
            {t('Pages in your language', lang)} →
          </a>
        </>
      )}
    </div>
  );
}

export default LangNote;
