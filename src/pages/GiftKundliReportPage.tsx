/**
 * Dec 2026 — gift a Complete Kundli Report or a Year-Ahead Report.
 * The giver enters the recipient's birth details, their own name and a short note, pays on the
 * usual report page, and gets a link to send (WhatsApp / copy). The paid report opens for the
 * recipient with the gift card on top — no sign-in for them.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { Link } from '@/components/seo/CanonicalLink';
import { BirthDetailsForm, type BirthDetails } from '@/components/BirthDetailsForm';
import { birthBody } from '@/components/vedic/KundaliReportOffer';
import { useAuth } from '@/hooks/useAuth';
import { useAnalytics } from '@/hooks/useAnalytics';
import { authJsonHeaders } from '@/services/RazorpayService';
import { detectCountry } from '@/services/CountryDetectionService';
import { resolveCurrency } from '@/lib/pricing';
import { paidPriceLabel, reportYear } from '@/lib/kundliReportPrice';

type GiftProduct = 'kundli_report' | 'year_report';
const PENDING_KEY = 'bc_gift_pending';

export default function GiftKundliReportPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { trackFunnel } = useAnalytics();
  const [product, setProduct] = useState<GiftProduct>('kundli_report');
  const [from, setFrom] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [currency, setCurrency] = useState<'INR' | 'USD'>(resolveCurrency(undefined));
  const year = reportYear();
  useEffect(() => { detectCountry().then(i => setCurrency(resolveCurrency(i.isIndia ? 'INR' : 'USD'))).catch(() => {}); }, []);

  const create = async (body: Record<string, unknown>) => {
    setBusy(true); setErr('');
    try {
      const res = await fetch('/api/kundli-report', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.slug) { trackFunnel('paywall_opened', { product: String(body.product), gift: true }); navigate(`/kundli-report/${d.slug}/`); }
      else setErr(d.error && d.error !== 'report-failed' ? d.error : 'Could not start the gift. Please check the birth details and try again.');
    } finally { setBusy(false); }
  };

  // Back from sign-in: finish the gift that was started.
  useEffect(() => {
    if (!user) return;
    let pending: Record<string, unknown> | null = null;
    try { pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null'); sessionStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
    if (pending) void create(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const submit = (d: BirthDetails) => {
    if (!from.trim()) { setErr('Please add your name — it goes on the gift card.'); return; }
    if (!d.name) { setErr('Please add the name of the person you are gifting this to.'); return; }
    const body = { action: 'create', product, ...birthBody({ dob: d.dob, time: d.time, loc: d.city, name: d.name }), gift: { from: from.trim(), note: note.trim() } };
    if (!user) {
      try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(body)); } catch { /* ignore */ }
      navigate(`/auth/?signup=true&returnTo=${encodeURIComponent('/gift-kundli-report/')}`);
      return;
    }
    void create(body);
  };

  const opt = (p: GiftProduct, title: string, sub: string) => (
    <label className={`rounded-lg border-2 p-3 block cursor-pointer ${product === p ? 'border-primary' : 'border-border'}`} data-testid={`gift-option-${p}`}>
      <input type="radio" name="gift-product" checked={product === p} onChange={() => setProduct(p)} style={{ marginRight: 8 }} />
      <strong>{title} — {paidPriceLabel(p, currency)}</strong>
      <span className="small" style={{ display: 'block', marginTop: 4 }}>{sub}</span>
    </label>
  );

  return (
    <PajPage theme="vedic" variant="editorial" testId="gift-kundli-report-page"
      seo={<SEO title="Gift a Kundli Report — for a birthday, wedding or new baby | BornClock" description={`Gift someone their Complete Kundli Report or Year-Ahead Report, built from their own birth details, with your name and a note. Send it on WhatsApp.`} canonicalUrl="/gift-kundli-report" ogType="website" />}
      breadcrumb={{ trail: [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }, { label: 'Kundali', to: '/kundali/' }], current: 'Gift a report', edition: 'One-time report' }}>
      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">For a birthday, wedding or new baby</span><h1 className="kundali-h1">Gift a Kundli report</h1></div>
          <p className="kundali-lead">Built from their own birth details. You pay once, then send them a link with your name and note — it opens the full report, no sign-in needed for them.</p>
        </div>
        <div className="space-y-3" style={{ display: 'grid', gap: 10, maxWidth: 640 }}>
          {opt('kundli_report', 'Complete Kundli Report', 'Every life area from their chart and their next 10 years, with dates. ')}
          {opt('year_report', `${year} Year-Ahead Report`, `Their ${year} month by month: good and careful months, best months for career, money and relationships.`)}
        </div>
        <div style={{ maxWidth: 640, marginTop: 16, display: 'grid', gap: 10 }}>
          <label className="block text-xs text-muted-foreground" htmlFor="gift-from">Your name (shown on the gift card)</label>
          <input id="gift-from" data-testid="gift-from" className="border border-border rounded-md p-2" value={from} maxLength={60} onChange={e => setFrom(e.target.value)} placeholder="e.g. Rohan" />
          <label className="block text-xs text-muted-foreground" htmlFor="gift-note">A short note (optional)</label>
          <textarea id="gift-note" data-testid="gift-note" className="border border-border rounded-md p-2" value={note} maxLength={280} rows={2} onChange={e => setNote(e.target.value)} placeholder="Happy birthday! Thought you’d enjoy this." />
        </div>
        <h2 style={{ fontSize: 18, margin: '20px 0 8px' }}>Their birth details</h2>
        <div style={{ maxWidth: 640 }}>
          <BirthDetailsForm testIdPrefix="gift" nameLabel="Their name" submitLabel={busy ? 'One moment…' : 'Continue to payment'} loading={busy} onSubmit={submit} />
        </div>
        {err && <p className="result-annotation" data-testid="gift-error" style={{ marginTop: 12 }}>{err}</p>}
        <p className="small muted" style={{ marginTop: 12 }}>One-time · includes GST · 7-day refund if it doesn’t help. Remedies are always free. <Link className="underline" to="/kundli-report/">See a sample Kundli report</Link> · <Link className="underline" to="/year-ahead-report/">See a sample Year-Ahead Report</Link></p>
      </section>
    </PajPage>
  );
}
