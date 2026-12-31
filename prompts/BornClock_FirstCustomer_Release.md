# BornClock — First-Customer Release (v2, merged plan)

Repo: `celeb-clock` (React/Vite/TS, Cloudflare Worker, Supabase project `jwrpqiypvystivtqyhro`). Work on `main`. Do the 6 tasks in order, one commit per task, then the verification at the end.

This version replaces the earlier 5-task draft. It merges three rounds of our own analysis with three rounds of an outside review. The child report, the USD landing page, share cards, the sticky bar and guest checkout are **out of this release** (see "Not in this release").

## The one question this release must answer

Did a visitor see the offer, understand what it adds, click it, pay, and receive the report?

## What we know (verified 31 Dec 2026)

**Traffic, 25–31 Dec (cookie-free counts, `analytics_events`, `event_type = 'funnel_anon'`)**

| Step | Count |
|---|---|
| Visits | 982 (422 visitor-days) |
| Charts generated | 104 (46 visitor-days; more on `/hi/kundali/` than `/kundali/`) |
| Report preview loaded | 87 |
| Clicked buy | 0 |
| New accounts since 20 Dec | 0 |

- 101 of the 180 Kundli-page visits came on one day (26 Dec), from the founder's own WhatsApp contacts. Google sent about 15 clicks in 28 days, 13 to the homepage. So there has been almost no buyer traffic yet; zero clicks does not prove the price is wrong.
- "Preview loaded" fires when the offer loads (`KundaliReportOffer.tsx`), not when it is on screen.

**The page, on a phone, after a chart is generated**

- The buy button is 10.7 screens down on `/hi/kundali/` and 13.6 on `/kundali/`. The page is 20–30 screens.
- The free result is 5,400–6,700 words and already covers career, relationships, health, money, family, doshas and "what's ahead".

**The paid reports (sample chart, English)**

| Report | Words | Locked |
|---|---|---|
| Complete Kundli (₹199 launch) | about 3,000 | about 2,600 |
| Year-Ahead 2027 (₹149) | about 2,400 | about 2,000 |

- The free page is longer than either paid report.
- Complete Kundli already contains "2027 month by month" (about 650 words). Year-Ahead has a deeper one (about 890 words) plus transits, best months, careful months and the birthday-year chart. A visitor cannot tell the two apart, and for ₹50 more Complete Kundli looks like the better deal.
- Only 6 sentences are identical between the two reports: the overlap is of topic, not of text.

**Prices are not the problem.** Comparable automated reports sell at ₹299–₹599. Do not change any price.

## Standing rules (every task)

- Never `git add -A`; add only the files you changed.
- Founder stays anonymous. Byline is "BornClock team".
- Say "rigorously computed", never "scientifically validated".
- No death, lifespan or disease names in astrology text. Difficult periods are said plainly with what to do, without scaring. Body-system wording is fine.
- Remedies are recommended, never sold.
- Hindi is simple spoken Hindi, written natively.
- Page titles are 70 characters or fewer.
- DDL goes into `MIGRATIONS_TO_APPLY.md`, never applied directly.
- The server never trusts a client amount; every price comes from `src/lib/kundliReportPrice.ts`.
- No fake urgency, no popularity or customer-count claims, no invented or unlabelled testimonials. Leave the three testimonials on `/upgrade/` untouched (pending the founder).
- Everything that is free today stays free. Do not move any free section behind payment.
- No paid tools, no new services.
- Calculations stay device-first (`src/lib/deviceCalc.ts`); paid content is built only on the server path (`api/_reportOffload.ts` → Supabase `report-build`).
- Never put birth date, time, place or a name into an analytics event.
- Every task ships in English and Hindi.
- Commits end with:
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

---

## Task 1 — Trust fixes (small, do first)

