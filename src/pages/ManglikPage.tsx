/**
 * Manglik (Mangal Dosha) standalone tool. Reads doshas.mangalDosha from the
 * shared /api/kundali endpoint (same Lahiri-ayanamsa engine as all Vedic tools).
 * Calm, non-fear tone — Manglik is an area for mindful matching, NOT a curse.
 */
import { ComparedWithLeaders } from '@/components/vedic/ComparedWithLeaders';
import { ManglikChecklist } from '@/components/vedic/ManglikChecklist';
import { useState } from 'react';
import { faqItemsFromSchema } from '@/lib/seo/faqFromSchema';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { BirthDetailsForm, type BirthDetails } from '@/components/BirthDetailsForm';
import { useSavedProfile } from '@/hooks/useSavedProfile';
import { TermTip } from '@/components/vedic/TermTip';
import { TrustStrip } from '@/components/paj/TrustStrip';
import { birthQuery } from '@/lib/timezone/clientBirth';
import { Remedies } from '@/components/vedic/Remedies';
import { GUIDE_META } from '@/lib/seo/guideMeta.js';
import { ManglikGuide } from '@/content/guides/ManglikGuide';

const META = GUIDE_META['/manglik'];

/** Shape of doshas.mangalDosha from /api/kundali — built by src/lib/vedic/manglik.ts. */
interface MangalDosha {
  hasDosha: boolean;
  severityLabel: 'None' | 'Low' | 'High' | string;
  fromLagna: boolean;
  fromMoon: boolean;
  marsHouseFromLagna?: number;
  marsHouseFromMoon?: number;
  cancellations?: string[];
  cancelled?: boolean;
  ruleChecks?: Array<{ rule: string; applies: boolean; detail: string }>;
  otherChecks?: Array<{ rule: string; applies: boolean; detail: string }>;
}

const ord = (n?: number) => (n ? `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}` : '—');

interface KundaliResult {
  doshas: {
    mangalDosha: MangalDosha;
  };
}

