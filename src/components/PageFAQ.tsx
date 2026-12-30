import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent } from '@/components/ui/card';
import { HelpCircle } from 'lucide-react';
import { pageFaqs, type FAQ } from '@/data/pageFaqs';
import { t, uiLangOf } from '@/lib/lang/chrome';

interface PageFAQProps {
  /** Pull FAQs from the shared pageFaqs map. Optional when `items` is provided. */
  slug?: keyof typeof pageFaqs;
  title?: string;
  /** Inline FAQ items (e.g. computed per date/sign). Takes precedence over slug. */
  items?: FAQ[];
  /** 'card' (default): accordion in a glass card. 'plain' (Batch 10): an editorial
   *  section of <details> rows for PajPage pages — answers stay in the HTML either way. */
  variant?: 'card' | 'plain';
}

export const PageFAQ = ({ slug, title: titleProp, items, variant = 'card' }: PageFAQProps) => {
  // Dec 2026: the default heading follows the page's URL language (Hindi and regional pages).
  const title = titleProp ?? t('Frequently Asked Questions', typeof window !== 'undefined' ? uiLangOf(window.location.pathname) : 'en');
  const faqs = items ?? (slug ? pageFaqs[slug] : undefined);
  if (!faqs || faqs.length === 0) return null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  if (variant === 'plain') {
    return (
      <section className="section" data-testid="page-faq">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <h2>{title}</h2>
        <div className="space-y-3 mt-3">
          {faqs.map((faq, i) => (
            <details key={i} className="rounded-xl border border-border p-4">
              <summary className="font-semibold text-foreground cursor-pointer">{faq.question}</summary>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-3xl mx-auto mb-16">
      {/* JSON-LD emitted in-body (not via Helmet) so it is captured by the
          prerender's outerHTML snapshot — Helmet's head injection does not
          reliably flush before capture (see ARCHITECTURE-DECISIONS prerender note). */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="text-center mb-6 flex items-center justify-center gap-2">
        <HelpCircle className="w-6 h-6 text-accent" />
        <h2 className="text-2xl md:text-3xl font-bold gradient-text-primary">{title}</h2>
      </div>
      <Card className="glass-card">
        <CardContent className="pt-6">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`faq-${i}`}>
                <AccordionTrigger className="text-left font-medium text-foreground">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </section>
  );
};
