/**
 * Dec 2026 (first-customer release) — the one clear paid offer on the Kundli result:
 * the Year-Ahead Report, shown right after the chart instead of ten screens down.
 * It shows ONE whole month from this visitor's own report, free and exactly as a buyer
 * sees it, the real locked chapters, one button, and what is true about payment today.
 * Nothing here is invented: bullets are the report's own chapter titles.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { authJsonHeaders } from '@/services/RazorpayService';
import { detectCountry } from '@/services/CountryDetectionService';
import { resolveCurrency } from '@/lib/pricing';
import { paidPriceLabel, reportYear } from '@/lib/kundliReportPrice';
import { useAnalytics } from '@/hooks/useAnalytics';
import { keepChartForReturn } from '@/lib/chartCarry';
import { useSeenOnce } from '@/hooks/useSeenOnce';
import type { KundliReport } from '@/lib/vedic/kundliReport';
import { birthBody, type ReportBirth } from '@/components/vedic/KundaliReportOffer';
import { useReportLang } from '@/components/vedic/ReportLangToggle';
import { ReportRowCard } from '@/components/vedic/ReportRowBody';
import { ReportCompare } from '@/components/vedic/ReportCompare';

const T = {
  en: {
    eyebrow: (y: number) => `Your ${y} · from this chart`,
    h2: (y: number) => `Your ${y}, month by month — from your own birth chart`,
    sub: 'One month is shown here in full, free, exactly as it appears in the report. The other eleven are in the report.',
    free: '✓ Free — in full', also: 'Also in the report', preparing: 'Preparing your month…', working: 'One moment…',
    cta: (y: number, p: string) => `Get my ${y} report — ${p}`,
    fine: 'One-time payment · no subscription · opens at once on this site and stays in your account · 7-day refund if it doesn’t help you. Your free Kundli stays free.',
    account: 'You will create a free account first, so your report is saved and you can open it again.',
    sample: 'See a full sample report', diff: 'What’s the difference from the free Kundli and the Complete Kundli Report?',
    failed: 'Your preview could not be prepared just now. You can still open the report page.',
  },
  hi: {
    eyebrow: (y: number) => `आपका ${y} · इसी कुंडली से`,
    h2: (y: number) => `आपका ${y}, महीने-दर-महीने — आपकी अपनी कुंडली से`,
    sub: 'यहाँ एक महीना पूरा, मुफ़्त दिखाया गया है — ठीक वैसा जैसा रिपोर्ट में है। बाक़ी ग्यारह महीने रिपोर्ट में हैं।',
    free: '✓ मुफ़्त — पूरा', also: 'रिपोर्ट में और क्या है', preparing: 'आपका महीना तैयार हो रहा है…', working: 'एक पल…',
    cta: (y: number, p: string) => `मेरी ${y} रिपोर्ट लें — ${p}`,
    fine: 'एक बार का पेमेंट · कोई सब्सक्रिप्शन नहीं · इसी साइट पर तुरंत खुलती है और आपके अकाउंट में रहती है · काम न आए तो 7 दिन में रिफ़ंड। आपकी मुफ़्त कुंडली मुफ़्त रहेगी।',
    account: 'पहले एक मुफ़्त अकाउंट बनेगा, ताकि आपकी रिपोर्ट सेव रहे और आप उसे दोबारा खोल सकें।',
    sample: 'पूरी सैंपल रिपोर्ट देखें', diff: 'मुफ़्त कुंडली और पूरी कुंडली रिपोर्ट से क्या फ़र्क़ है?',
    failed: 'आपकी झलक अभी तैयार नहीं हो पाई। आप फिर भी रिपोर्ट का पेज खोल सकते हैं।',
  },
} as const;

const bare = (title: string) => title.replace(/^(Chapter|अध्याय)\s+\d+\s*·\s*/, '');

