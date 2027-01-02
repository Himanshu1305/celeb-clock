/**
 * Dec 2026 — the visitor's chosen language is REMEMBERED.
 *
 * Before: language came only from the URL. A Hindi or Tamil reader who tapped Upgrade, Sign in,
 * Pricing or any page without a translation got an all-English page, English menu included.
 *
 * Now: reading any language page (or using the language switch) saves that language on the
 * device. On pages that have no URL of their own in that language:
 *   • the header and footer stay in the chosen language;
 *   • a few pages render IN the chosen language at the same address (see IN_PLACE);
 *   • every other page shows a one-line note: "read this page in <language>" when a translated
 *     version exists, else "this page is in English" with a way back to that language's home.
 *
 * The saved choice is read only AFTER the page has mounted, so the prerendered (English) HTML
 * that search engines and first paint see is unchanged.
 */
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { uiLangOf, isUiLang, type UiLang } from './chrome';

export const PREF_KEY = 'bc_lang';

export function readPref(): UiLang | null {
  try {
    const v = localStorage.getItem(PREF_KEY);
    return v && isUiLang(v) ? v : null;
  } catch { return null; }
}

export function savePref(lang: string): void {
  if (!isUiLang(lang)) return;
  try { localStorage.setItem(PREF_KEY, lang); } catch { /* private mode: the URL still decides */ }
  try { window.dispatchEvent(new Event(PREF_EVENT)); } catch { /* no window */ }
}
const PREF_EVENT = 'bc-lang-change';

/** English-address pages that render in the visitor's language instead of showing the note. */
const IN_PLACE: Record<string, UiLang[] | 'all'> = {
  '/': ['hi'], // Jan 2027: the home page itself, in Hindi
  '/auth': 'all',
  '/upgrade': ['hi'],
  '/pricing': ['hi'],
  '/astrologer': ['hi'],
};
const norm = (p: string) => (String(p || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/');
export function rendersInPlace(pathname: string, lang: UiLang): boolean {
  const rule = IN_PLACE[norm(pathname)];
  return !!rule && (rule === 'all' || rule.includes(lang));
}

/** The language to show for a path, given the saved choice. The URL always wins. */
export function effectiveLang(pathname: string, pref: UiLang | null): UiLang {
  const page = uiLangOf(pathname);
  return page !== 'en' ? page : (pref ?? 'en');
}

/**
 * The language for the header, footer and in-place pages. Returns the URL's language on the
 * first render (so hydration matches the prerendered HTML) and the saved choice after mount.
 * Visiting a language page saves that language.
 */
export function useSiteLang(): UiLang {
  const { pathname } = useLocation();
  return effectiveLang(pathname, useSavedLang(uiLangOf(pathname)));
}

/**
 * The saved choice, read after mount and kept in step with changes (no router needed).
 * Pass the current page's language to have a language page save itself as the choice.
 */
export function useSavedLang(page: UiLang = 'en'): UiLang | null {
  const [pref, setPref] = useState<UiLang | null>(null);
  useEffect(() => {
    if (page !== 'en') savePref(page);
    setPref(readPref());
    const on = () => setPref(readPref());
    window.addEventListener(PREF_EVENT, on);
    window.addEventListener('storage', on);
    return () => { window.removeEventListener(PREF_EVENT, on); window.removeEventListener('storage', on); };
  }, [page]);
  return pref;
}

/** For a page that renders in place: its language (English unless the page supports the choice). */
export function usePageLang(supported: UiLang[] | 'all' = 'all'): UiLang {
  const lang = useSiteLang();
  return lang === 'en' || supported === 'all' || supported.includes(lang) ? lang : 'en';
}

/**
 * A link that deliberately leads to English ("Read in English", "Kundli in English") switches
 * the saved choice back to English — otherwise the English page would greet the reader with
 * the other language's menu and a note sending them straight back.
 */
export function installEnglishLinkListener(): void {
  if (typeof document === 'undefined') return;
  document.addEventListener('click', e => {
    const a = (e.target as HTMLElement | null)?.closest?.('a[hreflang="en"], a[lang="en"]');
    if (a && !a.closest('[data-testid="language-toggle"]')) savePref('en');
  }, true);
}
