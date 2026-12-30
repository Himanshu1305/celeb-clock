import { usePageLang } from '@/lib/lang/pref';
import { Link } from '@/components/seo/CanonicalLink';
import { ToolExplainer } from '@/components/ToolExplainer';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { KundaliTabs } from '@/components/KundaliTabs';
import { AstrologerChat } from '@/components/AstrologerChat';
import { useSavedProfile } from '@/hooks/useSavedProfile';
import { useAuth } from '@/hooks/useAuth';

export default function AstrologerPage() {
  const { profile, loaded, isFull } = useSavedProfile();
  // Part N: unlimited testing for a verified admin. `isAdmin` (from the logged-in
  // email) drives the UI; `session.access_token` is what the SERVER verifies to
  // actually grant it — the two must agree, and the server is authoritative.
  const { isAdmin, session } = useAuth();
  // Dec 2026: a reader who chose Hindi sees this page in Hindi (same address).
  const hi = usePageLang(['hi']) === 'hi';

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="astrologer-page"
      seo={(
        <SEO
          title="Ask Your Personal Astrologer — AI Vedic Chat | BornClock"
          description="Chat privately with a personal AI astrologer grounded in your own Vedic birth chart. Ask about career, relationships and life — thoughtful, judgment-free, never a verdict."
          canonicalUrl="/astrologer"
          ogType="website"
          ogImage="https://bornclock.com/og/vedic.png"
        />
      )}
      breadcrumb={{ trail: [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }], current: hi ? 'ज्योतिषी से पूछें' : 'Ask Your Astrologer', edition: hi ? 'AI वैदिक बातचीत' : 'AI Vedic chat' }}
      footer={{
        tagline: 'A private conversation grounded in your own Vedic birth chart.',
        nav: [
          { label: 'Vedic Astrology', to: '/vedic-astrology/' },
          { label: 'Kundali', to: '/kundali/' },
          { label: 'Sade Sati', to: '/sade-sati/' },
          { label: 'Gemstones', to: '/gemstones/' },
          { label: 'Privacy', to: '/privacy/' },
        ],
        note: '© 2026 BornClock · Vedic astrology, computed with care.',
      }}
    >
      <section className="section">
        <div className="max-w-3xl mx-auto">
          <div className="section-head">
            <div><span className="eyebrow">{hi ? 'ज्योतिषी से पूछें' : 'Ask your astrologer'}</span><h1>{hi ? 'अपने ज्योतिषी से पूछें।' : 'Ask Your Personal Astrologer.'}</h1></div>
            <p>
              {hi ? 'आपकी अपनी जन्म कुंडली पर टिकी एक निजी बातचीत — बिना किसी राय या फ़ैसले के। पारंपरिक मार्गदर्शन, नरमी से — कई नज़रियों में से एक, अंतिम फ़ैसला नहीं।'
                  : 'A private, judgment-free conversation grounded in your own birth chart. Traditional guidance, offered gently — one perspective among many, never a verdict.'}
            </p>
          </div>

          <KundaliTabs active="astrologer" lang={hi ? 'hi' : 'en'} />

          {loaded && isFull ? (
            <AstrologerChat profile={profile} isAdmin={isAdmin} accessToken={session?.access_token ?? null} />
          ) : loaded ? (
            <div data-testid="astrologer-no-profile" className="rounded-xl border border-brand-purple/30 bg-brand-purple/10 p-6 text-center">
              <p className="text-brand-purple font-semibold mb-2">{hi ? (profile ? 'बस अपना जन्म समय और स्थान जोड़ें' : 'पहले अपना जन्म विवरण जोड़ें') : (profile ? 'Just add your birth time and place' : 'First, add your birth details')}</p>
              <p className="text-sm text-brand-purple mb-4">
                {hi
                  ? (profile
                    ? `आपकी जन्मतिथि (${profile.dob}) हमारे पास है। ज्योतिषी आपकी पूरी कुंडली से जवाब देता है, इसलिए जन्म समय और स्थान भी चाहिए — इन्हें एक बार कुंडली पेज पर जोड़ें और यहाँ लौट आएँ।`
                    : 'ज्योतिषी आपकी असली कुंडली से जवाब देता है, इसलिए जन्म की तारीख़, समय और स्थान चाहिए। इन्हें एक बार कुंडली पेज पर जोड़ें (सेव करना है या नहीं, आप तय करते हैं) और यहाँ लौट आएँ।')
                  : profile
                  ? `We have your birth date (${profile.dob}) saved. Your astrologer answers from your full chart, so it also needs your birth time and place — add them once on the Kundali page and come back here.`
                  : 'Your astrologer answers from your real chart, so it needs your date, time and place of birth. Add them once on the Kundali page (you choose whether to save them) and come back here.'}
              </p>
              <Link to={hi ? '/hi/kundali/' : '/kundali/'} data-testid="astrologer-add-details"
                    className="inline-flex items-center gap-2 bg-brand-navy text-white rounded-lg px-6 py-3 font-semibold hover:bg-brand-navy">
                {hi ? (profile ? 'मेरा जन्म विवरण पूरा करें →' : 'मेरा जन्म विवरण जोड़ें →') : (profile ? 'Complete my birth details →' : 'Add my birth details →')}
              </Link>
            </div>
          ) : null}

          <ToolExplainer testId="astrologer-explainer" sections={hi ? [
            { title: 'आप क्या पूछ सकते हैं', points: [
              '"नौकरी बदलने का अच्छा समय कब है?" — जवाब आपकी चल रही दशा और दसवें भाव से जुड़े ग्रहों से।',
              '"क्या 2027 शादी के लिए अच्छा है?" — आपके सातवें भाव, शुक्र, गुरु और दशा से।',
              '"मेरी कुंडली में मांगलिक दोष क्यों है, और क्या वह कटता है?" — आपके अपने मंगल की स्थिति से समझाया हुआ।',
              '"मेरे लिए कौन-से उपाय ठीक हैं?" — पहले मुफ़्त उपाय (मंत्र, दान, ग्रह का दिन); रत्न सिर्फ़ सावधानी के साथ।',
              'सवाल हिंदी या अंग्रेज़ी में पूछें।',
            ] },
            { title: 'जवाब कैसे बनते हैं', text: 'हर जवाब आपकी अपनी गणना की हुई कुंडली से बनता है — लग्न, ग्रह, भाव, दशा और गोचर — आपकी सूर्य राशि से नहीं। जब कुंडली में कठिन समय दिखे तो वह साफ़ बताएगा; और वह कभी मृत्यु की भविष्यवाणी नहीं करता, बीमारियों के नाम नहीं लेता, और कुछ ख़रीदने को नहीं कहता।' },
            { title: 'मुफ़्त सवाल और पैक', text: 'हर दिन 3 सवाल मुफ़्त हैं। ज़्यादा चाहिए तो 30 सवालों का पैक ₹99 में, एक बार का पेमेंट — कोई सदस्यता नहीं। जन्म विवरण एक बार चाहिए; उसे सेव करना है या नहीं, आप तय करते हैं।' },
          ] : [
            { title: 'What you can ask', points: [
              '"When is a good time to change jobs?" — answered from your running Dasha and the planets linked to your 10th house.',
              '"Is 2027 good for marriage?" — read from your 7th house, Venus, Jupiter and your Dasha periods.',
              '"Why does my chart show Manglik dosha, and is it cancelled?" — explained from your own Mars placement.',
              '"Which remedies suit me?" — free remedies first (mantra, daan, the planet\'s day), gemstones only with caution.',
              'Questions in Hindi or English.',
            ] },
            { title: 'How it answers', text: 'Every answer is built from your own computed chart — Lagna, planets, houses, Dasha and transits — not from your sun sign. It will say plainly when your chart shows a testing period, and it never predicts death, names diseases, or tells you to buy anything.' },
            { title: 'Free questions and packs', text: 'You get 3 free questions every day. If you want more, a pack of 30 questions costs ₹99, paid once — no subscription. Your birth details are needed once; you choose whether to save them.' },
          ]} />
          <p className="mt-6 text-xs text-muted-foreground">
            {hi ? 'यह पारंपरिक ज्योतिष है — सोचने-समझने और मनोरंजन के लिए; यह चिकित्सा, क़ानूनी या पैसों की सलाह नहीं है। अगर आप किसी मुश्किल दौर से गुज़र रहे हैं, तो कृपया किसी डॉक्टर या अपने इलाक़े की हेल्पलाइन से बात करें।'
                : "This is traditional astrology for reflection and entertainment — not medical, legal, or financial advice. If you're going through a hard time, please reach out to a doctor or a local support line."}
          </p>
        </div>
      </section>
    </PajPage>
  );
}
