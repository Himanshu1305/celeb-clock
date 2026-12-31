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
import { ToolExplainer, type ExplainerSection } from '@/components/ToolExplainer';

type GiftProduct = 'kundli_report' | 'year_report';
const PENDING_KEY = 'bc_gift_pending';

const C = {
  en: {
    seoTitle: 'Gift a Kundli Report — for a birthday, wedding or new baby | BornClock',
    seoDesc: 'Gift someone their Complete Kundli Report or Year-Ahead Report, built from their own birth details, with your name and a note. Send it on WhatsApp.',
    crumbs: ['Vedic Astrology', 'Kundali'], current: 'Gift a report', edition: 'One-time report',
    eyebrow: 'For a birthday, wedding or new baby', h1: 'Gift a Kundli report',
    lead: 'Built from their own birth details. You pay once, then send them a link with your name and note — it opens the full report, no sign-in needed for them.',
    kr: 'Complete Kundli Report', krSub: 'Every life area from their chart and their next 10 years, with dates.',
    yr: (y: number) => `${y} Year-Ahead Report`, yrSub: (y: number) => `Their ${y} month by month: good and careful months, best months for career, money and relationships.`,
    from: 'Your name (shown on the gift card)', fromPh: 'e.g. Rohan', note: 'A short note (optional)', notePh: 'Happy birthday! Thought you’d enjoy this.',
    theirs: 'Their birth details', theirName: 'Their name', go: 'Continue to payment', working: 'One moment…',
    errFrom: 'Please add your name — it goes on the gift card.', errName: 'Please add the name of the person you are gifting this to.',
    errGeneric: 'Could not start the gift. Please check the birth details and try again.',
    fine: 'One-time · includes GST · 7-day refund if it doesn’t help. Remedies are always free.', sampleKr: 'See a sample Kundli report', sampleYr: 'See a sample Year-Ahead Report',
  },
  hi: {
    seoTitle: 'कुंडली रिपोर्ट गिफ़्ट करें — जन्मदिन, शादी या नए बच्चे के लिए | BornClock',
    seoDesc: 'किसी को उनकी पूरी कुंडली रिपोर्ट या सालाना रिपोर्ट गिफ़्ट करें, उन्हीं की जन्म की जानकारी से बनी, आपके नाम और मैसेज के साथ। WhatsApp पर भेजें।',
    crumbs: ['वैदिक ज्योतिष', 'कुंडली'], current: 'रिपोर्ट गिफ़्ट करें', edition: 'एक बार की रिपोर्ट',
    eyebrow: 'जन्मदिन, शादी या नए शिशु के लिए', h1: 'कुंडली रिपोर्ट गिफ़्ट करें',
    lead: 'उन्हीं की जन्म की जानकारी से बनी। आप एक बार पेमेंट करें, फिर उन्हें अपने नाम और मैसेज के साथ एक लिंक भेजें — उससे पूरी रिपोर्ट खुलती है, उन्हें साइन-इन की ज़रूरत नहीं।',
    kr: 'पूरी कुंडली रिपोर्ट', krSub: 'उनकी कुंडली से जीवन का हर क्षेत्र और अगले 10 साल, तारीख़ों के साथ।',
    yr: (y: number) => `${y} सालाना रिपोर्ट`, yrSub: (y: number) => `उनका ${y} महीने-दर-महीने: अच्छे और संभलकर चलने वाले महीने, करियर, धन और रिश्तों के सबसे अच्छे महीने।`,
    from: 'आपका नाम (गिफ़्ट कार्ड पर दिखेगा)', fromPh: 'जैसे: रोहन', note: 'एक छोटा मैसेज (चाहें तो)', notePh: 'जन्मदिन मुबारक! सोचा आपको यह पसंद आएगा।',
    theirs: 'उनकी जन्म की जानकारी', theirName: 'उनका नाम', go: 'पेमेंट के लिए आगे बढ़ें', working: 'एक पल…',
    errFrom: 'कृपया अपना नाम लिखें — यह गिफ़्ट कार्ड पर जाता है।', errName: 'कृपया उस व्यक्ति का नाम लिखें जिसे आप यह गिफ़्ट दे रहे हैं।',
    errGeneric: 'गिफ़्ट शुरू नहीं हो सका। कृपया जन्म की जानकारी जाँचें और फिर कोशिश करें।',
    fine: 'एक बार का पेमेंट · GST सहित · काम की न लगे तो 7 दिन में रिफ़ंड। उपाय हमेशा मुफ़्त।', sampleKr: 'कुंडली रिपोर्ट का सैंपल देखें', sampleYr: 'सालाना रिपोर्ट का सैंपल देखें',
  },
};

