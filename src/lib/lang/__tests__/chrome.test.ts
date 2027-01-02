// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { t, uiLangOf, menuTarget, equivalentPath, landingPath, CHROME_ROWS, CHROME_LANG_ORDER, type UiLang } from '../chrome';
import { NAV_CATEGORIES } from '@/components/Navigation';
import { DEFAULT_NAV, DEFAULT_TAGLINE } from '@/components/central/SiteFooter';
import { POPULAR_TOOLS } from '@/components/central/popularTools';
import { switchTo, languagesFor, shownLang } from '@/components/LanguageToggle';

const LANGS = CHROME_LANG_ORDER as UiLang[];
const SCRIPT: Record<string, RegExp> = {
  hi: /[ऀ-ॿ]/, mr: /[ऀ-ॿ]/, ta: /[஀-௿]/, te: /[ఀ-౿]/, bn: /[ঀ-৿]/,
  gu: /[઀-૿]/, kn: /[ಀ-೿]/, ml: /[ഀ-ൿ]/, pa: /[਀-੿]/,
};

describe('site chrome in the page language', () => {
  it('knows the language of a page from its URL', () => {
    expect(uiLangOf('/hi/rashifal/mesha/')).toBe('hi');
    expect(uiLangOf('/meri-umar-kitni-hai/')).toBe('hi');
    expect(uiLangOf('/ta/rasi-palan/')).toBe('ta');
    expect(uiLangOf('/kundali/')).toBe('en');
    expect(uiLangOf('/hindu-calendar-2027/')).toBe('en');
  });

  it('every header, menu and footer label has a translation in every language, in that script', () => {
    const labels = [
      ...NAV_CATEGORIES.flatMap(c => [c.trigger, c.heading, ...c.items.map(i => i.label)]),
      ...DEFAULT_NAV.map(l => l.label), ...POPULAR_TOOLS.map(l => l.label),
      DEFAULT_TAGLINE, 'Free tools:', 'Read in:', 'Sign In', 'Join Free', 'Home', 'Upgrade',
    ];
    const missing: string[] = [];
    for (const lang of LANGS) for (const label of labels) {
      const out = t(label, lang);
      if (out === label || !SCRIPT[lang].test(out)) missing.push(`${lang}: ${label}`);
    }
    expect(missing).toEqual([]);
  });

  it('every translation row has all nine languages', () => {
    for (const [k, row] of Object.entries(CHROME_ROWS)) {
      expect(row.length, k).toBe(9);
      row.forEach((v, i) => expect(v.trim().length, `${k} [${LANGS[i]}]`).toBeGreaterThan(0));
    }
  });

  it('English pages are untouched', () => {
    expect(t('Birthday Fun', 'en')).toBe('Birthday Fun');
    expect(menuTarget('/kundali/', 'en')).toEqual({ to: '/kundali/', english: false });
  });

  it('menu links go to the page in the reader’s language where it exists, else to English (marked)', () => {
    expect(menuTarget('/rashifal/', 'hi')).toEqual({ to: '/hi/rashifal/', english: false });
    expect(menuTarget('/kundali-match/', 'hi')).toEqual({ to: '/hi/kundli-milan/', english: false });
    expect(menuTarget('/varshphal/', 'hi')).toEqual({ to: '/hi/varshphal/', english: false });
    expect(menuTarget('/age-calculator/', 'hi')).toEqual({ to: '/meri-umar-kitni-hai/', english: false });
    expect(menuTarget('/panchang/', 'ta')).toEqual({ to: '/ta/panchangam/', english: false });
    expect(menuTarget('/gift/', 'hi')).toEqual({ to: '/gift/', english: true });
  });

  it('the EN / हि switch goes to the same page in the other language, else that language’s home', () => {
    expect(switchTo('/panchang/delhi/', 'hi')).toBe('/hi/panchang/delhi');
    expect(switchTo('/hi/varshphal/', 'en')).toBe('/varshphal');
    expect(switchTo('/hi/meri-jeevan-pratyasha/', 'en')).toBe('/life-expectancy');
    expect(switchTo('/gift/', 'hi')).toBe('/gift/'); // no Hindi version: stays, with the note
    expect(switchTo('/', 'hi')).toBe('/');
    expect(switchTo('/', 'ta')).toBe('/ta');
    expect(switchTo('/hi/rashifal/', 'hi')).toBe('/hi/rashifal/');
  });

  it('the switch follows a page’s declared translations (hreflang) — sade sati, upay, vrat', () => {
    document.head.innerHTML = '<link rel="alternate" hreflang="hi" href="https://bornclock.com/hi/sade-sati/dhanu/">';
    expect(switchTo('/sade-sati/dhanu/', 'hi')).toBe('/hi/sade-sati/dhanu');
    expect(equivalentPath('/sade-sati/dhanu/', 'hi')).toBeNull(); // menus never read the current page's tags
    document.head.innerHTML = '';
  });

  it('the language menu lists only the languages a page really has', () => {
    const codes = (p: string) => languagesFor(p).map(l => l.code);
    expect(codes('/age-in-seconds/')).toEqual(['en']);
    expect(codes('/age-calculator/')).toEqual(['en', 'hi']);
    expect(codes('/meri-umar-kitni-hai/')).toEqual(['en', 'hi']);
    expect(codes('/rashifal/')).toEqual(['en', ...LANGS]);
    expect(codes('/')).toEqual(['en', ...LANGS]);
    expect(codes('/ta/')).toEqual(['en', ...LANGS]);
    expect(languagesFor('/').find(l => l.code === 'hi')?.to).toBe('/');
    expect(shownLang('/age-in-seconds/', 'hi')).toBe('en');
    expect(shownLang('/', 'hi')).toBe('hi');
  });
});
