/**
 * Dec 2026 — the Pricing page body in Hindi, shown at /pricing to a reader who chose Hindi
 * (src/lib/lang/pref.ts). Same prices, from the same functions as the English page; only the
 * words differ. Simple spoken Hindi.
 */
import { useEffect, useState } from 'react';
import { ReportCompare } from '@/components/vedic/ReportCompare';
import { cameFromKundli } from '@/lib/chartCarry';
import { Link } from '@/components/seo/CanonicalLink';
import { Button } from '@/components/ui/button';
import { Check, X, Gift, Shield, ArrowRight, Repeat } from 'lucide-react';
import { REPORT_SECTION_COUNT } from '@/lib/reportFacts';
import { krPriceLabel, krIsLaunch, KR_LAUNCH_ENDS_LABEL, paidPriceLabel, CHAT_PACK_QUESTIONS, CHAT_PACK_MINI_QUESTIONS, reportYear } from '@/lib/kundliReportPrice';
import { bundleSaving } from '@/components/vedic/KundaliReportOffer';
import { subscriptionPrice, annualSaving, formatMoney, type Currency } from '@/lib/pricing';

export const PRICING_HI = {
  h1: 'सीधी-सादी कीमतें। हमेशा मुफ़्त, चाहें तो प्रीमियम।',
  lead: 'जन्मदिन और उम्र के टूल सबके लिए मुफ़्त हैं। पूरी सुविधाओं के लिए प्रीमियम लें, या एक बार की कीमत पर कोई रिपोर्ट ख़रीदें।',
  breadcrumb: 'कीमतें',
} as const;

const FREE_FEATURES_HI = ['आपके जन्मदिन वाले सितारे (रोज़ 1)', 'राशि और जन्म रत्न', 'मूलांक (लाइफ़ पाथ नंबर)', 'दूसरे ग्रहों पर आपकी उम्र', 'आज के जन्मदिन'];

const COMPARISON_HI: Array<[string, boolean]> = [
  ['आपके जन्मदिन वाले सितारे', true],
  ['राशि, जन्म रत्न और मूलांक', true],
  ['दूसरे ग्रहों पर उम्र', true],
  ['पूरा 8-चरण वाला लंबी उम्र कैलकुलेटर', false],
  ['"अगर ऐसा करूँ तो" सिम्युलेटर (25+ आदतें)', false],
  ['AI लंबी उम्र कोच से बातचीत', false],
  ['बायोलॉजिकल ब्लूप्रिंट रिपोर्ट', false],
  ['कल्चरल होराइज़न', false],
  ['परिवार डैशबोर्ड (10 सदस्य तक)', false],
  ['देशों की तुलना (57 देश)', false],
  ['लंबी उम्र लीडरबोर्ड', false],
  ['PDF रिपोर्ट डाउनलोड', false],
  ['रिपोर्ट के क्रेडिट (हर महीने 3 · बचे हुए जुड़ते हैं · ज़्यादा से ज़्यादा 9)', false],
];