/** Dec 2026: what the gift is and how it works — visible before the form. */
const GIFT_INFO: Record<'en' | 'hi', (y: number) => ExplainerSection[]> = {
  en: y => [
    { title: 'How the gift works', points: [
      'Choose the report and enter their date, time and place of birth (ask a family member if you\'re not sure of the time).',
      'Add your name and a short note — they appear on a gift card at the top of the report.',
      'Pay once. You get a private link straight away to send on WhatsApp or by message.',
      'They open the link and read the whole report — no app, no sign-in, no payment on their side. They can save it as a PDF.',
    ] },
    { title: 'What they receive', points: [
      'Complete Kundli Report: who they are (Lagna, Rashi, Nakshatra), career, money, studies, travel, health and wellbeing, marriage and family, the next 10 years with dates, the coming year month by month, their yogas, and remedies (mantra, daan, daily habits).',
      `${y} Year-Ahead Report: every month of ${y} graded, the best months for career, money and relationships, the months to go carefully, major planet movements, eclipses and their Varshphal.`,
      'Everything is calculated from their own birth chart — the reading is assembled by BornClock’s own written astrology rules, not written by an AI chatbot.',
    ] },
    { title: 'Good occasions', points: [
      'A birthday, especially a milestone one.',
      'An engagement or a wedding — pair it with a Kundli Matching Report for the couple.',
      'A newborn in the family, as a keepsake (for children the report leaves out career and marriage timing).',
      'Diwali, New Year or a parent\'s anniversary.',
    ] },
  ],
  hi: y => [
    { title: 'गिफ़्ट कैसे काम करता है', points: [
      'रिपोर्ट चुनें और उनकी जन्म तारीख़, समय और जगह डालें (समय पक्का न हो तो घर में किसी से पूछ लें)।',
      'अपना नाम और एक छोटा मैसेज लिखें — ये रिपोर्ट के ऊपर गिफ़्ट कार्ड पर दिखते हैं।',
      'एक बार पेमेंट करें। आपको तुरंत एक लिंक मिलता है, जिसे आप WhatsApp या मैसेज से भेज सकते हैं।',
      'वे लिंक खोलकर पूरी रिपोर्ट पढ़ सकते हैं — कोई ऐप, साइन-इन या पेमेंट नहीं। चाहें तो PDF में सेव कर लें।',
    ] },
    { title: 'उन्हें क्या मिलेगा', points: [
      'पूरी कुंडली रिपोर्ट: लग्न, राशि, नक्षत्र, करियर, पैसा, पढ़ाई, यात्रा, सेहत, शादी और परिवार, अगले 10 साल तारीख़ों के साथ, आने वाला साल महीने-दर-महीने, उनके योग, और उपाय (मंत्र, दान, रोज़ की आदतें)।',
      `${y} सालाना रिपोर्ट: ${y} का हर महीना, करियर-पैसे-रिश्तों के सबसे अच्छे महीने, संभलकर चलने वाले महीने, बड़े ग्रहों की चाल, ग्रहण और उनका वर्षफल।`,
      'सब कुछ उन्हीं की कुंडली से निकाला जाता है — रिपोर्ट BornClock के अपने लिखे ज्योतिष नियमों से तैयार, किसी AI चैटबॉट की लिखी नहीं।',
    ] },
    { title: 'किन मौकों पर दें', points: [
      'जन्मदिन पर, ख़ासकर कोई ख़ास साल हो तो।',
      'सगाई या शादी पर — जोड़े के लिए कुंडली मिलान रिपोर्ट के साथ।',
      'घर में नए बच्चे के आने पर, यादगार के तौर पर (बच्चों की रिपोर्ट में करियर और शादी का समय नहीं होता)।',
      'दीवाली, नया साल या माता-पिता की सालगिरह पर।',
    ] },
  ],
};

