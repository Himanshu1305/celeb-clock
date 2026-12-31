/**
 * Deeper Career Analysis report (Part I.12; Part AM redesign to paj editorial).
 * Deterministic report (10th house + lord + D10 + career Yogas + career-timing windows) built
 * on the validated engines. Carries forward birth details from the Vedic hub (?dob&time&place&
 * lat&lon&tz) and the saved profile; fresh carried params take precedence over stale saved data.
 */
import { useState, useMemo, useRef, useEffect } from 'react';
import { ToolExplainer } from '@/components/ToolExplainer';
import { useLocation } from 'react-router-dom';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { KundaliTabs } from '@/components/KundaliTabs';
import { BirthDetailsForm, type BirthDetails } from '@/components/BirthDetailsForm';
import { GradeLegend, TermTip } from '@/components/vedic/TermTip';
import { yogaTermId } from '@/lib/vedic/termDefinitions';
import { TrustStrip } from '@/components/paj/TrustStrip';
import { JsonLd } from '@/components/JsonLd';
import { ClassicalRefs } from '@/components/vedic/ClassicalRefs';
import { useSavedProfile } from '@/hooks/useSavedProfile';
import { birthQuery } from '@/lib/timezone/clientBirth';
import { BirthDataUsed } from '@/components/vedic/BirthDataUsed';
import type { ChartBasis } from '@/lib/vedic/chartBasis';

interface Report {
  tenthHouse: { sign: string; lord: string; analysis: string };
  occupants: Array<{ planet: string; strength: string }>;
  dasamsa: { analysis: string };
  yogas: Array<{ name: string; grade: string; summary: string }>;
  timing: { windows: Array<{ describe: string }>; next: string | null; note: string };
  verdict: string; methodology: string; disclaimer: string;
}
interface FieldRank { field: string; planet: string; grade: 'strong' | 'moderate' | 'mild'; reason: string }
interface FieldsResult { ranked: FieldRank[]; approachWithCare: FieldRank[]; note: string }