export function YearAheadOffer({ birth, lang = 'en' }: { birth: ReportBirth; lang?: 'en' | 'hi' }) {
  const t = T[lang];
  const { user } = useAuth();
  const navigate = useNavigate();
  const { trackFunnel } = useAnalytics();
  const [preview, setPreview] = useState<KundliReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [currency, setCurrency] = useState<'INR' | 'USD'>(resolveCurrency(undefined));
  const [reportLang] = useReportLang(lang);
  const key = JSON.stringify(birthBody(birth));
  const year = reportYear();

  useEffect(() => { detectCountry().then(i => setCurrency(resolveCurrency(i.isIndia ? 'INR' : 'USD'))).catch(() => {}); }, []);
  useEffect(() => {
    let live = true;
    setPreview(null); setFailed(false);
    fetch('/api/kundli-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'preview', product: 'year_report', lang: reportLang, ...JSON.parse(key) }) })
      .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(d => { if (live) setPreview(d.report); })
      .catch(() => { if (live) { setFailed(true); trackFunnel('preview_failed', { product: 'year_report', placement: 'top' }); } });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reportLang]);

  const seenRef = useSeenOnce<HTMLElement>(() => trackFunnel('offer_visible', { product: 'year_report', placement: 'top' }), !!preview || failed);

  const start = async () => {
    trackFunnel('paywall_opened', { product: 'year_report', placement: 'top' });
    if (!user) {
      keepChartForReturn();
      const back = new URL(window.location.href);
      back.searchParams.set('krbuy', 'year_report');
      back.searchParams.set('krlang', reportLang);
      navigate(`/auth/?signup=true&returnTo=${encodeURIComponent(back.pathname + back.search)}`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/kundli-report', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ action: 'create', product: 'year_report', lang: reportLang, ...JSON.parse(key) }) });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.slug) navigate(`${reportLang === 'hi' ? '/hi' : ''}/kundli-report/${d.slug}/`);
      else { setFailed(true); trackFunnel('buy_failed', { product: 'year_report', placement: 'top' }); }
    } catch { setFailed(true); trackFunnel('buy_failed', { product: 'year_report', placement: 'top' }); }
    finally { setBusy(false); }
  };

  const months = preview?.sections.find(s => s.id === 'months');
  const locked = (preview?.sections ?? []).filter(s => !s.free && s.id !== 'months').slice(0, 3);
  const sampleHref = lang === 'hi' ? '/hi/year-ahead-report/' : '/year-ahead-report/';
  const loading = !preview && !failed;
  return (
    <section className="section white" data-testid="year-report-card" ref={seenRef} id="year-ahead-offer" style={{ scrollMarginTop: 64 }}>
      <div className="section-head">
        <div><span className="eyebrow">{t.eyebrow(year)}</span><h2>{t.h2(year)}</h2></div>
        <p>{t.sub}</p>
      </div>
      {loading && <p className="subtle" data-testid="year-offer-loading">{t.preparing}</p>}
      {failed && !preview && <p className="small muted" data-testid="year-offer-failed">{t.failed}</p>}
      {months?.sampleRow && <ReportRowCard row={months.sampleRow} badge={t.free} />}
      {months?.outline && (
        <ul className="small" data-testid="year-offer-outline" style={{ marginTop: 10, paddingLeft: 18, listStyle: 'disc', columns: 2, columnGap: 24 }}>
          {months.outline.filter(o => !months.sampleRow || !o.startsWith(`${months.sampleRow.label}:`)).map(o => <li key={o}>🔒 {o.split(':')[0]}</li>)}
        </ul>
      )}
      {locked.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <strong className="small">{t.also}</strong>
          <ul data-testid="year-offer-bullets" style={{ marginTop: 4, paddingLeft: 18, listStyle: 'disc' }}>
            {locked.map(s => <li key={s.id}>{bare(s.title)}</li>)}
          </ul>
        </div>
      )}
      <div style={{ marginTop: 16 }}>
        <button type="button" data-testid="year-report-buy" className="btn" disabled={busy} aria-busy={busy || loading} onClick={() => void start()}>
          {busy ? t.working : t.cta(year, paidPriceLabel('year_report', currency))}
        </button>
        <p className="small muted" style={{ marginTop: 8 }}>{t.fine}{!user ? ` ${t.account}` : ''}</p>
        <p className="small" style={{ marginTop: 4 }}>
          <a className="underline" data-testid="year-offer-sample" href={sampleHref} onClick={() => trackFunnel('sample_opened', { product: 'year_report', placement: 'top' })}>{t.sample} →</a>
        </p>
        <p className="small" style={{ marginTop: 4 }}>
          <button type="button" className="underline" data-testid="year-offer-diff" aria-expanded={open} onClick={() => setOpen(o => !o)} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left' }}>{t.diff}</button>
        </p>
        {open && <div style={{ marginTop: 10 }}><ReportCompare lang={lang} currency={currency} /></div>}
      </div>
    </section>
  );
}
export default YearAheadOffer;
