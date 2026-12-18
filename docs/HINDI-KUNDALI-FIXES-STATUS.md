# Hindi Kundli fixes — status (18 Dec 2026)

## Done and deployed
- **A2 reading reliability (item 12):** 20 new charts, 5 at a time, on production: 0 empty, 20/20 Hindi.
  Before: 4/10 empty, 4/10 Hindi. 10 of 20 first replies were still English and turned Hindi on the follow-up call.
- **Round D:** remedy wording, matching report (Ch 6 per-year notes, Ch 7 chart-specific rows, term explainers),
  Year-Ahead months differ (unit test), monthly email mood/why/tip/key dates, Hindi matching-page explainers,
  simpler Hindi words and 2027 titles.
- **Round E:** header language switch, slim cookie bar, /featured/, priority sitemap, edge padding,
  2027 top-3 box and report card, 12 rashi 2027 links, Hindi city-search and link labels, IndexNow (68 URLs, 200/202).
- **Language review:** house grammar, gender-neutral match lines, small Hindi and English agreement fixes.
- **Debug header:** a wrong `x-bc-debug` returns the same keys as no header.

## Checked
- 390px and 1280px on 10 Hindi pages (production, Chromium): no sideways scroll, no page errors.
- Unstyled mobile page on /hi/kundali/ and /kundali/: not reproduced (Chromium 390×844, normal, slow, reload).

## Not done
- WebKit check: WebKit does not launch on this machine.
- Old service-worker cache case: no service worker took control during the test.
- 360px `--pad` check.
- Print/PDF check of the new report content (term pop-ups are not printed).
- Thin pages: left out of the sitemap, not rewritten (see SEO-SITEMAP-NOTES.md).
- English still on Hindi pages: titles of cited sources (Drik Panchang, Wikipedia) on vrat pages,
  one "BornClock festival calendar" source label, links that lead to English pages.
- Language review read sample 1 in part and the differing lines of samples 2–3 in part, not every line.

## For the owner to know
- `/api/vedic-reading` returns a `prompt` field (system + user prompt) to everyone. Older than this work; unchanged.
- Removing badges from most pages may get some directory listings dropped.
- Possible speed-up: salvage right after the first attempt so fewer first replies are English.
