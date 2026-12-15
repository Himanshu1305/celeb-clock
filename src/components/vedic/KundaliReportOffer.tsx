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
import { krPriceLabel, krIsLaunch, KR_LAUNCH_ENDS_LABEL } from '@/lib/kundliReportPrice';
import { useAnalytics } from '@/hooks/useAnalytics';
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
    sub: 'Every chapter of your chart in plain language, each life area placed in time — your next 10 years year by year, and the coming year month by month. Built only from your chart; nothing is a template.',
    free: 'Free preview', locked: 'In the full report',
    cta: (p: string) => `Get my Complete Kundli Report — ${p}`,
    launch: (d: string) => `Launch price until ${d}.`,
    fine: 'One-time · includes GST · no subscription, no wallet · 7-day refund if it doesn’t help you. Everything above stays free, and remedies are always free.',
    sample: 'See a full sample report first', loading: 'Preparing your preview…', working: 'One moment…',
  },
  hi: {
    eyebrow: 'और गहराई · वैकल्पिक', h2: 'आपकी पूरी कुंडली रिपोर्ट',
    sub: 'आपकी कुंडली का हर अध्याय सरल भाषा में, हर क्षेत्र समय के साथ — अगले 10 साल साल-दर-साल, और आने वाला साल महीने-दर-महीने। केवल आपकी कुंडली से बनी, कोई टेम्पलेट नहीं। (रिपोर्ट अभी अंग्रेज़ी में है।)',
    free: 'मुफ़्त झलक', locked: 'पूरी रिपोर्ट में',
    cta: (p: string) => `मेरी पूरी कुंडली रिपोर्ट पाएँ — ${p}`,
    launch: (d: string) => `${d} तक लॉन्च मूल्य।`,
    fine: 'एक बार का भुगतान · GST सहित · कोई सदस्यता या वॉलेट नहीं · 7 दिन में रिफ़ंड। ऊपर की सारी जानकारी मुफ़्त रहेगी, और उपाय हमेशा मुफ़्त।',
    sample: 'पहले पूरी सैंपल रिपोर्ट देखें', loading: 'झलक तैयार हो रही है…', working: 'एक पल…',
  },
};

export function KundaliReportOffer({ birth, lang = 'en' }: { birth: ReportBirth; lang?: 'en' | 'hi' }) {
  const t = T[lang];
  const { user } = useAuth();
  const navigate = useNavigate();
  const { trackFunnel } = useAnalytics();
  const [preview, setPreview] = useState<KundliReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [currency, setCurrency] = useState<'INR' | 'USD'>(resolveCurrency(undefined));
  const key = JSON.stringify(birthBody(birth));

  useEffect(() => { detectCountry().then(i => setCurrency(resolveCurrency(i.isIndia ? 'INR' : 'USD'))).catch(() => {}); }, []);
  useEffect(() => {
    let live = true;
    setPreview(null); setFailed(false);
    fetch('/api/kundli-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'preview', ...JSON.parse(key) }) })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => { if (live) { setPreview(d.report); trackFunnel('report_preview_viewed', { product: 'kundli_report' }); } })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const start = async () => {
    trackFunnel('paywall_opened', { product: 'kundli_report' });
    if (!user) {
      const back = new URL(window.location.href);
      back.searchParams.set('krbuy', '1');
      navigate(`/auth/?signup=true&returnTo=${encodeURIComponent(back.pathname + back.search)}`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/kundli-report', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ action: 'create', ...JSON.parse(key) }) });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.slug) navigate(`/kundli-report/${d.slug}/`);
      else setFailed(true);
    } finally { setBusy(false); }
  };

  // Back from sign-in with ?krbuy=1 → continue straight to the report page.
  useEffect(() => {
    if (!user || !preview) return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('krbuy') !== '1') return;
    sp.delete('krbuy');
    try { window.history.replaceState(window.history.state, '', `${window.location.pathname}?${sp.toString()}`); } catch { /* ignore */ }
    void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, preview]);

  if (failed && !preview) return null;
  const price = krPriceLabel(currency);
  return (
    <section className="section white" data-testid="kundli-report-offer">
      <div className="section-head">
        <div><span className="eyebrow">{t.eyebrow}</span><h2>{t.h2}</h2></div>
        <p>{t.sub}</p>
      </div>
      {!preview && <p className="subtle">{t.loading}</p>}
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
      <div style={{ marginTop: 16 }}>
        <button type="button" data-testid="kundli-report-buy" className="btn" disabled={busy || !preview} onClick={() => void start()}>
          {busy ? t.working : t.cta(price)}
        </button>
        <p className="small muted" style={{ marginTop: 8 }}>
          {krIsLaunch() ? `${t.launch(KR_LAUNCH_ENDS_LABEL[lang])} ` : ''}{t.fine}
        </p>
        <p className="small" style={{ marginTop: 4 }}><a className="underline" href="/kundli-report/">{t.sample} →</a></p>
      </div>
    </section>
  );
}

export default KundaliReportOffer;
