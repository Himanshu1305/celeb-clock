/**
 * Dec 2026 (Prokerala-parity): the birth Panchang — weekday, Tithi, Nakshatra, Yoga, Karana — with a
 * plain meaning for each, the Hindu month and Vikram Samvat of birth, and Gana / Yoni / Nadi / Varna.
 * Plus the Sudarshana Chakra: the chart read from the Lagna, the Moon and the Sun together.
 */
import { computeAvakahada } from '@/lib/vedic/avakahada';
import { getNakshatraMeaning } from '@/lib/vedic/nakshatraMeanings';
import { WEEKDAY_MEANING, tithiMeaning, yogaMeaning, karanaMeaning } from '@/lib/vedic/birthPanchangMeanings';
import { TermTip } from '@/components/vedic/TermTip';

const WD_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WD_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const SHORT: Record<string, string> = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
const HOUSE_THEME = ['self & body', 'money & family', 'courage & siblings', 'home & mother', 'children & learning', 'work & health', 'marriage & partners', 'change & hidden matters', 'luck & dharma', 'career & status', 'gains & friends', 'spending & rest'];
const HOUSE_THEME_HI = ['स्वयं और शरीर', 'धन और परिवार', 'साहस और भाई-बहन', 'घर और माता', 'संतान और पढ़ाई', 'काम और सेहत', 'विवाह और साझेदार', 'बदलाव', 'भाग्य और धर्म', 'करियर और पद', 'लाभ और मित्र', 'खर्च और आराम'];
const NATURAL_GOOD = ['Jupiter', 'Venus', 'Mercury', 'Moon'];

interface Planet { name: string; longitude: number }
interface Samvat { vikramSamvat: number; shakaSamvat: number; amanta: string; purnimanta: string; paksha: string }

