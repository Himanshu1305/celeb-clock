/**
 * /masik-shivratri-2027 — every Masik (monthly) Shivratri of 2027 with the Krishna Chaturdashi
 * start / end and the Nishita (midnight) puja window (IST, New Delhi). Dates from the festival
 * engine (masikShivratriDays — Krishna Chaturdashi at Nishita, the same rule and resolution the
 * /festivals/2027 calendar uses for Maha Shivratri, so the Magha one IS the Maha Shivratri date).
 * Cross-checked against drikpanchang.com/vrats/masik-shivaratri-dates.html?year=2027 (opened
 * 29 Nov 2026): all 13 dates equal, Chaturdashi times within a minute.
 */
import { useMemo } from 'react';
import { Link } from '@/components/seo/CanonicalLink';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { ScrollTable } from '@/components/ScrollTable';
import { masikShivratriDays } from '@/lib/vedic/festivals';
import { dayLabel, istTime, stamp, weekday } from '@/lib/year2027/festivalData';
import { year2027Meta, p2027 } from '@/lib/year2027/meta.js';
import { H2, FaqList, LinkChips, YearJsonLd } from './parts';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const short = (iso: string) => `${Number(iso.slice(8, 10))} ${MON[Number(iso.slice(5, 7)) - 1]}`;
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function masikShivratriRows2027() {
  return masikShivratriDays(2027).map(r => ({
    ...r,
    label: r.maha ? 'Maha Shivratri' : r.monthPurnimanta === 'Shravana' ? 'Sawan Shivratri' : `${r.monthPurnimanta} Shivratri`,
  }));
}

