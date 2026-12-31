/**
 * Dec 2026 — the Kundli Matching Report offer under the free match result.
 * A real preview built from THESE two charts; everything on the match page stays free.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAnalytics } from '@/hooks/useAnalytics';
import { authJsonHeaders } from '@/services/RazorpayService';
import { detectCountry } from '@/services/CountryDetectionService';
import { resolveCurrency } from '@/lib/pricing';
import { paidPriceLabel } from '@/lib/kundliReportPrice';
import { birthBody } from '@/components/vedic/KundaliReportOffer';
import type { KundliReport } from '@/lib/vedic/kundliReport';
import type { SavedCity } from '@/services/savedProfile';

export interface MatchPerson { dob: string; time: string; loc: SavedCity; name?: string }

const T = {
  en: {
    eyebrow: 'Go deeper · optional', h3: 'Kundli Matching Report',
    sub: 'Everything above stays free. The report reads both full charts — each 7th house and Navamsa, how your Moons and Lagnas meet, and a shared year-by-year timeline. Built only from the two charts, by BornClock’s own written rules.',
    loading: 'Preparing your preview…', free: '✓ Free preview', locked: '🔒 In the full report', working: 'One moment…',
    cta: (p: string) => `Get our Kundli Matching Report — ${p}`,
    fine: 'One-time · includes GST · no subscription · 7-day refund. Remedies are always free.', sample: 'See a full sample →',
  },
  hi: {
    eyebrow: 'और गहराई से · चाहें तो', h3: 'कुंडली मिलान रिपोर्ट',
    sub: 'ऊपर की सारी जानकारी मुफ़्त रहेगी। रिपोर्ट दोनों की पूरी कुंडलियाँ पढ़ती है — दोनों का सातवाँ भाव और नवांश, आपके चंद्र और लग्न कैसे मिलते हैं, और साल-दर-साल साझा समय-रेखा। सिर्फ़ दोनों कुंडलियों से, BornClock के अपने लिखे नियमों से बनी।',
    loading: 'झलक तैयार हो रही है…', free: '✓ मुफ़्त झलक', locked: '🔒 पूरी रिपोर्ट में', working: 'एक पल…',
    cta: (p: string) => `कुंडली मिलान रिपोर्ट पाएँ — ${p}`,
    fine: 'एक बार का पेमेंट · GST सहित · कोई सब्सक्रिप्शन नहीं · 7 दिन में रिफ़ंड। उपाय हमेशा मुफ़्त।', sample: 'पूरी सैंपल रिपोर्ट देखें →',
  },
};

import { ReportLangToggle, useReportLang } from '@/components/vedic/ReportLangToggle';

export function MatchReportOffer({ a, b, groom, lang = 'en' }: { a: MatchPerson; b: MatchPerson; groom: 'A' | 'B'; lang?: 'en' | 'hi' }) {
  const t = T[lang];
  const backTo = lang === 'hi' ? '/hi/kundli-milan/' : '/kundali-match/';
  const { user } = useAuth();
  const navigate = useNavigate();
  const { trackFunnel } = useAnalytics();
  const [preview, setPreview] = useState<KundliReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [currency, setCurrency] = useState<'INR' | 'USD'>(resolveCurrency(undefined));
  const [reportLang, setReportLang] = useReportLang(lang);
  const body = JSON.stringify({ product: 'match_report', a: birthBody(a), b: birthBody(b), groom, lang: reportLang });

  useEffect(() => { detectCountry().then(i => setCurrency(resolveCurrency(i.isIndia ? 'INR' : 'USD'))).catch(() => {}); }, []);
  useEffect(() => {
    let live = true;
    setPreview(null); setFailed(false);
    fetch('/api/kundli-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'preview', ...JSON.parse(body) }) })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => { if (live) { setPreview(d.report); trackFunnel('report_preview_viewed', { product: 'match_report' }); } })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body]);

  const start = async () => {
    trackFunnel('paywall_opened', { product: 'match_report' });
    if (!user) { navigate(`/auth/?signup=true&returnTo=${encodeURIComponent(backTo)}`); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/kundli-report', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ action: 'create', ...JSON.parse(body) }) });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.slug) navigate(`${reportLang === 'hi' ? '/hi' : ''}/kundli-report/${d.slug}/`); else setFailed(true);
    } finally { setBusy(false); }
  };

  if (failed && !preview) return null;
  const price = paidPriceLabel('match_report', currency);
  return (
    <div data-testid="match-report-offer" className="rounded-xl border-2 border-border p-4 space-y-3 print:hidden">
      <div>
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{t.eyebrow}</p>
        <h3 className="text-lg font-semibold text-foreground">{t.h3}</h3>
        <p className="text-sm text-muted-foreground">{t.sub}</p>
      </div>
      {!preview && <p className="text-sm text-muted-foreground">{t.loading}</p>}
      {preview && (
        <ol data-testid="match-report-toc" className="space-y-2" style={{ listStyle: 'none', padding: 0 }}>
          {preview.sections.map(s => (
            <li key={s.id} className="rounded-lg border border-border p-3">
              <div className="flex justify-between gap-2 flex-wrap"><strong className="text-sm">{s.title}</strong><span className="text-xs text-muted-foreground">{s.free ? t.free : t.locked}</span></div>
              <p className="text-sm mt-1">{s.teaser}</p>
            </li>
          ))}
        </ol>
      )}
      <ReportLangToggle value={reportLang} onChange={setReportLang} pageLang={lang} />
      <button type="button" data-testid="match-report-buy" className="btn" disabled={busy || !preview} onClick={() => void start()}>
        {busy ? t.working : t.cta(price)}
      </button>
      <p className="text-xs text-muted-foreground">{t.fine} <a className="underline" href={lang === 'hi' ? '/hi/kundli-match-report/' : '/kundli-match-report/'}>{t.sample}</a></p>
    </div>
  );
}

export default MatchReportOffer;
