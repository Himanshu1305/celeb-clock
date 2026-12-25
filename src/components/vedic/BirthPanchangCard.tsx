/**
 * Dec 2026 (Prokerala-parity): the birth Panchang — weekday, Tithi, Nakshatra, Yoga, Karana — plus
 * Gana / Yoni / Nadi / Varna, shown up front in the Kundli result (it was only inside the closed
 * "advanced" section). Same engine as the Avkahada Chakra (src/lib/vedic/avakahada.ts).
 */
import { computeAvakahada } from '@/lib/vedic/avakahada';
import { TermTip } from '@/components/vedic/TermTip';

const WD_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WD_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];

export function BirthPanchangCard({ sun, moon, lagnaSignIndex, dob, lang = 'en' }: { sun: number; moon: number; lagnaSignIndex: number; dob: string; lang?: 'en' | 'hi' }) {
  const a = computeAvakahada({ sun, moon, lagnaSignIndex });
  const [y, m, d] = dob.split('-').map(Number);
  const wd = Number.isFinite(y) ? new Date(Date.UTC(y, m - 1, d)).getUTCDay() : -1;
  const hi = lang === 'hi';
  const rows: Array<[React.ReactNode, string]> = [
    [hi ? 'जन्म का वार' : 'Weekday', wd >= 0 ? (hi ? WD_HI[wd] : WD_EN[wd]) : '—'],
    [<TermTip key="t" id="tithi">{hi ? 'तिथि' : 'Tithi'}</TermTip>, `${a.paksha} ${a.tithi}`],
    [<TermTip key="n" id="nakshatra">{hi ? 'नक्षत्र' : 'Nakshatra'}</TermTip>, `${a.nakshatra} · ${hi ? 'चरण' : 'pada'} ${a.pada}`],
    [hi ? 'योग' : 'Yoga', a.yoga],
    [hi ? 'करण' : 'Karana', a.karana],
    [<TermTip key="g" id="gana">{hi ? 'गण' : 'Gana'}</TermTip>, a.gana],
    [hi ? 'योनि' : 'Yoni', a.yoni],
    [<TermTip key="na" id="nadi">{hi ? 'नाड़ी' : 'Nadi'}</TermTip>, a.nadi],
    [hi ? 'वर्ण' : 'Varna', a.varna],
    [hi ? 'नाम का अक्षर' : 'Name syllable', `${a.nameAlphabet.en} (${a.nameAlphabet.hi})`],
  ];
  return (
    <div data-testid="kundali-birth-panchang" className="rounded-xl border border-border p-4" style={{ marginTop: 16 }}>
      <div className="font-semibold text-foreground" style={{ marginBottom: 6 }}>{hi ? 'जन्म के समय का पंचांग' : 'Your birth Panchang'}</div>
      <dl className="grid grid-cols-2 sm:grid-cols-5 gap-x-4 gap-y-2 text-sm">
        {rows.map(([k, v], i) => (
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
    </div>
  );
}