1. **"Most popular" badge.** Remove it from `src/pages/Pricing.tsx` (about line 95) and `src/pages/PricingHi.tsx` (about line 54). There are no paying customers. No replacement badge.
2. **"Nothing is a template and nothing is written by AI."** In `src/pages/KundliReportPage.tsx` (all `sampleLead` strings, English and Hindi) replace with wording that is true of the implementation: the report is calculated from the birth chart and assembled by BornClock's own written astrology rules; it is not written by an AI chatbot. Check `src/lib/vedic/reportBuild.ts` and the report builders first; if any part of a paid report does call an AI model, say so instead. Search the whole `src/` tree for the same claim and fix every copy.
3. **Eclipse wording.** `src/lib/vedic/yearReport.ts` prints "(visible from India)" from the `india` flag (`VISIBLE_FROM_INDIA` in `src/lib/vedic/eclipses.ts`). The 2 Aug 2027 eclipse is total elsewhere but only partial from India, so "Total Solar Eclipse … (visible from India)" misleads.
   - Add what India actually sees for each listed eclipse 2026–2030 (for example `indiaSees: 'partial'`), from the NASA / timeanddate sources already cited in `eclipses.ts`.
   - Print "seen as a partial eclipse from parts of India; what you see depends on where you are", or the right equivalent.
   - For penumbral lunar eclipses, say they are too faint to notice by eye, whatever the visibility flag.
   - If a value cannot be confirmed from the cited sources, use the neutral wording and list that date in the report-back. Do not guess.
   - Apply the same fix to the eclipse pages that read `eclipses.ts`.
4. **Credits wording.** `api/redeem-credit.ts` unlocks Kundli, Matching and Birthday reports (not chat packs). `/upgrade/` says this; `/pricing/` still says "birthday report credits". Make `Pricing.tsx` and `PricingHi.tsx` match the real rule.
5. On `/pricing/`, when the visitor arrives from a Kundli page (referrer path or `?from=kundli`), show the one-time reports first and the subscription second.

## Task 2 — Measure the buying path

Keep it to these steps. Add them to `FUNNEL_EVENTS` in `api/funnel.ts` and send them with `trackFunnel`.

