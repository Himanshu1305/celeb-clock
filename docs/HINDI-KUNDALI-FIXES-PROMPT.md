# BornClock — Hindi Kundli & Report fixes (founder review, 17 Dec 2026)

You are working in the BornClock repo (React/Vite/TS, Cloudflare Worker `functions/_worker.ts`, Supabase `jwrpqiypvystivtqyhro`, Gemini via `geminiFetch`). Fix every item below **in both Hindi and English** where the same problem exists. Do not add Amazon/affiliate links (that comes later). Work autonomously; don't wait for review between items.

## How to work — 5 rounds, each shipped and checked live before the next
- **Round A:** items 1 (Hindi reading never fails visibly) and 9 (mobile + leftover English).
- **Round B:** items 5, 7 and 3 (real content for Chapters 7, 8, 10 and term explainers).
- **Round C:** items 2, 4, 6 and 8 (wording).
- **Round D:** item 10 (same fixes on every other page and report).
- **Round E:** item 11 (site-wide issues from the live audit).
For each round: implement → tests → local build + Playwright → commit (explicit files) → deploy → verify on production → sync develop → move on. If context runs low, finish and ship the current round cleanly and write what's left to `docs/HINDI-KUNDALI-FIXES-STATUS.md` instead of leaving half-done work.