export function PricingBodyHi({ currency, monthly, reportPrice }: { currency: Currency; monthly: { amount: string; period: string }; reportPrice: string }) {
  const [fromKundli, setFromKundli] = useState(false);
  useEffect(() => { setFromKundli(cameFromKundli(window.location.search, document.referrer || '', window.location.hostname)); }, []);
  const sample = 'पूरा नमूना देखें →';
  return (
    <div className="max-w-5xl mx-auto px-4 pb-16" style={{ display: 'flex', flexDirection: 'column' }} data-from-kundli={fromKundli ? '1' : undefined} lang="hi" data-testid="pricing-hi">
      <div className="grid md:grid-cols-3 gap-6 mb-14">
        <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 flex flex-col">
          <div className="text-lg font-bold text-gray-700 mb-1">मुफ़्त</div>
          <div className="text-4xl font-black text-gray-900 mb-1">{currency === 'INR' ? '₹0' : '$0'}</div>
          <div className="text-gray-600 text-sm mb-5">हमेशा के लिए</div>
          <ul className="space-y-2.5 mb-6 flex-1">
            {FREE_FEATURES_HI.map(f => <li key={f} className="flex items-center gap-2 text-sm text-gray-600"><Check size={14} className="text-gray-600 flex-shrink-0" /> {f}</li>)}
          </ul>
          <Button asChild variant="outline" className="w-full"><Link to="/hi/kundali/">मुफ़्त शुरू करें</Link></Button>
        </div>

        <div className="bg-white rounded-2xl border-2 border-brand-purple/30 p-6 flex flex-col relative shadow-md">
          <div className="text-lg font-bold text-brand-purple-dark mb-1">प्रीमियम</div>
          <div className="text-4xl font-black text-gray-900 mb-1">{monthly.amount}</div>
          <div className="text-gray-600 text-sm">हर महीने · जब चाहें बंद करें</div>
          <div className="text-sm font-medium text-brand-purple-dark mb-5">
            या साल का {subscriptionPrice('annual', currency)} ({formatMoney(annualSaving(currency), currency)} की बचत)
          </div>
          <ul className="space-y-2 mb-6 flex-1">
            {['मुफ़्त वाली हर चीज़', 'AI ज्योतिषी: रोज़ 15 सवाल (मुफ़्त में 3)', 'लंबी उम्र के सारे टूल और AI कोच', 'परिवार डैशबोर्ड और देशों की तुलना', 'PDF रिपोर्ट डाउनलोड'].map(f => (
              <li key={f} className="flex items-center gap-2 text-sm text-gray-700"><Check size={14} className="text-brand-purple-dark flex-shrink-0" /> {f}</li>
            ))}
            <li className="flex items-start gap-2 text-sm font-semibold text-brand-purple-dark">
              <Repeat size={14} className="text-brand-purple-dark flex-shrink-0 mt-0.5" />
              हर महीने 3 रिपोर्ट क्रेडिट — कुंडली, सालाना, मिलान या जन्मदिन रिपोर्ट पर; अपने-आप लगते हैं, बचे हुए आगे जुड़ते हैं (9 तक)
            </li>
          </ul>
          <Button asChild className="w-full"><Link to="/upgrade/">प्रीमियम लें <ArrowRight className="w-4 h-4 ml-1" /></Link></Button>
        </div>

        <div className="bg-white rounded-2xl border-2 border-amber-200 p-6 flex flex-col">
          <div className="flex items-center gap-1.5 text-lg font-bold text-amber-700 mb-1"><Gift size={16} /> बर्थडे ब्लूप्रिंट</div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-4xl font-black text-gray-900">{reportPrice}</span>
            <span className="text-xs font-semibold tracking-wide text-amber-700">लॉन्च कीमत</span>
          </div>
          <div className="text-gray-600 text-sm mb-5">एक बार का पेमेंट · या प्रीमियम क्रेडिट से मुफ़्त</div>
          <ul className="space-y-2.5 mb-6 flex-1">
            {['छापने लायक़, आपके नाम की PDF', `एक जन्मतिथि से ${REPORT_SECTION_COUNT} हिस्से`, 'जन्मदिन वाले सितारे, राशि, अंक ज्योतिष, टैरो', 'छापें या उपहार में दें'].map(f => (
              <li key={f} className="flex items-center gap-2 text-sm text-gray-600"><Check size={14} className="text-amber-700 flex-shrink-0" /> {f}</li>
            ))}
          </ul>
          <Button asChild variant="outline" className="w-full border-amber-300"><Link to="/birthday-report/">रिपोर्ट बनाएँ</Link></Button>
        </div>
      </div>

      <div data-testid="pricing-kundli-report" className="bg-white rounded-2xl border-2 border-border p-6 mb-12" style={{ maxWidth: 760, width: '100%', margin: '0 auto 48px', order: fromKundli ? -1 : 0 }}>
          <div className="text-sm font-semibold text-gray-900 mb-2" data-testid="pricing-compare-head">मुफ़्त कुंडली, सालाना रिपोर्ट और पूरी कुंडली रिपोर्ट में फ़र्क़</div>
          <div className="mb-5"><ReportCompare lang="hi" currency={currency} /></div>
        <div className="text-lg font-bold text-gray-900 mb-1">संपूर्ण कुंडली रिपोर्ट</div>
        <div className="flex items-baseline gap-2 mb-1 flex-wrap">
          <span className="text-3xl font-black text-gray-900">{krPriceLabel(currency)}</span>
          <span className="text-xs text-gray-600">एक बार का पेमेंट, हर कुंडली के लिए{krIsLaunch() ? ` · ${KR_LAUNCH_ENDS_LABEL.hi} तक लॉन्च कीमत, उसके बाद ${currency === 'INR' ? '₹299' : '$9.99'}` : ''} · या 1 प्रीमियम क्रेडिट</span>
        </div>
        <p className="text-sm text-gray-600 mb-3">आपकी कुंडली से जीवन का हर क्षेत्र आसान भाषा में, आने वाला साल संक्षेप में और अगले 10 साल साल-दर-साल, तारीख़ों के साथ। आपकी कुंडली, उसका लिखित फल, दोष और सारे उपाय मुफ़्त ही रहते हैं — यह रिपोर्ट ज़्यादा गहराई के लिए है, ज़रूरी नहीं। <Link to="/hi/kundli-report/" className="underline">{sample}</Link></p>
        <div data-testid="pricing-match-report" className="text-lg font-bold text-gray-900 mb-1 mt-4">कुंडली मिलान रिपोर्ट — {paidPriceLabel('match_report', currency)}</div>
        <p className="text-sm text-gray-600 mb-3">एक बार का पेमेंट, हर जोड़े के लिए। दोनों के सातवें भाव और नवांश, दोनों कुंडलियाँ कैसे मिलती हैं, और साथ का साल-दर-साल समय। 36 गुण मिलान, मांगलिक जाँच और उपाय मुफ़्त रहते हैं। <Link to="/hi/kundli-match-report/" className="underline">{sample}</Link></p>
        <div data-testid="pricing-year-report" className="text-lg font-bold text-gray-900 mb-1 mt-4">{reportYear()} वार्षिक रिपोर्ट — {paidPriceLabel('year_report', currency)}</div>
        <p className="text-sm text-gray-600 mb-3">एक बार का पेमेंट, हर व्यक्ति के लिए। {reportYear()} का हर महीना आपकी अपनी कुंडली से परखा हुआ, करियर, पैसे और रिश्तों के लिए सबसे अच्छे महीने, सावधानी वाले महीने, और आपके जन्मदिन-वर्ष की कुंडली। <Link to="/hi/year-ahead-report/" className="underline">{sample}</Link></p>
        <div data-testid="pricing-bundle" className="text-lg font-bold text-gray-900 mb-1 mt-4">तीनों एक साथ — {paidPriceLabel('bundle', currency)} <span className="text-sm font-semibold text-emerald-700">{bundleSaving(currency)} की बचत</span></div>
        <p className="text-sm text-gray-600 mb-3">एक व्यक्ति की संपूर्ण कुंडली रिपोर्ट और वार्षिक रिपोर्ट, साथ में एक कुंडली मिलान रिपोर्ट जो कभी भी इस्तेमाल करें। इसे अपनी मुफ़्त कुंडली से शुरू करें। <Link to="/hi/gift-kundli-report/" className="underline">या किसी को रिपोर्ट उपहार में दें →</Link></p>
        <div data-testid="pricing-chat-pack" className="text-lg font-bold text-gray-900 mb-1 mt-4">AI ज्योतिषी: {CHAT_PACK_QUESTIONS} और सवाल — {paidPriceLabel('chat_pack', currency)} <span data-testid="pricing-chat-pack-mini" className="text-sm font-semibold text-gray-700">या {CHAT_PACK_MINI_QUESTIONS} सवाल {paidPriceLabel('chat_pack_mini', currency)} में</span></div>
        <p className="text-sm text-gray-600">एक बार का पेमेंट, और ये कभी ख़त्म नहीं होते। रोज़ 3 सवाल मुफ़्त रहते हैं; प्रीमियम में रोज़ 15।</p>
      </div>

      <h2 className="text-2xl font-bold text-center text-gray-900 mb-6">मुफ़्त और प्रीमियम — पूरी तुलना</h2>
      <div className="bg-white rounded-2xl border overflow-hidden mb-12">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-gray-50">
              <th className="text-left font-semibold text-gray-700 px-4 py-3">सुविधा</th>
              <th className="text-center font-semibold text-gray-700 px-4 py-3 w-24">मुफ़्त</th>
              <th className="text-center font-semibold text-brand-purple-dark px-4 py-3 w-28">प्रीमियम</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON_HI.map(([label, free], i) => (
              <tr key={label} className={i % 2 ? 'bg-gray-50/50' : ''}>
                <td className="px-4 py-3 text-gray-700">{label}</td>
                <td className="px-4 py-3 text-center">{free ? <Check size={16} className="text-green-600 inline" /> : <X size={16} className="text-gray-300 inline" />}</td>
                <td className="px-4 py-3 text-center"><Check size={16} className="text-brand-purple-dark inline" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-brand-purple/10 border border-brand-purple/30 rounded-2xl p-6 mb-8 flex items-start gap-3">
        <Repeat className="text-brand-purple-dark flex-shrink-0 mt-0.5" size={20} />
        <div>
          <div className="font-semibold text-brand-purple-dark mb-1">रिपोर्ट के क्रेडिट कैसे काम करते हैं</div>
          <div className="text-sm text-brand-purple-dark">
            प्रीमियम सदस्यों को <strong>हर महीने तीन क्रेडिट</strong> मिलते हैं। जो बच जाएँ वे <strong>अगले महीने जुड़ जाते हैं</strong>, ज़्यादा से ज़्यादा 9 तक — यानी आप जमा करके कई रिपोर्ट एक साथ उपहार में दे सकते हैं। एक क्रेडिट से एक पूरी रिपोर्ट खुलती है — कुंडली, सालाना, मिलान या बर्थडे ब्लूप्रिंट (चैट पैक और बंडल नहीं), और बंद रिपोर्ट खोलते ही क्रेडिट <strong>अपने-आप लग जाता है</strong>।
          </div>
        </div>
      </div>

      <div id="free-week" data-testid="free-week-panel" className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6 text-left mb-8">
        <div className="font-bold text-emerald-900 mb-1">आपके पहले 7 दिन प्रीमियम — मुफ़्त</div>
        <p className="text-sm text-emerald-900 mb-2">हर नए खाते को 7 दिन का प्रीमियम मिलता है। कार्ड नहीं चाहिए, अपने-आप पैसे नहीं कटते, कुछ बंद करने की ज़रूरत नहीं।</p>
        <ul className="text-sm text-emerald-900 space-y-1 mb-2" style={{ listStyle: 'disc', paddingLeft: 18 }}>
          <li>AI ज्योतिषी: रोज़ 3 की जगह 15 सवाल</li>
          <li>सारे प्रीमियम टूल: AI लंबी उम्र कोच, सिम्युलेटर, पूरा कैलकुलेटर, परिवार डैशबोर्ड, PDF डाउनलोड</li>
          <li>एक बर्थडे ब्लूप्रिंट रिपोर्ट मुफ़्त (पहले अपना ईमेल पक्का करें)</li>
        </ul>
        <p className="text-xs text-emerald-800">7 दिन बाद भी हर मुफ़्त टूल आपके पास रहता है — कुंडली, मिलान, लिखित फल, उपाय और रोज़ 3 AI सवाल। प्रीमियम तभी रखें जब आप चाहें।</p>
        <p className="mt-3"><Link to="/auth/?signup=true" className="inline-block rounded-lg bg-emerald-700 text-white text-sm font-semibold px-4 py-2">मेरा मुफ़्त हफ़्ता शुरू करें →</Link></p>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-8 flex items-start gap-3">
        <Shield className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
        <div>
          <div className="font-semibold text-green-900 mb-1">7 दिन में पैसे वापस — पूरा रिफ़ंड, कोई सवाल नहीं।</div>
          <div className="text-sm text-green-800">
            रिपोर्ट और सदस्यता दोनों पर 7 दिन तक कोई जोखिम नहीं। ख़रीदने के 7 दिन के भीतर{' '}
            <a href="mailto:hello@bornclock.com" className="underline">hello@bornclock.com</a> पर ईमेल करें, पूरा पैसा वापस मिलेगा।
          </div>
        </div>
      </div>

      <div className="text-center">
        <Button asChild size="lg"><Link to="/upgrade/">प्लान देखें और सदस्यता लें <ArrowRight className="w-4 h-4 ml-1" /></Link></Button>
      </div>
    </div>
  );
}
