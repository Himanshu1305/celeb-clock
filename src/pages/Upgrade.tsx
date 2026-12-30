import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { SEO } from '@/components/SEO';
import { usePageLang } from '@/lib/lang/pref';
import PageTagline from '@/components/PageTagline';
import {
  detectCountry,
  formatPrice,
  type CountryInfo,
} from '@/services/CountryDetectionService';
import { resolveCurrency, subscriptionPrice } from '@/lib/pricing';
import { initiateSubscription } from '@/services/RazorpayService';
import { CheckoutRegionModal, RegionSelection } from '@/components/CheckoutRegionModal';
import { PaymentSuccessModal } from '@/components/PaymentSuccessModal';
import { PromoCodeInput } from '@/components/PromoCodeInput';
import { Check, Shield, Star } from 'lucide-react';
import { MoneyLayout } from '@/components/central';
import { useAnalytics } from '@/hooks/useAnalytics';

export default function Upgrade() {
  const { user, isPremium, isInTrial, trialDaysRemaining, isPaidSubscriber } = useAuth();
  const navigate = useNavigate();
  const [countryInfo, setCountryInfo] = useState<CountryInfo | null>(null);
  const [loadingBilling, setLoadingBilling] = useState<'monthly' | 'annual' | null>(null);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastBilling, setLastBilling] = useState<'monthly' | 'annual'>('annual');
  const [detecting, setDetecting] = useState(true);
  // Region/GST capture opens BEFORE Razorpay (same discipline as the report
  // checkout). pendingBilling holds the cadence chosen when the modal opened.
  const [regionOpen, setRegionOpen] = useState(false);
  const [pendingBilling, setPendingBilling] = useState<'monthly' | 'annual'>('annual');
  const { trackFunnel } = useAnalytics();

  useEffect(() => {
    detectCountry().then(info => {
      setCountryInfo(info);
      setDetecting(false);
    });
  }, []);

  // Funnel: upgrade surface opened.
  useEffect(() => { trackFunnel('upgrade_modal_opened'); }, [trackFunnel]);

  // Step 1: open the region/GST declaration modal (nothing opens Razorpay yet).
  const handleSubscribe = (billingType: 'monthly' | 'annual') => {
    if (!user || !countryInfo) return;
    setError('');
    setPendingBilling(billingType);
    setLastBilling(billingType);
    setRegionOpen(true);
  };

  // Step 2: region confirmed — its currency AND taxMode drive checkout and the
  // GST invoice. Now open Razorpay for the cadence chosen in step 1.
  const startSubscription = async (sel: RegionSelection) => {
    if (!user || !countryInfo) return;
    const billingType = pendingBilling;
    trackFunnel('checkout_opened', { product: 'subscription', plan: billingType, taxMode: sel.taxMode, currency: sel.currency });
    setLoadingBilling(billingType);

    await initiateSubscription({
      billing: billingType,
      countryInfo,
      userEmail: user.email || '',
      userName: user.user_metadata?.full_name,
      userId: user.id,
      currency: sel.currency,
      buyerCountry: sel.buyerCountry,
      buyerState: sel.buyerState,
      buyerStateCode: sel.buyerStateCode,
      taxMode: sel.taxMode,
      onSuccess: () => {
        setLoadingBilling(null);
        setShowSuccess(true);
      },
      onError: err => {
        setLoadingBilling(null);
        setError(err);
      },
      onDismiss: () => {
        setLoadingBilling(null);
      },
    });
  };

  // "Already Premium" must show for a paid subscriber even inside the 7-day
  // trial window (isInTrial is account-age only and would otherwise mask it).
  const isPaidPremium = (isPremium && !isInTrial) || isPaidSubscriber;

  const currency = resolveCurrency(countryInfo?.currency);
  const monthlyPrice = countryInfo ? formatPrice(countryInfo, 'monthly') : null;
  const annualPrice = countryInfo ? formatPrice(countryInfo, 'annual') : null;

  // Dec 2026: a reader who chose Hindi sees this page in Hindi (same address, same prices).
  const hi = usePageLang(['hi']) === 'hi';
  const T = (en: string, h: string) => (hi ? h : en);

  const premiumFeatures = [
    T('AI astrologer: 15 questions a day (free: 3)', 'AI ज्योतिषी: रोज़ 15 सवाल (मुफ़्त में 3)'),
    T('3 report credits a month — use on the Kundli, Matching or Birthday report', 'हर महीने 3 रिपोर्ट क्रेडिट — कुंडली, मिलान या जन्मदिन रिपोर्ट पर लगाएँ'),
    T('Full 8-step longevity calculator', 'पूरा 8-चरण वाला लंबी उम्र कैलकुलेटर'),
    T('What-If Simulator (25+ factors)', '"अगर ऐसा करूँ तो" सिम्युलेटर (25+ आदतें)'),
    T('AI Longevity Coach chat', 'AI लंबी उम्र कोच से बातचीत'),
    T('Biological Blueprint report', 'बायोलॉजिकल ब्लूप्रिंट रिपोर्ट'),
    T('Cultural Horizon', 'कल्चरल होराइज़न'),
    T('Family dashboard (10 members)', 'परिवार डैशबोर्ड (10 सदस्य)'),
    T('Unused credits roll over (up to 9)', 'बचे हुए क्रेडिट आगे जुड़ते हैं (9 तक)'),
    T('Longevity leaderboard', 'लंबी उम्र लीडरबोर्ड'),
    T('Country comparison (57 countries)', 'देशों की तुलना (57 देश)'),
    T('Downloadable PDF reports', 'PDF रिपोर्ट डाउनलोड'),
  ];

  return (
    <MoneyLayout
      theme="neutral"
      testId="upgrade-page"
      seo={
        <SEO
          title="Upgrade to BornClock Premium | BornClock"
          description="Unlock your complete longevity blueprint. What-If Simulator, AI Coach, Family Dashboard, Birthday Reports and more."
          canonicalUrl="/upgrade"
          noindex
        />
      }
      breadcrumb={{ current: T('Upgrade', 'अपग्रेड') }}
      h1={T('Unlock BornClock Premium', 'BornClock प्रीमियम लें')}
    >
      {showSuccess && (
        <PaymentSuccessModal
          billing={lastBilling}
          onClose={() => {
            setShowSuccess(false);
            window.location.reload();
          }}
        />
      )}

      {/* Pre-checkout region/GST capture — opens before Razorpay. Its confirmed
          currency drives both the plan (INR vs USD) and the tax invoice. */}
      <CheckoutRegionModal
        open={regionOpen}
        onOpenChange={setRegionOpen}
        priceForCurrency={(c) => subscriptionPrice(pendingBilling, c)}
        onConfirm={(sel) => { setRegionOpen(false); startSubscription(sel); }}
      />

      {isPaidPremium ? (
        <div className="min-h-[70vh] flex items-center justify-center p-4">
          <div className="text-center max-w-md">
            <div className="text-6xl mb-4">⭐</div>
            <p className="text-2xl font-bold mb-2">{T("You're Already Premium", 'आप पहले से प्रीमियम सदस्य हैं')}</p>
            <p className="text-gray-600 mb-6">
              {T('You have full access to all BornClock premium features.', 'BornClock की सारी प्रीमियम सुविधाएँ आपके लिए खुली हैं।')}
            </p>
            <button
              onClick={() => navigate(hi ? '/hi/kundali/' : '/life-expectancy')}
              className="bg-brand-navy text-white px-6 py-3 rounded-xl font-semibold hover:bg-brand-navy transition-colors"
            >
              {T('Continue to Longevity Calculator →', 'अपनी कुंडली देखें →')}
            </button>
            <div className="mt-4 p-4 rounded-xl border border-brand-purple/30 bg-brand-purple/10 text-left">
              <p className="text-sm font-semibold text-brand-purple mb-1">{T('🎂 Create a Birthday Blueprint', '🎂 बर्थडे ब्लूप्रिंट बनाएँ')}</p>
              <p className="text-xs text-brand-purple mb-3">
                {T('Gift a personalised 11-section report to anyone — zodiac, numerology, planetary ages, and more. Your subscription includes 3 credits per month (auto-applied, up to 9).', 'किसी को भी उनके नाम की 11 हिस्सों वाली रिपोर्ट उपहार में दें — राशि, अंक ज्योतिष, ग्रहों पर उम्र और बहुत कुछ। आपकी सदस्यता में हर महीने 3 क्रेडिट शामिल हैं (अपने-आप लगते हैं, 9 तक जुड़ते हैं)।')}
              </p>
              <button
                onClick={() => navigate('/birthday-report')}
                className="text-xs font-semibold text-brand-purple hover:text-brand-purple transition-colors"
              >
                {T('Create a report →', 'रिपोर्ट बनाएँ →')}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-5xl mx-auto px-4 py-8 pb-16">
          {/* Hero */}
          <div className="text-center mb-10">
            {!hi && <PageTagline />}
            <p className="text-gray-600 text-lg max-w-xl mx-auto">
              {T('Science-backed tools to understand and extend your healthspan', 'AI ज्योतिषी से ज़्यादा सवाल, हर महीने रिपोर्ट क्रेडिट, और सेहत व लंबी उम्र के सारे टूल')}
            </p>
            <p className="text-brand-purple font-medium mt-3">
              {T('Subscribers get three birthday report credits every month — auto-applied when you open a locked report, credits roll over and stack up to 9, so you can save them and gift several reports at once.', 'सदस्यों को हर महीने तीन रिपोर्ट क्रेडिट मिलते हैं — बंद रिपोर्ट खोलते ही अपने-आप लग जाते हैं, बचे हुए आगे जुड़ते हैं (9 तक), ताकि आप जमा करके कई रिपोर्ट एक साथ उपहार में दे सकें।')}
            </p>
          </div>

          {/* Trial banner — never for a paid subscriber (defensive; the paid
              branch above already short-circuits this whole grid). */}
          {isInTrial && !isPaidSubscriber && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-8 text-center">
              <p className="text-amber-800 font-medium">
                {hi ? <>🎁 आपके मुफ़्त ट्रायल के <strong>{trialDaysRemaining} दिन</strong> बचे हैं। बिना रुकावट इस्तेमाल के लिए अभी प्रीमियम लें।</> : <>🎁 You have{' '}
                <strong>{trialDaysRemaining} days</strong> left in your free trial. Upgrade now to
                keep uninterrupted access.</>}
              </p>
            </div>
          )}

          {/* Error display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 text-sm text-red-800 flex items-center justify-between">
              <span>{error}</span>
              <button onClick={() => setError('')} className="underline text-red-600 text-xs ml-4">
                {T('Dismiss', 'हटाएँ')}
              </button>
            </div>
          )}

          {/* 3-card pricing grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">

            {/* Free card */}
            <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 flex flex-col">
              <div className="text-lg font-bold text-gray-700 mb-1">{T('Free', 'मुफ़्त')}</div>
              <div className="text-4xl font-black text-gray-900 mb-1">{currency === 'INR' ? '₹0' : '$0'}</div>
              <div className="text-gray-500 text-sm mb-5">{T('forever', 'हमेशा के लिए')}</div>
              <ul className="space-y-2.5 mb-6 flex-1">
                {[
                  T('Celebrity birthday twin (1/day)', 'आपके जन्मदिन वाले सितारे (रोज़ 1)'),
                  T('Zodiac sign & birthstone', 'राशि और जन्म रत्न'),
                  T('Life path number', 'मूलांक (लाइफ़ पाथ नंबर)'),
                  T('Planetary age calculator', 'दूसरे ग्रहों पर आपकी उम्र'),
                  T("Today's birthdays page", 'आज के जन्मदिन'),
                ].map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                    <Check size={14} className="text-gray-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate(hi ? '/hi/kundali/' : '/')}
                className="w-full py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                {T('Continue Free', 'मुफ़्त में जारी रखें')}
              </button>
            </div>

            {/* Monthly Premium card */}
            <div className="bg-white rounded-2xl border-2 border-brand-purple/30 p-6 flex flex-col">
              <div className="text-lg font-bold text-brand-purple mb-1">{T('Premium Monthly', 'प्रीमियम — हर महीने')}</div>
              {detecting ? (
                <div className="text-4xl font-black text-gray-300 mb-1">...</div>
              ) : (
                <>
                  <div className="text-4xl font-black text-gray-900 mb-1">
                    {monthlyPrice?.amount}
                  </div>
                  <div className="text-gray-500 text-sm mb-5">{hi ? 'हर महीने' : monthlyPrice?.period}</div>
                </>
              )}
              <ul className="space-y-2 mb-6 flex-1">
                {premiumFeatures.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                    <Check size={14} className="text-brand-purple flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => handleSubscribe('monthly')}
                disabled={loadingBilling !== null || detecting || !user}
                className="w-full py-3 bg-brand-navy text-white rounded-xl font-bold hover:bg-brand-navy transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingBilling === 'monthly' ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {T('Opening checkout...', 'पेमेंट खुल रहा है...')}
                  </span>
                ) : !user ? (
                  T('Sign in to Subscribe', 'सदस्यता के लिए साइन इन करें')
                ) : detecting ? (
                  T('Loading...', 'लोड हो रहा है...')
                ) : (
                  T('Subscribe Monthly', 'हर महीने की सदस्यता लें')
                )}
              </button>
              <p className="text-gray-500 text-xs text-center mt-2">{T('Cancel anytime', 'जब चाहें बंद करें')}</p>
            </div>

            {/* Annual Premium card */}
            <div className="bg-brand-navy rounded-2xl border-2 border-brand-purple/30 p-6 text-white flex flex-col relative">
              <div className="absolute top-4 right-4 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                <Star size={10} />
                {T('BEST VALUE', 'सबसे किफ़ायती')}
              </div>

              <div className="text-lg font-bold text-brand-purple-light mb-1">{T('Premium Annual', 'प्रीमियम — सालाना')}</div>
              {detecting ? (
                <div className="text-4xl font-black text-white/50 mb-1">...</div>
              ) : (
                <>
                  <div className="text-4xl font-black mb-1">{annualPrice?.amount}</div>
                  <div className="text-brand-purple-light text-sm mb-1">{hi ? 'हर साल' : annualPrice?.period}</div>
                  {annualPrice?.saving && (
                    <div className="text-green-300 text-sm font-semibold mb-4">
                      {annualPrice.saving}
                    </div>
                  )}
                </>
              )}

              <ul className="space-y-2 mb-6 flex-1 mt-2">
                {premiumFeatures.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm text-brand-purple-light">
                    <Check size={14} className="text-green-300 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe('annual')}
                disabled={loadingBilling !== null || detecting || !user}
                className="w-full py-3 bg-white text-brand-purple rounded-xl font-bold hover:bg-brand-purple/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingBilling === 'annual' ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-brand-purple/30 border-t-transparent rounded-full animate-spin" />
                    {T('Opening checkout...', 'पेमेंट खुल रहा है...')}
                  </span>
                ) : !user ? (
                  T('Sign in to Subscribe', 'सदस्यता के लिए साइन इन करें')
                ) : detecting ? (
                  T('Loading...', 'लोड हो रहा है...')
                ) : (
                  T('Subscribe Annual', 'सालाना सदस्यता लें')
                )}
              </button>

              {!user && (
                <button
                  onClick={() => navigate('/auth?redirect=/upgrade')}
                  className="w-full mt-2 py-2 text-brand-purple-light text-sm underline"
                >
                  {T('Sign in first →', 'पहले साइन इन करें →')}
                </button>
              )}

              <p className="text-brand-purple-light text-xs text-center mt-3">
                {T('7-day money-back guarantee · Cancel anytime', '7 दिन में पैसे वापस · जब चाहें बंद करें')}
              </p>
            </div>
          </div>

          {/* Features detail */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-center text-gray-900 mb-6">
              {T('Everything in Premium', 'प्रीमियम में क्या-क्या है')}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  icon: '🔬',
                  title: T('What-If Simulator', '"अगर ऐसा करूँ तो" सिम्युलेटर'),
                  desc: T('Adjust 25+ lifestyle factors and watch your longevity forecast update in real time. See exactly which habits add the most years.', '25 से ज़्यादा आदतें बदलकर देखें कि आपकी उम्र का अनुमान कैसे बदलता है। पता चलेगा कौन-सी आदत सबसे ज़्यादा साल जोड़ती है।'),
                },
                {
                  icon: '🤖',
                  title: T('AI Longevity Coach', 'AI लंबी उम्र कोच'),
                  desc: T('Chat with an AI that knows your exact health profile and biomarkers. Personalized, science-backed advice.', 'ऐसे AI से बात करें जो आपकी सेहत की पूरी जानकारी जानता है। आपके लिए बनी, शोध पर टिकी सलाह।'),
                },
                {
                  icon: '🧬',
                  title: T('Biological Blueprint', 'बायोलॉजिकल ब्लूप्रिंट'),
                  desc: T('Your complete 3-pillar longevity analysis with genetics, health habits, and community factors. Downloadable PDF.', 'आनुवंशिकी, सेहत की आदतों और आस-पास के माहौल — तीनों पर आपकी पूरी रिपोर्ट। PDF डाउनलोड करें।'),
                },
                {
                  icon: '👨‍👩‍👧',
                  title: T('Family Dashboard', 'परिवार डैशबोर्ड'),
                  desc: T('Add up to 10 family members and compare longevity forecasts. Start the health conversation your family needs.', 'परिवार के 10 सदस्य तक जोड़ें और सबके अनुमान साथ देखें। सेहत पर वह बातचीत शुरू करें जो परिवार को चाहिए।'),
                },
                {
                  icon: '🌍',
                  title: T('Country Comparison', 'देशों की तुलना'),
                  desc: T('See how your forecast changes across 57 countries using UN WPP 2024 data. Your Japanese counterpart might outlive you by 8 years.', 'संयुक्त राष्ट्र के 2024 के आँकड़ों से देखें कि 57 देशों में आपका अनुमान कैसे बदलता है।'),
                },
                {
                  icon: '📄',
                  title: T('Birthday Reports', 'जन्मदिन रिपोर्ट'),
                  desc: T('Generate complete multi-page birthday personality PDFs. Three credits per month, auto-applied, roll over up to 9.', 'कई पन्नों की पूरी जन्मदिन रिपोर्ट PDF में बनाएँ। हर महीने तीन क्रेडिट, अपने-आप लगते हैं, 9 तक जुड़ते हैं।'),
                },
              ].map(feature => (
                <div
                  key={feature.title}
                  className="bg-white rounded-xl border border-gray-200 p-5"
                >
                  <div className="text-3xl mb-3">{feature.icon}</div>
                  <div className="font-semibold text-gray-900 mb-1">{feature.title}</div>
                  <div className="text-sm text-gray-600">{feature.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Social proof stats */}
          <div className="grid grid-cols-3 gap-4 mb-8 text-center">
            {[
              { num: '25,952', label: T('celebrities in database', 'सेलिब्रिटी हमारे डेटाबेस में') },
              { num: '57', label: T('countries with UN data', 'देशों के संयुक्त राष्ट्र आँकड़े') },
              { num: '169', label: T('automated accuracy tests', 'अपने-आप चलने वाली सटीकता जाँचें') },
            ].map(stat => (
              <div key={stat.label} className="bg-white rounded-xl border p-4">
                <div className="text-2xl font-black text-brand-purple">{stat.num}</div>
                <div className="text-xs text-gray-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Testimonials — English page only; these quotes are not translated. */}
          {!hi && <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {[
              {
                quote:
                  'The What-If Simulator showed me that quitting smoking would add 8.3 years to my forecast. That made it feel real.',
                user: 'Premium user, India',
              },
              {
                quote:
                  "I discovered I'm biologically 6 years younger than my chronological age. BornClock made me care about maintaining that.",
                user: 'Premium user, USA',
              },
              {
                quote:
                  "The family dashboard showed my parents' forecasts alongside mine. Best health conversation we've ever had.",
                user: 'Premium user, UK',
              },
            ].map(t => (
              <div key={t.user} className="bg-white rounded-xl border p-5">
                <p className="text-sm text-gray-700 italic mb-3">"{t.quote}"</p>
                <p className="text-xs text-gray-500">— {t.user}</p>
              </div>
            ))}
          </div>}

          {/* Guarantee */}
          <div className="bg-green-50 border border-green-200 rounded-xl p-5 mb-8 flex items-start gap-3">
            <Shield className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <div className="font-semibold text-green-900 mb-1">
                {T('7-Day Money-Back Guarantee', '7 दिन में पैसे वापस की गारंटी')}
              </div>
              <div className="text-sm text-green-800">
                {hi ? <>प्रीमियम बिना जोखिम आज़माएँ। पहले पेमेंट के 7 दिन के भीतर पसंद न आए तो{' '}
                <a href="mailto:hello@bornclock.com" className="underline">hello@bornclock.com</a>{' '}
                पर ईमेल करें — पूरा पैसा वापस, कोई सवाल नहीं।</> : <>Try premium risk-free. If you're not satisfied within 7 days of your first payment,
                email{' '}
                <a href="mailto:hello@bornclock.com" className="underline">
                  hello@bornclock.com
                </a>{' '}
                for a full refund. No questions asked.</>}
              </div>
            </div>
          </div>

          {/* Promo code */}
          {user && (
            <div className="bg-gray-50 border rounded-xl p-5">
              <p className="font-medium text-gray-700 mb-3">{T('Have a promo code?', 'प्रोमो कोड है?')}</p>
              <PromoCodeInput userId={user.id} onSuccess={() => navigate('/')} />
            </div>
          )}
        </div>
      )}
    </MoneyLayout>
  );
}
