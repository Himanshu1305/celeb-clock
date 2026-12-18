import { ArticleLayout } from '@/components/central';
import { SEO } from '@/components/SEO';
import { FeaturedOnLinks } from '@/components/FeaturedOnLinks';

/** All the "Featured on" directory badges and links, kept off every other page (they cost ~38 image requests). */
const Featured = () => (
  <ArticleLayout
    theme="neutral"
    testId="featured-page"
    seo={<SEO title="Featured On — Directories Listing BornClock" description="The product directories that list BornClock." canonicalUrl="/featured" />}
    breadcrumb={{ current: 'Featured on' }}
    h1="Featured on"
  >
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <p className="text-muted-foreground mb-6">These directories list BornClock.</p>
      <nav aria-label="Featured on" data-testid="footer-featured-on" className="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm">
        <FeaturedOnLinks linkClassName="text-primary hover:underline" />
      </nav>
    </div>
  </ArticleLayout>
);

export default Featured;
