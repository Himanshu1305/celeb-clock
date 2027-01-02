import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import '@/i18n';
import { ALL_LANGS, describePath } from '@/lib/lang/langs.js';
import { canonicalHref } from '@/lib/seo/canonicalPath.js';
import { uiLangOf, equivalentPath, landingPath, isUiLang, t, type UiLang } from '@/lib/lang/chrome';
import { savePref, rendersInPlace, useSavedLang } from '@/lib/lang/pref';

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

/** The language the page is actually shown in (the remembered one only where the page supports it). */
export function shownLang(pathname: string, pref: UiLang | null): UiLang {
  const page = uiLangOf(pathname);
  return page === 'en' && pref && rendersInPlace(pathname, pref) ? pref : page;
}

/**
 * Every language THIS page can be read in, with its address. The home page counts each regional
 * language's own home as its version. `readDocument` also reads the page's declared translations.
 */
export function languagesFor(pathname: string, readDocument = false): { code: UiLang; native: string; to: string }[] {
  const p = pathname.replace(/\/+$/, '') || '/';
  const home = p === '/' || describePath(p)?.desc.page === 'landing';
  return ALL_LANGS.flatMap(({ code, native }) => {
    const c = code as UiLang;
    const to = uiLangOf(p) === c || rendersInPlace(p, c) ? pathname
      : equivalentPath(p, c, readDocument) ?? (home ? landingPath(c) : null);
    return to ? [{ code: c, native, to }] : [];
  });
}

/**
 * Jan 2027: one language menu on every page, signed in or not. Its button names the language the
 * page is in; the list holds only the languages this page really exists in, so no choice leads
 * to a different page. A page in one language says so. Re-read on opening, so it always follows
 * the current route and its hreflang tags.
 */
export function LanguageToggle() {
  const { i18n } = useTranslation();
  const pref = useSavedLang();
  const ref = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  const path = here();
  const current = shownLang(path, pref);
  const list = languagesFor(path, open);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!ref.current?.contains(e.target as Node)) ref.current?.removeAttribute('open'); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') ref.current?.removeAttribute('open'); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const choose = (code: UiLang, to: string) => {
    savePref(code); // remembered on this device
    i18n.changeLanguage(code === 'hi' ? 'hi' : 'en');
    ref.current?.removeAttribute('open');
    if (to !== here()) window.location.assign(withQuery(to, code));
  };

  return (
    <details ref={ref} data-testid="language-toggle" className="relative flex-shrink-0" onToggle={e => setOpen(e.currentTarget.open)}>
      <summary
        data-testid="language-button"
        aria-label={`Language: ${ALL_LANGS.find(l => l.code === current)?.native}`}
        className="list-none cursor-pointer !flex !items-center !min-h-[36px] !gap-1 !px-2 !py-1 !text-xs font-semibold whitespace-nowrap rounded-lg border border-white/50 text-white hover:bg-white/10 after:!hidden [&::-webkit-details-marker]:hidden"
      >
        <span aria-hidden="true">🌐</span>
        <span lang={current}>{ALL_LANGS.find(l => l.code === current)?.native}</span>
        <span aria-hidden="true">▾</span>
      </summary>
      <div data-testid="language-menu" className="absolute right-0 z-[60] mt-1 w-44 max-h-[70vh] overflow-y-auto rounded-lg border border-border bg-white p-1 shadow-lg">
        {list.map(l => (
          <a
            key={l.code}
            href={withQuery(l.to, l.code)}
            lang={l.code}
            hrefLang={l.code}
            data-lang={l.code}
            aria-current={l.code === current ? 'true' : undefined}
            onClick={e => { e.preventDefault(); choose(l.code, l.to); }}
            className={`flex items-center justify-between rounded px-3 py-2.5 text-sm text-brand-ink hover:bg-brand-gold/10 ${l.code === current ? 'font-bold bg-brand-gold/15' : ''}`}
          >
            {l.native}{l.code === current && <span aria-hidden="true">✓</span>}
          </a>
        ))}
        {list.length === 1 && (
          <p data-testid="language-only" className="px-3 py-2 text-xs text-muted-foreground">
            {current === 'en' ? t('This page is in English', pref ?? 'en') : list[0].native}{' — '}{pref === 'hi' || current === 'hi' ? 'अभी सिर्फ़ इसी भाषा में' : 'no other language yet'}
          </p>
        )}
      </div>
    </details>
  );
}

export default LanguageToggle;
