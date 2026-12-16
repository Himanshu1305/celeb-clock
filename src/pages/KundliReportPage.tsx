/**
 * Dec 2026 (item 4) — the Complete Kundli Report.
 *   /kundli-report/          public sales page + the FULL report of a fictional sample chart (indexable)
 *   /kundli-report/:slug/    one person's report: preview until paid, full once paid (noindex)
 * Checkout reuses the audited one-time report flow (region/GST modal → Razorpay → verify-payment),
 * and subscriber report credits unlock it the same way they unlock a Birthday Blueprint.
 */
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from '@/components/seo/CanonicalLink';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { useAuth } from '@/hooks/useAuth';
import { useAnalytics } from '@/hooks/useAnalytics';
import { authJsonHeaders, initiateOrderPayment } from '@/services/RazorpayService';
import { CheckoutRegionModal, type RegionSelection } from '@/components/CheckoutRegionModal';
import { krIsLaunch, KR_LAUNCH_ENDS_LABEL, paidPriceLabel, kindOfSlug, type PaidKind } from '@/lib/kundliReportPrice';
import { detectCountry } from '@/services/CountryDetectionService';
import { resolveCurrency } from '@/lib/pricing';
import type { KundliReport, ReportSection } from '@/lib/vedic/kundliReport';

interface Resp { kind?: PaidKind; report: KundliReport; slug?: string; is_paid?: boolean; is_owner?: boolean; unlocked?: boolean; name?: string; sample?: boolean; birth?: { name?: string } | null }

function Section({ s }: { s: ReportSection }) {
  return (
    <section className="rounded-xl border border-border p-4" data-testid={`kr-section-${s.id}`} style={{ breakInside: 'avoid' }}>
      <h2 style={{ fontSize: 20, marginBottom: 6 }}>{s.title}</h2>
      {s.locked ? (
        <div data-testid={`kr-locked-${s.id}`}>
          <p>{s.teaser}</p>
          <p className="small muted" style={{ marginTop: 6 }}>🔒 The full chapter opens with the report.</p>
        </div>
      ) : (
        <>
          {(s.paragraphs ?? []).map((p, i) => <p key={i} style={{ marginBottom: 8 }}>{p}</p>)}
          {s.rows && s.rows.length > 0 && (
            <div className="table-scroll"><table className="data-table" style={{ width: '100%' }}>
              <tbody>{s.rows.map((r, i) => <tr key={i}><th style={{ textAlign: 'left', fontWeight: 600 }}>{r.label}</th><td>{r.value}</td></tr>)}</tbody>
            </table></div>
          )}
        </>
      )}
    </section>
  );
}

/** Dec 2026: page copy per report kind (Complete Kundli Report / Kundli Matching Report). */
const KIND_COPY = {
  kundli_report: {
    name: 'Complete Kundli Report', base: '/kundli-report', sampleApi: '/api/kundli-report?sample=1', free: '/kundali/', freeLabel: 'Make my free Kundli',
    seoTitle: 'Complete Kundli Report — Sample & Price | BornClock',
    seoDesc: 'A full sample of the Complete Kundli Report: each life area from your chart, your next 10 years and the coming year month by month. One-time price.',
    sampleLead: 'This is the full report for a fictional person (21 Aug 1992, 6:45 am, Mumbai), exactly as a buyer sees it. Yours is built the same way from your own birth details — every line comes from the chart (house lords, planet strength, Dasha periods, yogas); nothing is a template and nothing is written by AI. Make your free Kundli first, then open your report from there.',
    lead: 'Built only from your chart — house lords, planet strength, your Vimshottari periods and the yogas in your chart. Traditional guidance, never certainty; remedies stay free on your Kundli page.',
    bullets: ['Every chapter in full: career, money, learning, travel, wellbeing, partnership, family', 'Your coming year month by month, and the next 10 years year by year, with dates', 'Every yoga in your chart with the period that brings it forward', 'Yours to keep: reopen it any time from your account, save it as a PDF'],
  },
  match_report: {
    name: 'Kundli Matching Report', base: '/kundli-match-report', sampleApi: '/api/kundli-report?sample=match', free: '/kundali-match/', freeLabel: 'Match two Kundlis free',
    seoTitle: 'Kundli Matching Report — Sample & Price | BornClock',
    seoDesc: 'A full sample of the Kundli Matching Report: both 7th houses and Navamsas, how two charts meet, and a shared year-by-year timeline. One-time price.',
    sampleLead: 'This is the full report for two fictional people (Aarav, 11 Feb 1993, Delhi, and Meera, 3 Oct 1995, Pune), exactly as a buyer sees it. Yours is built the same way from both birth details — every line comes from the two charts; nothing is a template and nothing is written by AI. Do the free match first, then open your report from there.',
    lead: 'Built only from both charts — the 7th houses, Navamsas, Moons and the periods you are both running. Traditional guidance, never a verdict; remedies stay free on the matching page.',
    bullets: ['Each partner’s 7th house, its lord, Venus, Jupiter and the Navamsa', 'Your two temperaments, and where each Moon falls in the other’s chart', 'A shared year-by-year timeline with the years that support you both', 'Practical steps for your lowest kootas; yours to keep and save as a PDF'],
  },
} as const;

