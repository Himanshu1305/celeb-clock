// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/services/CountryDetectionService', () => ({ detectCountry: () => Promise.resolve({ isIndia: true }) }));
import { ChatPackOffer } from '../ChatPackOffer';
import { initialReportLang, ReportLangToggle } from '../ReportLangToggle';

afterEach(() => { cleanup(); localStorage.clear(); });

describe('chat pack offer', () => {
  it('English: starter ₹49 / 10 and value ₹99 / 30', () => {
    const { getByTestId } = render(<MemoryRouter><ChatPackOffer onBought={() => {}} /></MemoryRouter>);
    expect(getByTestId('chat-pack-mini-buy').textContent).toContain('10 questions — ₹49');
    expect(getByTestId('chat-pack-buy').textContent).toContain('30 questions — ₹99');
  });
  it('Hindi copy', () => {
    const { getByTestId } = render(<MemoryRouter><ChatPackOffer onBought={() => {}} lang="hi" /></MemoryRouter>);
    expect(getByTestId('chat-pack-offer').textContent).toContain('फ़्री सवाल ख़त्म');
    expect(getByTestId('chat-pack-mini-buy').textContent).toContain('10 सवाल — ₹49');
  });
});

describe('report language', () => {
  it('Hindi page → Hindi; English page follows saved choice or browser language', () => {
    expect(initialReportLang('hi')).toBe('hi');
    localStorage.setItem('bc_report_lang', 'hi');
    expect(initialReportLang('en')).toBe('hi');
    localStorage.clear();
    const spy = vi.spyOn(navigator, 'language', 'get').mockReturnValue('hi-IN');
    expect(initialReportLang('en')).toBe('hi');
    spy.mockReturnValue('en-GB');
    expect(initialReportLang('en')).toBe('en');
    spy.mockRestore();
  });
  it('toggle switches the value', () => {
    let v: 'en' | 'hi' = 'en';
    const { getByTestId } = render(<ReportLangToggle value={v} onChange={l => { v = l; }} pageLang="en" />);
    fireEvent.click(getByTestId('report-lang-hi'));
    expect(v).toBe('hi');
  });
});