## Standing rules (must follow)
- Tone: honest, not sugar-coated, never fear-selling. No death/lifespan words, no disease names, no "will happen" certainty. Remedies: free ones first; pujas/gems only as "if you wish".
- Hindi must be **simple spoken Hindi** (शादी, पैसा, सेहत, समय, पेमेंट, गिफ़्ट…), no Sanskritised words, no idioms/folksy phrases. Keep standard astrology terms (लग्न, राशि, भाव, नक्षत्र, दशा, योग, गोचर, नवांश).
- Never "scientifically validated"; "rigorously computed" is fine. No "best"/"No. 1".
- Never `git add -A` — add explicit file lists. After any `npx vite build`, run `git checkout -- scripts/celebrity-meta.json`.
- DDL goes into a NOTES file, never a direct migration.
- Founder stays anonymous.
- Commits end with:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01UtVBG41xA6dfjvpHtY5ftH`

---

## 1. Never show "Hindi reading failed" or empty placeholder boxes (highest priority)
**Problem:** On `/hi/kundali/`, when the Hindi AI reading fails its check, the page shows "हिंदी में लिखित फल अभी जाँच में पास नहीं हुआ… English" and every section (करियर, रिश्ते, सेहत, धन, परिवार, अभी आपके लिए, दोष…, कुंडली की गहरी परतें) shows a useless placeholder ("…का फल लिखित फल के साथ आएगा"). Live test: about 1 in 6 new charts fell back to English; 2 more returned no reading at all when 6 were requested at once.

**Fix:**
1. `src/components/reading/VedicReading.tsx` (`VedicReadingHi`):
   - Delete the `reading-hi-fallback` notice entirely.
   - If the response is English (`langFallback`), render the English text of each section inside the Hindi page, with one small muted line at the top of the reading: "यह फल अभी अंग्रेज़ी में है।" — nothing about checks failing.
   - Never render a section whose text is missing. Remove the placeholder sentences (`…का फल लिखित फल के साथ आएगा…`) and the bare-fallback cards. A section shows only when it has real text. The snapshot line built from facts may stay only if there is no reading at all (degraded), and then show one combined card, not 8 empty ones.
2. `api/vedic-reading.ts` (`hindiReadingFor` / `withHindi`) and `src/lib/vedic/readingHindi.ts` (`checkHindiReading`):
   - Log every failed attempt's problem list (`console.warn('[hi-reading]', …)`, no personal data) so failures can be seen in Worker logs.
   - Find out **why** charts fail. You have no Gemini key locally, so use production safely: add an admin-only debug option — when the request carries header `x-bc-debug: <value of the existing ADMIN/CRON secret env var>` (check `REQUIRED_ENV_VARS.md` for the right one; never print it), the response includes `hiProblems` (the checker's problem list for each attempt) and the raw Hindi of each attempt. Without the header nothing changes. Deploy that first, then call 20 varied charts (different cities, years, times) with the header from `scripts/` using `wrangler`/env secrets the repo already uses — if you can't get the secret locally, use `npx wrangler tail` while calling the 20 charts and read the `[hi-reading]` warnings instead. Group the reasons and fix the checker where it is too strict. Likely suspects: the "no Latin letters" rule (allow common tokens: D1/D9/D10/D60, AM/PM, %, numbers), sign/house regex false positives (e.g. "से" phrases, house counted from Lagna lord, Navamsa/Dasamsa mentions), and year-set mismatch when the English writes "2027–28".
   - Accuracy rules stay: planet→house/sign facts and years must still match; safety words still blocked.
   - Raise attempts to 3 (third attempt gets all remaining problems listed), keep the idiom last-resort replacement.
   - Investigate the "no reading returned" case under parallel load (rate limit / timeout?). Make the client retry once after 3 s and show a spinner text "फल तैयार हो रहा है…" instead of nothing.
3. Bump the Hindi cache key (`:hi4` → `:hi5`).
4. **Target:** ≥ 19 of 20 test charts return a Hindi reading; 0 empty boxes on the page in any case. Report the before/after pass rate.

## 2. Header line wording
`src/pages/KundaliPage.tsx` (`readingNote`) and similar lines (`KundliReportPage.tsx` leads at ~lines 143/151/159):
- "ज़िंदगी के हर हिस्से का फल — पुरानी परंपरा से सलाह, पक्का होने के दावे के बिना।" → "ज़िंदगी के हर हिस्से का फल — वैदिक ज्योतिष के नियमों पर आधारित।"
- Across all Hindi report/page/remedy copy, replace "पुराना/पुरानी परंपरा/पुराना उपाय/परंपरा के हिसाब से" with "ज्योतिष में माना जाता है", "शास्त्रों में बताया गया उपाय", "ज्योतिष के हिसाब से" etc. (pick naturally per sentence). Don't make it sound uncertain or apologetic. English: replace "traditional guidance, never certainty"-style lines with "based on the rules of Vedic astrology".

## 3. Explain every technical term where it appears (no separate glossary page)
Simple Hindi + English explanations already exist in `src/lib/vedic/termDefinitions.ts` (≈230 terms incl. vimshottari, mahadasha, antardasha, pratyantardasha, lagna, rashi, nakshatra, pada, bhava, gochar, navamsa, dasamsa, yoga, sadeSati, manglik…) and the `TermTip` component.
- Add a tap-to-open ⓘ explainer (TermTip, `lang` aware, works on touch) next to each technical term on: `/hi/kundali` and `/kundali` (e.g. the "चल रही दशा (विंशोत्तरी)" block in `kundaliService.ts` ~line 263 — make विंशोत्तरी, महादशा, अंतर्दशा tappable), the reading, Dasha deep dive, planet tables, and **all paid report pages** (`KundliReportPage.tsx` / `ReportView` — currently zero TermTips): chapter titles, table labels ("शनि अंतर्दशा (शुक्र महादशा में)"), योग names.
- Use the first mention per section only (not every repeat).
- Chapter 1 of the Kundli report gets a small "इन शब्दों का मतलब" / "Words used in this report" box: लग्न, राशि, नक्षत्र, भाव, दशा (महादशा → अंतर्दशा → प्रत्यंतर), योग — one simple line each, from `termDefinitions`.
- Check every Hindi definition used reads as simple spoken Hindi (same rules as above); fix any that don't.

## 4. इज़्ज़त → मान-सम्मान
Replace "नाम-इज़्ज़त" / "इज़्ज़त" in career/status contexts with "मान-सम्मान" (e.g. "करियर और मान-सम्मान"). Keep इज़्ज़त only where it means "respect someone" in a remedy line ("बड़ों की इज़्ज़त करें" is fine — or use "आदर" if more natural).

## 5. Chapters 7 (शादी और पार्टनरशिप) and 8 (घर और परिवार) are too thin — both languages
`src/lib/vedic/kundliReport.ts` (en + `buildKundliReportHi`). Build real content from the chart (no AI, no templates that read the same for everyone):
- **Ch 7:** 7th-house sign + what it says about the kind of partner/relationship style; 7th lord's house & strength and what that means; Venus (sign, house, dignity) and Jupiter's support; D9 (Navamsa) Lagna and Venus in 1–2 lines; Manglik status in one plain line (with cancellation if any); 2–3 strengths and 1–2 watch-outs for married life; for married users frame it as relationship quality (first check whether the report actually receives marital status — the free page has a "शादी हुई है?" option; if the paid report doesn't get it, pass it through from the page/order, or else write text that works for both), not "when will I marry".
- **Ch 8:** 4th house (home, mother, property, peace of mind) sign/lord/planets; Moon's condition (mind, mother); 9th (father, blessings) and 2nd (family values, speech) in a line each; property/vehicle indications; family strengths and one watch-out.
- **Every timing table row** (in these and all chapters) gets a one-line plain meaning under/next to it, e.g. "इस दौर में घर या प्रॉपर्टी से जुड़े फ़ैसलों के लिए अच्छा समय" / "a good window for home or property decisions", derived from the lord's houses and the period grade. No bare dasha-name + date rows.
- Respect tone rules (no "will marry on", no disease names).
- Add a test: build Chapters 7 and 8 for 6 different sample charts (different 7th/4th signs and lords) — the main paragraphs must differ between charts, and each chapter must be at least ~5 sentences.

## 6. Chapter 9 wording
Rewrite "वैदिक ज्योतिष यह आपकी चल रही दशा (शुक्र → शनि) से पढ़ता है, और इसके अंदर की छोटी उप-दशाओं को भी तौलता है।" → "यह साल आपकी चल रही दशा (शुक्र → शनि) और उसके अंदर के छोटे दौरों को देखकर बताया गया है।" Also fix "इसे उस समय का मुख्य मूड और एनर्जी समझें, कोई तय घटना नहीं" → "इसे उस समय का मुख्य असर समझें, कोई तय घटना नहीं।" Fix the English equivalents to be equally plain. Check `periodForecast.ts` (`whyHi`, notes) for similar stiff lines.

## 7. Chapter 10 (month by month) is useless — both languages
Currently every month reads like "शुक्र–शनि–राहु · घर और सुख · स्थिर" — same for 12 months.
Reuse the Year-Ahead engine (`src/lib/vedic/yearReport.ts` — `buildMonthAhead`, month tone from Dasha grade + Sun/Mars gochar, eclipses, Mercury retrograde) to give each month:
- a mood badge: अच्छा / ठीक / संभलकर (Good / Steady / Go carefully) — must vary when the underlying signals vary;
- 1 line "क्यों" (why: the month's dasha + main transit in plain words);
- 1 practical tip (do / avoid);
- key dates in that month if any (ग्रहण, बुध वक्री).
Then a short "सबसे अच्छे 2 महीने" and "संभलकर चलने वाले 2 महीने" summary at the top of the chapter, and a link to the full Year-Ahead report ("पूरे साल की डिटेल: सालाना रिपोर्ट →") — the Kundli report stays the shorter version. Add a unit test that the 12 months are not all identical for 5 sample charts.

## 8. Chapter 14 (उपाय) wording + bring remedies into the report
Replace the current text with warm, respectful wording, e.g.:
"आपकी कुंडली के हिसाब से उपाय नीचे दिए गए हैं — मंत्र, दान और रोज़ की छोटी आदतें। आप अपनी श्रद्धा और सुविधा के अनुसार इन्हें अपना सकते हैं।"
- Remove "उपायों के लिए आपसे कभी पैसे नहीं लिए जाते", "पुराने", "कुछ भी करना ज़रूरी नहीं है", "हम कभी पूजा या रत्न नहीं बेचते" (and the English equivalents in the same chapter). Keep one gentle line for gems: "रत्न पहनने से पहले किसी अच्छे ज्योतिषी से पूरी कुंडली ज़रूर दिखाएँ।"
- Show the person's actual top remedies inside the chapter (from the existing remedies engine for their findings: running Mahadasha lord, doshas, weak planets) — mantra, दान, day, simple habit — instead of only pointing to the free page. Keep the link to the free page for the full list.
- Apply the same tone fix to the Matching report remedies chapter and the Year-Ahead remedies chapter, and to similar lines in `src/lib/vedic/remedies/*` hi/en copy where they sound defensive ("कभी ज़रूरी नहीं", "पैसे नहीं लिए जाते").

## 9. Mobile layout and leftover English on the Hindi page
- Founder's phone screenshot of `/hi/kundali/` showed the page **unstyled** (header, logo box, breadcrumb and buttons with no styling, text edge to edge). Reproduce at 390×844 (Chromium + WebKit) on `/hi/kundali/` and `/kundali/`, normal and slow-3G, with and without an old cached build/service worker. Find why styles didn't apply (CSS chunk failing to load, lazy chunk race, cache mismatch after deploy) and fix. If you cannot reproduce it, say so plainly with what you tried — don't guess a fix — and add a safety net: if the main stylesheet fails to load, reload once. Also confirm normal side padding (`--pad`) on all cards and the reading section at 360px width.
- Translate `src/components/KundaliTabs.tsx` buttons on Hindi pages: "Kundali" → "कुंडली", "Kundali Matching" → "कुंडली मिलान", "Ask your personal astrologer" → "अपने ज्योतिषी से पूछें" (pass `lang`).
- Run a Latin-word survey (Playwright) on `/hi/kundali` with a real reading and on the Hindi report samples; anything user-visible in English (except proper nouns, place names, time-zone IDs, D9/D10) gets translated.


## 10. Round D — apply the same fixes everywhere else
1. **Older free Hindi pages** — `/hi/rashifal/*` and `/hi/rashifal/*/2027/` (12 rashi pages — top priority, it's 2027 rashifal season), `/hi/rashifal-2027/`, `/hi/varshphal/`, `/hi/sade-sati/*`, `/hi/panchang/*`, `/hi/vrat/*`, `/hi/upay/*`, `/hi/festivals/2027/*`, `/hi/kundli-milan/`, `/hi/naam-se-kundli-milan/`, `/hi/lal-kitab/`, and the shared engines behind them (`src/lib/vedic/rashifal*.ts`, `varshphal*.ts`, `sadeSati*.ts`, panchang/vrat/festival data). Same simple-spoken-Hindi pass (the rashi pages say "वृद्धि के कारक गुरु", "परिश्रम के कारक शनि", "साझेदारी", "उच्च शिक्षा" — rewrite plainly), no "पुरानी परंपरा", no idioms. Break the long "2027 संक्षेप में" text wall into short points (one per planet: what it means for this rashi + which months).
2. **Free page remedies box** (`src/components/vedic/Remedies.tsx` and `src/lib/vedic/remedies/*`): same warm wording as item 8; remove "पैसे नहीं लिए जाते", "कभी ज़रूरी नहीं", "हम कभी पूजा या रत्न नहीं बेचते" style lines (EN too).
3. **Matching report:** Chapter 6 (timeline) — a one-line meaning for every year row; Chapter 7 ("Making it work together") — real, chart-specific content (at least 5 points from the two charts); add ⓘ term explainers (गुण, कूट, नाड़ी, भकूट, गण, मांगलिक…).
4. **Year-Ahead report:** check its months genuinely vary (same unit test as item 7) and its remedies chapter uses the item 8 wording.
5. **Monthly "Your month ahead" email (Hindi + English, `api/month-ahead.ts`):** the new month format (mood, why, tip, key dates) and the wording rules.
6. **Hindi Kundli Milan page:** only 3 ⓘ explainers vs 14 on the English match page — bring it to parity.
7. **PDF/print and Google previews:** the saved PDF shows the new content; Hindi `<title>`/meta descriptions use simple words.

## 11. Round E — site-wide issues from the live audit (246 pages at phone size, 17 Dec)
1. **Hindi header bug:** on every `/hi/` page the language switcher box (EN · हि · 🌐) is taller than on English pages and a stray "+" icon shows cut off next to it (see `/hi/kundli-milan/` and `/hi/rashifal/karka/2027/` at 390px). Fix the header layout for Devanagari.
2. **English left on Hindi pages** (translate or replace):
   - Western sign names on Hindi pages ("Aries, Taurus, Cancer, Virgo, Libra, Scorpio, Sagittarius, Capricorn, Aquarius, Pisces") on `/hi/rashifal-2027/`, every `/hi/rashifal/*/2027/` and `/hi/sade-sati/*` — Hindi name first, Western only in brackets where useful, or drop.
   - Mantras on Hindi pages in Roman letters ("Praam Preem Praum Sah Shanaishcharaya Namah", "Kraam Kreem Kraum…", "Dharani garbha sambhutam…") — show Devanagari as the main line on Hindi pages (Roman only as a small second line, or not at all).
   - City picker on Hindi pages: "City search", "© OpenStreetMap contributors" → "शहर खोजें", attribution kept but in Hindi ("नक्शा डेटा © OpenStreetMap"). Affects `/hi/kundli-milan/`, `/hi/panchang/*`, `/hi/gift-kundli-report/`, `/hi/kundali/`.
   - `/hi/vrat/*` and `/hi/panchang/*`: stray English ("vrat katha list vidhi", "View", "Glossary", "Panchang") — translate.
   - `/hindu-calendar-2027/` is English but linked from Hindi pages — make `/hi/hindu-calendar-2027/` or label the link "(English)".
   - "Kundali / Kundali Matching / Ask your personal astrologer" tabs (already in item 9).
3. **Cookie banner** covers ~20% of the phone screen on first visit (EN + HI). Make it a slim one-line bottom bar ("हम कुकीज़ इस्तेमाल करते हैं · ठीक है · सेटिंग") that never covers the form or the first heading.
4. **"Featured on" directory badges:** every page loads images from ~30 outside directory sites (deeplaunch.io, smollaunch.com, saaslineup.com, curlship.com, thesaasdir.com, indielineup.com…). That's ~30 extra requests per page, slows phones and looks spammy. Move all badges to one `/featured/` page; elsewhere keep at most the 2–3 that directories require on the homepage, `loading="lazy"`, and none on Hindi/vedic pages.
5. **Thin pages** (<1,200 characters of real content): `/attitude-number/`, `/name-correction/`, `/business-name-numerology/`, `/mobile-number-numerology/`, `/house-number-numerology/`, `/gemstones/`, `/career-report/`, `/astrologer/`, `/life-report/`, `/mercury-retrograde/` and `/mercury-retrograde/2025/` (identical length — check for duplicate content), `/divisional-charts/d1-rashi/`, `/gift-kundli-report/` (EN+HI). Either add real, useful content (what it is, how it's calculated, an example, FAQ) or remove it from the sitemap until it has content.
6. **Text touching the screen edge at 390px:** `/meri-umar-kitni-hai/`, `/numerology/`, `/life-expectancy/`, `/biological-age/` — fix side padding.
7. **Text walls, no call to action:** the Hindi rashi 2027 pages show ~15,000 characters and no button above the fold. Under the H1 add a short "आपके लिए 2027 की 3 बड़ी बातें" box and a button "अपनी कुंडली से 2027 देखें (मुफ़्त)" → `/hi/kundali/`, and a card for the ₹149 सालाना रिपोर्ट further down. Same on English `/rashifal/*/2027/` and `/horoscope/*/2027/`.
8. **Internal links to the 2027 pages:** the homepage, `/hi/` landing, the `/hi/kundali/` result and the `/rashifal-2027/` hubs must link to all 12 rashi 2027 pages (Hindi and English). Google says the Hindi rashi 2027 pages are "unknown to Google" — homepage links fix discovery.
9. **Sitemap focus:** the sitemap lists ~3,760 URLs (2,126 are individual celebrity pages) for a very low-authority site; Google indexes only a fraction and hasn't discovered the important Hindi/2027/Kundli pages. Add `sitemap-priority.xml` (homepage, Kundli EN/HI, matching EN/HI, all rashifal 2027 EN/HI, reports, sade sati, varshphal, upay) listed FIRST in the index with fresh `lastmod`. Do NOT noindex anything; move individual `/celebrity/*` pages and `/born-on/*/<country>/` variants out of the sitemap for now (keep the hubs) so crawling goes to pages that can earn traffic. Write the reasoning in `docs/SEO-SITEMAP-NOTES.md`.
10. After deploy, run `node scripts/indexnow-ping.mjs` for all changed URLs (Bing/Yandex).

---

## Language self-review (every round)
Tests can't judge wording, so read it yourself: generate the Hindi and English Kundli report, Matching report and Year-Ahead report for 3 sample charts, plus the `/hi/kundali` page text, dump them to a text file and read every line. Rewrite anything that is stiff, Sanskritised, idiomatic, repetitive, defensive ("ज़रूरी नहीं", "पैसे नहीं लिए जाते") or that would hurt a believer's feelings. List the lines you changed in your report.

## Verification (do all of this yourself before reporting — the founder must not be the first tester)
1. `npm run -s typecheck`, full `npx vitest run` green (update tests for changed wording; add tests for: no empty sections, month variety, chapter 7/8 content present per chart, TermTips render on report pages).
2. `npx vite build` (then restore `scripts/celebrity-meta.json`), serve locally, Playwright at 390px and 1280px on `/hi/kundali` (with a real/mocked Hindi reading AND a forced English fallback), `/hi/kundli-report/` sample, `/kundli-report/` sample: screenshot each, check no placeholder text, no failure notice, side padding present, ⓘ explainers open on tap.
3. Deploy (`git fetch; git rebase origin/main; git push origin HEAD:main`), wait for the GitHub Action, then on production:
   - 20 varied charts via `/api/vedic-reading?...&lang=hi` → report how many returned Hindi (target ≥ 19/20).
   - Open the Hindi report sample and confirm Chapter 7, 8 and 10 now have real content and Chapter 14 has the new wording.
4. Sync develop: `git checkout -B develop-sync origin/develop && git merge --no-edit origin/main && git push origin HEAD:develop`.
5. Remove nothing from the admin debug option, but double-check it returns nothing extra without the correct header (test with a wrong header).
6. Report back crisply: what changed per item (1–9), the Hindi pass rate before/after, and anything not done with the reason.

---

## 12. Round A2 — production results after Round A (measured 18 Dec, do this FIRST in the next run)
20 new charts on production, sent 3 at a time:
- **7 of 20 got NO reading at all** (`degraded: true`, empty reading). Re-sent one at a time, the same charts returned a reading → the AI reading breaks under small concurrent load (Gemini rate limit/timeout, or the 3 Hindi attempts pushing the request past the Worker's time limit). A WhatsApp share bringing 10 visitors at once would show many of them no reading.
- **Hindi: only 7 of 13 readings came back in Hindi** (rest fell back to English) — worse than before Round A (~4 of 6).

Fix:
1. Find the cause with the admin debug header and `npx wrangler tail` while sending 10 charts at once. Check Gemini 429/503 responses, Worker CPU/wall-time limits, and total request time with 3 Hindi attempts.
2. Never return an empty reading: retry Gemini with backoff (e.g. 1 s, 3 s) on 429/5xx; if Hindi attempts would exceed the time budget, return the English reading immediately and finish the Hindi translation in the background (`ctx.waitUntil`) into the `:hi5` cache, so the next load is Hindi. The page should poll once after ~10 s for the Hindi version.
3. Cache the English reading as soon as it's verified, so Hindi retries never regenerate it.
4. Raise the Hindi pass rate: log and group the checker problems across 20 charts, fix the top causes (prompt and checker), and show the before/after numbers.
5. Target, measured on production with 20 new charts sent 5 at a time: 0 empty readings, ≥ 18/20 Hindi.

Small fix: Chapter 8 says "चौथे और नौवें भाव के स्वामियों (मंगल)" when both houses have the same lord — say "चौथे और नौवें भाव के स्वामी मंगल" in that case (EN too).
