/**
 * Dec 2026 (item 4) — the Complete Kundli Report offer under the free Kundli.
 * Shows a real preview built from THIS chart (free chapters whole; locked chapters as
 * title + one line). Everything above it on the page stays free. No countdown, no fake MRP.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { authJsonHeaders } from '@/services/RazorpayService';
import { detectCountry } from '@/services/CountryDetectionService';
import { resolveCurrency } from '@/lib/pricing';
import { krPriceLabel, krIsLaunch, KR_LAUNCH_ENDS_LABEL, paidPriceLabel, reportYear } from '@/lib/kundliReportPrice';
import { useAnalytics } from '@/hooks/useAnalytics';
import { keepChartForReturn } from '@/lib/chartCarry';
import { useSeenOnce } from '@/hooks/useSeenOnce';
import type { KundliReport } from '@/lib/vedic/kundliReport';
import type { SavedCity } from '@/services/savedProfile';

export interface ReportBirth { dob: string; time: string; loc: SavedCity; name?: string }

export function birthBody(b: ReportBirth) {
  const [y, m, d] = b.dob.split('-').map(Number);
  const [h, min] = b.time.split(':').map(Number);
  return { y, m, d, h, min, lat: b.loc.lat, lon: b.loc.lon, tz: b.loc.tz, ...(b.loc.manualTimezone && b.loc.timezone ? { tzid: b.loc.timezone } : {}), ...(b.name ? { name: b.name } : {}) };
}

const T = {
  en: {
    eyebrow: 'Go deeper · optional', h2: 'Your Complete Kundli Report',
    sub: 'Every chapter of your chart in plain language, each life area placed in time — your next 10 years year by year, and the coming year month by month. Built only from your chart, by BornClock’s own written rules.',
    free: 'Free preview', locked: 'In the full report',
    cta: (p: string) => `Get my Complete Kundli Report — ${p}`,
    launch: (d: string) => `Launch price until ${d}.`,
    fine: 'One-time · includes GST · no subscription, no wallet · 7-day refund if it doesn’t help you. Everything above stays free, and remedies are always free.',
    sample: 'See a full sample report first', loading: 'Preparing your preview…', working: 'One moment…',
    more: 'More ways to go deeper',
    year: (y: number, p: string) => `${y} Year-Ahead Report — ${p}`,
    yearSub: (y: number) => `Your ${y} month by month from your own chart: good, mixed and careful months, the best months for career, money and relationships, and your birthday-year chart.`,
    bundle: (p: string) => `All three for ${p} — Complete Kundli + Year-Ahead + one Matching Report`,
    bundleSub: (save: string) => `Best value: save ${save}. Use the Matching Report any time, for any two people.`,
    gift: 'Gift a report to someone →', yearSample: 'See a sample Year-Ahead Report',
  },
  hi: {
    eyebrow: 'और गहराई से · चाहें तो', h2: 'आपकी पूरी कुंडली रिपोर्ट',
    sub: 'आपकी कुंडली का हर अध्याय सरल भाषा में, हर क्षेत्र समय के साथ — अगले 10 साल साल-दर-साल, और आने वाला साल महीने-दर-महीने। सिर्फ़ आपकी कुंडली से, BornClock के अपने लिखे नियमों से बनी।',
    free: 'मुफ़्त झलक', locked: 'पूरी रिपोर्ट में',
    cta: (p: string) => `मेरी पूरी कुंडली रिपोर्ट पाएँ — ${p}`,
    launch: (d: string) => `${d} तक लॉन्च वाली कीमत।`,
    fine: 'एक बार का पेमेंट · GST सहित · कोई सब्सक्रिप्शन या वॉलेट नहीं · 7 दिन में रिफ़ंड। ऊपर की सारी जानकारी मुफ़्त रहेगी, और उपाय हमेशा मुफ़्त।',
    sample: 'पहले पूरी सैंपल रिपोर्ट देखें', loading: 'झलक तैयार हो रही है…', working: 'एक पल…',
    more: 'और विकल्प',
    year: (y: number, p: string) => `${y} सालाना रिपोर्ट — ${p}`,
    yearSub: (y: number) => `आपकी कुंडली से ${y} महीने-दर-महीने: अच्छे, मिले-जुले और संभलकर चलने वाले महीने, करियर-धन-रिश्तों के सबसे अच्छे महीने, और वर्षफल।`,
    bundle: (p: string) => `तीनों ${p} में — पूरी कुंडली + सालाना रिपोर्ट + एक मिलान रिपोर्ट`,
    bundleSub: (save: string) => `सबसे किफ़ायती: ${save} की बचत। मिलान रिपोर्ट कभी भी, किन्हीं दो लोगों के लिए।`,
    gift: 'किसी को रिपोर्ट गिफ़्ट करें →', yearSample: 'सालाना रिपोर्ट का सैंपल देखें',
  },
};

type Product = 'kundli_report' | 'year_report' | 'bundle';
/** What the bundle saves against buying the three reports one by one, today. */
export function bundleSaving(c: 'INR' | 'USD'): string {
  const parts = ['kundli_report', 'year_report', 'match_report'] as const;
  const sum = parts.reduce((a, k) => a + Number(paidPriceLabel(k, c).replace(/[^0-9.]/g, '')), 0);
  const save = sum - Number(paidPriceLabel('bundle', c).replace(/[^0-9.]/g, ''));
  return c === 'INR' ? `₹${Math.round(save)}` : `$${save.toFixed(2)}`;
}

