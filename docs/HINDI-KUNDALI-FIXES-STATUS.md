# Hindi Kundli fixes — status (17 Dec 2026)

## Shipped to main
- **Round A** (85a8f000): Hindi reading never shows a failure notice or empty boxes; 3 attempts with a looser accurate checker; Latin→Devanagari transliteration; admin debug header (`x-bc-debug`, matches `CRON_SECRET`; nothing extra without it); no-store on degraded responses; cache key `:hi5`; Hindi tabs on /hi/kundali; CSS safety-net reload.
- **Round B + parts of C** (9ad67eed): real Ch 7 (marriage) and Ch 8 (home/family) from the chart; Ch 10 month cards (mood, why, tip, Mercury retrograde/eclipse dates) with link to Year-Ahead report; one-line meaning on every timing row; ⓘ term explainers on the report page, Kundli interpretation blocks, and a "words used" box in Ch 1; Ch 14 now lists the person's own mantra/daan/habit; header lines changed to "based on the rules of Vedic astrology"; "पुराना/परंपरा" wording replaced; "इज़्ज़त" → "मान-सम्मान" in the career/house text; defensive remedies lines ("never required", "we sell no pujas") replaced with the warm wording in the report, Matching, Year-Ahead, Remedies page/box, 2027 page and the reading.

## Not done (not started, for lack of session room) 
- **Round A measurements**: the 20-chart production pass-rate (before/after), `wrangler tail` investigation, Playwright at 390/1280, the mobile unstyled-page repro (only the safety net was added), Latin-word survey.
- **Production verification** of both pushes (deploy takes ~25 min) — not yet confirmed live.
- **Round C leftovers**: other pages' remedies disclaimers in catalog/planets text beyond those listed above; `gemstones.ts` disclaimer still says "BornClock sells nothing".
- **Round D** (items 10.1–10.7) and **Round E** (items 11.1–11.10): not started.
- Language self-review dump of Hindi/English reports for 3 charts: not done.
- develop sync: not done.

## Test notes
Full-suite run: remaining failures were `batch9bHonesty` (Windows path separator in the test, pre-existing), and load-related timeouts in muhurat2027 / pages2027 / sadeSatiRashi (pass when run alone). All files touched pass.
