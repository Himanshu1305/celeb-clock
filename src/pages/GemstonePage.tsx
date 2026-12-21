/**
 * Gemstone / remedy suggestions (Part I.11) — informational only, built cautiously.
 * No purchase or seller links. Heavy, honest disclaimers (traditional association,
 * not medical/guaranteed, consult a qualified astrologer, trial powerful stones).
 */
import { useState } from 'react';
import { ToolExplainer } from '@/components/ToolExplainer';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { BirthDetailsForm, type BirthDetails } from '@/components/BirthDetailsForm';
import { useSavedProfile } from '@/hooks/useSavedProfile';
import { Link } from '@/components/seo/CanonicalLink';
import { WEARING_RITUAL, sizingRuleForAge, MINOR_SIZING_NOTE } from '@/lib/vedic/gemstones';
import { TrustStrip } from '@/components/paj/TrustStrip';
import { TermTip } from '@/components/vedic/TermTip';

const ROLE_TERM: Record<string, string> = { 'Yogakaraka': 'yogakaraka', 'Ascendant lord': 'lagnaLord', 'weak functional benefic': 'benefic' };
import { birthQuery } from '@/lib/timezone/clientBirth';

interface Sugg { planet: string; gem: string; hindi: string; role: string; reason: string; trialCaution: boolean; dashaActive: boolean }
interface Avoid { planet: string; gem: string; reason: string }
interface Methodology { text: string }
interface Report {
  primary: Sugg | null; additional: Sugg[]; additionalNote: string | null;
  avoid: Avoid[]; methodology: Methodology; classificationNote: string; disclaimer: string;
}

function Card({ s, primary }: { s: Sugg; primary?: boolean }) {
  return (
    <div data-testid={primary ? 'gem-primary' : 'gem-additional'} className={`rounded-xl border p-4 ${primary ? 'border-brand-purple/30 bg-brand-purple/50' : 'border-border'}`}>
      <div className="font-semibold text-foreground">
        {s.gem} <span className="text-muted-foreground">({s.hindi})</span> — for {s.planet}
        <span className="ml-2 text-[10px] uppercase tracking-wide text-brand-purple">{ROLE_TERM[s.role] ? <TermTip id={ROLE_TERM[s.role]}>{s.role}</TermTip> : s.role}</span>
        {s.dashaActive && <span className="ml-2 text-[10px] uppercase tracking-wide text-emerald-600">period active now</span>}
      </div>
      <p className="text-sm text-muted-foreground mt-1">{s.reason}</p>
      {s.trialCaution && <p className="text-xs text-amber-700 mt-1">⚠️ A powerful stone — traditionally worn on a short <TermTip id="gemTrial">trial</TermTip> before regular wear.</p>}
    </div>
  );
}

