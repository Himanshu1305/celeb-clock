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

export function MatchReportOffer({ a, b, groom }: { a: MatchPerson; b: MatchPerson; groom: 'A' | 'B' }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { trackFunnel } = useAnalytics();
  const [preview, setPreview] = useState<KundliReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [currency, setCurrency] = useState<'INR' | 'USD'>(resolveCurrency(undefined));
  const body = JSON.stringify({ product: 'match_report', a: birthBody(a), b: birthBody(b), groom });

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
    if (!user) { navigate(`/auth/?signup=true&returnTo=${encodeURIComponent('/kundali-match/')}`); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/kundli-report', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ action: 'create', ...JSON.parse(body) }) });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.slug) navigate(`/kundli-report/${d.slug}/`); else setFailed(true);
    } finally { setBusy(false); }
  };

  if (failed && !preview) return null;
  const price = paidPriceLabel('match_report', currency);
  return (
    <div data-testid="match-report-offer" className="rounded-xl border-2 border-border p-4 space-y-3 print:hidden">
      <div>
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Go deeper · optional</p>
        <h3 className="text-lg font-semibold text-foreground">Kundli Matching Report</h3>
        <p className="text-sm text-muted-foreground">Everything above stays free. The report reads both full charts — each 7th house and Navamsa, how your Moons and Lagnas meet, and a shared year-by-year timeline. Built only from the two charts; nothing is a template.</p>
      </div>
      {!preview && <p className="text-sm text-muted-foreground">Preparing your preview…</p>}
      {preview && (
        <ol data-testid="match-report-toc" className="space-y-2" style={{ listStyle: 'none', padding: 0 }}>
          {preview.sections.map(s => (
            <li key={s.id} className="rounded-lg border border-border p-3">
              <div className="flex justify-between gap-2 flex-wrap"><strong className="text-sm">{s.title}</strong><span className="text-xs text-muted-foreground">{s.free ? '✓ Free preview' : '🔒 In the full report'}</span></div>
              <p className="text-sm mt-1">{s.teaser}</p>
            </li>
          ))}
        </ol>
      )}
      <button type="button" data-testid="match-report-buy" className="btn" disabled={busy || !preview} onClick={() => void start()}>
        {busy ? 'One moment…' : `Get our Kundli Matching Report — ${price}`}
      </button>
      <p className="text-xs text-muted-foreground">One-time · includes GST · no subscription · 7-day refund. Remedies are always free. <a className="underline" href="/kundli-match-report/">See a full sample →</a></p>
    </div>
  );
}

export default MatchReportOffer;
