/**
 * /sankashti-chaturthi-2027 — every Sankashti Chaturthi of 2027 with the month's Ganesha
 * name, the New Delhi moonrise and the Krishna Chaturthi start / end (IST). Dates from the
 * festival engine (sankashtiDays — the same rule and dates as the /festivals/2027 calendar's
 * "Sankashti Chaturthi" rows); the moonrise from moonriseDelhi (the time the
 * /vrat/sankashti-chaturthi/ page shows); the names from the vrat pages' SANKASHTI_FORM.
 */
import { useMemo } from 'react';
import { Link } from '@/components/seo/CanonicalLink';
import { PajPage } from '@/components/central';
import { SEO } from '@/components/SEO';
import { ScrollTable } from '@/components/ScrollTable';
import { sankashtiDays, type SankashtiDay } from '@/lib/vedic/festivals';
import { moonriseDelhi } from '@/lib/vedic/vrats/next';
import { SANKASHTI_FORM } from '@/lib/daily/kinds/vratTemplate';
import { dayLabel, istTime, stamp, weekday } from '@/lib/year2027/festivalData';
import { year2027Meta, p2027 } from '@/lib/year2027/meta.js';
import { H2, FaqList, LinkChips, YearJsonLd } from './parts';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (iso: string) => `${Number(iso.slice(8, 10))} ${MON[Number(iso.slice(5, 7)) - 1]}`;
const dow = (iso: string) => new Date(iso + 'T12:00:00Z').getUTCDay();
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

interface Row extends SankashtiDay {
  /** Ganesha form of the month, e.g. "Lambodara". */
  form: string;
  moonrise: number;
  angaraki: boolean;
  /** Other name the same day is known by (Sakat Chauth, Karwa Chauth, Bahula Chaturthi). */
  alsoKnown: string | null;
}

/** Amanta month of the Krishna paksha → other observance kept on the same Chaturthi. */
const ALSO_KNOWN: Record<string, string> = {
  Pausha: 'Sakat Chauth',
  Shravana: 'Bahula Chaturthi',
  Ashwina: 'Karwa Chauth',
};

export function sankashtiRows2027(): Row[] {
  return sankashtiDays(2027).map(r => ({
    ...r,
    form: SANKASHTI_FORM[r.month]?.en ?? '',
    moonrise: moonriseDelhi(r.dateISO),
    angaraki: dow(r.dateISO) === 2,
    alsoKnown: ALSO_KNOWN[r.month] ?? null,
  }));
}