export function BirthPanchangCard({ sun, moon, lagnaSignIndex, dob, lang = 'en', samvat, planets }: {
  sun: number; moon: number; lagnaSignIndex: number; dob: string; lang?: 'en' | 'hi'; samvat?: Samvat | null; planets?: Planet[];
}) {
  const a = computeAvakahada({ sun, moon, lagnaSignIndex });
  const [y, m, d] = dob.split('-').map(Number);
  const wd = Number.isFinite(y) ? new Date(Date.UTC(y, m - 1, d)).getUTCDay() : -1;
  const hi = lang === 'hi';
  const L = (x: { en: string; hi: string } | null | undefined) => (x ? (hi ? x.hi : x.en) : null);
  const nak = getNakshatraMeaning(a.nakshatra);
  const rows: Array<{ k: React.ReactNode; v: string; meaning?: string | null }> = [
    { k: hi ? 'जन्म का वार' : 'Weekday', v: wd >= 0 ? (hi ? WD_HI[wd] : WD_EN[wd]) : '—', meaning: wd >= 0 ? L(WEEKDAY_MEANING[wd]) : null },
    { k: <TermTip id="tithi">{hi ? 'तिथि' : 'Tithi'}</TermTip>, v: `${a.paksha} ${a.tithi}`, meaning: L(tithiMeaning(a.tithi)) },
    { k: <TermTip id="nakshatra">{hi ? 'नक्षत्र' : 'Nakshatra'}</TermTip>, v: `${a.nakshatra} · ${hi ? 'चरण' : 'pada'} ${a.pada}`,
      meaning: nak ? (hi ? `देवता: ${nak.deity.split(' (')[0]}` : `Deity: ${nak.deity}. ${nak.meaning}`) : null },
    { k: hi ? 'योग' : 'Yoga', v: a.yoga, meaning: L(yogaMeaning(a.yoga)) },
    { k: hi ? 'करण' : 'Karana', v: a.karana, meaning: L(karanaMeaning(a.karana)) },
  ];
  const small: Array<[React.ReactNode, string]> = [
    [<TermTip key="g" id="gana">{hi ? 'गण' : 'Gana'}</TermTip>, a.gana],
    [hi ? 'योनि' : 'Yoni', a.yoni],
    [<TermTip key="na" id="nadi">{hi ? 'नाड़ी' : 'Nadi'}</TermTip>, a.nadi],
    [hi ? 'वर्ण' : 'Varna', a.varna],
    [hi ? 'नाम का अक्षर' : 'Name syllable', `${a.nameAlphabet.en} (${a.nameAlphabet.hi})`],
    ...(samvat ? [[hi ? 'विक्रम संवत' : 'Vikram Samvat', String(samvat.vikramSamvat)] as [string, string],
      [hi ? 'हिंदू माह' : 'Hindu month', `${samvat.amanta} (${hi ? 'अमांत' : 'Amanta'}) / ${samvat.purnimanta} (${hi ? 'पूर्णिमांत' : 'Purnimanta'})`] as [string, string]] : []),
  ];

  // Sudarshana Chakra: houses counted from the Lagna, the Moon and the Sun.
  const sunSign = Math.floor(((sun % 360) + 360) % 360 / 30), moonSign = Math.floor(((moon % 360) + 360) % 360 / 30);
  const signOf = (p: Planet) => Math.floor(((p.longitude % 360) + 360) % 360 / 30);
  const inSign = (s: number) => (planets ?? []).filter(p => signOf(p) === s).map(p => SHORT[p.name] ?? p.name).join(' ');
  const goodIn = (s: number) => (planets ?? []).filter(p => signOf(p) === s && NATURAL_GOOD.includes(p.name)).length;
  const strongHouses: number[] = [];
  if (planets?.length) for (let h = 0; h < 12; h++) {
    const n = [lagnaSignIndex, moonSign, sunSign].filter(base => goodIn((base + h) % 12) > 0).length;
    if (n >= 2) strongHouses.push(h + 1);
  }

  return (
    <div data-testid="kundali-birth-panchang" className="rounded-xl border border-border p-4" style={{ marginTop: 16 }}>
      <div className="font-semibold text-foreground" style={{ marginBottom: 6 }}>{hi ? 'जन्म के समय का पंचांग — और इसका अर्थ' : 'Your birth Panchang — and what it says'}</div>
      <dl className="space-y-2 text-sm">
        {rows.map((r, i) => (
          <div key={i} data-testid={`kundali-bp-row-${i}`}>
            <dt className="inline font-semibold text-foreground">{r.k}: </dt>
            <dd className="inline text-foreground">{r.v}</dd>
            {r.meaning && <p className="text-muted-foreground" style={{ marginTop: 2 }}>{r.meaning}</p>}
          </div>
        ))}
      </dl>
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 text-sm" style={{ marginTop: 10 }}>
        {small.map(([k, v], i) => (
          <div key={i}>
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="font-medium text-foreground" data-testid={`kundali-bp-${i}`}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground" style={{ marginTop: 8 }}>
        {hi ? 'गण, योनि और नाड़ी वही मान हैं जिनसे कुंडली मिलान होता है। पूरा अवकहड़ा चक्र नीचे “विस्तृत विवरण” में है।'
          : 'Gana, Yoni and Nadi are the same values used in Kundli matching. The full Avkahada Chakra is in the chart details below.'}
      </p>

      {planets && planets.length > 0 && (
        <details data-testid="kundali-sudarshana" className="mt-3">
          <summary className="cursor-pointer font-semibold text-foreground">{hi ? 'सुदर्शन चक्र — लग्न, चंद्र और सूर्य से आपकी कुंडली' : 'Sudarshana Chakra — your chart from the Lagna, the Moon and the Sun'}</summary>
          <p className="text-sm text-muted-foreground" style={{ margin: '6px 0' }}>
            {hi ? 'एक ही कुंडली को तीन जगह से पढ़ा जाता है: लग्न (शरीर), चंद्र (मन) और सूर्य (आत्मा)। जो भाव तीनों में से कम से कम दो में शुभ ग्रह से भरा हो, वह जीवन का मज़बूत क्षेत्र माना जाता है।'
              : 'The same chart read from three starting points — the Lagna (body), the Moon (mind) and the Sun (soul). A house that holds a benefic planet in at least two of the three is read as a strong area of life.'}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-foreground">
                <th className="py-1 pr-2">{hi ? 'भाव' : 'House'}</th>
                <th className="py-1 pr-2">{hi ? 'लग्न से' : 'From Lagna'}</th>
                <th className="py-1 pr-2">{hi ? 'चंद्र से' : 'From Moon'}</th>
                <th className="py-1">{hi ? 'सूर्य से' : 'From Sun'}</th>
              </tr></thead>
              <tbody>
                {Array.from({ length: 12 }, (_, h) => (
                  <tr key={h} className={`border-t border-border ${strongHouses.includes(h + 1) ? 'bg-emerald-50' : ''}`} data-testid={`kundali-sudarshana-row-${h + 1}`}>
                    <td className="py-1 pr-2 text-foreground">{h + 1} · {hi ? HOUSE_THEME_HI[h] : HOUSE_THEME[h]}</td>
                    {[lagnaSignIndex, moonSign, sunSign].map((base, j) => {
                      const s = (base + h) % 12;
                      return <td key={j} className="py-1 pr-2">{SIGNS[s]}{inSign(s) ? <strong className="text-foreground"> · {inSign(s)}</strong> : ''}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm" style={{ marginTop: 6 }} data-testid="kundali-sudarshana-summary">
            {strongHouses.length
              ? (hi ? `मज़बूत क्षेत्र (कम से कम दो में शुभ ग्रह): ${strongHouses.map(h => `${h} (${HOUSE_THEME_HI[h - 1]})`).join(', ')}।`
                : `Strong areas (a benefic in at least two of the three charts): ${strongHouses.map(h => `house ${h} (${HOUSE_THEME[h - 1]})`).join(', ')}.`)
              : (hi ? 'किसी भाव में तीनों में से दो जगह शुभ ग्रह नहीं है — मज़बूती पूरी कुंडली में बँटी हुई है।' : 'No house holds a benefic in two of the three charts — strength is spread across the chart.')}
          </p>
        </details>
      )}
    </div>
  );
}
