import { useEffect, useState } from 'react';
import { ReportCompare } from '@/components/vedic/ReportCompare';
import { cameFromKundli } from '@/lib/chartCarry';
import { Link } from '@/components/seo/CanonicalLink';
import { SEO } from '@/components/SEO';
import { MoneyLayout } from '@/components/central';
import { Button } from '@/components/ui/button';
import { Check, X, Gift, Shield, ArrowRight, Repeat } from 'lucide-react';
import { detectCountry, formatPrice, type CountryInfo } from '@/services/CountryDetectionService';
import { REPORT_SECTION_COUNT } from '@/lib/reportFacts';
import { krPriceLabel, krIsLaunch, KR_LAUNCH_ENDS_LABEL, paidPriceLabel, CHAT_PACK_QUESTIONS, CHAT_PACK_MINI_QUESTIONS, reportYear } from '@/lib/kundliReportPrice';
import { bundleSaving } from '@/components/vedic/KundaliReportOffer';
import { reportPrice as reportPriceFor, resolveCurrency, subscriptionPrice, annualSaving, formatMoney } from '@/lib/pricing';
import { FreeWeekPanel } from '@/components/FreeWeekPanel';
import { usePageLang } from '@/lib/lang/pref';
import { PricingBodyHi, PRICING_HI } from './PricingHi';

// Indexable pricing/comparison page (distinct from the login-gated /upgrade
// conversion page). Every benefit below is drawn from the REAL feature set:
// free/premium lists mirror src/pages/Upgrade.tsx; report price ₹199 / $6.99 for
// everyone (api/create-order.ts) — subscribers unlock free via credits, not a
// cash member rate; credits 3/month, carry-forward, cap 9 from api/get-credits.ts.

const FREE_FEATURES = [
  'Celebrity birthday twin (1/day)',
  'Zodiac sign & birthstone',
  'Life path number',
  'Planetary age calculator',
  "Today's birthdays page",
];

// [label, freeIncluded]
const COMPARISON: Array<[string, boolean]> = [
  ['Celebrity birthday twins', true],
  ['Zodiac, birthstone & life path', true],
  ['Planetary age calculator', true],
  ['Full 8-step longevity calculator', false],
  ['What-If Simulator (25+ factors)', false],
  ['AI Longevity Coach chat', false],
  ['Biological Blueprint report', false],
  ['Cultural Horizon', false],
  ['Family dashboard (up to 10 members)', false],
  ['Country comparison (57 countries)', false],
  ['Longevity leaderboard', false],
  ['Downloadable PDF reports', false],
  ['Report credits (3/month · rollover · cap 9)', false],
];

