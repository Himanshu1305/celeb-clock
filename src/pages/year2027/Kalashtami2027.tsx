/**
 * /kalashtami-2027 — every Masik Kalashtami of 2027 (Krishna Ashtami, the monthly day of Kaal
 * Bhairav) with the Ashtami start / end and New Delhi sunset (IST). Dates from the festival
 * engine (kalashtamiDays — Krishna Ashtami still running one ghati after pradosh kaal, the
 * Vratraj rule as Drik Panchang states it). Cross-checked 8 Dec 2026 against
 * toolninja.in/tools/kalashtami-dates (New Delhi) and festivalsdatetime.co.in's 2027 list
 * (India): all 12 dates equal, Ashtami times equal to the minute.
 */
import { useMemo } from 'react';
import { Link } from '@/components/seo/CanonicalLink';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { ScrollTable } from '@/components/ScrollTable';
import { kalashtamiDays, kalaWindowDelhi } from '@/lib/vedic/festivals';
import { dayLabel, istDay, istTime, stamp, weekday } from '@/lib/year2027/festivalData';
import { year2027Meta, p2027 } from '@/lib/year2027/meta.js';
import { H2, FaqList, LinkChips, YearJsonLd } from './parts';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (iso: string) => `${Number(iso.slice(8, 10))} ${MON[Number(iso.slice(5, 7)) - 1]}`;
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export function kalashtamiRows2027() {
  return kalashtamiDays(2027).map(r => ({
    ...r,
    label: r.bhairavJayanti ? 'Kalabhairav Jayanti' : `${r.monthPurnimanta} Kalashtami`,
    sunset: kalaWindowDelhi(r.dateISO, 'pradosh')[0],
    /** Ashtami began after sunset on the evening before — the dates some calendars list a day earlier. */
    lateStart: istDay(r.tithiStart) < r.dateISO && istTime(r.tithiStart) >= '18:00',
  }));
}

