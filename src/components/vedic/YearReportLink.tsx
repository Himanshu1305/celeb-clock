/**
 * Dec 2026 — one contextual line from a timing tool (Varshphal, Dasha, Sade Sati) to the
 * Year-Ahead Report sample. Says what the report adds over the free tool, in one sentence.
 */
import { Link } from '@/components/seo/CanonicalLink';
import { reportYear } from '@/lib/kundliReportPrice';

const LINE = {
  varshphal: ['Your Varshphal shows the shape of the year. The Year-Ahead Report reads every month of', 'for work, money, relationships and wellbeing, from the same birth details.'],
  dasha: ['Your Dasha shows which period you are in. The Year-Ahead Report turns that into a month-by-month reading of', 'with dates, what to do and what to hold off.'],
  sadesati: ['Sade Sati is one part of the picture. The Year-Ahead Report reads it together with your Dasha and the other transits for every month of', '.'],
} as const;

export function YearReportLink({ from, lang = 'en' }: { from: keyof typeof LINE; lang?: 'en' | 'hi' }) {
  const y = reportYear();
  const hi = lang === 'hi';
  return (
    <section className="section" data-testid="year-report-link">
      <p>
        {hi
          ? `यह टूल मुफ़्त है और मुफ़्त रहेगा। सालाना रिपोर्ट ${y} का हर महीना अलग से पढ़ती है — काम, पैसा, रिश्ते और सेहत — उसी जन्म की जानकारी से। `
          : `${LINE[from][0]} ${y}${LINE[from][1] === '.' ? '.' : ` ${LINE[from][1]}`} `}
        <Link className="textlink underline" to={hi ? '/hi/year-ahead-report/' : '/year-ahead-report/'}>{hi ? 'पूरी सैंपल रिपोर्ट देखें →' : 'See a full sample report →'}</Link>
      </p>
    </section>
  );
}
export default YearReportLink;