import { ReportLangToggle, useReportLang } from '@/components/vedic/ReportLangToggle';

export function KundaliReportOffer({ birth, lang = 'en' }: { birth: ReportBirth; lang?: 'en' | 'hi' }) {
  const t = T[lang];
  const { user } = useAuth();
  const navigate = useNavigate();
  const { trackFunnel } = useAnalytics();
  const [preview, setPreview] = useState<KundliReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [currency, setCurrency] = useState<'INR' | 'USD'>(resolveCurrency(undefined));
  const [reportLang, setReportLang] = useReportLang(lang);
  const key = JSON.stringify(birthBody(birth));

  useEffect(() => { detectCountry().then(i => setCurrency(resolveCurrency(i.isIndia ? 'INR' : 'USD'))).catch(() => {}); }, []);
  useEffect(() => {
    let live = true;
    setPreview(null); setFailed(false);
    fetch('/api/kundli-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'preview', lang: reportLang, ...JSON.parse(key) }) })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => { if (live) { setPreview(d.report); trackFunnel('report_preview_viewed', { product: 'kundli_report' }); } })
      .catch(() => { if (live) { setFailed(true); trackFunnel('preview_failed', { product: 'kundli_report', placement: 'lower' }); } });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reportLang]);

  const start = async (product: Product = 'kundli_report') => {
    trackFunnel('paywall_opened', { product, placement: 'lower' });
    if (!user) {
      keepChartForReturn();
      const back = new URL(window.location.href);
      back.searchParams.set('krbuy', product === 'kundli_report' ? '1' : product);
      back.searchParams.set('krlang', reportLang);
      navigate(`/auth/?signup=true&returnTo=${encodeURIComponent(back.pathname + back.search)}`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/kundli-report', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ action: 'create', product, lang: reportLang, ...JSON.parse(key) }) });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.slug) navigate(`${reportLang === 'hi' ? '/hi' : ''}/kundli-report/${d.slug}/`);
      else { setFailed(true); trackFunnel('buy_failed', { product, placement: 'lower' }); }
    } finally { setBusy(false); }
  };

  // Back from sign-in with ?krbuy=1 → continue straight to the report page.
  useEffect(() => {
    if (!user || !preview) return;
    const sp = new URLSearchParams(window.location.search);
    const want = sp.get('krbuy');
    if (!want) return;
    sp.delete('krbuy');
    try { window.history.replaceState(window.history.state, '', `${window.location.pathname}?${sp.toString()}`); } catch { /* ignore */ }
    trackFunnel('signup_completed', { product: want === 'year_report' || want === 'bundle' ? want : 'kundli_report' });
    void start(want === 'year_report' || want === 'bundle' ? want : 'kundli_report');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, preview]);

  // Dec 2026: Rashifal 2027 pages link here with ?for=year-report — once the offer is ready,
  // bring the Year-Ahead card into view and highlight it so the visitor lands on what they came for.
  const [focusYear] = useState(() => {
    if (typeof window === 'undefined') return false;
    try { return new URLSearchParams(window.location.search).get('for') === 'year-report' || sessionStorage.getItem('bc_focus') === 'year-report'; } catch { return false; }
  });
  useEffect(() => {
    if (!focusYear || !preview) return;
    const el = document.querySelector('[data-testid="year-report-card"]');
    if (el) { try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch { /* ignore */ } }
    trackFunnel('year_report_focus', { product: 'year_report', source: 'rashifal_2027' });
    try { sessionStorage.removeItem('bc_focus'); } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusYear, preview]);

  const seenRef = useSeenOnce<HTMLElement>(() => trackFunnel('offer_visible', { product: 'kundli_report', placement: 'lower' }), !!preview || failed);
  const price = krPriceLabel(currency);
  const year = reportYear();
  return (
    <section className="section white" data-testid="kundli-report-offer" ref={seenRef}>
      <div className="section-head">
        <div><span className="eyebrow">{t.eyebrow}</span><h2>{t.h2}</h2></div>
        <p>{t.sub}</p>
      </div>
      {!preview && !failed && <p className="subtle">{t.loading}</p>}
      {preview && (
        <ol className="space-y-2" style={{ listStyle: 'none', padding: 0 }} data-testid="kundli-report-toc">
          {preview.sections.map(s => (
            <li key={s.id} data-testid={`kr-toc-${s.id}`} className="rounded-lg border border-border p-3">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <strong>{s.title}</strong>
                <span className="small muted">{s.free ? `✓ ${t.free}` : `🔒 ${t.locked}`}</span>
              </div>
              <p className="small" style={{ marginTop: 4 }}>{s.teaser}</p>
            </li>
          ))}
        </ol>
      )}
      <ReportLangToggle value={reportLang} onChange={setReportLang} pageLang={lang} />
      <div style={{ marginTop: 16 }}>
        <button type="button" data-testid="kundli-report-buy" className="btn" disabled={busy} aria-busy={busy || (!preview && !failed)} onClick={() => void start()}>
          {busy ? t.working : t.cta(price)}
        </button>
        <p className="small muted" style={{ marginTop: 8 }}>
          {krIsLaunch() ? `${t.launch(KR_LAUNCH_ENDS_LABEL[lang])} ` : ''}{t.fine}
        </p>
        <p className="small" style={{ marginTop: 4 }}><a className="underline" href={lang === 'hi' ? '/hi/kundli-report/' : '/kundli-report/'} onClick={() => trackFunnel('sample_opened', { product: 'kundli_report', placement: 'lower' })}>{t.sample} →</a></p>
      </div>
      <div style={{ marginTop: 20 }} data-testid="kundli-report-more">
        <h3 style={{ fontSize: 16, marginBottom: 8 }}>{t.more}</h3>
        <div className="rounded-lg border-2 border-border p-3" style={{ marginBottom: 10 }}>
          <button type="button" data-testid="bundle-buy" className="btn" disabled={busy} onClick={() => void start('bundle')}>{t.bundle(paidPriceLabel('bundle', currency))}</button>
          <p className="small" style={{ marginTop: 6 }}>{t.bundleSub(bundleSaving(currency))}</p>
        </div>
        <p className="small"><a className="underline" data-testid="gift-report-link" href={lang === 'hi' ? '/hi/gift-kundli-report/' : '/gift-kundli-report/'}>{t.gift}</a></p>
      </div>
    </section>
  );
}

export default KundaliReportOffer;
