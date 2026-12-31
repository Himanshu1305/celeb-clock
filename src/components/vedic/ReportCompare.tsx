/**
 * Dec 2026 — "What's the difference?": the free Kundli, the Year-Ahead Report and the
 * Complete Kundli Report side by side. Rows describe what each one really contains today
 * (see docs/REPORT-OVERLAP.md); prices come from the one price module.
 */
import { krPriceLabel, paidPriceLabel, reportYear } from '@/lib/kundliReportPrice';

const ROWS = {
  en: (y: number) => [
    ['What it is for', 'Seeing and understanding your chart', `Planning ${y}, month by month`, 'Your whole life read in depth, placed in time'],
    ['What you get', 'Chart, planet positions, birth Panchang, a plain reading of career, money, relationships, wellbeing and family, doshas with remedies, and your running Dasha',
      `All 12 months of ${y}, each with work, money, relationships and wellbeing read separately, the dates that matter, what to do and what to hold off; best months for each part of life; months to be careful; Jupiter, Saturn, Rahu and Ketu for you; your birthday-year chart`,
      `Eight life chapters in depth (career, money, learning, travel, wellbeing, marriage, family); your next ten years, year by year; every yoga and when it acts; periods to be careful; your two best and two careful months of ${y}`],
    ['Looks ahead', 'A general view of the coming periods', `${y}, in the most detail`, `Ten years, with ${y} in brief`],
  ],
  hi: (y: number) => [
    ['किसके लिए', 'अपनी कुंडली देखने और समझने के लिए', `${y} की योजना, महीने-दर-महीने`, 'पूरा जीवन गहराई से, समय के साथ'],
    ['क्या मिलता है', 'कुंडली, ग्रहों की स्थिति, जन्म पंचांग, करियर, पैसे, रिश्तों, सेहत और परिवार की सरल जानकारी, दोष और उपाय, और चल रही दशा',
      `${y} के सभी 12 महीने — हर महीने काम, पैसा, रिश्ते और सेहत अलग-अलग, ख़ास तारीख़ें, क्या करें और क्या रोकें; हर क्षेत्र के सबसे अच्छे महीने; संभलकर चलने वाले महीने; आपके लिए गुरु, शनि, राहु और केतु; आपका वर्षफल`,
      `आठ अध्याय गहराई से (करियर, पैसा, पढ़ाई, यात्रा, सेहत, शादी, परिवार); अगले दस साल, साल-दर-साल; हर योग और वह कब असर दिखाता है; संभलकर चलने वाला समय; ${y} के दो सबसे अच्छे और दो संभलकर चलने वाले महीने`],
    ['आगे कितना देखती है', 'आने वाले समय की आम झलक', `${y}, सबसे विस्तार से`, `दस साल, ${y} संक्षेप में`],
  ],
} as const;
const HEAD = { en: ['', 'Free Kundli', 'Year-Ahead Report', 'Complete Kundli Report'], hi: ['', 'मुफ़्त कुंडली', 'सालाना रिपोर्ट', 'पूरी कुंडली रिपोर्ट'] } as const;

export function ReportCompare({ lang = 'en', currency = 'INR' }: { lang?: 'en' | 'hi'; currency?: 'INR' | 'USD' }) {
  const y = reportYear();
  const rows = ROWS[lang](y);
  const head = HEAD[lang].map((h, i) => (i === 2 ? `${y} ${h}` : h));
  const price = [lang === 'hi' ? 'कीमत' : 'Price', lang === 'hi' ? 'मुफ़्त' : 'Free', paidPriceLabel('year_report', currency), krPriceLabel(currency)];
  return (
    <div className="table-scroll" data-testid="report-compare">
      <table className="data-table" style={{ width: '100%', minWidth: 560 }}>
        <thead><tr>{head.map((h, i) => <th key={i} style={{ textAlign: 'left' }}>{h}</th>)}</tr></thead>
        <tbody>
          {[...rows, price].map((r, i) => (
            <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} style={{ textAlign: 'left', fontWeight: 600 }}>{c}</th> : <td key={j}>{c}</td>))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default ReportCompare;