export default function CareerReportPage() {
  const { profile, save } = useSavedProfile();
  const location = useLocation();
  const autoRan = useRef(false);
  const [report, setReport] = useState<Report | null>(null);
  const [fields, setFields] = useState<FieldsResult | null>(null);
  const [workStyle, setWorkStyle] = useState<{ lean: 'business' | 'job' | 'either'; reasons: string[] } | null>(null);
  const [basis, setBasis] = useState<{ place: string; basis: ChartBasis } | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saveChecked, setSaveChecked] = useState(false);

  const run = async (d: BirthDetails) => {
    setLoading(true); setFailed(false); setReport(null); setFields(null);
    if (saveChecked) save({ dob: d.dob, time: d.time, city: d.city });
    try {
      // fix-timezone-accuracy: shared birth params (zone from the birthplace, DST-correct).
      const p = new URLSearchParams(birthQuery(d.dob, d.time, d.city));
      const res = await fetch(`/api/career-report?${p.toString()}`);
      if (!res.ok) throw new Error('unavailable');
      const data = await res.json();
      if (!data?.report) throw new Error('unavailable');
      setReport(data.report as Report);
      setBasis(data.basis ? { place: d.city.name, basis: data.basis } : null);
      if (data.fields) setFields(data.fields as FieldsResult);
      setWorkStyle(data.directions?.workStyle ?? null);
    } catch { setFailed(true); } finally { setLoading(false); }
  };

  // DOB carry-forward (Part AM/Step 5): accept the same ?dob&time&place&lat&lon&tz params the
  // Vedic hub/kundali pass; auto-generate with zero re-entry. Fresh params beat the saved profile.
  const carried = useMemo(() => {
    const sp = new URLSearchParams(location.search);
    const dob = /^\d{4}-\d{2}-\d{2}$/.test(sp.get('dob') || '') ? sp.get('dob')! : '' /* ISO only — never guess DD/MM vs MM/DD */, time = sp.get('time') || '', lat = sp.get('lat'), lon = sp.get('lon'), tz = sp.get('tz'), place = sp.get('place') || '';
    if (dob && time && lat != null && lon != null && tz != null) return { dob, time, city: { name: place, lat: +lat, lon: +lon, tz: +tz, ...(sp.get('tzid') ? { timezone: sp.get('tzid')!, manualTimezone: true } : {}) } } as BirthDetails;
    return null;
  }, [location.search]);
  useEffect(() => {
    if (autoRan.current || !carried) return;
    autoRan.current = true;
    void run(carried);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carried]);

  const initial = carried
    ? { dob: carried.dob, time: carried.time, city: carried.city }
    : profile ? { dob: profile.dob, time: profile.time, city: profile.city } : undefined;

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="career-page"
      seo={(
        <SEO title="Career Analysis Report (Vedic) — 10th House, D10 & Timing | BornClock"
          description="A deeper Vedic career report: your 10th house and its lord, the Dasamsa (D10) career chart, career-relevant Yogas, and the real classical timing windows for professional moves."
          canonicalUrl="/career-report" ogType="website" />
      )}
      breadcrumb={{ trail: [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }], current: 'Career Analysis', edition: '10th house · D10 · timing' }}
      footer={{
        tagline: 'A Vedic career read from your real 10th house, D10 and timing periods — computed, not a trait list.',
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
      <JsonLd id="webapp" data={{
        '@context': 'https://schema.org', '@type': 'WebApplication',
        name: 'Vedic Career Analysis Report',
        description: 'A deeper Vedic career report from your 10th house and its lord, the Dasamsa (D10) career chart, career Yogas, and real classical career-timing windows.',
        url: 'https://bornclock.com/career-report/', applicationCategory: 'LifestyleApplication', operatingSystem: 'Web',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        provider: { '@type': 'Organization', name: 'BornClock', url: 'https://bornclock.com' },
      }} />
        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Vedic career · premium depth</span>
              <h1>Career Analysis <span style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--accent-text)', border: '1px solid var(--line)', borderRadius: 3, padding: '2px 6px', verticalAlign: 'middle' }}>Premium depth</span></h1>
            </div>
            <p>A decisive-but-bounded read of your career: the 10th house and its lord, the Dasamsa (D10) career chart, career Yogas, and real timing windows.</p>
          </div>

          <TrustStrip claim="Built from your actual career house (the 10th) and your real planetary periods — not a generic trait list." href="/how-it-works/#vedic" />
          <KundaliTabs active="kundali" />

          <div className="form-band" style={{ marginTop: 16 }}>
            <div><h3>Your birth details</h3><p className="small muted">The 10th house and D10 need your exact time and place.</p></div>
            <BirthDetailsForm initial={initial} submitLabel="Generate my career report" loadingLabel="Analysing…" loading={loading} onSubmit={run} showSaveOption saveChecked={saveChecked} onSaveCheckedChange={setSaveChecked} testIdPrefix="career" />
          </div>
          {failed && <p className="subtle" style={{ marginTop: 12 }}>The service is temporarily unavailable. Please try again shortly.</p>}

          {report && (
            <div data-testid="career-result" className="mt-6 space-y-4" style={{ marginTop: 20 }}>
              {basis && <BirthDataUsed testid="career-birth-data" place={basis.place} basis={basis.basis} />}
              <div data-testid="career-methodology" className="rounded-xl border border-brand-purple/30 bg-brand-purple/40 p-4">
                <div className="font-semibold text-foreground mb-1">How this report was built (from your chart)</div>
                <p className="text-sm text-foreground">{report.methodology}</p>
              </div>
              <div data-testid="career-tenth" className="rounded-xl border border-border p-4">
                <div className="font-semibold text-foreground mb-1">Your 10th <TermTip id="bhava">house</TermTip> of career</div>
                <p className="text-sm text-foreground">{report.tenthHouse.analysis}</p>
              </div>
              <div data-testid="career-d10" className="rounded-xl border border-border p-4">
                <div className="font-semibold text-foreground mb-1"><TermTip id="dasamsa">Dasamsa (D10)</TermTip> — the career chart</div>
                <p className="text-sm text-foreground">{report.dasamsa.analysis}</p>
              </div>
              {fields && fields.ranked.length > 0 && (
                <div data-testid="career-fields" className="rounded-xl border border-brand-purple/30 p-4">
                  <div className="font-semibold text-foreground mb-1">Best-suited career fields, ranked</div>
                  <p className="text-xs text-muted-foreground mb-2">{fields.note}</p>
                  <ol className="text-sm text-foreground space-y-1 list-decimal pl-5">
                    {fields.ranked.map((f, i) => (
                      <li key={i}>
                        <span className="font-medium">{f.field}</span>{' '}
                        <span className="text-xs uppercase text-brand-purple">[{f.grade}]</span>
                        <span className="block text-xs text-muted-foreground">{f.reason}</span>
                      </li>
                    ))}
                  </ol>
                  {fields.approachWithCare.length > 0 && (
                    <div className="mt-3">
                      <div className="font-medium text-foreground text-sm">Fields to approach with a little more care</div>
                      <ul className="text-sm text-muted-foreground list-disc pl-5 mt-1">
                        {fields.approachWithCare.map((f, i) => <li key={i}>{f.field}</li>)}
                      </ul>
                      <p className="text-xs text-muted-foreground mt-1">These are workable — the tradition simply reads them as asking for more conscious effort in your chart. Never a limit on what you can do.</p>
                    </div>
                  )}
                  {workStyle && (
                    <p className="text-sm text-foreground mt-3" data-testid="career-work-style">
                      <strong>Own business or a job? </strong>
                      {workStyle.lean === 'business' ? 'Your chart leans toward independent work or your own business'
                        : workStyle.lean === 'job' ? 'Your chart leans toward a profession or a career inside an organisation'
                        : 'Your chart does not lean strongly either way; both a job and your own venture are open'}
                      {workStyle.reasons.length > 0 ? `: ${workStyle.reasons.join('; ')}.` : '.'}
                    </p>
                  )}
                </div>
              )}
              {report.yogas.length > 0 && (
                <div data-testid="career-yogas" className="rounded-xl border border-border p-4">
                  <div className="font-semibold text-foreground mb-1">Career-relevant <TermTip id="yoga">Yogas</TermTip></div>
                  <p className="text-xs text-muted-foreground mb-2">A "Yoga" here is a classical planetary combination linked to a career strength — an indication, never a guarantee.</p>
                  <ul className="text-sm text-foreground space-y-1">
                    {report.yogas.map(y => <li key={y.name}><span className="font-medium">{yogaTermId(y.name) ? <TermTip id={yogaTermId(y.name)!}>{y.name}</TermTip> : y.name}</span> <span className="text-xs uppercase text-brand-purple">[{y.grade}]</span> — {y.summary}</li>)}
                  </ul>
                  <GradeLegend />
                </div>
              )}
              <div data-testid="career-timing" className="rounded-xl border border-brand-purple/30 bg-brand-purple/40 p-4">
                <div className="font-semibold text-foreground mb-1">Career timing windows</div>
                <p className="text-xs text-muted-foreground mb-2">{report.timing.note}</p>
                <ul className="text-sm text-foreground space-y-0.5">{report.timing.windows.map((w, i) => <li key={i}>• {w.describe}</li>)}</ul>
              </div>
              <div data-testid="career-verdict" className="rounded-xl border-2 border-brand-purple/30 bg-card/70 p-5">
                <div className="font-semibold text-foreground mb-1">The bottom line</div>
                <p className="text-sm text-foreground">{report.verdict}</p>
              </div>
              <p className="text-xs text-muted-foreground">{report.disclaimer}</p>
              <ClassicalRefs />
            </div>
          )}
          <ToolExplainer testId="career-explainer" sections={[
            { title: 'What this career analysis reads', points: [
              'The 10th house of your chart (career, status, public work): its sign, its ruler, and any planets sitting in it.',
              'Where the 10th-house ruler sits — this shows where your career energy goes (for example a 10th lord in the 6th points to service, problem-solving and competitive fields).',
              'The Dasamsa (D10), the divisional chart made only for career; it is read together with the main chart, never alone.',
              'Career yogas such as Raj Yoga, Dhana Yoga and the Pancha Mahapurusha yogas, each graded strong, moderate or mild.',
              'Timing: the Mahadasha and Antardasha periods of the planets linked to your 10th house — when changes, promotions or a new direction are most likely to come.',
            ] },
            { title: 'What you need', text: 'Your exact birth time and place. The 10th house and the D10 change every couple of hours (the D10 even faster), so an approximate time gives an approximate answer. If you don\'t know your time, the Moon-based reading on the free Kundli page still works.' },
            { title: 'How to use the result', text: 'Read it as a map of where your strengths and easier paths lie, and of good windows for a move — not as a fixed job title. A strong chart for business still needs effort; a "mild" indication is not a closed door. For under-18s the timing part is not shown.' },
          ]} />
        </section>
    </PajPage>
  );
}
