/**
 * Child (Bal) Kundli — Growth P2 (P2-2, GP2-CHILD-KUNDLI). A calm, parent-facing
 * reading composed from the shared /api/kundali response (childKundli.ts). Rule 7:
 * gentle tendencies not labels; the health section is wellbeing-only and points to
 * the paediatrician; name letters link to the baby-names tool.
 */
import type { CareerDirections } from '@/lib/vedic/careerFields';
import { useState } from 'react';
import { Link } from '@/components/seo/CanonicalLink';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { BirthDetailsForm, type BirthDetails } from '@/components/BirthDetailsForm';
import { useSavedProfile } from '@/hooks/useSavedProfile';
import { TrustStrip } from '@/components/paj/TrustStrip';
import { ClassicalRefs } from '@/components/vedic/ClassicalRefs';
import { buildChildKundli, type ChildKundli } from '@/lib/vedic/childKundli';
import { birthQuery } from '@/lib/timezone/clientBirth';
import { GUIDE_META } from '@/lib/seo/guideMeta.js';
import { ChildKundliGuide } from '@/content/guides/ChildKundliGuide';

const META = GUIDE_META['/child-kundli'];

export default function ChildKundliPage() {
  const { profile, save } = useSavedProfile();
  const [result, setResult] = useState<ChildKundli | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saveChecked, setSaveChecked] = useState(false);
  // Dec 2026: which fields the chart leans toward, and business vs a profession — from the same
  // scoring the adult Career Report uses (strength of each planet, the 10th house, the D10 chart).
  const [career, setCareer] = useState<CareerDirections | null>(null);

  const run = async (d: BirthDetails) => {
    setLoading(true); setFailed(false); setResult(null);
    if (saveChecked) save({ dob: d.dob, time: d.time, city: d.city });
    try {
      // fix-timezone-accuracy: shared birth params (zone from the birthplace, DST-correct).
      const p = new URLSearchParams(birthQuery(d.dob, d.time, d.city));
      const res = await fetch(`/api/kundali?${p.toString()}`);
      if (!res.ok) throw new Error('unavailable');
      const data = await res.json();
      const child = buildChildKundli(data, d.dob);
      if (!child) throw new Error('unavailable');
      setResult(child);
      setCareer(null);
      fetch(`/api/career-report?${p.toString()}`).then(r => (r.ok ? r.json() : null)).then(j => { if (j?.directions?.fields?.length) setCareer(j.directions); }).catch(() => {});
    } catch { setFailed(true); } finally { setLoading(false); }
  };

  const initial = profile ? { dob: profile.dob, time: profile.time, city: profile.city } : undefined;
  const sections = result ? [result.temperament, result.calming, result.learning, result.learningStyle, result.talents, result.strengths, result.favourablePeriods, result.doshas, result.health, result.support, result.milestones, result.notForChildren] : [];

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="child-kundli-page"
      seo={<SEO
        title={META.title}
        description={META.description}
        canonicalUrl="/child-kundli" ogType="website" />}
      breadcrumb={{ trail: [{ label: 'Vedic Astrology', to: '/vedic-astrology/' }], current: 'Child Kundli', edition: 'Temperament · Talents · Care' }}
      footer={{
        tagline: "A parent's gentle guide from your child's birth chart — computed, calm, never a verdict.",
        nav: [
          { label: 'Vedic Astrology', to: '/vedic-astrology/' },
          { label: 'Kundali', to: '/kundali/' },
          { label: 'Baby Names by Nakshatra', to: '/baby-names/' },
          { label: 'How It Works', to: '/how-it-works/' },
        ],
        note: '© 2026 BornClock · Vedic astrology, computed with care.',
      }}
    >
      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">Bal Kundli · for parents</span><h1>{META.h1}</h1></div>
          <p>A gentle, parent-facing reading from your child's birth chart — their temperament, how they may learn, natural talents, favourable periods, the traditional name-starting sounds, and calm wellbeing guidance. Hints to understand your child, never a script for who they must become.</p>
        </div>
        <TrustStrip claim="Your chart, calculated as precisely as professional astrologers' software. Read from your child's real birth chart — their Moon, birth star and planetary placements. A gentle guide, never a verdict on your child's future or health." href="/how-it-works/#vedic" />

        <div className="form-band" style={{ marginTop: 16 }}>
          <div><h3>Your child's birth details</h3><p className="small muted">Birth time and place give the most accurate reading.</p></div>
          <BirthDetailsForm
            initial={initial}
            submitLabel="Read my child's Kundli"
            loadingLabel="Calculating…"
            loading={loading}
            onSubmit={run}
            showSaveOption
            saveChecked={saveChecked}
            onSaveCheckedChange={setSaveChecked}
            testIdPrefix="child-kundli"
          />
        </div>
        {failed && <p className="subtle" style={{ marginTop: 12 }}>The service is temporarily unavailable. Please try again shortly.</p>}

        {result && (
          <div data-testid="child-kundli-result" className="mt-6 space-y-4">
            {sections.map(s => (
              <div key={s.title} className="rounded-xl border border-border p-5">
                <div className="font-semibold text-foreground mb-1">{s.title}</div>
                <p className="text-sm text-foreground leading-relaxed">{s.body}</p>
              </div>
            ))}

            {career && (
              <div className="rounded-xl border border-border p-5" data-testid="child-career-directions">
                <div className="font-semibold text-foreground mb-1">Career directions the chart leans toward</div>
                <p className="text-sm text-foreground leading-relaxed">
                  Read from the strongest planets in your child's chart, the 10th house of career and the D10 career chart, these are the fields that come most naturally. They are leanings to explore, not a decision made for your child.
                </p>
                <ol className="text-sm text-foreground leading-relaxed" style={{ marginTop: 8, paddingLeft: 20, listStyle: 'decimal' }}>
                  {career.fields.map(f => (
                    <li key={f.field} style={{ marginTop: 4 }}><strong>{f.field}</strong> <span className="text-muted-foreground">({f.grade} leaning)</span> — {f.reason}</li>
                  ))}
                </ol>
                <p className="text-sm text-foreground leading-relaxed" style={{ marginTop: 10 }} data-testid="child-work-style">
                  <strong>Own business or a profession? </strong>
                  {career.workStyle.lean === 'business' ? 'The chart leans toward independent work or their own business'
                    : career.workStyle.lean === 'job' ? 'The chart leans toward a profession or a career inside an organisation'
                    : 'The chart does not lean strongly either way; both a profession and their own venture are open'}
                  {career.workStyle.reasons.length > 0 ? `: ${career.workStyle.reasons.join('; ')}.` : '.'}
                </p>
                <p className="text-xs text-muted-foreground" style={{ marginTop: 8 }}>
                  Interests become clearer around ages 14 to 16. Use this as one input alongside your child's own marks, interests and a school counsellor's advice.
                </p>
              </div>
            )}

            {result.ageBands.bands.length > 0 && (
              <div data-testid="child-kundli-age-bands" className="rounded-xl border border-border p-5">
                <div className="font-semibold text-foreground mb-1">{result.ageBands.title}</div>
                <p className="text-sm text-muted-foreground mb-2">{result.ageBands.intro}</p>
                <div className="table-scroll"><table className="data-table" style={{ width: '100%' }}>
                  <thead><tr><th>Ages</th><th>Period</th><th>Theme to lean into</th></tr></thead>
                  <tbody>{result.ageBands.bands.map((b, i) => <tr key={i}><td>{b.ages}</td><td>{b.period}</td><td>{b.theme}</td></tr>)}</tbody>
                </table></div>
                <p className="text-sm" style={{ marginTop: 8 }}><Link to="/muhurat/" className="text-primary hover:underline">Find a muhurat for Naamkaran, Annaprashan or Mundan →</Link></p>
              </div>
            )}

            <div className="rounded-xl border border-brand-purple/30 p-5">
              <div className="font-semibold text-foreground mb-1">{result.nameLetters.title}</div>
              <p className="text-sm text-muted-foreground mb-2">{result.nameLetters.note}</p>
              {result.nameLetters.aksharas.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2">
                  {result.nameLetters.aksharas.map((a, i) => (
                    <span key={a + i} className="rounded-lg border border-border px-3 py-1 text-sm font-medium text-foreground">{a}</span>
                  ))}
                </div>
              )}
              <Link to="/baby-names/" className="text-primary hover:underline text-sm">Find baby names for these sounds →</Link>
            </div>

            <p className="text-xs text-muted-foreground">{result.disclaimer}</p>
            <ClassicalRefs />
          </div>
        )}
      </section>

      {/* B14: explanatory guide — always below the tool and its results. */}
      <ChildKundliGuide />
    </PajPage>
  );
}