export default function KundliReportPage({ sampleKind }: { sampleKind?: 'match_report' } = {}) {
  const { slug } = useParams<{ slug?: string }>();
  const sample = !slug;
  const kind: 'kundli_report' | 'match_report' = sample ? (sampleKind ?? 'kundli_report') : (kindOfSlug(slug) === 'match_report' ? 'match_report' : 'kundli_report');
  const K = KIND_COPY[kind];
  const { user, profile } = useAuth() as any;
  const { trackFunnel } = useAnalytics();
  const [data, setData] = useState<Resp | null>(null);
  const [failed, setFailed] = useState(false);
  const [regionOpen, setRegionOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [credits, setCredits] = useState(0);
  const [currency, setCurrency] = useState<'INR' | 'USD'>(resolveCurrency(undefined));

  const load = useCallback(async () => {
    try {
      const res = await fetch(sample ? K.sampleApi : `/api/kundli-report?slug=${encodeURIComponent(slug!)}`, { headers: await authJsonHeaders() });
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
    } catch { setFailed(true); }
  }, [slug, sample, K.sampleApi]);
  useEffect(() => { void load(); }, [load, user?.id]);
  useEffect(() => { detectCountry().then(i => setCurrency(resolveCurrency(i.isIndia ? 'INR' : 'USD'))).catch(() => {}); }, []);
  useEffect(() => {
    if (!user?.id || sample) return;
    fetch(`/api/get-credits?userId=${encodeURIComponent(user.id)}`).then(r => r.json()).then(d => { if (typeof d.credits === 'number') setCredits(d.credits); }).catch(() => {});
  }, [user?.id, sample]);

  const pay = (sel: RegionSelection) => {
    if (!slug || !user) return;
    trackFunnel('checkout_opened', { slug, product: kind, currency: sel.currency });
    initiateOrderPayment({
      product: kind, reportSlug: slug, currency: sel.currency, userId: user.id, userEmail: user.email ?? '',
      buyerCountry: sel.buyerCountry, buyerState: sel.buyerState, buyerStateCode: sel.buyerStateCode, taxMode: sel.taxMode,
      onSuccess: () => { trackFunnel('purchase_completed', { slug, product: kind, currency: sel.currency }); setMsg('Payment received — your full report is open below. A receipt is on its way to your email.'); void load(); },
      onError: m => setMsg(m),
      onDismiss: () => {},
    });
  };
  const useCredit = async () => {
    if (!slug) return;
    const res = await fetch('/api/redeem-credit', { method: 'POST', headers: await authJsonHeaders(), body: JSON.stringify({ reportSlug: slug }) });
    const b = await res.json().catch(() => ({}));
    if (res.ok) { setCredits(typeof b.creditsRemaining === 'number' ? b.creditsRemaining : Math.max(0, credits - 1)); setMsg('Unlocked with a report credit.'); void load(); }
    else setMsg(b.error ?? 'Could not use a credit. Please try again.');
  };

  const r = data?.report;
  const unlocked = sample || !!data?.unlocked;
  const price = paidPriceLabel(kind, currency);
  const activeSub = profile?.subscription_status === 'active';

  return (
    <PajPage
      theme="vedic" variant="editorial" testId="kundli-report-page"
      seo={sample
        ? <SEO title={K.seoTitle} description={K.seoDesc} canonicalUrl={K.base} ogType="website" />
        : <SEO title={`Your ${K.name} | BornClock`} description={`Your ${K.name}.`} canonicalUrl={`/kundli-report/${slug}`} noindex />}
      breadcrumb={{ trail: [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }, { label: kind === 'match_report' ? 'Kundli matching' : 'Kundali', to: K.free }], current: K.name, edition: 'One-time report' }}
    >
      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">{sample ? 'Full sample · fictional chart' : unlocked ? 'Your report' : 'Preview'}</span>
            <h1 className="kundali-h1">{sample ? `The ${K.name}` : kind === 'match_report' ? `${data?.name ? `${data.name}: ` : 'Your '}${K.name}` : `${data?.name ? `${data.name}’s` : 'Your'} ${K.name}`}</h1></div>
          <p className="kundali-lead">
            {sample ? K.sampleLead : K.lead}
          </p>
        </div>
        {r && (
          <p className="small" data-testid="kr-summary">{kind === 'match_report'
            ? `${r.summary.lagna} Lagnas · ${r.summary.moonSign} Moons · ${r.summary.mahadasha} gunas (${r.summary.antardasha})`
            : `${r.summary.lagna} Lagna · ${r.summary.moonSign} Moon · ${r.summary.nakshatra} Nakshatra (pada ${r.summary.pada})${r.summary.mahadasha ? ` · ${r.summary.mahadasha}–${r.summary.antardasha} Dasha` : ''}`}</p>
        )}
        {msg && <p className="result-annotation" data-testid="kr-msg" style={{ marginTop: 12 }}>{msg}</p>}

        {!sample && data && !unlocked && (
          <div className="rounded-xl border-2 border-border p-4" data-testid="kr-paywall" style={{ marginTop: 16 }}>
            <h2 style={{ fontSize: 20 }}>Open the full report — {price}, once</h2>
            <ul className="small" style={{ margin: '8px 0 12px 18px', listStyle: 'disc' }}>
              {K.bullets.map(b => <li key={b}>{b}</li>)}
            </ul>
            {data.is_owner ? (
              <>
                {activeSub && credits > 0 && (
                  <button type="button" className="btn" data-testid="kr-use-credit" onClick={() => void useCredit()} style={{ marginRight: 8 }}>Use 1 report credit ({credits} left)</button>
                )}
                <button type="button" className="btn" data-testid="kr-pay" onClick={() => setRegionOpen(true)}>Pay {price} and open my report</button>
              </>
            ) : (
              <p className="small">Only the person who made this report can open it. <Link className="underline" to={K.free}>{K.freeLabel} →</Link></p>
            )}
            <p className="small muted" style={{ marginTop: 8 }}>
              {kind === 'kundli_report' && krIsLaunch() ? `Launch price until ${KR_LAUNCH_ENDS_LABEL.en}. ` : ''}One-time · includes GST · no subscription, no wallet. Not helpful? Write to hello@bornclock.com within 7 days for a full refund. Remedies are always free.
            </p>
          </div>
        )}
        {sample && (
          <p style={{ marginTop: 12 }}><Link className="btn" to={K.free}>{K.freeLabel} — then get my report ({price}) →</Link></p>
        )}
        {failed && <p className="subtle" style={{ marginTop: 12 }}>This report could not be loaded. Please check the link, or sign in with the account that made it.</p>}
      </section>

      {r && (
        <section className="section white">
          <div className="space-y-4" style={{ display: 'grid', gap: 16 }}>
            {r.sections.map(s => <Section key={s.id} s={s} />)}
          </div>
          {unlocked && (
            <p style={{ marginTop: 16 }}><button type="button" className="btn secondary" data-testid="kr-print" onClick={() => window.print()}>Save as PDF / print</button></p>
          )}
          <p className="small muted" style={{ marginTop: 16 }}>
            Vedic astrology is a traditional system; this report is rigorously computed from your chart and offered as guidance, never as certainty. Timing windows are periods, not dates on which something must happen. Wellbeing notes are not medical advice.
          </p>
        </section>
      )}

      <CheckoutRegionModal open={regionOpen} onOpenChange={setRegionOpen} priceForCurrency={c => paidPriceLabel(kind, c)}
        onConfirm={sel => { setRegionOpen(false); pay(sel); }} />
    </PajPage>
  );
}