export default function GiftKundliReportPage({ lang = 'en' }: { lang?: 'en' | 'hi' } = {}) {
  const t = C[lang];
  const rp = lang === 'hi' ? '/hi' : '';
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
      if (res.ok && d.slug) { trackFunnel('paywall_opened', { product: String(body.product), gift: true }); navigate(`${rp}/kundli-report/${d.slug}/`); }
      else setErr(d.error && d.error !== 'report-failed' && lang === 'en' ? d.error : t.errGeneric);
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
    if (!from.trim()) { setErr(t.errFrom); return; }
    if (!d.name) { setErr(t.errName); return; }
    const body = { action: 'create', product, lang, ...birthBody({ dob: d.dob, time: d.time, loc: d.city, name: d.name }), gift: { from: from.trim(), note: note.trim() } };
    if (!user) {
      try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(body)); } catch { /* ignore */ }
      navigate(`/auth/?signup=true&returnTo=${encodeURIComponent(`${rp}/gift-kundli-report/`)}`);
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
      seo={<SEO title={t.seoTitle} description={t.seoDesc} canonicalUrl={`${rp}/gift-kundli-report`} ogType="website"
        hreflang={[{ lang: 'en', url: 'https://bornclock.com/gift-kundli-report/' }, { lang: 'hi', url: 'https://bornclock.com/hi/gift-kundli-report/' }]} />}
      breadcrumb={{ trail: [{ label: t.crumbs[0], to: '/vedic-astrology/' }, { label: t.crumbs[1], to: `${rp}/kundali/` }], current: t.current, edition: t.edition }}>
      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">{t.eyebrow}</span><h1 className="kundali-h1">{t.h1}</h1></div>
          <p className="kundali-lead">{t.lead}</p>
        </div>
        <div className="space-y-3" style={{ display: 'grid', gap: 10, maxWidth: 640 }}>
          {opt('kundli_report', t.kr, t.krSub)}
          {opt('year_report', t.yr(year), t.yrSub(year))}
        </div>
        <div style={{ maxWidth: 640, marginTop: 16, display: 'grid', gap: 10 }}>
          <label className="block text-xs text-muted-foreground" htmlFor="gift-from">{t.from}</label>
          <input id="gift-from" data-testid="gift-from" className="border border-border rounded-md p-2" value={from} maxLength={60} onChange={e => setFrom(e.target.value)} placeholder={t.fromPh} />
          <label className="block text-xs text-muted-foreground" htmlFor="gift-note">{t.note}</label>
          <textarea id="gift-note" data-testid="gift-note" className="border border-border rounded-md p-2" value={note} maxLength={280} rows={2} onChange={e => setNote(e.target.value)} placeholder={t.notePh} />
        </div>
        <h2 style={{ fontSize: 18, margin: '20px 0 8px' }}>{t.theirs}</h2>
        <div style={{ maxWidth: 640 }}>
          <BirthDetailsForm testIdPrefix="gift" lang={lang} nameLabel={t.theirName} submitLabel={busy ? t.working : t.go} loading={busy} onSubmit={submit} />
        </div>
        {err && <p className="result-annotation" data-testid="gift-error" style={{ marginTop: 12 }}>{err}</p>}
        <p className="small muted" style={{ marginTop: 12 }}>{t.fine} <Link className="underline" to={`${rp}/kundli-report/`}>{t.sampleKr}</Link> · <Link className="underline" to={`${rp}/year-ahead-report/`}>{t.sampleYr}</Link></p>
        <ToolExplainer testId="gift-explainer" lang={lang} sections={GIFT_INFO[lang](year)} />
      </section>
    </PajPage>
  );
}
