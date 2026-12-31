# BornClock — First-Customer Release (5 tasks, one release)

Repo: `celeb-clock` (React/Vite/TS, Cloudflare Worker, Supabase project `jwrpqiypvystivtqyhro`). Work on `main`. Do all 5 tasks in order, then the verification at the end. One commit per task.

## Why this release

Cookie-free funnel, 25–31 Dec 2026 (`analytics_events`, `event_type = 'funnel_anon'`):

| Step | Count |
|---|---|
| Visits | 982 |
| Charts generated | 104 (53 visitor-days: 31 on `/hi/kundali/`, 22 on `/kundali/`) |
| Report preview loaded | 87 (41 visitor-days) |
| Clicked buy (`paywall_opened`) | **0** |
| Paid | 0 |

People make a chart and leave. Nobody has pressed a buy button. Everything below serves one goal: the first buy click, then the first payment. More than half of chart makers are on the Hindi page, so every task ships in English **and** Hindi.

## Standing rules (every task)

- Never `git add -A`; add only the files you changed.
- Founder stays anonymous. Byline is "BornClock team".
- Say "rigorously computed", never "scientifically validated".
- No death, lifespan or disease names in any astrology text. Difficult periods are said plainly with what to do. Body-system wording is fine.
- Remedies are recommended, never sold or pushed.
- Hindi is simple spoken Hindi, written natively, not translated line by line.
- Page titles are 70 characters or fewer (titleValidator test).
- DDL goes into `MIGRATIONS_TO_APPLY.md`, never applied directly.
- The server never trusts a client amount; every price comes from `src/lib/kundliReportPrice.ts`.
- No fake urgency: no countdown timers, no struck-through prices that were never charged, no invented testimonials. Do not touch the three testimonials on `/upgrade/` (pending the founder's answer).
- No paid tools, no new services, no new npm packages over 20 KB gzipped.
- Calculations stay device-first (`src/lib/deviceCalc.ts`); paid content is built only on the server path (`api/_reportOffload.ts` → Supabase `report-build`).
- Commits end with:
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

---

## Task 1 — Measure the buying path properly

Today `report_preview_viewed` fires when the preview **loads** (`KundaliReportOffer.tsx`), not when the visitor sees it. The offer sits at about line 722 of an 855-line page, so "saw the offer" is overstated.

1. Add these events to `FUNNEL_EVENTS` in `api/funnel.ts` and send them with `trackFunnel`:
   - `offer_in_view` — the offer card is at least 50% on screen for 1 second (IntersectionObserver, once per page view), with `product`.
   - `teaser_in_view` and `teaser_cta_clicked` — Task 2.
   - `sample_opened` — any click on a "see a sample report" link.
   - `signup_started` — `/auth/` opened with a `returnTo` that carries `krbuy`.
   - `signup_completed` — the visitor returns signed in and `krbuy` is consumed.
   - `sticky_cta_clicked` — Task 2.
   - `share_card_shared` — Task 4, with `product`.
2. Update `ANON_FUNNEL_STAGES` in `src/lib/analytics/funnel.ts` to:
   Visited → Used a tool → Offer loaded → **Offer on screen** → Clicked buy → **Started sign-up** → **Finished sign-up** → Opened checkout → Paid.
3. `src/components/admin/AnalyticsDashboard.tsx`: show the new stages, and add a split by page language (`lang`) and by product.
4. Send `lang` for all 9 languages in `funnelBeacon.ts` (today only `/hi/` is tagged). Use `effectiveLang(pathname, readPref())` from `src/lib/lang/pref.ts`.
5. Tests: extend `funnel` unit tests for the new stages and the language split.

## Task 2 — Make the offer impossible to miss on the Kundli result

Files: `src/pages/KundaliPage.tsx`, `src/components/vedic/KundaliReportOffer.tsx`, new `src/components/vedic/YearTeaser.tsx`.

1. **"Your 2027 in three lines" (free).** Directly under the chart summary, before the long sections, show three short personal lines for 2027: the main theme, the strongest months, the months to go slow. Build them from the existing year builder: `POST /api/kundli-report` `{ action: 'preview', product: 'year_report' }` already answers on the device (`previewResponse` in `src/lib/vedic/reportBuild.ts`). Use only what the preview already exposes; add nothing from the paid body. Under the lines, one button: "See your full 2027, month by month — ₹149" (USD outside India, from `priceOf('year_report')`), which calls the offer's existing `start('year_report')`. Next to it, a text link "See a sample" → `/year-ahead-report/` (`/hi/year-ahead-report/` in Hindi).
   - Use `reportYear()` for the year, never a hard-coded 2027.
   - The existing ₹149 card inside the offer stays; the teaser is a second entry point.
2. **Compact offer near the top.** After the teaser, a two-line strip: "Complete Kundli Report — {price} (launch price until 31 January 2027)" with "What's inside" (scrolls to the full offer) and "See a sample". Reuse `krPriceLabel` and `KR_LAUNCH_ENDS_LABEL`.
3. **Sticky bar on phones.** After a chart is generated and the visitor has scrolled past the teaser, show a bottom bar under 768 px: report name, price, one "Get the report" button → `start('kundli_report')`. It hides while the full offer is on screen, hides for visitors who already own the report, has a close button that is remembered for the session, and must not cover the cookie bar, the feedback box or the calc-status pill.
4. Offer card copy, top of the card, in this order: what you get in one line, the price with the real end date, then three bullets of what is locked (taken from the real locked section titles in the preview, never invented).
5. Hindi: all of the above on `/hi/kundali/`, buttons keep `krlang=hi`.
6. Tests: unit tests for the teaser (year from `reportYear()`, no paid fields rendered, Hindi strings present); Playwright local test for the sticky bar rules.

## Task 3 — A page for visitors outside India (USD)

USD prices already exist ($7.99 launch Kundli, $4.99 Year-Ahead, $12.99 bundle) and `detectCountry()` picks the currency. What is missing is a page that global searchers land on.

1. New page `/vedic-birth-chart-report/` (English only), prerendered, in the sitemap, linked from the footer, `/vedic-astrology/` and `/pricing/`.
   - Audience: people in the US, UK, Canada, Australia, UAE and Singapore searching "vedic birth chart report", "vedic astrology reading online", "jyotish chart report".
   - Content: what a Vedic chart is in plain English and how it differs from a Western (tropical) chart; what the report contains (from the real section list); how the calculation is done (Lahiri ayanamsa, Swiss Ephemeris cross-check, "rigorously computed"); a visible sample link; honest limits (no certainty claims); 6–8 FAQs with FAQ schema; Product schema with the USD price from `krAmount('USD')`.
   - The birth form on the page is the same `BirthDetailsForm`; result → the same offer. Birth place must work for any city worldwide with the correct historical time zone; add a Playwright case for New York (DST) and London.
   - Prices on this page always show USD first, with "₹ prices in India" as a small note.
2. Title ≤ 70 characters; meta via `GUIDE_META` the same way `/child-kundli` does it.
3. Do not change any INR or USD amount.
4. Report at the end whether Razorpay international cards are enabled on the account; if this cannot be confirmed from code or config, say so plainly — do not assume.

## Task 4 — Share card everywhere it helps

`KundaliShareCard` exists on the Kundli page only (`src/lib/share/kundaliShareCard.ts`).

1. Move the Kundli share button up, next to the chart, in both languages.
2. Add a matching share card on `/kundali-match/` and all language matching pages: both names (first names only), the score out of 36, one positive line, the site URL. No birth dates, times or places on the image.
3. Add a 2027 share card on the teaser from Task 2: the theme line only.
4. Every shared link carries `?ref=share`; count `visit` events with that parameter as "Came from a share" in the admin dashboard.
5. Card text in the page's language for all 9 languages (reuse `t()` rows in `src/lib/lang/chrome.ts`; add rows where needed).
6. Tests: SVG builder unit tests for the two new cards, including a long-name case and a Devanagari case.

## Task 5 — Child Kundli Report (new paid product)

The free page `/child-kundli/` exists (`src/pages/ChildKundliPage.tsx`, `src/lib/vedic/childKundli.ts`). Add the paid report on the same path every other paid report uses. Follow `year_report` file by file: `src/lib/kundliReportPrice.ts`, `api/create-order.ts`, `api/kundli-report.ts`, `src/lib/vedic/reportBuild.ts`, `api/_reportOffload.ts`, `scripts/build-edge-report.mjs`, `src/pages/KundliReportPage.tsx`, `src/pages/ReportView.tsx`, `src/pages/GiftKundliReportPage.tsx`, `src/services/RazorpayService.ts`, `src/pages/Pricing.tsx`, `src/pages/PricingHi.tsx`.

1. **Product.** `PaidKind` `'child_report'`, slug prefix `ck`, flat price **₹149 / $4.99**, giftable (add to `GIFTABLE` — grandparents and relatives buy this).
2. **Who it is for.** A child from birth to 17 years on the report date. The adult reports reject minors (`readBirth` throws the "adults" error); write a separate `readChildBirth` that accepts 0–17 and rejects 18+ with a message pointing to the Complete Kundli Report. Do not loosen `readBirth`.
3. **Content** (parent-facing, calm, "tendencies, not labels"):
   - Nature and temperament; how they learn best; natural talents and strengths to nurture.
   - Education direction: subject families that suit the chart, said as leanings, never as a verdict.
   - Year-by-year guide from now to age 18 from the Dasha and Antardasha periods: what each stretch asks of the parent.
   - The next 12 months in more detail.
   - Wellbeing: "areas to care for" only, with the paediatrician line already used on the free page. No disease names, no predictions of illness.
   - Doshas said calmly, each with simple free steps first.
   - Name-starting sounds, with a link to `/baby-names/`; traditional milestones (Naamkaran, Annaprashan, Mundan, Vidyarambh) with a link to the muhurat tool.
   - Nothing about lifespan, marriage timing or the parents' fortunes.
4. **Free vs paid.** The free page keeps what it shows today. Add the offer under the result: 3 locked section titles, the price, "See a sample" → new `/child-kundli-report/` sample page (`sampleKind="child_report"`), and the gift option. Preview is built on the device; the full report only through `buildElsewhere` (new job kind `'child'`) with the Worker fallback, exactly like the other kinds.
5. **Hindi.** `/hi/child-kundli-report/` sample, Hindi report (`lang: 'hi'`), Hindi offer on a new `/hi/child-kundli/` page (`equivalentPath` both ways).
6. **Entry points.** Offer links from `/baby-names/` pages, from the Kundli result when the birth date is under 18 years old (today that visitor gets an error for the adult report — show the child offer instead), and from Pricing.
7. **Tests.** Price parity (page vs `create-order`); `readChildBirth` boundaries (17 years 364 days accepted, 18th birthday rejected); preview exposes no locked body text; offload job `'child'` with fallback; a forbidden-words test over the full English and Hindi report for 12 sample charts (death, lifespan words, disease names).
8. Redeploy the `report-build` edge function only if its own code changed; the report bundle is picked up by hash.

---

## Verification (all must pass before the final push)

1. `npm run typecheck` — 0 errors.
2. `npx vitest run` — all pass; quote the totals line from the log.
3. `npm run build:app`, then `git checkout -- scripts/celebrity-meta.json src/data/transitSeries.json`.
4. `npx tsx scripts/e2e-local-serve.mts 4400` and check in a phone-sized and a desktop browser, English and Hindi:
   - Kundli result shows the teaser, the compact strip and the sticky bar; no overflow; nothing covers the cookie bar.
   - Buy click while signed out → Hindi/English sign-up → back on the same result with the report page opening.
   - `/vedic-birth-chart-report/` shows USD; New York and London charts are correct.
   - Matching and 2027 share cards render; no birth details on the images.
   - Child report: preview on device with zero server calls; an adult date is refused with the right message; a child date on `/kundali/` shows the child offer.
5. Do not make a real payment. State clearly that payment for `child_report` is untested with real money.
6. Push to `main`. Do not run a deploy; the nightly laptop deploy (10:43 PM IST) picks it up.

## Report back

One short list: what shipped per task, test totals, anything skipped and why, any decision you made that the founder should confirm (wording of the teaser, the ₹149 child price, Razorpay international status), and the SQL to read the new funnel stages after 7 days.
