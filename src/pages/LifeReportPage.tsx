/**
 * Life-areas report — Growth P2 (P2-4/P2-5, GP2-LIFE-SECTIONS). Wealth,
 * education, foreign travel/settlement and health&wellbeing, each a graded
 * (strong/moderate/mild) reading built from the real chart. Rule 7 throughout;
 * health is strictly wellbeing framing and points to a doctor.
 */
import { useState, useMemo, useRef, useEffect } from 'react';
import { ToolExplainer } from '@/components/ToolExplainer';
import { useLocation } from 'react-router-dom';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { BirthDetailsForm, type BirthDetails } from '@/components/BirthDetailsForm';
import { GradeLegend } from '@/components/vedic/TermTip';
import { ClassicalRefs } from '@/components/vedic/ClassicalRefs';
import { TrustStrip } from '@/components/paj/TrustStrip';
import { useSavedProfile } from '@/hooks/useSavedProfile';
import { birthQuery } from '@/lib/timezone/clientBirth';
import { BirthDataUsed } from '@/components/vedic/BirthDataUsed';
import type { ChartBasis } from '@/lib/vedic/chartBasis';

interface AreaReading { key: string; label: string; grade: 'strong' | 'moderate' | 'mild'; lead: string; reason: string; meaning: string }

const gradeColor = (g: string) => g === 'strong' ? 'text-emerald-700' : g === 'moderate' ? 'text-brand-purple' : 'text-amber-600';

export default function LifeReportPage() {
  const { profile, save } = useSavedProfile();
  const location = useLocation();
  const autoRan = useRef(false);
  const [areas, setAreas] = useState<AreaReading[] | null>(null);
  const [basis, setBasis] = useState<{ place: string; basis: ChartBasis } | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saveChecked, setSaveChecked] = useState(false);

  const run = async (d: BirthDetails) => {
    setLoading(true); setFailed(false); setAreas(null);
    if (saveChecked) save({ dob: d.dob, time: d.time, city: d.city });
    try {
      // fix-timezone-accuracy: shared birth params (zone from the birthplace, DST-correct).
      const p = new URLSearchParams(birthQuery(d.dob, d.time, d.city));
      const res = await fetch(`/api/life-report?${p.toString()}`);
      if (!res.ok) throw new Error('unavailable');
      const data = await res.json();
      if (!data?.areas) throw new Error('unavailable');
      setAreas(data.areas as AreaReading[]);
      setBasis(data.basis ? { place: d.city.name, basis: data.basis } : null);
    } catch { setFailed(true); } finally { setLoading(false); }
  };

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
      testId="life-report-page"
      seo={<SEO
        title="Life Report (Vedic) — Wealth, Education, Foreign & Health | BornClock"
        description="A graded Vedic life report: wealth & finances, education & learning, foreign travel & settlement, and health & wellbeing — each read from your real chart, honestly."
        canonicalUrl="/life-report" ogType="website" />}
      breadcrumb={{ trail: [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }], current: 'Life Report', edition: 'Wealth · Education · Foreign · Health' }}
      footer={{
        tagline: 'Wealth, education, foreign and wellbeing readings from your real chart — graded, honest, computed.',
        nav: [
          { label: 'Vedic Astrology', to: '/vedic-astrology/' },
          { label: 'Kundali', to: '/kundali/' },
          { label: 'Career Report', to: '/career-report/' },
          { label: "What's Ahead", to: '/kundali/' },
          { label: 'How It Works', to: '/how-it-works/' },
        ],
        note: '© 2026 BornClock · Vedic astrology, computed with care.',
      }}
    >
      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">Life areas · graded</span><h1>Your Vedic life report.</h1></div>
          <p>Four life areas read from your real birth chart — wealth & finances, education & learning, foreign travel & settlement, and health & wellbeing — each with a clear answer, the reason from your chart, and what it means. Every indication is graded strong, moderate or mild.</p>
        </div>
        <TrustStrip claim="Each area is read from the relevant house lords in your real chart and their classical strength — a graded indication, never a verdict." href="/how-it-works/#vedic" />

        <div className="form-band" style={{ marginTop: 16 }}>
          <div><h3>Your birth details</h3><p className="small muted">We need the house lords and their strengths from your chart.</p></div>
          <BirthDetailsForm
            initial={initial}
            submitLabel="Read my life areas"
            loadingLabel="Calculating…"
            loading={loading}
            onSubmit={run}
            showSaveOption
            saveChecked={saveChecked}
            onSaveCheckedChange={setSaveChecked}
            testIdPrefix="life-report"
          />
        </div>
        {failed && <p className="subtle" style={{ marginTop: 12 }}>The service is temporarily unavailable. Please try again shortly.</p>}

        {areas && (
          <div data-testid="life-report-result" className="mt-6 space-y-4">
            {basis && <BirthDataUsed testid="life-birth-data" place={basis.place} basis={basis.basis} />}
            {areas.map(a => (
              <div key={a.key} data-testid={`life-area-${a.key}`} className="rounded-xl border border-border p-5">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-foreground">{a.label}</div>
                  <div className={`text-xs uppercase font-bold ${gradeColor(a.grade)}`}>{a.grade}</div>
                </div>
                <p className="text-sm text-foreground mt-1 font-medium">{a.lead}</p>
                <p className="text-sm text-muted-foreground mt-1">{a.reason}</p>
                <p className="text-sm text-foreground mt-2">{a.meaning}</p>
              </div>
            ))}
            <GradeLegend />
            <p className="text-xs text-muted-foreground">
              These are classical, graded indications attributed to Vedic astrology — decision-support, never guarantees. The health reading is wellbeing-only and never a diagnosis: for anything health-related, please see a qualified doctor.
            </p>
            <ClassicalRefs />
          </div>
        )}
        <ToolExplainer testId="life-explainer" sections={[
          { title: 'The four life areas, and where each comes from', points: [
            'Wealth & finances — the 2nd house (savings), the 11th house (income and gains), their rulers, and Jupiter.',
            'Education & learning — the 4th house (schooling), 5th (intelligence) and 9th (higher studies), Mercury and Jupiter.',
            'Foreign travel & settlement — the 12th house (far lands), 9th (long journeys), 3rd (short travel) and Rahu.',
            'Health & wellbeing — the 1st house (body), the Sun (vitality) and the Moon (mind). This is about looking after yourself, never a diagnosis.',
          ] },
          { title: 'What strong, moderate and mild mean', text: 'Each area gets a grade from how well its houses and ruling planets are placed and how strong they are in your chart. Strong means the chart gives this area clear support; moderate means support with some effort; mild means the chart asks for more conscious effort here. None of them means "will" or "won\'t" — they show where things come easier.' },
          { title: 'Want timing too?', text: 'This page reads the promise of your chart. For when things are likely to happen, see the Dasha periods on your free Kundli, or the Complete Kundli Report, which adds the next 10 years and the coming year month by month.' },
        ]} />
      </section>
    </PajPage>
  );
}