| Event | Fires when | Sent with |
|---|---|---|
| `chart_ready` | the chart result has rendered | lang, page |
| `offer_visible` | at least 50% of an offer is on screen for 1 continuous second in a foreground tab, once per page view | product, placement, lang |
| `sample_opened` | a sample-report link is opened | product, lang |
| `buy_clicked` | a buy button is pressed (rename of today's `paywall_opened`; keep reading the old name in the dashboard) | product, placement, lang |
| `signup_completed` | the visitor returns signed in and the pending purchase is picked up | product, lang |
| `checkout_opened` | Razorpay checkout is actually displayed | product, currency |
| `payment_confirmed` | the **server** has confirmed the payment (written server-side, not from the browser) | product, currency |
| `report_delivered` | the buyer's full report has rendered | product, lang |

Also:

1. Error records, kept separate from the funnel: `preview_failed`, `buy_failed`, `signup_return_failed`, `checkout_failed`, `paid_not_delivered`.
2. `funnelBeacon.ts` sends `lang` for all 9 languages using `effectiveLang(pathname, readPref())` (today only `/hi/` is tagged).
3. Source tag on `visit`: `share` (link carries `?ref=share`), `search`, `direct`, `other`, from the referrer host only. Never store the full referrer URL.
4. Internal traffic: a signed-in admin, or a browser where `localStorage.bc_internal = '1'`, is tagged `internal: true` and left out of the dashboard by default. Add a one-click "This is my own device" switch on the admin dashboard.
5. `ANON_FUNNEL_STAGES` in `src/lib/analytics/funnel.ts` becomes: Visited → Chart ready → Offer visible → Sample opened (side step, not a gate) → Buy clicked → Sign-up completed → Checkout opened → Payment confirmed → Report delivered.
6. `AnalyticsDashboard.tsx`: one daily table by language (raw counts, no percentages under 30 rows), a product split, a source split, and the error counts.
7. Tests: funnel stage maths, language tagging, the internal filter, and a test that no event payload can carry `dob`, `time`, `place`, `lat`, `lon` or `name`.

## Task 3 — Make the two paid reports different and worth the price

Goal: a visitor can say in one sentence what each report adds over the free page.

1. **Reproducible overlap table.** Add `scripts/report-overlap.mts` that builds, for the sample chart and two more fixed charts, the free Kundli reading, the free "What's ahead" (`src/lib/vedic/whatsAhead.ts`), the free Varshphal, the Year-Ahead and the Complete Kundli, and writes `docs/REPORT-OVERLAP.md`: words per section, which topics appear where, identical sentences, and contradictions (the same month called good in one output and careful in another). Fix every contradiction it finds, or list it in the report-back with the reason it is not one.
2. **Deepen the Year-Ahead month section** (`src/lib/vedic/yearReport.ts`). Each of the 12 months gets:
   - one plain headline (a clear statement, not "moderately supportive");
   - separate lines for work, money, relationships and wellbeing, each derived from the chart factors already computed for that month, not from a rotating phrase list;
   - the dates that matter in that month;
   - one practical thing to do and one thing to hold off on;
   - a one-line "why" naming the period and transit behind it.
   Write so a reader with no astrology background understands every sentence on first reading. No sentence may promise an outcome; these are periods the reading treats as more supportive or more demanding.
3. **Add a short closing chapter** to Year-Ahead: "What this reading cannot tell you" (it does not fix outcomes; birth-time accuracy matters; it is not medical, legal or financial advice).
4. **Stop the two reports competing.** In the Complete Kundli, replace "2027 month by month" with a one-screen 2027 summary (theme, the two best months, the two careful months) and a line pointing to the Year-Ahead for the month-by-month. Keep "2027 at a glance". Update the chapter list in `KundaliReportOffer.tsx`, both sample pages, `Pricing.tsx`, `PricingHi.tsx`, `Upgrade.tsx` and the bundle text so nothing still promises month-by-month inside Complete Kundli. **Founder to confirm this point before it ships; if he says no, leave Complete Kundli as it is and make the comparison table say plainly that Year-Ahead is the deeper 2027.**
5. **Free preview of the paid report = one complete month.** The Year-Ahead preview shows the current or next calendar month in full, exactly as a buyer sees it, and the other 11 as headline only. Built on the device (`previewResponse`); the other months' bodies must not be in the preview payload (keep the existing "preview exposes no locked body" test and extend it).
6. Hindi: the same structure, written natively.
7. Tests: forbidden-words test over 12 charts for both reports in both languages; every month has all four life lines; no two months share an identical body; word count of the Year-Ahead locked part is at least 1.6× today's.

## Task 4 — One clear offer on the Kundli result

Files: `src/pages/KundaliPage.tsx`, `src/components/vedic/KundaliReportOffer.tsx`.

1. **Placement.** Directly after the chart summary (before "Your chart, interpreted"), show one offer card for the Year-Ahead. The long existing offer stays where it is, lower down, as the Complete Kundli section.
2. **The card, in this order:**
   - Headline. EN: "Your 2027, month by month — from your own birth chart". HI: "आपका 2027, महीने-दर-महीने — आपकी अपनी कुंडली से".
   - The one free month from Task 3.5, in full.
   - Three bullets, each taken from the real locked chapter titles of this visitor's preview (never invented).
   - Button. EN: "Get my 2027 report — {price}". HI: "मेरी 2027 रिपोर्ट लें — {price}". Price from `priceOf('year_report')`, currency from `detectCountry()` as today.
   - Under the button, only statements that are true today: one-time payment, no subscription, opens immediately on this site and stays in your account, 7-day refund, "your free Kundli stays free", and a link to the full sample (`/year-ahead-report/`, `/hi/year-ahead-report/`).
   - A "What's the difference?" row that opens the comparison table.
3. **Comparison table** (three columns: Free Kundli · 2027 Year-Ahead · Complete Kundli; rows: what it is for, what it contains, price). Fill it from the real section lists after Task 3, not from marketing copy. Same table on `/pricing/` and both sample pages.
4. **Fewer choices at once.** In the lower offer: Complete Kundli first, then the bundle, then gift. Remove the second Year-Ahead card from there (it now lives at the top); keep `?for=year-report` scrolling to the top card.
5. **Before sign-up, say why.** A signed-out visitor pressing buy sees one line before leaving the page: "Create a free account so your report is saved and you can open it again." (Hindi equivalent.)
6. The buy button must never be silently dead: while the preview loads it shows "Preparing…" and is announced as busy; if the preview fails, the button still works and goes to the report page, and `preview_failed` is recorded.
7. Do not add a sticky bar in this release.
8. Tests: the card renders with the free month and no locked month bodies; the three bullets come from the preview; the button works when the preview request fails; Playwright phone test that the top offer is within 5 screens of the top after a chart is generated.

## Task 5 — Buying path and privacy

1. **Carry everything through sign-up.** Product, report language, currency shown, and the chart must survive: buy click → `/auth/` → email confirmation link (possibly opened in another tab) → back on the result → report page → checkout. Add a Playwright local test for the same-tab path and a unit test for the saved-return path (`RETURN_KEY` / `takeSavedReturn` in `src/hooks/useAuth.ts`).
2. **Birth details out of the page address.** `KundaliPage.tsx` (about line 266–275) writes `dob`, `time`, `place`, `lat`, `lon`, `name` into the URL with `replaceState`, so a reload or language switch keeps the chart. Keep that behaviour without the address: store the details in `sessionStorage` under one key and keep only a short opaque marker in the URL if one is needed. Reading an old-style link with the details still works (then clean the address).
   - The EN/हि switch and the Lal Kitab and other cross-tool links pass the chart through the same session store, not the query string.
   - Every share action (WhatsApp text, share card, copy link) shares the bare tool URL plus `?ref=share`. Add a test that no share text or link contains a date, time, place or coordinates.
   - Set `Referrer-Policy: strict-origin-when-cross-origin` site-wide if it is not already set.
   - Apply the same change to the matching page if it does the same thing; check Sade Sati, Dasha, Varshphal and Child Kundli and list what you found.
3. **Payment reliability audit** (read `api/create-order.ts`, the Razorpay webhook, `api/kundli-report.ts`). Confirm, with the file and line for each, and fix anything missing:
   - the order amount and product are set by the server;
   - the payment signature is verified on the server;
   - access is granted only after a confirmed payment;
   - a repeated webhook does not grant twice;
   - a buyer who closes the browser after paying still gets the report on next visit;
   - a paid report that fails to build shows the buyer a clear message with the support address (`hello@bornclock.com`) and writes `paid_not_delivered`.
4. **Refund promise.** The offer says "7-day refund". Check that `/refund` or the terms page says the same thing in the same words, and that it names how to ask. Fix the page, not the promise.
5. Report whether Razorpay international cards can be confirmed from code or config. If not, say so; do not assume.

## Task 6 — Bring search visitors to the offer

1. Every 2027 Rashifal / yearly horoscope page (English and Hindi, `src/pages/year2027/`) gets one clear block: "This page is for the whole sign. Your own 2027 depends on your full birth chart." with a button to the Kundli tool carrying `?for=year-report`. Explain the difference between a sign forecast and a birth-chart reading in three plain sentences.
2. `/year-ahead-report/` and `/hi/year-ahead-report/`: add the birth form at the top ("See your own first month free") leading to the Kundli result's top offer; add the comparison table.
3. One Hindi explainer section on the Hindi 2027 hub: "राशिफल और जन्म-कुंडली की रिपोर्ट में क्या फ़र्क़ है?" — on the existing page, not a new URL.
4. Internal links to `/year-ahead-report/` from the Kundli guide content, Varshphal, Dasha and Sade Sati pages, one each, in context.
5. Do not create new pages for keywords. No robots.txt or noindex changes.

---

## Not in this release

Paid Child Kundli report · USD landing page · share cards for matching and 2027 · sticky mobile bar · guest checkout · any price change or price test · regional-language translation of the paid path.

## Verification (all must pass before the final push)

1. `npm run typecheck` — 0 errors.
2. `npx vitest run` — all pass; quote the totals line from the log. Gate the push on the log, not on a grep.
3. `npm run build:app`, then `git checkout -- scripts/celebrity-meta.json src/data/transitSeries.json`.
4. `npx tsx scripts/e2e-local-serve.mts 4400`, phone-sized and desktop, English and Hindi:
   - after a chart, the top offer shows one full free month and is within 5 screens of the top; nothing overflows;
   - the address bar shows no birth details; reload and the EN/हि switch keep the chart; an old link with details still works;
   - buy while signed out → sign-up → back on the same chart → report page, with product and language intact;
   - the preview payload contains no locked month bodies (check the network response, not the screen);
   - both sample pages and `/pricing/` show the comparison table and no "most popular" badge;
   - the 2 Aug 2027 line reads as partial from India.
5. `docs/REPORT-OVERLAP.md` is generated and committed.
6. Do not make a real payment. Say clearly that payment and delivery are untested with real money.
7. Push to `main`. Do not run a deploy; the nightly laptop deploy (10:43 PM IST) picks it up. If `supabase/functions/report-build/index.ts` did not change, do not redeploy it.

## Report back

One short list:
- what shipped per task, with test totals;
- the overlap table's headline numbers before and after;
- every eclipse date whose India visibility could not be confirmed;
- the payment-audit checklist with file and line for each item;
- where else birth details were found in page addresses;
- Razorpay international status;
- anything skipped and why;
- the SQL to read the new funnel by day and language.

Then list what only the founder can do: one real ₹149 purchase on a phone in Hindi to prove payment and delivery; confirm Task 3.4; ask five contacts to say in their own words what the paid report adds.