export default function MasikShivratri2027() {
  const path = p2027.masikShivratri;
  const meta = year2027Meta(path)!;
  const rows = useMemo(masikShivratriRows2027, []);
  const maha = rows.find(r => r.maha);
  const sawan = rows.find(r => r.monthPurnimanta === 'Shravana');
  const mondays = rows.filter(r => weekday(r.dateISO, 'en') === 'Monday').map(r => short(r.dateISO));
  const sameMonth = rows.filter((r, i) => rows.findIndex(x => x.dateISO.slice(0, 7) === r.dateISO.slice(0, 7)) !== i);
  const crumbs = [{ name: 'Hindu calendar 2027', path: '/hindu-calendar-2027' }, { name: 'Masik Shivratri 2027', path }];

  const faq = [
    { question: 'How many Masik Shivratris are there in 2027?', answer: `${rows.length} Masik Shivratris fall in 2027 (New Delhi): ${rows.map(r => short(r.dateISO)).join(', ')}. One of them${maha ? `, on ${short(maha.dateISO)},` : ''} is Maha Shivratri.` },
    { question: 'When is Sawan Shivratri 2027?', answer: sawan ? `${dayLabel(sawan.dateISO, 'en')}. It is the Krishna Chaturdashi of Shravana in the North Indian (purnimanta) calendar — Ashadha in the amanta calendar — and falls inside the Sawan month that is dedicated to Shiva.` : 'Sawan Shivratri does not fall inside calendar year 2027 in New Delhi.' },
    { question: 'What is the difference between Masik Shivratri and Maha Shivratri?', answer: 'Every lunar month has a Shivratri on the 14th night (Chaturdashi) of its waning fortnight — that monthly one is Masik Shivratri. The one in Phalguna (North Indian calendar; Magha in the amanta calendar) is Maha Shivratri, the great Shivratri of the year. The rule for picking the date is the same for both.' },
    { question: 'What time is the Masik Shivratri puja?', answer: 'The main worship is at Nishita kaal, the midnight muhurta — the table gives it for New Delhi, usually from just before midnight to a little after. Many people also worship in the evening or in each of the four parts (prahars) of the night. Midnight shifts by a few minutes in other cities.' },
    { question: 'Why does the date sometimes fall a day before Chaturdashi at sunrise?', answer: 'Shivratri is dated by the night, not the morning. The vrat day is the one whose midnight falls inside Chaturdashi. If Chaturdashi begins in the evening, that same night is Shivratri even though the morning was still Trayodashi.' },
    { question: 'Do I have to fast through the night?', answer: 'No. A simple fruit-and-milk fast, a single light meal or only the night-time prayer are all common. Elders, children, anyone unwell, pregnant or on medication should not fast strictly — the prayer is the heart of the vrat, and staying awake is optional.' },
  ];

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="shivratri2027"
      seo={<SEO title={meta.title} description={meta.description} canonicalUrl={path} ogType="article" ogImage="https://bornclock.com/og/vedic.png" breadcrumbItems={crumbs} articleSchema={false} />}
      breadcrumb={{ trail: [{ label: 'Festivals', to: '/festivals/' }, { label: 'Hindu calendar 2027', to: '/hindu-calendar-2027/' }], current: 'Masik Shivratri 2027', edition: 'Vrat dates 2027' }}
      footer={{ tagline: 'Vrat dates computed from the real Sun and Moon.', nav: [{ label: 'Pradosh Vrat 2027', to: '/pradosh-vrat-2027/' }, { label: 'Ekadashi 2027', to: '/ekadashi-2027/' }, { label: 'Amavasya 2027', to: '/amavasya-2027/' }, { label: 'Hindu calendar 2027', to: '/hindu-calendar-2027/' }], note: 'Dates and times are for New Delhi (IST).' }}
    >
      <YearJsonLd headline={meta.title} description={meta.description} path={path} crumbs={crumbs} faq={faq} lang="en" />
      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">2027</span><h1 data-testid="shivratri2027-h1">{meta.h1}</h1></div>
          <p>{rows.length} Masik Shivratri dates in 2027 — one every lunar month, on the night of Krishna Chaturdashi — with the midnight (Nishita) puja time and the Chaturdashi start and end in IST for New Delhi.</p>
        </div>

        <ScrollTable>
          <table className="w-full text-sm" data-testid="shivratri2027-table">
            <thead><tr className="text-left text-brand-muted"><th className="py-1 pr-3 font-medium">Date</th><th className="py-1 pr-3 font-medium">Shivratri</th><th className="py-1 pr-3 font-medium">Month (purnimanta / amanta)</th><th className="py-1 pr-3 font-medium">Nishita puja</th><th className="py-1 pr-3 font-medium">Chaturdashi begins</th><th className="py-1 pr-3 font-medium">Chaturdashi ends</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.dateISO} className="border-t border-brand-line text-brand-ink align-top" data-date={r.dateISO}>
                  <td className="py-1.5 pr-3 whitespace-nowrap font-medium">{dayLabel(r.dateISO, 'en')}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{r.maha || r.monthPurnimanta === 'Shravana' ? <strong>{r.label}</strong> : r.label}</td>
                  <td className="py-1.5 pr-3">{r.monthPurnimanta} / {r.month} Krishna</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{istTime(r.nishita[0])}–{istTime(r.nishita[1])}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{stamp(r.tithiStart, 'en')}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{stamp(r.tithiEnd, 'en')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollTable>
        <p className="text-xs text-brand-muted !mt-3">Computed by BornClock’s festival engine from real Sun and Moon positions for New Delhi: the vrat day is the night whose Nishita kaal (the midnight muhurta, one fifteenth of the night centred on midnight) is covered by Krishna Chaturdashi. The Nishita window runs into the early hours of the next calendar day. The dates match Drik Panchang’s 2027 list. <Link to="/accuracy/" className="underline">How we check our dates →</Link></p>

        <H2 id="special">The Shivratris to know in 2027</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          {maha && <p><strong>Maha Shivratri</strong> — {dayLabel(maha.dateISO, 'en')}. The great Shivratri of the year, on Phalguna Krishna Chaturdashi (Magha in the amanta calendar). Its timings and how the night is kept are on the <Link to="/festivals/2027/mahashivratri/" className="underline">Mahashivratri 2027</Link> page; the Pradosh the evening before is often called Maha Pradosh.</p>}
          {sawan && <p><strong>Sawan Shivratri</strong> — {dayLabel(sawan.dateISO, 'en')}. The Shivratri of the holy month of Shravana (Sawan) in the North Indian calendar. It is the day many Kanwar pilgrims offer the Ganga water they have carried to a Shiva temple, and is the second most popular Shivratri after Maha Shivratri.</p>}
          {mondays.length > 0 && <p><strong>Shivratri on a Monday</strong> — {list(mondays)}. Monday (Somvar) is already Shiva’s day, so families who keep a Somvar vrat often give these two extra attention. The way the vrat is kept does not change.</p>}
          <p>The year has {rows.length} Shivratris rather than twelve because twelve lunar months are about eleven days shorter than the calendar year{sameMonth.length > 0 ? <>, so {list(sameMonth.map(r => MONTH_LONG[Number(r.dateISO.slice(5, 7)) - 1]))} gets two ({list(rows.filter(x => sameMonth.some(y => y.dateISO.slice(0, 7) === x.dateISO.slice(0, 7))).map(x => short(x.dateISO)))})</> : ''}.</p>
        </div>

        <H2 id="about">What Masik Shivratri is</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          <p>Masik Shivratri — “the monthly night of Shiva” — is kept on Chaturdashi, the fourteenth lunar day of the waning fortnight (Krishna paksha), the night before the new moon. It is the darkest stretch of the lunar month, and in Shaiva tradition the night of Shiva stands for turning inward and moving past darkness and ignorance.</p>
          <p>It is a quiet, home-based observance for most people: a light fast during the day, a lamp and a few offerings to a Shiva lingam or picture at night, and the mantra “Om Namah Shivaya”. Temples hold abhishek (the bathing of the lingam) through the night, especially in the Nishita hour. The legends of Shivratri, the full Mahashivratri katha and the puja steps are on our <Link to="/vrat/mahashivratri/" className="underline">Mahashivratri vrat katha and puja vidhi</Link> page — the same vidhi is followed, in a simpler form, every month.</p>
        </div>

        <H2 id="rule">How the date is decided</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          <p>Most observances are dated by the tithi running at sunrise. Shivratri is dated by midnight instead. A tithi is not a calendar day — it starts at any hour and lasts about 19 to 26 hours — so the engine computes the exact start and end of Krishna Chaturdashi from the Sun and Moon positions, then checks it against the Nishita kaal of each candidate night in New Delhi. Nishita is the midnight muhurta: one fifteenth of the night, centred on the midpoint between sunset and the next sunrise, so it is not exactly 00:00 by the clock. The night whose Nishita sits inside Chaturdashi is Shivratri.</p>
          <p>This is why the “Chaturdashi begins” column often shows the evening of the vrat date: Chaturdashi starts that evening, covers midnight, and runs into the next day. It is also why a Shivratri near the boundary can be on a different date abroad — in the UK or North America the night may fall a day earlier than in India. Always use the date for where you live.</p>
          <p>The months are given in both systems. North Indian (purnimanta) calendars begin each month after the full moon, so the waning fortnight carries the next month’s name — that is why the Phalguna Shivratri is Magha in the South and West Indian (amanta) calendar. The day is the same either way.</p>
        </div>

        <H2 id="observe">How to keep Masik Shivratri simply</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          <p>Nothing needs to be bought and no priest is required. A widely followed, simple way:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Morning:</strong> bathe and make a quiet resolution (sankalp) to keep the vrat. Keep a fruit-and-milk fast or eat one light sattvic meal, if your health allows.</li>
            <li><strong>Evening:</strong> light a lamp near a Shiva lingam or a picture of Shiva and Parvati. Visiting a Shiva temple at dusk is a good alternative to puja at home.</li>
            <li><strong>Around Nishita:</strong> offer water (or water mixed with a little milk), a few bel (bilva) leaves if you have them, and chant “Om Namah Shivaya” or the Mahamrityunjaya mantra. Read or listen to the Shivratri katha.</li>
            <li><strong>Next morning:</strong> break the fast after bathing. Sharing food with someone in need is a traditional way to close the vrat.</li>
          </ul>
          <p>If staying up to midnight is hard, an evening prayer is a complete observance on its own. Many people begin with Maha Shivratri or Sawan Shivratri and keep the monthly vrat from then on.</p>
        </div>

        <H2 id="faq">Masik Shivratri 2027 — questions</H2>
        <FaqList items={faq} testId="shivratri2027-faq" />

        <H2 id="more">More for 2027</H2>
        <LinkChips items={[
          { label: 'Mahashivratri 2027', to: '/festivals/2027/mahashivratri/' },
          { label: 'Mahashivratri katha & puja vidhi', to: '/vrat/mahashivratri/' },
          { label: 'Pradosh Vrat 2027', to: '/pradosh-vrat-2027/' },
          { label: 'Somvar vrat', to: '/vrat/somvar-vrat/' },
          { label: 'Amavasya 2027', to: '/amavasya-2027/' },
          { label: 'Ekadashi 2027', to: '/ekadashi-2027/' },
          { label: 'Hindu calendar 2027', to: '/hindu-calendar-2027/' },
          { label: 'Festival & vrat calendar 2027', to: '/festivals/2027/' },
          { label: 'Today’s Panchang', to: '/panchang/' },
        ]} />
        <p className="text-xs text-brand-muted !mt-6">Times are in IST for New Delhi ({weekday(rows[0].dateISO, 'en')} {short(rows[0].dateISO)} to {weekday(rows[rows.length - 1].dateISO, 'en')} {short(rows[rows.length - 1].dateISO)}). For another city the date is usually the same, but the Nishita window follows your local sunset and sunrise.</p>
      </section>
    </PajPage>
  );
}
