/**
 * Dec 2026 — "Hindi first": choose the paid report's language on any page. Defaults to the
 * page language, and to Hindi on an English page when the browser is set to Hindi or the
 * visitor chose Hindi before. The choice survives the sign-in round trip (?krlang=).
 */
import { useState } from 'react';

export type ReportLangChoice = 'en' | 'hi';

export function initialReportLang(pageLang: 'en' | 'hi'): ReportLangChoice {
  if (pageLang === 'hi') return 'hi';
  if (typeof window === 'undefined') return 'en';
  try {
    const q = new URLSearchParams(window.location.search).get('krlang');
    if (q === 'hi' || q === 'en') return q;
    const saved = localStorage.getItem('bc_report_lang');
    if (saved === 'hi' || saved === 'en') return saved;
  } catch { /* storage blocked */ }
  return /^hi\b/i.test(navigator.language || '') ? 'hi' : 'en';
}

export function useReportLang(pageLang: 'en' | 'hi') {
  const [reportLang, set] = useState<ReportLangChoice>(() => initialReportLang(pageLang));
  const setReportLang = (l: ReportLangChoice) => { set(l); try { localStorage.setItem('bc_report_lang', l); } catch { /* ignore */ } };
  return [reportLang, setReportLang] as const;
}

export function ReportLangToggle({ value, onChange, pageLang }: { value: ReportLangChoice; onChange: (l: ReportLangChoice) => void; pageLang: 'en' | 'hi' }) {
  const btn = (l: ReportLangChoice, label: string) => (
    <button type="button" data-testid={`report-lang-${l}`} aria-pressed={value === l} onClick={() => onChange(l)}
      className={`px-3 py-1 rounded-full border text-sm ${value === l ? 'border-primary bg-primary/10 font-semibold text-foreground' : 'border-border text-muted-foreground'}`}>
      {label}
    </button>
  );
  return (
    <div className="flex items-center gap-2 flex-wrap" data-testid="report-lang-toggle" style={{ margin: '10px 0' }}>
      <span className="small muted">{pageLang === 'hi' ? 'रिपोर्ट की भाषा:' : 'Report language:'}</span>
      {btn('hi', 'हिंदी')}
      {btn('en', 'English')}
    </div>
  );
}