export default function ManglikPage() {
  const { profile, save } = useSavedProfile();
  const [result, setResult] = useState<KundaliResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saveChecked, setSaveChecked] = useState(false);

  const run = async (d: BirthDetails) => {
    setLoading(true); setFailed(false); setResult(null);
    if (saveChecked) save({ dob: d.dob, time: d.time, city: d.city });
    try {
      // fix-timezone-accuracy: shared birth params (zone from the birthplace, DST-correct).
      const p = new URLSearchParams(birthQuery(d.dob, d.time, d.city));
      const res = await fetch(`/api/kundali?${p.toString()}`);
      if (!res.ok) throw new Error('unavailable');
      const data = await res.json();
      if (!data?.doshas?.mangalDosha) throw new Error('unavailable');
      setResult(data as KundaliResult);
    } catch { setFailed(true); } finally { setLoading(false); }
  };

  const initial = profile ? { dob: profile.dob, time: profile.time, city: profile.city } : undefined;

  const dosha = result?.doshas?.mangalDosha;

  // Only the two checks of the stated convention (Lagna + Moon) — never Venus.
  const refPoints: string[] = [];
  if (dosha?.fromLagna) refPoints.push('the Lagna (Ascendant)');
  if (dosha?.fromMoon) refPoints.push('the Moon');
  const cancellations = dosha?.cancellations ?? [];


  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is Manglik (Mangal Dosha)?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Mangal Dosha (also called Manglik) is a classical Vedic astrology concept that arises when Mars (Mangal) occupies certain houses in the birth chart — BornClock follows the AstroSage convention: Mars in the 1st, 4th, 7th, 8th or 12th house counted from the Lagna (Ascendant) and, separately, from the Moon. The 2nd house is not counted. Positive from both is High; from one is Low. It is traditionally considered in marriage matching as an area for mindfulness, not a bar to marriage or a sign of misfortune.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can a Manglik marry a non-Manglik?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes. Many happy, long-lasting marriages involve one Manglik and one non-Manglik partner. Classical texts describe several cancellation conditions (parihara) — including both partners being Manglik, Mars in its own or exalted sign, or benefic aspects on Mars — that are widely considered to neutralise the dosha. The majority of traditional astrologers today treat Manglik as one factor among many in compatibility, not a decisive barrier.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does Manglik dosha reduce with age?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, this is a well-known classical position: Manglik dosha is widely considered to reduce significantly after the age of 28, and many astrologers regard it as largely neutralised after 28–30. This is one reason many families and astrologers place far less weight on it for later marriages.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is Manglik dosha bad or dangerous?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No. Manglik is not a curse, a verdict, or a predictor of harm. It is a classical pattern in the birth chart that is noted in the context of compatibility assessment. Countless people with Manglik charts have excellent marriages and fulfilling lives. Modern astrologers consistently advise that it is one consideration among many — approached calmly, not feared.',
        },
      },
    ],
  };

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="manglik-page"
      seo={(
        <SEO
          title={META.title}
          description={META.description}
          canonicalUrl="/manglik"
          ogType="website"
        />
      )}
      breadcrumb={{ trail: [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }], current: 'Manglik', edition: 'Mangal · Mars placement' }}
      footer={{
        tagline: 'Mangal Dosha from Mars\'s real house position — the same Lahiri-ayanamsa engine as the rest of BornClock.',
        nav: [
          { label: 'Vedic Astrology', to: '/vedic-astrology/' },
          { label: 'Kundali', to: '/kundali/' },
          { label: 'Kundali Match', to: '/kundali-match/' },
          { label: 'How It Works', to: '/how-it-works/' },
          { label: 'Privacy', to: '/privacy/' },
        ],
        note: '© 2026 BornClock · Vedic astrology, computed with care.',
      }}
    >

      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">Mangal · Mars placement</span><h1>{META.h1}</h1></div>
          <p>Find out whether your birth chart carries Mangal Dosha (Manglik), how strong it is, which reference points flag it, and — crucially — what the classical cancellations are. Calm, honest, non-fear-based.</p>
        </div>
        <TrustStrip claim="Accurate to a tiny fraction of a degree. Your Mars placement comes from your real birth chart, checked from the Lagna and from the Moon. In our tests it matched AstroSage for all 10 test charts." href="/why-bornclock/" linkLabel="See how we test" />
        <ComparedWithLeaders id="manglik" />
        <div className="form-band" style={{ marginTop: 16 }}>
          <div><h3>Your birth details</h3><p className="small muted">We check Mars's house from your Lagna and from your Moon.</p></div>
          <BirthDetailsForm
            initial={initial}
            submitLabel="Check Manglik Dosha"
            loadingLabel="Calculating…"
            loading={loading}
            onSubmit={run}
            showSaveOption
            saveChecked={saveChecked}
            onSaveCheckedChange={setSaveChecked}
            testIdPrefix="manglik"
          />
        </div>
        {failed && <p className="subtle" style={{ marginTop: 12 }}>The service is temporarily unavailable. Please try again shortly.</p>}

        {dosha && (
          <div data-testid="manglik-result" className="mt-6 space-y-4">
            {/* Verdict block */}
            {/* One net verdict (Dec 2026 audit): a cancelled dosha must not headline as plain "Manglik". */}
            <div className={`rounded-xl border p-5 text-center ${dosha.hasDosha && !dosha.cancelled ? 'border-amber-300 bg-amber-50' : 'border-emerald-200 bg-emerald-50'}`}>
              <div data-testid="manglik-verdict" className={`text-2xl font-black ${dosha.hasDosha && !dosha.cancelled ? 'text-amber-700' : 'text-emerald-700'}`}>
                {!dosha.hasDosha
                  ? 'Your chart does not show Mangal Dosha'
                  : dosha.cancelled
                    ? 'Manglik by the rule, but cancelled in your chart'
                    : 'Your chart shows Mangal Dosha (Manglik)'}
              </div>
              {dosha.hasDosha && (
                <div className="mt-2 space-y-1">
                  <div data-testid="manglik-level" className="font-semibold text-foreground">
                    <TermTip id="manglik">Level</TermTip>: {dosha.severityLabel} {dosha.severityLabel === 'High' ? '(from both the Lagna and the Moon)' : '(from one of the two checks)'}
                  </div>
                  {dosha.cancelled && (
                    <div data-testid="manglik-cancelled" className="text-sm text-emerald-800">
                      Classically <TermTip id="manglikParihara">cancelled</TermTip> in your chart: {cancellations.join('; ')}.
                    </div>
                  )}
                </div>
              )}
              {/* The two checks, shown separately (D1). */}
              <div data-testid="manglik-checks" className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-left">
                <div data-testid="manglik-check-lagna" className="rounded-lg border border-border bg-background p-2">
                  <div className="font-semibold text-foreground">From the <TermTip id="lagna">Lagna</TermTip></div>
                  <div className="text-muted-foreground">Mars in the {ord(dosha.marsHouseFromLagna)} <TermTip id="bhava">house</TermTip> — {dosha.fromLagna ? 'Manglik by this check' : 'not Manglik by this check'}</div>
                </div>
                <div data-testid="manglik-check-moon" className="rounded-lg border border-border bg-background p-2">
                  <div className="font-semibold text-foreground">From the <TermTip id="rashi">Moon</TermTip></div>
                  <div className="text-muted-foreground">Mars in the {ord(dosha.marsHouseFromMoon)} house — {dosha.fromMoon ? 'Manglik by this check' : 'not Manglik by this check'}</div>
                </div>
              </div>
              {dosha.ruleChecks && dosha.ruleChecks.length > 0 && <ManglikChecklist rows={dosha.ruleChecks} other={dosha.otherChecks} />}
            </div>

            {/* Calm narrative */}
            <div data-testid="manglik-narrative" className="rounded-xl border border-border p-5">
              {dosha.hasDosha ? (
                <>
                  <p className="font-bold text-foreground mb-2">Being Manglik is an area for mindful matching — not a curse, not a barrier.</p>
                  <p className="text-sm text-foreground leading-relaxed mb-2">
                    Mangal Dosha arises when <TermTip id="manglik">Mars (Mangal)</TermTip> falls in certain houses of the birth chart — in your case, it's present from {refPoints.length > 0 ? refPoints.join(' and ') : 'one or more reference points'}.
                    Mars is the planet of energy, drive, and assertion; when strongly placed in the chart's relationship-relevant houses, classical Vedic astrology notes it as something to consider in compatibility — nothing more.
                  </p>
                  <p className="text-sm text-foreground leading-relaxed mb-2">
                    What it is <em>not</em>: a sign of harm, a predictor of divorce, or a reason to avoid marriage. Countless Manglik individuals have long, fulfilling partnerships. The classical literature itself lists clear <strong>cancellation conditions (parihara)</strong> — and most modern astrologers treat Manglik as one factor among many, not a deciding verdict.
                  </p>
                  <p className="text-sm text-foreground leading-relaxed">
                    The dosha is also widely considered to reduce significantly after age 28, and many families place far less weight on it for later marriages.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-bold text-foreground mb-2">Your chart does not carry Mangal Dosha.</p>
                  <p className="text-sm text-foreground leading-relaxed">
                    Mars is not in the 1st, 4th, 7th, 8th or 12th house from your Lagna, nor from your Moon — the two checks BornClock uses. This is simply a neutral feature of your chart — no special action or consideration is needed on this front.
                  </p>
                </>
              )}
            </div>

            {/* Classical cancellations — always shown */}
            <div data-testid="manglik-cancellations" className="rounded-xl border border-border p-5">
              <div className="font-semibold text-foreground mb-2">Classical cancellations (<TermTip id="manglikParihara">Manglik parihara</TermTip>)</div>
              <p className="text-sm text-muted-foreground mb-3">
                Classical texts recognise several conditions that cancel or significantly reduce Mangal Dosha. These are part of the same tradition that defines the dosha — they're not workarounds, they're the tradition's own built-in balance:
              </p>
              {dosha.hasDosha && (
                <p data-testid="manglik-cancellation-verdict" className="text-sm text-foreground mb-2">
                  {cancellations.length
                    ? <>Applies to your chart: <strong>{cancellations.join('; ')}</strong>.</>
                    : 'None of the chart-based cancellations below applies to your chart.'}
                </p>
              )}
              <ul className="text-sm text-muted-foreground space-y-2 list-disc pl-5">
                <li><strong className="text-foreground">Both partners Manglik</strong> — the most widely cited cancellation; when both charts carry the dosha, the effects are considered to balance out.</li>
                <li><strong className="text-foreground">Mars in its own or exalted sign</strong> — Mars in Aries, Scorpio, or Capricorn is treated as strong and well-placed; the dosha is significantly reduced or cancelled.</li>
                <li><strong className="text-foreground">Benefic aspects on Mars</strong> — Jupiter or Venus aspecting Mars in the chart is a classical modifier that reduces the dosha's weight.</li>
                <li><strong className="text-foreground">Age 28+</strong> — the dosha is widely considered to reduce after 28 and many astrologers regard it as largely neutralised by the early 30s.</li>
                <li><strong className="text-foreground">Mars in the 1st house in certain signs</strong> — e.g. Mars in Aries or Scorpio in the Lagna is often treated as cancelled by several schools.</li>
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                A full assessment of cancellations requires reading the complete chart — see <a href="/kundali/" className="text-primary hover:underline">your full Kundali</a> or explore <a href="/kundali-match/" className="text-primary hover:underline">Kundali matching</a> for a comprehensive compatibility view.
              </p>
            </div>

            {/* Methodology */}
            <div data-testid="manglik-methodology" className="rounded-xl border border-brand-purple/30 bg-brand-purple/40 p-4">
              <div className="font-semibold text-foreground mb-1">How this was worked out</div>
              <p className="text-sm text-foreground">
                Mars's house is computed from your birth data using the <TermTip id="ayanamsa">Lahiri ayanamsa (the traditional Indian sidereal calculation)</TermTip> and checked by the AstroSage convention: Mars in the 1st, 4th, 7th, 8th or 12th house (whole-sign) from the Lagna, and separately from the Moon. The 2nd house is not counted and Venus is not used. Positive from both checks is shown as High, from one as Low. The same check is used in Kundali matching. Treat it as a classical indicator, not a fixed prediction.
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Learn more at <a href="/how-it-works/" className="text-primary hover:underline">How It Works</a> · <a href="/vedic-astrology/" className="text-primary hover:underline">Vedic Astrology</a>.
              </p>
            </div>

            {/* Batch 5: what it means + what you can do (shared Remedies block). */}
            {dosha.hasDosha && (
              <div data-testid="manglik-upay">
                <Remedies remedyKey="manglik" label={{ en: 'Manglik — what it means and what you can do', hi: 'मांगलिक — अर्थ और उपाय' }} />
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Computed from Mars's real house position using the same <TermTip id="ayanamsa">Lahiri-ayanamsa engine</TermTip> as the rest of BornClock.
              See also: <a href="/kundali/" className="text-primary hover:underline">Full Kundali</a> · <a href="/kundali-match/" className="text-primary hover:underline">Kundali Match</a> · <a href="/vedic-astrology/" className="text-primary hover:underline">Vedic Astrology</a> · <a href="/how-it-works/" className="text-primary hover:underline">How It Works</a>.
            </p>
          </div>
        )}
      </section>
      {/* B14: explanatory guide below the tool; its FAQ (the page's one FAQPage) keeps the Batch 10 Q&As first. */}
      <ManglikGuide baseFaq={faqItemsFromSchema(faqJsonLd)} />
    </PajPage>
  );
}