export default function Kalashtami2027() {
  const path = p2027.kalashtami;
  const meta = year2027Meta(path)!;
  const rows = useMemo(kalashtamiRows2027, []);
  const jayanti = rows.find(r => r.bhairavJayanti);
  const sunTue = rows.filter(r => ['Sunday', 'Tuesday'].includes(weekday(r.dateISO, 'en'))).map(r => `${short(r.dateISO)} (${weekday(r.dateISO, 'en')})`);
  const late = rows.filter(r => r.lateStart);
  const crumbs = [{ name: 'Hindu calendar 2027', path: '/hindu-calendar-2027' }, { name: 'Kalashtami 2027', path }];

  const faq = [
    { question: 'How many Kalashtamis are there in 2027?', answer: `${rows.length} Kalashtamis fall in 2027 (New Delhi): ${rows.map(r => short(r.dateISO)).join(', ')}. One of them${jayanti ? `, on ${short(jayanti.dateISO)},` : ''} is Kalabhairav Jayanti.` },
    { question: 'When is Kalabhairav Jayanti 2027?', answer: jayanti ? `${dayLabel(jayanti.dateISO, 'en')}. It is the Krishna Ashtami of Margashirsha in the North Indian (purnimanta) calendar — Kartika in the amanta calendar — and is kept as the day Kaal Bhairav appeared. Ashtami runs from ${stamp(jayanti.tithiStart, 'en')} to ${stamp(jayanti.tithiEnd, 'en')} (IST).` : 'Kalabhairav Jayanti does not fall inside calendar year 2027 in New Delhi.' },
    { question: 'Who is worshipped on Kalashtami?', answer: 'Kaal Bhairav (Kala Bhairava), a fierce, protective form of Shiva. He is honoured as the guardian (kotwal) of Kashi and as the lord of time (kala). Devotees pray to him for courage, discipline and protection.' },
    { question: 'Why is Kalashtami sometimes on Saptami by the calendar?', answer: 'Kalashtami is dated by the night, not the morning. The day chosen is the one whose night Krishna Ashtami covers. If Ashtami begins in the afternoon, that evening is Kalashtami even though the tithi at sunrise was still Saptami.' },
    { question: 'Is Kalashtami the same as Janmashtami?', answer: 'No. Both are on Krishna Ashtami, but Janmashtami is the one in Bhadrapada (North Indian calendar) for Lord Krishna. Every other monthly Krishna Ashtami is Kalashtami, for Kaal Bhairav. In August, the same Ashtami is kept by different families for one or the other, or both.' },
    { question: 'Do I have to fast on Kalashtami?', answer: 'No. A fast is common but optional. A lamp, a short prayer and feeding a dog or someone in need are a complete observance. Elders, children, anyone unwell, pregnant or on medication should not fast strictly.' },
  ];

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="kalashtami2027"
      seo={<SEO title={meta.title} description={meta.description} canonicalUrl={path} ogType="article" ogImage="https://bornclock.com/og/vedic.png" breadcrumbItems={crumbs} articleSchema={false} />}
      breadcrumb={{ trail: [{ label: 'Festivals', to: '/festivals/' }, { label: 'Hindu calendar 2027', to: '/hindu-calendar-2027/' }], current: 'Kalashtami 2027', edition: 'Vrat dates 2027' }}
      footer={{ tagline: 'Vrat dates computed from the real Sun and Moon.', nav: [{ label: 'Pradosh Vrat 2027', to: '/pradosh-vrat-2027/' }, { label: 'Ekadashi 2027', to: '/ekadashi-2027/' }, { label: 'Amavasya 2027', to: '/amavasya-2027/' }, { label: 'Hindu calendar 2027', to: '/hindu-calendar-2027/' }], note: 'Dates and times are for New Delhi (IST).' }}
    >
      <YearJsonLd headline={meta.title} description={meta.description} path={path} crumbs={crumbs} faq={faq} lang="en" />
      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">2027</span><h1 data-testid="kalashtami2027-h1">{meta.h1}</h1></div>
          <p>{rows.length} Kalashtami dates in 2027 — one every lunar month, on the night of Krishna Ashtami — with the Ashtami start and end and the evening sunset in IST for New Delhi.</p>
        </div>

        <ScrollTable>
          <table className="w-full text-sm" data-testid="kalashtami2027-table">
            <thead><tr className="text-left text-brand-muted"><th className="py-1 pr-3 font-medium">Date</th><th className="py-1 pr-3 font-medium">Kalashtami</th><th className="py-1 pr-3 font-medium">Month (purnimanta / amanta)</th><th className="py-1 pr-3 font-medium">Sunset</th><th className="py-1 pr-3 font-medium">Ashtami begins</th><th className="py-1 pr-3 font-medium">Ashtami ends</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.dateISO} className="border-t border-brand-line text-brand-ink align-top" data-date={r.dateISO}>
                  <td className="py-1.5 pr-3 whitespace-nowrap font-medium">{dayLabel(r.dateISO, 'en')}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{r.bhairavJayanti ? <strong>{r.label}</strong> : r.label}</td>
                  <td className="py-1.5 pr-3">{r.monthPurnimanta} / {r.month} Krishna</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{istTime(r.sunset)}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{stamp(r.tithiStart, 'en')}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{stamp(r.tithiEnd, 'en')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollTable>
        <p className="text-xs text-brand-muted !mt-3">Computed by BornClock’s festival engine from real Sun and Moon positions for New Delhi: the vrat day is the one on which Krishna Ashtami is still running one ghati (24 minutes) after pradosh kaal, the 2 hours 24 minutes after sunset — so that the tithi holds the night. All 12 dates and the Ashtami times match published New Delhi lists for 2027. <Link to="/accuracy/" className="underline">How we check our dates →</Link></p>

        <H2 id="special">The Kalashtamis to know in 2027</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          {jayanti && <p><strong>Kalabhairav Jayanti</strong> — {dayLabel(jayanti.dateISO, 'en')}. Also called Kaal Bhairav Ashtami or Bhairav Jayanti, this is the most important Kalashtami of the year: the day Kaal Bhairav is said to have appeared. It falls on Margashirsha Krishna Ashtami in the North Indian calendar (Kartika in the amanta calendar). Bhairav temples, above all the Kaal Bhairav temple in Varanasi and the Kal Bhairav temple in Ujjain, hold special worship through the day and night.</p>}
          {sunTue.length > 0 && <p><strong>Kalashtami on a Sunday or Tuesday</strong> — {list(sunTue)}. In many families Sunday and Tuesday are already days for Bhairav worship, so a Kalashtami on one of them is given extra attention. The way the day is kept does not change.</p>}
          {late.length > 0 && <p><strong>Close calls</strong> — on {list(late.map(r => short(r.dateISO)))}, Ashtami begins late on the previous evening ({list(late.map(r => stamp(r.tithiStart, 'en')))}). The next night is the one Ashtami holds after pradosh, so that is the date given here, and most lists agree; a few calendars that test only at midnight give the earlier date. If your family or temple follows a local Panchang, go by it.</p>}
        </div>

        <H2 id="about">What Kalashtami is</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          <p>Kalashtami — also called Masik Kalashtami or Kala Ashtami — is kept every lunar month on Ashtami, the eighth lunar day of the waning fortnight (Krishna paksha). It is dedicated to Kaal Bhairav, a fierce form of Shiva. “Kala” means both time and black: Bhairav is the lord of time, the one even time answers to, and he is usually shown dark-skinned, carrying a trident and a staff, with a dog as his companion.</p>
          <p>The best-known story comes from the Shiva Purana. When Brahma, in a moment of pride, claimed to be greater than Shiva, Bhairav appeared from Shiva and cut off Brahma’s fifth head. To atone, Bhairav wandered with the skull until he reached Kashi (Varanasi), where it fell from his hand. He stayed on as the city’s guardian — its kotwal — which is why pilgrims to Varanasi traditionally visit the Kaal Bhairav temple. The story is read as a lesson about humility: pride is cut down, and protection follows those who are honest.</p>
          <p>For most people Kalashtami is a quiet, home-based observance. The focus is on courage, discipline and letting go of fear, not on rituals that cost money.</p>
        </div>

        <H2 id="rule">How the date is decided</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          <p>Most observances follow the tithi running at sunrise. Kalashtami follows the night instead, because Bhairav is worshipped after dark. The Vratraj, a classical text on vrats, says the fast is kept on the day Ashtami prevails at night; Drik Panchang applies this by requiring Ashtami to last at least one ghati beyond pradosh kaal (the evening after sunset). BornClock uses the same test.</p>
          <p>A tithi is not a calendar day — it can start at any hour and lasts about 19 to 26 hours — so the engine computes the exact start and end of Krishna Ashtami from the Sun and Moon positions, then checks it against the evening of each candidate day in New Delhi. That is why the “Ashtami begins” column can show the morning of the vrat date, or even the evening before. It is also why the date can differ by a day in another country: always use a list for where you live.</p>
          <p>Months are given in both systems. North Indian (purnimanta) calendars start each month after the full moon, so the waning fortnight carries the next month’s name — the Kalabhairav Jayanti of Margashirsha is Kartika in the South and West Indian (amanta) calendar. The day is the same.</p>
        </div>

        <H2 id="observe">How to keep Kalashtami simply</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          <p>Nothing needs to be bought and no priest is required. A widely followed, simple way:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Morning:</strong> bathe and make a quiet resolution (sankalp). Keep a light fast or eat simple sattvic food, if your health allows.</li>
            <li><strong>Evening or night:</strong> light a lamp — traditionally with mustard oil — before a picture of Kaal Bhairav or Shiva, or visit a Bhairav or Shiva temple. Chant “Om Kalabhairavaya Namah” or read the Kalabhairava Ashtakam of Adi Shankaracharya.</li>
            <li><strong>Feed a dog:</strong> the dog is Bhairav’s companion, so giving food to a street dog is one of the most loved Kalashtami customs. Feeding anyone in need counts just as much.</li>
            <li><strong>Next morning:</strong> break the fast after bathing.</li>
          </ul>
          <p>Many people begin with Kalabhairav Jayanti and keep the monthly day from then on. If staying up is hard, an evening lamp and prayer are a complete observance on their own.</p>
        </div>

        <H2 id="faq">Kalashtami 2027 — questions</H2>
        <FaqList items={faq} testId="kalashtami2027-faq" />

        <H2 id="more">More for 2027</H2>
        <LinkChips items={[
          { label: 'Pradosh Vrat 2027', to: '/pradosh-vrat-2027/' },
          { label: 'Janmashtami 2027', to: '/festivals/2027/janmashtami/' },
          { label: 'Mahashivratri 2027', to: '/festivals/2027/mahashivratri/' },
          { label: 'Amavasya 2027', to: '/amavasya-2027/' },
          { label: 'Ekadashi 2027', to: '/ekadashi-2027/' },
          { label: 'Purnima 2027', to: '/purnima-2027/' },
          { label: 'Hindu calendar 2027', to: '/hindu-calendar-2027/' },
          { label: 'Festival & vrat calendar 2027', to: '/festivals/2027/' },
          { label: 'Today’s Panchang', to: '/panchang/' },
        ]} />
        <p className="text-xs text-brand-muted !mt-6">Times are in IST for New Delhi ({weekday(rows[0].dateISO, 'en')} {short(rows[0].dateISO)} to {weekday(rows[rows.length - 1].dateISO, 'en')} {short(rows[rows.length - 1].dateISO)}). For another city the date is usually the same, but sunset and the evening test follow your local time.</p>
      </section>
    </PajPage>
  );
}