export default function Pricing() {
  const [country, setCountry] = useState<CountryInfo | null>(null);
  useEffect(() => { detectCountry().then(setCountry).catch(() => {}); }, []);

  // Dec 2026: a reader who chose Hindi sees this page in Hindi (same address, same prices).
  const hi = usePageLang(['hi']) === 'hi';
  // Dec 2026: a visitor arriving from a Kundli page sees the one-time reports first.
  const [fromKundli, setFromKundli] = useState(false);
  useEffect(() => { setFromKundli(cameFromKundli(window.location.search, document.referrer || '', window.location.hostname)); }, []);
  const isIndia = country?.isIndia ?? true;
  const currency = resolveCurrency(country?.currency);
  const monthly = country ? formatPrice(country, 'monthly') : { amount: '₹299', period: '/month' };
  const reportPrice = reportPriceFor(currency);

  return (
    <MoneyLayout
      theme="neutral"
      testId="pricing-page"
      seo={
        <SEO
          title="Pricing — Free Forever, Premium When You Want More | BornClock"
          description="BornClock pricing: a free birthday & age toolkit forever, optional Premium for the full longevity suite, and a one-time Birthday Blueprint (priced in your local currency). Premium members get 3 birthday report credits a month with carry-forward."
          keywords="bornclock pricing, birthday report price, longevity calculator subscription, premium plan"
          canonicalUrl="/pricing"
        />
      }
      breadcrumb={{ current: hi ? PRICING_HI.breadcrumb : 'Pricing' }}
      h1={hi ? PRICING_HI.h1 : 'Simple pricing. Free forever, premium when you want more.'}
      lead={hi ? <>{PRICING_HI.lead}</> : <>The birthday and age tools are free for everyone. Upgrade for the full science-backed longevity suite, or buy a one-time Birthday Blueprint to gift.</>}
    >
      {hi ? <PricingBodyHi currency={currency} monthly={monthly} reportPrice={reportPrice} /> : (
      <div className="max-w-5xl mx-auto px-4 pb-16" style={{ display: 'flex', flexDirection: 'column' }} data-from-kundli={fromKundli ? '1' : undefined}>
        {/* Three offers */}
        <div className="grid md:grid-cols-3 gap-6 mb-14">
          {/* Free */}
          <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 flex flex-col">
            <div className="text-lg font-bold text-gray-700 mb-1">Free</div>
            <div className="text-4xl font-black text-gray-900 mb-1">{currency === 'INR' ? '₹0' : '$0'}</div>
            <div className="text-gray-600 text-sm mb-5">forever</div>
            <ul className="space-y-2.5 mb-6 flex-1">
              {FREE_FEATURES.map(f => (
                <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                  <Check size={14} className="text-gray-600 flex-shrink-0" /> {f}
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" className="w-full"><Link to="/">Start free</Link></Button>
          </div>

          {/* Premium */}
          <div className="bg-white rounded-2xl border-2 border-brand-purple/30 p-6 flex flex-col relative shadow-md">
            <div className="text-lg font-bold text-brand-purple-dark mb-1">Premium</div>
            <div className="text-4xl font-black text-gray-900 mb-1">{monthly.amount}</div>
            <div className="text-gray-600 text-sm">{monthly.period} · cancel anytime</div>
            {/* Both cadences from pricing.ts; saving computed from the constants. */}
            <div className="text-sm font-medium text-brand-purple-dark mb-5">
              or {subscriptionPrice('annual', currency)}/yr (save {formatMoney(annualSaving(currency), currency)})
            </div>
            <ul className="space-y-2 mb-6 flex-1">
              {['Everything in Free', 'Full longevity suite & AI coach', 'Family dashboard & country comparison',
                'Downloadable PDF reports'].map(f => (
                <li key={f} className="flex items-center gap-2 text-sm text-gray-700">
                  <Check size={14} className="text-brand-purple-dark flex-shrink-0" /> {f}
                </li>
              ))}
              <li className="flex items-start gap-2 text-sm font-semibold text-brand-purple-dark">
                <Repeat size={14} className="text-brand-purple-dark flex-shrink-0 mt-0.5" />
                3 report credits per month — use on the Kundli, Year-Ahead, Matching or Birthday report; roll over, stack up to 9
              </li>
            </ul>
            <Button asChild className="w-full"><Link to="/upgrade/">Go Premium <ArrowRight className="w-4 h-4 ml-1" /></Link></Button>
          </div>

          {/* Birthday Report */}
          <div className="bg-white rounded-2xl border-2 border-amber-200 p-6 flex flex-col">
            <div className="flex items-center gap-1.5 text-lg font-bold text-amber-700 mb-1"><Gift size={16} /> Birthday Blueprint</div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-4xl font-black text-gray-900">{reportPrice}</span>
              <span className="text-xs font-semibold uppercase tracking-wide text-amber-700">Launch price</span>
            </div>
            <div className="text-gray-600 text-sm mb-5">one-time · or free with Premium credits</div>
            <ul className="space-y-2.5 mb-6 flex-1">
              {['Print-ready personalised PDF', `${REPORT_SECTION_COUNT} sections, one birth date`,
                'Celebrity twins, zodiac, numerology, tarot', 'Print it or gift it'].map(f => (
                <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                  <Check size={14} className="text-amber-700 flex-shrink-0" /> {f}
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" className="w-full border-amber-300"><Link to="/birthday-report/">Create a report</Link></Button>
          </div>
        </div>

        {/* Dec 2026: the Complete Kundli Report (one-time, per chart). */}
        <div data-testid="pricing-kundli-report" className="bg-white rounded-2xl border-2 border-border p-6 mb-12" style={{ maxWidth: 760, width: '100%', margin: '0 auto 48px', order: fromKundli ? -1 : 0 }}>
          <div className="text-sm font-semibold text-gray-900 mb-2" data-testid="pricing-compare-head">Free Kundli, Year-Ahead and Complete Kundli: the difference</div>
          <div className="mb-5"><ReportCompare lang="en" currency={currency} /></div>
          <div className="text-lg font-bold text-gray-900 mb-1">Complete Kundli Report</div>
          <div className="flex items-baseline gap-2 mb-1 flex-wrap">
            <span className="text-3xl font-black text-gray-900">{krPriceLabel(currency)}</span>
            <span className="text-xs text-gray-600">one-time, per chart{krIsLaunch() ? ` · launch price until ${KR_LAUNCH_ENDS_LABEL.en}, then ${currency === 'INR' ? '₹299' : '$9.99'}` : ''} · or 1 Premium credit</span>
          </div>
          <p className="text-sm text-gray-600 mb-3">Every life area from your chart in plain language, your next 10 years year by year and the coming year in brief, with dates. Your Kundli, its written reading, doshas and every remedy stay free — this is optional depth. <Link to="/kundli-report/" className="underline">See a full sample →</Link></p>
          <div data-testid="pricing-match-report" className="text-lg font-bold text-gray-900 mb-1 mt-4">Kundli Matching Report — {paidPriceLabel('match_report', currency)}</div>
          <p className="text-sm text-gray-600 mb-3">One-time, per couple. Both 7th houses and Navamsas, how the two charts meet, and a shared year-by-year timeline. The 36-guna match, Manglik check and remedies stay free. <Link to="/kundli-match-report/" className="underline">See a full sample →</Link></p>
          <div data-testid="pricing-year-report" className="text-lg font-bold text-gray-900 mb-1 mt-4">{reportYear()} Year-Ahead Report — {paidPriceLabel('year_report', currency)}</div>
          <p className="text-sm text-gray-600 mb-3">One-time, per person. Every month of {reportYear()} graded from your own chart, the best months for career, money and relationships, months to be careful, and your birthday-year chart. <Link to="/year-ahead-report/" className="underline">See a full sample →</Link></p>
          <div data-testid="pricing-bundle" className="text-lg font-bold text-gray-900 mb-1 mt-4">Bundle: all three — {paidPriceLabel('bundle', currency)} <span className="text-sm font-semibold text-emerald-700">save {bundleSaving(currency)}</span></div>
          <p className="text-sm text-gray-600 mb-3">Complete Kundli Report and Year-Ahead Report for one person, plus one Kundli Matching Report to use any time. Start it from your free Kundli. <Link to="/gift-kundli-report/" className="underline">Or gift a report →</Link></p>
          <div data-testid="pricing-chat-pack" className="text-lg font-bold text-gray-900 mb-1 mt-4">AI astrologer: {CHAT_PACK_QUESTIONS} more questions — {paidPriceLabel('chat_pack', currency)} <span data-testid="pricing-chat-pack-mini" className="text-sm font-semibold text-gray-700">or {CHAT_PACK_MINI_QUESTIONS} for {paidPriceLabel('chat_pack_mini', currency)}</span></div>
          <p className="text-sm text-gray-600">One-time and they never expire. 3 questions a day stay free; Premium includes 15 a day.</p>
        </div>

        {/* Full comparison table */}
        <h2 className="text-2xl font-bold text-center text-gray-900 mb-6">Free vs Premium — full comparison</h2>
        <div className="bg-white rounded-2xl border overflow-hidden mb-12">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left font-semibold text-gray-700 px-4 py-3">Feature</th>
                <th className="text-center font-semibold text-gray-700 px-4 py-3 w-24">Free</th>
                <th className="text-center font-semibold text-brand-purple-dark px-4 py-3 w-28">Premium</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map(([label, free], i) => (
                <tr key={label} className={i % 2 ? 'bg-gray-50/50' : ''}>
                  <td className="px-4 py-3 text-gray-700">{label}</td>
                  <td className="px-4 py-3 text-center">
                    {free ? <Check size={16} className="text-green-600 inline" /> : <X size={16} className="text-gray-300 inline" />}
                  </td>
                  <td className="px-4 py-3 text-center"><Check size={16} className="text-brand-purple-dark inline" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Credits explainer */}
        <div className="bg-brand-purple/10 border border-brand-purple/30 rounded-2xl p-6 mb-8 flex items-start gap-3">
          <Repeat className="text-brand-purple-dark flex-shrink-0 mt-0.5" size={20} />
          <div>
            <div className="font-semibold text-brand-purple-dark mb-1">How report credits work</div>
            <div className="text-sm text-brand-purple-dark">
              Premium members earn <strong>three report credits each month</strong>. Unused credits
              <strong> carry forward</strong> and stack up to a maximum of 9 — so you can save them up and
              gift several reports at once. Each credit unlocks one full report — Complete Kundli, Year-Ahead, Matching or Birthday Blueprint (not chat packs or the bundle) — and for members
              a credit is <strong>applied automatically</strong> when you open a locked report.
            </div>
          </div>
        </div>

        {/* Dec 2026: the free first week, stated once, linked from sign-up and the trial banner. */}
        <div className="mb-8"><FreeWeekPanel /></div>

        {/* Trust */}
        <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-8 flex items-start gap-3">
          <Shield className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <div className="font-semibold text-green-900 mb-1">7-day money-back guarantee — full refund, no questions.</div>
            <div className="text-sm text-green-800">
              Reports and subscriptions are risk-free for 7 days. Email{' '}
              <a href="mailto:hello@bornclock.com" className="underline">hello@bornclock.com</a> within 7 days of purchase for a full refund.
            </div>
          </div>
        </div>

        {/* Refund FAQ */}
        <div className="bg-white border rounded-2xl p-5 mb-8">
          <div className="font-semibold text-gray-900 mb-1">What if I don't like it?</div>
          <div className="text-sm text-gray-600">
            Email <a href="mailto:hello@bornclock.com" className="text-brand-purple-dark underline">hello@bornclock.com</a> within
            7 days of purchase for a full refund.
          </div>
        </div>

        <div className="text-center">
          <Button asChild size="lg"><Link to="/upgrade/">Compare plans &amp; subscribe <ArrowRight className="w-4 h-4 ml-1" /></Link></Button>
        </div>
      </div>
      )}
    </MoneyLayout>
  );
}