export default function SankashtiChaturthi2027() {
  const path = p2027.sankashti;
  const meta = year2027Meta(path)!;
  const rows = useMemo(sankashtiRows2027, []);
  const angaraki = rows.filter(r => r.angaraki);
  const sakat = rows.find(r => r.month === 'Pausha');
  const karwa = rows.find(r => r.month === 'Ashwina');
  const earliest = rows.reduce((a, b) => (istTime(a.moonrise) < istTime(b.moonrise) ? a : b));
  const latest = rows.reduce((a, b) => (istTime(a.moonrise) > istTime(b.moonrise) ? a : b));
  // A Chaturthi that is not running at moonrise on its vrat day (a short tithi between two moonrises).
  const edge = rows.find(r => !(r.tithiStart <= r.moonrise && r.tithiEnd > r.moonrise));
  const crumbs = [{ name: 'Hindu calendar 2027', path: '/hindu-calendar-2027' }, { name: 'Sankashti Chaturthi 2027', path }];

  const faq = [
    { question: 'How many Sankashti Chaturthis are there in 2027?', answer: `${rows.length} Sankashti Chaturthis fall in 2027 (New Delhi), one after each full moon: ${rows.map(r => short(r.dateISO)).join(', ')}.` },
    { question: 'When is Angaraki Chaturthi in 2027?', answer: angaraki.length ? `A Sankashti that falls on a Tuesday is called Angaraki (Angarki) Chaturthi. In 2027 that happens ${angaraki.length === 1 ? 'once' : `${angaraki.length} times`}: ${list(angaraki.map(r => `${dayLabel(r.dateISO, 'en')} (${r.form} Sankashti)`))}.` : 'No Sankashti Chaturthi falls on a Tuesday in 2027, so there is no Angaraki Chaturthi this year.' },
    { question: 'When is Sakat Chauth 2027?', answer: sakat ? `Sakat Chauth — the Magha Krishna Chaturthi of North Indian calendars, also called Lambodara Sankashti or Til Chauth — is on ${dayLabel(sakat.dateISO, 'en')}. Moonrise in New Delhi is at about ${istTime(sakat.moonrise)}.` : 'Sakat Chauth does not fall in 2027.' },
    { question: 'What time is moonrise on Sankashti Chaturthi?', answer: `It changes every month. In New Delhi in 2027 it ranges from about ${istTime(earliest.moonrise)} (${short(earliest.dateISO)}) to about ${istTime(latest.moonrise)} (${short(latest.dateISO)}). The table gives each one. In other cities moonrise can be several minutes to half an hour different, so check a local Panchang for your town.` },
    { question: 'Is Sankashti the same as Vinayaka Chaturthi?', answer: 'No. Sankashti is the Chaturthi of the waning moon (Krishna paksha), after the full moon, and the fast ends at moonrise. Vinayaka Chaturthi is the Chaturthi of the waxing moon (Shukla paksha), after the new moon, and its puja is at midday. Ganesh Chaturthi in Bhadrapada is the biggest Vinayaka Chaturthi of the year.' },
    { question: 'Do I have to fast all day without food?', answer: 'No. Many people eat fruit, milk or a single light meal, and many simply do the evening puja. Children, elders, anyone unwell, pregnant or on regular medication should not fast strictly. The prayer and the Moon offering are what the day is about.' },
  ];

  return (
    <PajPage
      theme="vedic"
      variant="editorial"
      testId="sankashti2027"
      seo={<SEO title={meta.title} description={meta.description} canonicalUrl={path} ogType="article" ogImage="https://bornclock.com/og/vedic.png" breadcrumbItems={crumbs} articleSchema={false} />}
      breadcrumb={{ trail: [{ label: 'Festivals', to: '/festivals/' }, { label: 'Hindu calendar 2027', to: '/hindu-calendar-2027/' }], current: 'Sankashti Chaturthi 2027', edition: 'Vrat dates 2027' }}
      footer={{ tagline: 'Vrat dates computed from the real Sun and Moon.', nav: [{ label: 'Ekadashi 2027', to: '/ekadashi-2027/' }, { label: 'Pradosh Vrat 2027', to: '/pradosh-vrat-2027/' }, { label: 'Purnima 2027', to: '/purnima-2027/' }, { label: 'Hindu calendar 2027', to: '/hindu-calendar-2027/' }], note: 'Dates and times are for New Delhi (IST).' }}
    >
      <YearJsonLd headline={meta.title} description={meta.description} path={path} crumbs={crumbs} faq={faq} lang="en" />
      <section className="section">
        <div className="section-head">
          <div><span className="eyebrow">2027</span><h1 data-testid="sankashti2027-h1">{meta.h1}</h1></div>
          <p>{rows.length} Sankashti Chaturthi dates in 2027 — one a month, on the fourth lunar day after the full moon — with the name Ganesha is worshipped under that month, the moonrise time and the Chaturthi start and end in IST for New Delhi.</p>
        </div>

        <ScrollTable>
          <table className="w-full text-sm" data-testid="sankashti2027-table">
            <thead><tr className="text-left text-brand-muted"><th className="py-1 pr-3 font-medium">Date</th><th className="py-1 pr-3 font-medium">Sankashti</th><th className="py-1 pr-3 font-medium">Month</th><th className="py-1 pr-3 font-medium">Moonrise</th><th className="py-1 pr-3 font-medium">Chaturthi begins</th><th className="py-1 pr-3 font-medium">Chaturthi ends</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.dateISO} className="border-t border-brand-line text-brand-ink align-top" data-date={r.dateISO}>
                  <td className="py-1.5 pr-3 whitespace-nowrap font-medium">{dayLabel(r.dateISO, 'en')}</td>
                  <td className="py-1.5 pr-3">
                    {r.form} Sankashti
                    {r.angaraki && <span className="block text-xs text-brand-muted">Angaraki (Tuesday)</span>}
                    {r.alsoKnown && <span className="block text-xs text-brand-muted">also {r.alsoKnown}</span>}
                  </td>
                  <td className="py-1.5 pr-3">{r.monthPurnimanta === r.month ? `${r.month} Krishna` : `${r.monthPurnimanta} Krishna (purnimanta) / ${r.month} (amanta)`}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{istTime(r.moonrise)}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{stamp(r.tithiStart, 'en')}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{stamp(r.tithiEnd, 'en')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollTable>
        <p className="text-xs text-brand-muted !mt-3">Computed by BornClock’s festival engine from real Sun and Moon positions for New Delhi: the vrat day is the one on which Krishna-paksha Chaturthi is running at moonrise. All {rows.length} dates match Drik Panchang’s 2027 list. <Link to="/accuracy/" className="underline">How we check our dates →</Link></p>

        <H2 id="about">What Sankashti Chaturthi is</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          <p>Sankashti Chaturthi — also called Sankatahara Chaturthi or Sankat Chauth — is a monthly fast and prayer to Lord Ganesha. “Sankashti” comes from <em>sankata</em>, difficulty, and the day is kept to ask Ganesha, the remover of obstacles, for an easier path through whatever is weighing on the family. It falls on Chaturthi, the fourth lunar day of Krishna paksha, the fortnight when the Moon is waning after Purnima. The fast lasts through the day and is broken at night, once the Moon has risen and been offered water.</p>
          <p>Each month Ganesha is worshipped under a different name, which is why calendars call the January one Lambodara Sankashti, the February one Dwijapriya Sankashti and so on. The names, the puja steps and the Angaraki katha are on our <Link to="/vrat/sankashti-chaturthi/" className="underline">Sankashti Chaturthi vrat katha and puja vidhi</Link> page.</p>
        </div>

        <H2 id="special">The special Sankashtis of 2027</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          <p><strong>Angaraki Chaturthi.</strong> When Sankashti falls on a Tuesday it is called Angaraki (or Angarki) Chaturthi and is held to be the most auspicious of the year. Angaraka is a name of Mars, the planet that rules Tuesday. {angaraki.length ? <>In 2027 it falls on {list(angaraki.map(r => dayLabel(r.dateISO, 'en')))} ({list(angaraki.map(r => `${r.form} Sankashti`))}).</> : <>No Sankashti falls on a Tuesday in 2027.</>}</p>
          {sakat && <p><strong>Sakat Chauth.</strong> In North and Central India the Magha Krishna Chaturthi is Sakat Chauth (also Til Chauth or Tilkut Chauth), kept by mothers for their children’s well-being. Sesame-and-jaggery sweets are offered and shared, and arghya is given to the Moon at night. In 2027 it is on {dayLabel(sakat.dateISO, 'en')}, moonrise about {istTime(sakat.moonrise)} in New Delhi.</p>}
          {karwa && <p><strong>Karwa Chauth.</strong> The Kartika Krishna Chaturthi (purnimanta) is also the day of <Link to="/festivals/2027/karwa-chauth/" className="underline">Karwa Chauth 2027</Link>, {dayLabel(karwa.dateISO, 'en')}. Both fasts end at moonrise, so families that keep Sankashti every month and also keep Karwa Chauth observe them together that evening.</p>}
        </div>

        <H2 id="rule">How the date is decided</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          <p>Most Hindu observances follow the tithi running at sunrise. Sankashti is different: it follows the tithi running at <strong>moonrise</strong>, because the fast ends with the Moon. A tithi does not line up with a calendar day — it can begin at any hour and lasts roughly 19 to 26 hours — so the engine works out the exact start and end of each Krishna Chaturthi and the exact New Delhi moonrise on the days around it. The day on which Chaturthi is running when the Moon rises is the vrat day.</p>
          <p>That is why the “Chaturthi begins” column sometimes shows the evening before, or the early morning of, the vrat day. Once in a while Chaturthi is short and is not running at moonrise on either evening.{edge ? <> In 2027 this happens once: Chaturthi begins at {stamp(edge.tithiStart, 'en')}, after that evening’s moonrise, and ends at {stamp(edge.tithiEnd, 'en')}, before the next one. The calendar then keeps the day on which the tithi mostly falls, {dayLabel(edge.dateISO, 'en')}, which is also the date Drik Panchang gives.</> : null}</p>
          <p>The month names are shown in both systems. North Indian (purnimanta) calendars start each month after the full moon, so the waning fortnight carries the next month’s name; South and West Indian (amanta) calendars start each month after the new moon. The date is the same in both.</p>
        </div>

        <H2 id="observe">How to keep Sankashti simply</H2>
        <div className="space-y-3 text-brand-ink leading-relaxed">
          <p>Nothing has to be bought and no priest is needed. A simple way many families follow:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li><strong>Morning:</strong> bathe and make a quiet resolution (sankalp) to keep the vrat. Eat fruit and milk, or one light meal, if a full fast doesn’t suit you.</li>
            <li><strong>Evening:</strong> set a picture or small image of Ganesha on a clean spot, light a lamp, and offer what you have — durva grass, a flower, a modak or any simple sweet. Recite the Ganapati Atharvasheersha or just “Om Gan Ganapataye Namah”, and read or listen to the month’s katha.</li>
            <li><strong>At moonrise:</strong> look for the Moon, offer it water (arghya) with a little sandalwood or a flower, and pray.</li>
            <li><strong>After the offering:</strong> break the fast with a simple meal. Sharing the prasad with family or neighbours is part of the day.</li>
          </ul>
          <p>If clouds hide the Moon, follow your family’s custom — many simply complete the offering at the computed moonrise time facing east. If you cannot fast, the evening prayer on its own is a complete observance.</p>
        </div>

        <H2 id="faq">Sankashti Chaturthi 2027 — questions</H2>
        <FaqList items={faq} testId="sankashti2027-faq" />

        <H2 id="more">More for 2027</H2>
        <LinkChips items={[
          { label: 'Sankashti vrat katha & puja vidhi', to: '/vrat/sankashti-chaturthi/' },
          { label: 'Ganesh Chaturthi 2027', to: '/festivals/2027/ganesh-chaturthi/' },
          { label: 'Karwa Chauth 2027', to: '/festivals/2027/karwa-chauth/' },
          { label: 'Pradosh Vrat 2027', to: '/pradosh-vrat-2027/' },
          { label: 'Ekadashi 2027', to: '/ekadashi-2027/' },
          { label: 'Purnima 2027', to: '/purnima-2027/' },
          { label: 'Hindu calendar 2027', to: '/hindu-calendar-2027/' },
          { label: 'Festival & vrat calendar 2027', to: '/festivals/2027/' },
          { label: 'Today’s Panchang', to: '/panchang/' },
        ]} />
        <p className="text-xs text-brand-muted !mt-6">Times are in IST for New Delhi ({weekday(rows[0].dateISO, 'en')} {short(rows[0].dateISO)} to {weekday(rows[rows.length - 1].dateISO, 'en')} {short(rows[rows.length - 1].dateISO)}). For another city the date is usually the same, but the moonrise follows your local horizon.</p>
      </section>
    </PajPage>
  );
}
