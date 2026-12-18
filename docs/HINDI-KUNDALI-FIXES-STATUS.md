# Hindi Kundli fixes — status (18 Dec 2026)

## Shipped to main
- **Round A** (85a8f000): Hindi reading never shows a failure notice or empty boxes; retries; Latin→Devanagari transliteration; admin debug header; no-store on degraded responses; cache key `:hi5`; Hindi tabs; CSS safety-net reload.
- **Round B + parts of C** (9ad67eed): real Ch 7/8/10, timing-row meanings, ⓘ explainers, Ch 14 own remedies, warm remedy wording.
- **Round A2** (df2a23eb, item 12): one bad word no longer empties a reading; per-section Hindi retry; time budget with a follow-up fetch; Gemini key fallback and backoff. Production measurement pending.

## In progress (next push)
- Wording (5025a43e): warm remedy lines everywhere, no "BornClock sells nothing".
- 11.1 header switcher, 11.3 slim cookie bar, 11.4 badges on /featured/ (3 kept on homepage), 11.6 Hindi age-calculator padding and Hindi labels.
- 11.5 + 11.9: thin pages, celebrity profiles and born-on country pages left out of the sitemap; `sitemap-priority.xml`; docs/SEO-SITEMAP-NOTES.md. Thin pages were not rewritten.
- 11.7 "3 big things" box and ₹149 card on 2027 pages; 11.8 links to the 12 Hindi 2027 pages.
- 10.1 (2027 rashi pages only): short points instead of one paragraph, simpler words.

## Not done yet
- 11.2 English left on Hindi pages; 11.10 IndexNow ping (after deploy).
- Round D: rest of 10.1 (other Hindi pages/engines), 10.3–10.7.
- Round A leftovers: mobile unstyled-page repro, Playwright 390/1280, Latin-word survey; production check of Ch 7/8/10/14.
- Language self-review dump (3 charts).
