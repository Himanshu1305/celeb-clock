import { useState } from 'react';
import { Link } from '@/components/seo/CanonicalLink';
import { ToolLayout } from '@/components/central';
import { SEO } from '@/components/SEO';
import { PageFAQ } from '@/components/PageFAQ';
import { NumberGuide } from '@/components/numerology/NumberGuide';
import { CHALDEAN_LETTER_TABLE } from '@/lib/numerologyExtra';
import { NUMBER_KEYWORD, NUMBER_PLANET } from '@/lib/numerologyTools';

import { analyseBusinessName, compoundBasisNote, type BusinessNameResult } from '@/lib/numerologyTools';

export default function BusinessNameNumerologyPage() {
  const [name, setName] = useState('');
  const [result, setResult] = useState<BusinessNameResult | null>(null);

  const calc = () => {
    if (!name.trim()) return;
    setResult(analyseBusinessName(name));
  };

  const faqItems = [
    { question: 'How is a business-name number calculated?', answer: 'We add the Chaldean values of the letters in the business name, reduce to a single digit (1–9), and read that number by its ruling planet. We also show the two-digit "compound" number and its classical meaning where one exists.' },
    { question: 'Which numbers are "good" for business?', answer: 'The Chaldean tradition most often cites 1, 3, 5, 6 and 9 as supportive for enterprise — leadership, growth, trade, goodwill and reach. 4 and 8 are the numbers it asks you to approach with patience. This is a tradition, not a rule: plenty of large businesses carry every number.' },
    { question: 'Should I rename my company based on this?', answer: 'No tool should make that decision for you. A business name is a legal, branding and practical choice first. Use this as one more lens for reflection, not as a reason to rebrand — numerology is symbolic, not predictive.' },
    { question: 'Is this scientific?', answer: 'No. It is a symbolic tradition. Treat the result as a prompt for reflection, never a forecast of profit or loss.' },
  ];

  const verdictColor = result?.verdict === 'favourable' ? 'text-green-600' : result?.verdict === 'caution' ? 'text-amber-600' : 'text-foreground';

  return (
    <ToolLayout
      theme="mystic"
      testId="business-name-page"
      seo={<SEO
        title="Business Name Numerology — Chaldean Company Number | BornClock"
        description="Free business-name numerology calculator (Chaldean): your company name's number, its ruling planet and compound meaning, and which numbers the tradition favours for enterprise."
        keywords="business name numerology, company name number, chaldean business numerology, lucky business name"
        canonicalUrl="/business-name-numerology"
      />}
      breadcrumb={{ trail: [{ label: 'Mystic Corner', to: '/mystic-corner/' }, { label: 'Numerology', to: '/numerology/' }], current: 'Business Name' }}
      footer={{ tagline: 'Chaldean business-name numerology, honestly framed.', nav: [{ label: 'Name correction', to: '/name-correction/' }, { label: 'Chaldean numerology', to: '/chaldean-numerology/' }, { label: 'Mobile number', to: '/mobile-number-numerology/' }] }}
      eyebrow="Numerology"
      h1="Business Name Numerology"
      lead="Your company name's Chaldean number, its ruling planet and the compound meaning behind it — with an honest note on which numbers the tradition favours for enterprise."
    >
      <section className="section">
        <div className="container mx-auto px-4 py-6 max-w-3xl">
          <div className="rounded-xl border border-border p-4 mb-6">
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-sm flex-1 min-w-[200px]">
                <span className="block text-muted-foreground mb-1">Business name</span>
                <input data-testid="bn-name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Sunrise Traders" className="w-full rounded-lg border border-border px-3 py-2 bg-background text-foreground" />
              </label>
              <button data-testid="bn-calc" onClick={calc} className="bg-primary text-primary-foreground rounded-lg px-5 py-2 font-semibold">Analyse</button>
            </div>
          </div>

          {result && (
            <div data-testid="bn-result">
              <div className="rounded-2xl border border-primary/40 p-5 bg-gradient-to-br from-card to-muted/20 mb-6">
                <div className="text-xs text-muted-foreground mb-1">Business name number</div>
                <div className="text-4xl font-black text-primary mb-1">{result.root}</div>
                <div className="text-sm text-muted-foreground">Total {result.chaldean.total} · compound {result.compound} · ruled by {result.rootPlanet}</div>
                <div className={`font-semibold mt-2 capitalize ${verdictColor}`}>{result.verdict}</div>
                <p className="text-sm text-muted-foreground mt-1">{result.note}</p>
              </div>

              {result.compoundMeaning && (
                <div className="rounded-xl border border-border p-4 mb-6">
                  <div className="text-xs text-muted-foreground mb-1">Classical compound meaning (Chaldean / Cheiro tradition)</div>
                  <div className="font-semibold text-foreground">{result.compound} — {result.compoundMeaning.name}</div>
                  <p className="text-sm text-muted-foreground mt-1">{result.compoundMeaning.text}</p>
                  {result.compoundReading && <p className="text-xs text-muted-foreground mt-2">{compoundBasisNote(result.compoundReading)}</p>}
                </div>
              )}
            </div>
          )}

          <NumberGuide
            testId="bn-guide"
            how={{ title: 'How a business name is read', steps: [
              'Write the name exactly as customers will see it — on the board, the GST registration or the website.',
              'Give each letter its Chaldean value (table below) and add them up: that is the compound number.',
              'Reduce the compound to one digit: that is the business number, read by its ruling planet.',
              'The tradition most often counts 1, 3, 5, 6 and 9 as supportive for business, and asks for patience with 4 and 8.',
            ] }}
            example={{ title: 'Worked example: Sharma Sweets', lines: [
              'Letter values add up to 42 (the compound).',
              '4 + 2 = 6 → ruled by Venus: goodwill, care and harmony — one of the supportive business numbers in the tradition.',
            ] }}
            rowsTitle="What each business number is associated with"
            rows={[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => ({ n, planet: NUMBER_PLANET[n], text: NUMBER_KEYWORD[n] }))}
            extra={[
              { title: 'Chaldean letter values', text: CHALDEAN_LETTER_TABLE.map(r => `${r.value}: ${r.letters}`).join(' · ') },
              { title: 'Name, logo and registration come first', text: 'Check that the name is free to register (MCA name search, trademark search) and that the domain and social handles are available before thinking about numbers. If two good names are both available, numerology can be a fun tie-breaker — not the reason to pick a weaker name.' },
            ]}
          />

          <PageFAQ items={faqItems} />

          <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 text-center">
            <p className="text-muted-foreground mb-3">Check your personal name too.</p>
            <Link to="/name-correction/" className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-lg px-6 py-3 font-semibold">Name correction →</Link>
          </div>
        </div>
      </section>
    </ToolLayout>
  );
}
