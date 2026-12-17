/**
 * Dec 2026 — the free "Your month ahead" email, offered under the free Kundli.
 * One email on the 1st of each month, built from this chart. Signing in is required (the
 * email goes to the verified account address); after sign-in it subscribes automatically.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAnalytics } from '@/hooks/useAnalytics';
import { authJsonHeaders } from '@/services/RazorpayService';
import { birthBody, type ReportBirth } from '@/components/vedic/KundaliReportOffer';
import type { MonthAhead } from '@/lib/vedic/yearReport';

const T = {
  en: {
    eyebrow: 'Free · once a month', h2: 'Your month ahead, by email',
    sub: 'On the 1st of every month: how the month looks for you, Jupiter and Saturn from your Moon, and the dates to note — built from this chart. No ads, unsubscribe in one click.',
    cta: 'Email me my month ahead — free', on: 'You’re subscribed. Your first email arrives on the 1st. Here is this month:',
    off: 'Stop the monthly email', working: 'One moment…', err: 'Could not subscribe. Please try again.',
  },
  hi: {
    eyebrow: 'मुफ़्त · महीने में एक बार', h2: 'आपका आने वाला महीना, ईमेल पर',
    sub: 'हर महीने की 1 तारीख़ को: महीना आपके लिए कैसा है, आपकी चंद्र राशि से गुरु और शनि, और ज़रूरी तारीख़ें — इसी कुंडली से। कोई विज्ञापन नहीं, एक क्लिक में बंद करें। (ईमेल अभी अंग्रेज़ी में है।)',
    cta: 'मुझे मेरा महीना ईमेल करें — मुफ़्त', on: 'सदस्यता हो गई। पहला ईमेल 1 तारीख़ को आएगा। इस महीने की झलक:',
    off: 'मासिक ईमेल बंद करें', working: 'एक पल…', err: 'सदस्यता नहीं हो सकी। फिर कोशिश करें।',
  },
};

export function MonthAheadSignup({ birth, lang = 'en' }: { birth: ReportBirth; lang?: 'en' | 'hi' }) {
  const t = T[lang];
  const { user } = useAuth();
  const navigate = useNavigate();
  const { trackFunnel } = useAnalytics();
  const [subscribed, setSubscribed] = useState(false);
  const [preview, setPreview] = useState<MonthAhead | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const r = await fetch('/api/month-ahead', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ action: 'status' }) });
        const d = await r.json();
        if (r.ok) setSubscribed(!!d.subscribed);
      } catch { /* ignore */ }
    })();
  }, [user]);

  const subscribe = async () => {
    if (!user) {
      const back = new URL(window.location.href);
      back.searchParams.set('masub', '1');
      navigate(`/auth/?signup=true&returnTo=${encodeURIComponent(back.pathname + back.search)}`);
      return;
    }
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/month-ahead', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ action: 'subscribe', ...birthBody(birth) }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setSubscribed(true); setPreview(d.preview ?? null); trackFunnel('month_ahead_subscribed', {}); }
      else setErr(d.error && !/sign in/i.test(d.error) ? d.error : t.err);
    } finally { setBusy(false); }
  };
  const unsubscribe = async () => {
    setBusy(true);
    try { await fetch('/api/month-ahead', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ action: 'unsubscribe' }) }); setSubscribed(false); setPreview(null); }
    finally { setBusy(false); }
  };

  // Back from sign-in with ?masub=1 → subscribe straight away.
  useEffect(() => {
    if (!user) return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get('masub') !== '1') return;
    sp.delete('masub');
    try { window.history.replaceState(window.history.state, '', `${window.location.pathname}?${sp.toString()}`); } catch { /* ignore */ }
    void subscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return (
    <section className="section" data-testid="month-ahead-signup">
      <div className="section-head">
        <div><span className="eyebrow">{t.eyebrow}</span><h2>{t.h2}</h2></div>
        <p>{t.sub}</p>
      </div>
      {!subscribed && (
        <button type="button" className="btn" data-testid="month-ahead-subscribe" disabled={busy} onClick={() => void subscribe()}>{busy ? t.working : t.cta}</button>
      )}
      {subscribed && (
        <div data-testid="month-ahead-on">
          <p className="result-annotation">{t.on}</p>
          {preview && (
            <div className="rounded-xl border border-border p-4" data-testid="month-ahead-preview" style={{ marginTop: 10 }}>
              <p style={{ fontWeight: 700 }}>{preview.monthLabel}: {preview.lead.charAt(0).toUpperCase() + preview.lead.slice(1)}</p>
              <ul className="small" style={{ margin: '8px 0 0 18px', listStyle: 'disc' }}>
                {preview.transits.map(x => <li key={x.planet}>{x.text}</li>)}
                {preview.sky.map(x => <li key={x}>{x}</li>)}
              </ul>
            </div>
          )}
          <p className="small" style={{ marginTop: 8 }}><button type="button" className="underline" data-testid="month-ahead-unsubscribe" disabled={busy} onClick={() => void unsubscribe()}>{t.off}</button></p>
        </div>
      )}
      {err && <p className="small" data-testid="month-ahead-error" style={{ marginTop: 8 }}>{err}</p>}
    </section>
  );
}

export default MonthAheadSignup;