export default function GemstonePage() {
  const { profile, save } = useSavedProfile();
  const [report, setReport] = useState<Report | null>(null);
  const [ageYears, setAgeYears] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saveChecked, setSaveChecked] = useState(false);

  const run = async (d: BirthDetails) => {
    setLoading(true); setFailed(false); setReport(null);
    if (saveChecked) save({ dob: d.dob, time: d.time, city: d.city });
    try {
      // fix-timezone-accuracy: shared birth params (zone from the birthplace, DST-correct).
      const p = new URLSearchParams(birthQuery(d.dob, d.time, d.city));
      const res = await fetch(`/api/gemstones?${p.toString()}`);
      if (!res.ok) throw new Error('unavailable');
      const data = await res.json();
      if (!data?.report) throw new Error('unavailable');
      setReport(data.report as Report);
      setAgeYears(typeof data.ageYears === 'number' ? data.ageYears : null);
    } catch { setFailed(true); } finally { setLoading(false); }
  };
  const initial = profile ? { dob: profile.dob, time: profile.time, city: profile.city } : undefined;

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="gemstone-page"
      seo={(
        <SEO title="Gemstone Suggestions (Vedic) — Ascendant-Lord Stone | BornClock"
          description="Informational Vedic gemstone suggestions based on your Ascendant lord and computed planetary strength — a traditional association, not a medical or guaranteed-effect claim. No sales."
          canonicalUrl="/gemstones" ogType="website" />
      )}
      breadcrumb={{ trail: [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }], current: 'Gemstones', edition: 'Ratna · Ascendant-lord stone' }}
      footer={{
        tagline: 'Informational Vedic gemstone guidance from your Ascendant lord — no sales, no guarantees.',
        nav: [
          { label: 'Vedic Astrology', to: '/vedic-astrology/' },
          { label: 'Rashi Ratna', to: '/rashi-ratna/' },
          { label: 'Kundali', to: '/kundali/' },
          { label: 'Sade Sati', to: '/sade-sati/' },
          { label: 'Privacy', to: '/privacy/' },
        ],
        note: '© 2026 BornClock · Vedic astrology, computed with care.',
      }}
    >
        <section className="section">
          <div className="section-head">
            <div><span className="eyebrow"><TermTip id="ratna">Ratna</TermTip></span><h1>Gemstone Suggestions.</h1></div>
            <p>A traditional, informational suggestion based on your Ascendant lord and computed planetary strength — classical association only, not a medical claim or guarantee.</p>
          </div>
          <TrustStrip claim="We show you the method — the ruler of your rising sign and your chart's computed planetary strengths — and why each stone is suggested." href="/how-it-works/#vedic" />
          <div className="form-band" style={{ marginTop: 16 }}>
            <div><h3>Your birth details</h3><p className="small muted">The stone is matched to your Ascendant lord.</p></div>
            <BirthDetailsForm initial={initial} submitLabel="Suggest my gemstone" loadingLabel="Analysing…" loading={loading} onSubmit={run} showSaveOption saveChecked={saveChecked} onSaveCheckedChange={setSaveChecked} testIdPrefix="gemstone" />
          </div>
        {failed && <p className="subtle" style={{ marginTop: 12 }}>The service is temporarily unavailable. Please try again shortly.</p>}

        {report && (
          <div data-testid="gemstone-result" className="mt-6 space-y-4">
            {/* Methodology note FIRST — the transparency that builds trust (Part J). */}
            <div data-testid="gemstone-methodology" className="rounded-xl border border-brand-purple/30 bg-brand-purple/40 p-4">
              <div className="font-semibold text-foreground mb-1">How we chose this (based on your <TermTip id="lagnaLord">Ascendant</TermTip>, not your Moon sign)</div>
              <p className="text-sm text-foreground">{report.methodology.text}</p>
            </div>

            {report.primary && <Card s={report.primary} primary />}
            {report.additional.map(s => <Card key={s.planet} s={s} />)}
            {report.additionalNote && <p data-testid="gem-additional-note" className="text-sm text-muted-foreground">{report.additionalNote}</p>}

            {/* Part AI — traditional wearing-ritual detail for the primary stone. */}
            {report.primary && WEARING_RITUAL[report.primary.planet] && (
              <div data-testid="gem-wearing" className="rounded-xl border border-border p-4">
                <div className="font-semibold text-foreground mb-2">How to wear it (traditional guidance)</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div><div className="text-[11px] uppercase tracking-wider text-muted-foreground">Metal</div><div className="font-medium text-foreground">{WEARING_RITUAL[report.primary.planet].metal}</div></div>
                  <div><div className="text-[11px] uppercase tracking-wider text-muted-foreground">Finger</div><div className="font-medium text-foreground">{WEARING_RITUAL[report.primary.planet].finger}</div></div>
                  <div><div className="text-[11px] uppercase tracking-wider text-muted-foreground">Day to first wear</div><div className="font-medium text-foreground">{WEARING_RITUAL[report.primary.planet].day}</div></div>
                </div>
                {/* D11: no body-weight stone sizes for under-18s. */}
                <p data-testid="gem-sizing" className="mt-3 text-xs text-muted-foreground"><span className="font-semibold text-foreground">Sizing: </span>{sizingRuleForAge(ageYears) ?? MINOR_SIZING_NOTE}</p>
                <p className="mt-1 text-xs text-amber-700">These are traditional customs, offered for interest — not requirements, and not medical advice.</p>
              </div>
            )}

            {/* Part AI — honest cross-reference to the simpler Rashi Ratna tool. */}
            <p data-testid="gem-rashiratna-crossref" className="text-sm text-muted-foreground">
              Looking for the quick, Moon-sign version instead? The <Link to="/rashi-ratna/" className="text-primary hover:underline font-medium">Rashi Ratna</Link> <TermTip id="rashiRatna" iconOnly /> page gives one stone per zodiac sign from the ruling planet alone — a general starting point. This page is the more precise, full-chart recommendation, so if the two differ, this one is the more personalised.
            </p>

            {report.avoid.length > 0 && (
              <div data-testid="gemstone-avoid" className="rounded-lg border border-border p-4">
                <div className="font-semibold text-foreground mb-1">Traditionally avoid for your Ascendant</div>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {report.avoid.map(a => <li key={a.planet}>• <span className="font-medium">{a.gem}</span> ({a.planet}) — {a.reason}</li>)}
                </ul>
              </div>
            )}

            <details className="rounded-lg border border-border p-3 text-sm text-muted-foreground">
              <summary className="cursor-pointer font-medium text-foreground">Where traditions differ</summary>
              <p className="mt-2">{report.classificationNote}</p>
            </details>
            <div className="rounded-lg border-2 border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">{report.disclaimer}</div>
          </div>
        )}
        <ToolExplainer testId="gemstone-explainer" sections={[
          { title: 'How the stone is chosen', text: 'Most websites pick a gemstone from your Moon sign (rashi). Classical astrologers start from your Ascendant (Lagna) instead, because the Lagna decides which planets are friendly for you. We follow the Lagna method, in this order:', points: [
            'The ruler of your Ascendant (Lagna lord) — the safest stone for you, because it strengthens you yourself.',
            'Your Yogakaraka, if your Lagna has one — a single planet that rules both a "success" house and a "luck" house (Taurus, Libra, Cancer, Leo, Capricorn and Aquarius Lagnas have one).',
            'A friendly planet that is weak in your chart (from its computed strength) — a strong planet does not need help.',
            'A friendly planet whose Dasha (period) is running now — the most time-relevant choice.',
            'Planets that only rule the difficult 6th, 8th or 12th houses for your Lagna are marked "traditionally avoid".',
          ] },
          { title: 'The nine planetary gemstones', points: [
            'Sun — Ruby (Manik)', 'Moon — Pearl (Moti)', 'Mars — Red Coral (Moonga)', 'Mercury — Emerald (Panna)', 'Jupiter — Yellow Sapphire (Pukhraj)',
            'Venus — Diamond (Heera), or White Sapphire', 'Saturn — Blue Sapphire (Neelam)', 'Rahu — Hessonite (Gomed)', 'Ketu — Cat\'s Eye (Lehsunia)',
          ] },
          { title: 'Before you buy a stone', points: [
            'Blue Sapphire, Hessonite and Cat\'s Eye are the strongest stones; the tradition is to wear them on trial for a few days first and remove them if anything feels wrong.',
            'Buy only a natural, untreated stone with a lab certificate (for example from GII or IGI in India). Heated or glass-filled stones are not used for astrology.',
            'A common size guide is about 1 ratti (about 0.91 carat) per 10 kg of body weight — a rough guide, not a rule.',
            'Gemstones are never suggested for anyone under 18.',
            'A stone is optional. Mantra, daan (charity) and the planet\'s day are the free remedies, and work without any stone.',
          ] },
        ]} />
        </section>
    </PajPage>
  );
}
