# Sitemap focus (Dec 2026)

**Problem.** The sitemap listed about 3,760 URLs, more than half of them individual celebrity
pages, on a site with very low authority. Google crawls and indexes only a fraction, and had not
discovered the Hindi 2027 rashifal pages or the Kundli pages.

**Decision.** Spend the crawl on pages that can earn traffic.

1. `sitemap-priority.xml` is listed first in the index: homepage, Kundli (EN/HI), matching (EN/HI),
   all 2027 rashi pages (EN `/horoscope/*/2027/`, HI `/hi/rashifal/*/2027/`), the report pages,
   Sade Sati, Varshphal and the remedy hubs. Its `lastmod` is the build date.
   (Every other page keeps a content-hash `lastmod`.)
2. Left out of the sitemap, but still live, linked and indexable (**nothing is noindexed**):
   - individual `/celebrity/<name>/` pages (the category hubs stay);
   - `/born-on/<date>/<country>/` variants (the date pages and `/born-on/india/` stay);
   - thin pages (under ~1,200 characters of real content), listed in `THIN_PAGES` in
     `scripts/lib/sitemap.mjs`. Add each back once it has real content.
     (21 Dec 2026: all 14 earlier thin pages got real content and are back in the sitemap.)

**Review.** Check Search Console coverage for the priority sitemap about four weeks after deploy.
Once it is mostly indexed, celebrity pages can be brought back in batches, strongest first
(`scripts/celebrity-sitemap.json` still holds that list).


## 26 Dec 2026 — focus (SEO plan steps 1–2, founder approved)
- Left out of the sitemap (pages stay live, linked and indexable; nothing noindexed): planet-in-sign/house
  combinations, /born-on/<date>, city Panchang/Rahu Kaal/Choghadiya pages, Western zodiac/compatibility/
  tarot/angel-number/Chinese-zodiac detail pages, and the longevity tools (planned move to ReadMyReport).
  Any of these with Google impressions in the last 3 months stay (EARNED in scripts/lib/sitemap.mjs).
- Chinese-zodiac year pages (were orphans) are now linked from each animal page and the by-year article.
- Served titles over 65 characters drop the trailing "| BornClock"; descriptions are cut to ~160
  characters at a sentence or word (scripts/lib/headLength.mjs, applied in prerender).
