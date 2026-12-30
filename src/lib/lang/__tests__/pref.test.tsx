// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, act, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PREF_KEY, readPref, savePref, effectiveLang, rendersInPlace, useSiteLang, usePageLang, installEnglishLinkListener } from '@/lib/lang/pref';
import { LangNote } from '@/components/LangNote';
import { authText } from '@/pages/Auth';
import { t, type UiLang } from '@/lib/lang/chrome';
import { CITY_TEXT, cityBornLine } from '@/components/cityPickerText';
import { formulaHi } from '@/pages/VarshphalPage';

const Show = () => <span data-testid="lang">{useSiteLang()}</span>;
const ShowPage = () => <span data-testid="plang">{usePageLang(['hi'])}</span>;
const at = (path: string, node: React.ReactNode) => render(<MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>);
const REGIONAL: UiLang[] = ['ta', 'te', 'bn', 'mr', 'gu', 'kn', 'ml', 'pa'];

beforeEach(() => { localStorage.clear(); cleanup(); });

describe('the chosen language is remembered', () => {
  it('saves and reads only real languages', () => {
    expect(readPref()).toBeNull();
    savePref('ta'); expect(readPref()).toBe('ta');
    savePref('xx'); expect(readPref()).toBe('ta');
    localStorage.setItem(PREF_KEY, 'nonsense'); expect(readPref()).toBeNull();
  });
  it('the URL always wins; the saved choice applies only on English-address pages', () => {
    expect(effectiveLang('/hi/kundali/', 'ta')).toBe('hi');
    expect(effectiveLang('/ta/', null)).toBe('ta');
    expect(effectiveLang('/upgrade/', 'hi')).toBe('hi');
    expect(effectiveLang('/upgrade/', null)).toBe('en');
  });
  it('visiting a language page saves that language', async () => {
    at('/bn/panjika/', <Show />);
    await act(async () => {});
    expect(readPref()).toBe('bn');
  });
  it('an English page shows the saved language after mount', async () => {
    savePref('hi');
    at('/sade-sati/', <Show />);
    await act(async () => {});
    expect(screen.getByTestId('lang').textContent).toBe('hi');
  });
  it('a page that supports only Hindi stays English for a Tamil reader', async () => {
    savePref('ta');
    at('/pricing/', <ShowPage />);
    await act(async () => {});
    expect(screen.getByTestId('plang').textContent).toBe('en');
  });
  it('a "Read in English" link switches the saved choice back to English', () => {
    savePref('hi');
    installEnglishLinkListener();
    document.body.innerHTML = '<a id="x" lang="en" href="#">Kundli in English</a><a id="y" href="#">साढ़े साती</a>';
    document.getElementById('y')!.click(); expect(readPref()).toBe('hi');
    document.getElementById('x')!.click(); expect(readPref()).toBe('en');
    document.body.innerHTML = '';
  });
});

describe('the note on English pages', () => {
  it('is absent for English readers and on language pages', async () => {
    at('/sade-sati/', <LangNote />); await act(async () => {});
    expect(screen.queryByTestId('lang-note')).toBeNull();
    cleanup(); savePref('hi');
    at('/hi/kundali/', <LangNote />); await act(async () => {});
    expect(screen.queryByTestId('lang-note')).toBeNull();
  });
  it('offers the same page in the chosen language when one exists', async () => {
    savePref('hi');
    at('/kundali/?dob=1992-04-18', <LangNote />); await act(async () => {});
    const a = screen.getByTestId('lang-note-same') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('/hi/kundali/?dob=1992-04-18');
    expect(a.textContent).toContain('हिंदी');
  });
  it('otherwise says the page is in English, in the reader\'s language, with a way back', async () => {
    savePref('ta');
    at('/dasha-calculator/', <LangNote />); await act(async () => {});
    expect(screen.getByTestId('lang-note-english').textContent).toBe(t('This page is in English', 'ta'));
    expect(screen.getByTestId('lang-note-home').getAttribute('href')).toBe('/ta/');
  });
  it('is absent on pages that render in the chosen language', async () => {
    expect(rendersInPlace('/upgrade/', 'hi')).toBe(true);
    expect(rendersInPlace('/upgrade/', 'ta')).toBe(false);
    expect(rendersInPlace('/auth/', 'ml')).toBe(true);
    savePref('hi');
    at('/pricing/', <LangNote />); await act(async () => {});
    expect(screen.queryByTestId('lang-note')).toBeNull();
  });
});

describe('wording exists in every language', () => {
  const native = /[\u0900-\u0D7F]/;
  it('sign-up form: all 8 regional languages, every label in the language', () => {
    for (const l of REGIONAL) {
      const tx = authText(l) as unknown as Record<string, unknown>;
      for (const k of ['signIn', 'create', 'leadUp', 'leadUpBuy', 'back', 'first', 'last', 'country', 'email', 'password', 'passwordPh', 'news', 'have', 'none', 'sentTitle', 'sentBuy']) {
        expect(native.test(String(tx[k])), `${l}.${k}`).toBe(true);
      }
      expect(typeof tx.detected).toBe('function');
    }
    expect(authText('hi').create).toBe('खाता बनाएँ');
    expect(authText('en').create).toBe('Create Account');
    expect(authText('zz').create).toBe('Create Account');
  });
  it('birth-place picker: all 8 regional languages', () => {
    for (const l of REGIONAL) {
      const tx = CITY_TEXT[l];
      for (const v of Object.values(tx)) expect(native.test(v), l).toBe(true);
      const line = cityBornLine(tx, 'Pune', 'Asia/Kolkata', 'UTC+5:30', false, false);
      expect(line).toContain('Pune'); expect(line).toContain('UTC+5:30'); expect(line).not.toMatch(/\{[pzod]\}/);
      expect(line).not.toMatch(/Born in|on that date/);
    }
  });
  it('shared labels: FAQ heading, table hint and the note, in all 9', () => {
    for (const l of ['hi' as UiLang, ...REGIONAL]) {
      for (const s of ['Frequently Asked Questions', 'Swipe sideways to see the whole table', 'Read this page in your language', 'Pages in your language', 'This page is in English']) {
        expect(native.test(t(s, l)), `${l}: ${s}`).toBe(true);
      }
    }
  });
  it('Varshphal formulas read in Hindi', () => {
    expect(formulaHi('Saturn − Moon + Venus (lord of the Moon’s sign)')).toBe('शनि − चंद्र + शुक्र (चंद्र की राशि का स्वामी)');
    expect(formulaHi('Punya − Jupiter + Lagna')).not.toMatch(/[A-Za-z]/);
  });
});
