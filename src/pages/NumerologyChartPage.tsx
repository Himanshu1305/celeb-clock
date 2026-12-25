/**
 * /numerology-chart — the complete numerology chart on one page (Dec 2026 market-leader
 * pass). Prokerala spreads these over 8 separate calculators; AstroSage's free calculator
 * gives Radical, Destiny and Name number plus a lucky profile. Here: all core numbers,
 * karmic lessons, hidden passion, pinnacles, challenges, life cycles and the personal
 * year/month/day — plus the Indian Mulank, Bhagyank and Chaldean name number with the
 * lucky profile. Numbers verified against Prokerala (src/lib/__tests__/numerologyChart.test.ts).
 * Personal year/month/day are computed in the browser for today's date (never at build).
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from '@/components/seo/CanonicalLink';
import { ToolLayout } from '@/components/central';
import { SEO } from '@/components/SEO';
import { PageFAQ } from '@/components/PageFAQ';
import { numerologyChart, periodAt, type Period } from '@/lib/numerologyChart';
import { mulank, bhagyank, chaldeanName } from '@/lib/numerologyExtra';
import { getPersonalYearMeaning } from '@/lib/personalYear';
import { LUCKY_PROFILE } from '@/data/numerologyLucky';
import { CORE_INFO, NUMBER_TRAIT, PINNACLE_TEXT, CHALLENGE_TEXT, KARMIC_TEXT, CYCLE_TEXT } from '@/data/numerologyChartText';

const card = 'rounded-xl border border-border p-4';
const th = 'text-left px-3 py-2 font-semibold';
const td = 'px-3 py-2 align-top';

export const NUMEROLOGY_CHART_FAQ = [
  { question: 'What is in a complete numerology chart?', answer: 'The five core numbers (Life Path, Destiny or Expression, Soul Urge, Personality and Birthday), the Maturity and Balance numbers, Karmic Lessons (numbers missing from your name), the Hidden Passion, four Pinnacles and four Challenges with the ages they cover, three Life Cycles, and your Personal Year, Month and Day. This page shows all of them together, with the Indian Mulank, Bhagyank and Chaldean name number.' },
  { question: 'Do these numbers match Prokerala and AstroSage?', answer: 'Yes. For our test name (Rahul Sharma, born 15 August 1995) every number matched Prokerala on 25 December 2026: Life Path 2, Destiny 3, Balance 1, Pinnacles 5, 3, 8, 5 at ages 0–34, 35–43, 44–52 and 53+, Challenges 2, 0, 2, 2, Personal Year 2026 = 6. The Mulank 6, Bhagyank 2 and Chaldean name number 6 match AstroSage. One difference: for Life Cycles, Prokerala starts with the birth day; we follow the more common order of month, day, year.' },
  { question: 'What are Pinnacle and Challenge numbers?', answer: 'Pinnacles divide adult life into four stretches, each with a theme (opportunities); Challenges show the lesson that comes with each stretch. The first lasts until age 36 minus your Life Path (reduced to one digit), the next two last 9 years each, and the fourth runs for the rest of life.' },
  { question: 'What are Karmic Lessons?', answer: 'Numbers from 1 to 9 that no letter of your full name carries. Traditional numerology treats them as skills to build in this life. Most names miss one to three numbers; that is normal.' },
  { question: 'Which name should I use?', answer: 'Numerologists use the full name on your birth certificate for the Destiny, Soul Urge and Personality numbers. If you use another name every day, try it too — many people compare both.' },
  { question: 'Is numerology a science?', answer: 'No. Numerology is a symbolic tradition for self-reflection, not a proven predictive method. We calculate it carefully and consistently, and show the working, so the numbers are right; what they mean for you is a matter of reflection.' },
];

function istToday(): string { return new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10); }

export default function NumerologyChartPage() {
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [today, setToday] = useState('');
  useEffect(() => { setToday(istToday()); }, []);

  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  const d = parts ? { year: +parts[1], month: +parts[2], day: +parts[3] } : null;
  const chart = useMemo(() => (d && today ? numerologyChart(name, d.day, d.month, d.year, today) : null), [name, dob, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const age = d && today ? Number(today.slice(0, 4)) - d.year - (today.slice(5) < dob.slice(5) ? 1 : 0) : 0;
  const mul = d ? mulank(d.day) : null;
  const bh = d ? bhagyank(d.day, d.month, d.year) : null;
  const ch = name.trim() ? chaldeanName(name) : null;
  const lucky = mul ? LUCKY_PROFILE[mul.number] : null;

  const periodTable = (rows: Period[], text: Record<number, string>, label: string, testid: string) => {
    const now = periodAt(rows, age);
    return (
      <table className="w-full text-sm" data-testid={testid}>
        <thead className="bg-muted text-foreground"><tr><th className={th}>Ages</th><th className={th}>{label}</th><th className={th}>What it means</th></tr></thead>
        <tbody className="divide-y divide-border">
          {rows.map((p, i) => (
            <tr key={i} className={i === now ? 'bg-primary/10' : ''}>
              <td className={`${td} whitespace-nowrap`}>{p.from}–{p.to ?? 'onward'}{i === now ? <span className="block text-xs text-primary font-semibold">you are here</span> : null}</td>
              <td className={`${td} text-xl font-bold text-foreground`}>{p.number}</td>
              <td className={td}>{text[p.number] ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  };

  return (
    <ToolLayout
      theme="mystic"
      testId="numerology-chart"
      seo={<SEO
        title="Complete Numerology Chart — All Your Numbers Free | BornClock"
        description="Your full numerology chart on one page: Life Path, Destiny, Soul Urge, Personality, Maturity, Balance, Karmic Lessons, Pinnacles, Challenges, Life Cycles and Personal Year — plus Mulank, Bhagyank and lucky profile. Matches Prokerala."
        keywords="numerology chart, complete numerology chart, numerology report free, pinnacle numbers, challenge numbers, karmic lesson numbers, soul urge number, destiny number, personality number, maturity number, balance number, life cycles numerology"
        canonicalUrl="/numerology-chart"
      />}
      breadcrumb={{ trail: [{ label: 'Mystic Corner', to: '/mystic-corner/' }, { label: 'Numerology', to: '/numerology/' }], current: 'Complete chart' }}
      footer={{ tagline: 'Every numerology number on one page, with the working.', nav: [{ label: 'Numerology Calculator', to: '/numerology/' }, { label: 'Name Numerology', to: '/name-numerology/' }, { label: 'Lo Shu Grid', to: '/lo-shu-grid-calculator/' }, { label: 'Personal Year', to: '/personal-year-number/' }, { label: 'Numerology 2027', to: '/numerology-2027/' }] }}
      eyebrow="Numerology · full chart"
      h1="Complete Numerology Chart — every number, one page"
      lead="Enter your full birth name and date of birth. You get all your core numbers, your karmic lessons, the four pinnacles and challenges of your life with their ages, your life cycles and your personal year — plus the Indian Mulank, Bhagyank and lucky profile. Free, no sign-in."
    >
      <section className="section">
        <div className="container mx-auto px-4 py-6 max-w-4xl text-muted-foreground leading-relaxed">
          <div className={`${card} grid sm:grid-cols-2 gap-4 mb-6`}>
            <label className="text-sm">
              <span className="block font-semibold text-foreground mb-1">Full birth name</span>
              <input type="text" data-testid="nc-name" value={name} placeholder="e.g. Rahul Sharma" onChange={e => setName(e.target.value)} className="w-full rounded-lg border border-border px-3 py-2 bg-background text-foreground" />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-foreground mb-1">Date of birth</span>
              <input type="date" data-testid="nc-dob" value={dob} onChange={e => setDob(e.target.value)} className="w-full rounded-lg border border-border px-3 py-2 bg-background text-foreground" />
            </label>
          </div>

          {!chart && <p className="text-sm mb-8" data-testid="nc-prompt">Enter both your name (in English letters) and your date of birth to see the full chart.</p>}

          {chart && d && (
            <div data-testid="nc-results">
              <h2 className="text-2xl font-bold text-foreground mb-3">Your core numbers</h2>
              <div className="grid sm:grid-cols-2 gap-3 mb-8">
                {chart.core.map(c => (
                  <div key={c.key} className={card} data-testid={`nc-core-${c.key}`}>
                    <div className="text-xs">{CORE_INFO[c.key].label} · from {CORE_INFO[c.key].from}</div>
                    <div className="text-3xl font-black text-primary my-1">{c.number}</div>
                    <p className="text-sm"><strong className="text-foreground">{CORE_INFO[c.key].what}</strong> {NUMBER_TRAIT[c.number] ? `Yours: ${NUMBER_TRAIT[c.number]}.` : ''}</p>
                  </div>
                ))}
              </div>

              <h2 className="text-2xl font-bold text-foreground mb-3">Indian numbers (Mulank, Bhagyank, Namank)</h2>
              <div className="grid sm:grid-cols-3 gap-3 mb-4" data-testid="nc-indian">
                <div className={card}><div className="text-xs">Mulank · birth day</div><div className="text-3xl font-black text-primary">{mul!.number}</div></div>
                <div className={card}><div className="text-xs">Bhagyank · full date</div><div className="text-3xl font-black text-primary">{bh!.number}</div></div>
                <div className={card}><div className="text-xs">Namank · Chaldean name</div><div className="text-3xl font-black text-primary">{ch?.root ?? '—'}</div>{ch && <div className="text-xs">letter total {ch.total}</div>}</div>
              </div>
              {lucky && (
                <div className={`${card} mb-8 text-sm`} data-testid="nc-lucky">
                  <div className="font-semibold text-foreground mb-1">Lucky profile for Mulank {mul!.number} ({lucky.planet})</div>
                  <p>Favourable days {lucky.days.join(', ')} · numbers {lucky.numbers.join(', ')} · dates {lucky.dates.join(', ')} · colour {lucky.colour} · direction {lucky.direction} · deity {lucky.deity} · fast on {lucky.fast} · gem {lucky.gem} (optional — check your chart first) · mantra {lucky.mantra}.</p>
                </div>
              )}

              <h2 className="text-2xl font-bold text-foreground mb-3">Pinnacles — the four stretches of your life</h2>
              <div className="rounded-lg border border-border mb-8 overflow-x-auto">{periodTable(chart.pinnacles, PINNACLE_TEXT, 'Pinnacle', 'nc-pinnacles')}</div>

              <h2 className="text-2xl font-bold text-foreground mb-3">Challenges — the lesson of each stretch</h2>
              <div className="rounded-lg border border-border mb-8 overflow-x-auto">{periodTable(chart.challenges, CHALLENGE_TEXT, 'Challenge', 'nc-challenges')}</div>

              <h2 className="text-2xl font-bold text-foreground mb-3">Life cycles</h2>
              <div className="rounded-lg border border-border mb-8 overflow-x-auto">{periodTable(chart.cycles, Object.fromEntries(Object.entries(CYCLE_TEXT).map(([k, v]) => [k, `A cycle of ${v}.`])), 'Cycle', 'nc-cycles')}</div>

              <h2 className="text-2xl font-bold text-foreground mb-3">Karmic lessons and hidden passion</h2>
              <div className={`${card} mb-8 text-sm`} data-testid="nc-karmic">
                {chart.karmicLessons.length === 0
                  ? <p>Your name carries every number from 1 to 9 — no karmic lessons.</p>
                  : <ul className="list-disc pl-5 space-y-1">{chart.karmicLessons.map(n => <li key={n}><strong className="text-foreground">{n}:</strong> {KARMIC_TEXT[n]}</li>)}</ul>}
                <p className="mt-2"><strong className="text-foreground">Hidden passion:</strong> {chart.hiddenPassion.join(', ')} — the number your name carries most often ({chart.letterCounts[chart.hiddenPassion[0]]} letters), a strong natural pull.</p>
              </div>

              <h2 className="text-2xl font-bold text-foreground mb-3">Right now (for {chart.personal.on})</h2>
              <div className="grid sm:grid-cols-3 gap-3 mb-8" data-testid="nc-personal">
                <div className={card}><div className="text-xs">Personal Year {chart.personal.year}</div><div className="text-3xl font-black text-primary">{chart.personal.personalYear}</div><p className="text-xs">{getPersonalYearMeaning(chart.personal.personalYear).title}</p></div>
                <div className={card}><div className="text-xs">Personal Month</div><div className="text-3xl font-black text-primary">{chart.personal.personalMonth}</div></div>
                <div className={card}><div className="text-xs">Personal Day</div><div className="text-3xl font-black text-primary">{chart.personal.personalDay}</div></div>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 mb-8 text-sm" data-testid="nc-compared">
            <h2 className="font-semibold text-foreground mb-1">Compared with the market leaders (25 Dec 2026)</h2>
            <p>For our test name every number here matched <strong className="text-foreground">Prokerala</strong> (Life Path, Destiny, Balance, all four Pinnacles and Challenges, Personal Year) and the Indian numbers matched <strong className="text-foreground">AstroSage</strong>. Prokerala needs 8 separate calculators for these; AstroSage’s free calculator shows the Radical, Destiny and Name number only. Here they are on one page, with the ages and what each means.</p>
            <p className="mt-1">Where they differ: Prokerala orders the Life Cycles day–month–year; we use the more common month–day–year. For Mulank 3 AstroSage lists Blue Sapphire; we show the classical gem of Jupiter, Yellow Sapphire.</p>
          </div>

          <PageFAQ items={NUMEROLOGY_CHART_FAQ} title="Questions" />

          <p className="text-xs mt-6">Method: Pythagorean letter values (A=1 … I=9, then repeat), Y as a consonant; 11, 22 and 33 kept where numerologists keep them. Indian numbers use the Chaldean letter values and reduce to 1–9. See also the <Link to="/numerology/" className="underline">numerology calculator</Link>, <Link to="/lo-shu-grid-calculator/" className="underline">Lo Shu grid</Link> and <Link to="/name-numerology/" className="underline">name numerology</Link>.</p>
        </div>
      </section>
    </ToolLayout>
  );
}
