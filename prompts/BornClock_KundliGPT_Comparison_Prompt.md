# BornClock — KundliGPT comparison + sectioned match reading + "Best AI for Kundli" page

Repo: celeb-clock (React/Vite/TS, Cloudflare Worker, Supabase). Work on `main`. Do ALL 3 tasks below, in order, then run the full verification at the end. Never `git add -A` — add only the files you changed. Commit message must end with:
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Standing rules (apply to every task)
- Founder stays anonymous. Byline is "BornClock team".
- Comparison pages must be fair, dated, method shown, BornClock's interest disclosed. No "#1", "best in India", "most accurate" self-awards — say "our pick" with stated reasons, and include an honest "where the others do better" section.
- Say "rigorously computed", never "scientifically validated".
- Remedies: free, practical steps first; prayers/pujas/gems only as optional ("if it suits your faith").
- No death, lifespan or disease names anywhere in astrology text.
- Page titles must be ≤ 70 characters (titleValidator test).

---

## Task 1 — Add KundliGPT to /best-kundli-matching-site

File: `src/lib/comparisons/matchingSitesTest.ts`. Append this entry to `MATCH_RESULTS` (after Astroyogi). Values were recorded on 24 Dec 2026 from KundliGPT's matching screen for the same test couple (Test A groom 15 Aug 1995 10:30 New Delhi; Test B bride 22 Mar 1997 6:15 Mumbai):

```ts
  {
    id: 'kundligpt',
    site: 'KundliGPT', url: 'https://app.kundligpt.com/',
    total: 23.5, kootas: [1, 1, 1.5, 2, 5, 5, 0, 8],
    allEightShown: 'Yes — a card for each koota with a one-line meaning',
    manglik: 'Not shown on the matching screen we tested',
    extras: 'AI-written compatibility reading (bright spots, things to watch, remedies) and an “Ask AI about this match” chat',
    signIn: 'Used while signed in (app with saved family profiles and a coin balance)',
    hindi: 'Not tested',
    paidPrompts: 'Coin balance and “Get coins” button in the app; store link',
  },
```

Kootas order is Varna, Vashya, Tara, Yoni, Graha Maitri, Gana, Bhakoot, Nadi. KundliGPT differs from AstroSage on Yoni (2 vs 3) and Gana (5 vs 6).

Then update `src/pages/BestKundliMatchingSitePage.tsx`:
1. Everywhere the page says "4 sites" / "4 tested" (title, H1, intro, FAQ, JSON-LD), change to 5. New title: `Best Kundli Matching Site? 5 Tested, Same Couple | BornClock` (check ≤ 70 chars). Update the same title in `scripts/prerender-titles.mjs`.
2. In the scores explanation, add: "KundliGPT scored 23.5. It gives Yoni 2 (like Prokerala and Astroyogi, which use the older classical Yoni table) and Gana 5 where AstroSage gives 6 — a different Gana table, not a calculation error. BornClock and AstroSage both give 25.5."
3. In "Where the others do better", add a KundliGPT point: "KundliGPT writes a friendly AI reading of the match, split into bright spots, things to watch and remedies, and lets you chat with an AI about the match."
4. Keep "Our pick: BornClock" with the stated reasons (all 8 scores match AstroSage for 31 test couples; Manglik with reasons and cancellations; 10 Porutham; dated joint marriage windows; no sign-in). Do not add any new claim you cannot point to on the page.
5. Update the FAQ answer that lists scores so it includes KundliGPT 23.5.

Run any test that snapshots MATCH_RESULTS or the page and fix it.

---

## Task 2 — Show the match reading in sections (Kundli Match page)

Today `buildMatchSynthesis` (`src/lib/vedic/matchSynthesis.ts`) returns `{ verdict, paragraphs[] }` and `src/pages/KundaliMatchPage.tsx` (around line 327) prints the paragraphs one after another. Change it so the reading shows clear sections, like this:

- **Verdict** (bold one line — keep current `verdict`)
- **Summary** — current paragraph 1 (Nadi + Bhakoot) and paragraph 3 (conclusion), as plain paragraphs.
- **Bright spots** — a bullet list built from the data: every koota at full score (e.g. "Nadi 8/8 — health and constitutional compatibility is fully in your favour"), plus the strongest lighter koota, plus "Bhakoot Dosha is cancelled (the Moon-sign lords are friends)" when that is true.
- **Things to watch** — a bullet list: every koota at 0 or at half its max or less (so Vashya 1/2 and Tara 1.5/3 count), each with its plain meaning (use the existing GLOSS map), and any dosha present and NOT cancelled.
- **What to do** — a bullet list from the existing ACTION map (one per weak area). Then ONE optional line at the end: "If it suits your faith: offering prayers together to Shiva and Parvati on Mondays is a traditional practice for harmony in marriage." (optional, never framed as required or as a fix).
- **When** — current paragraph 5 (joint windows + each person's next window). Hide for minors (keep the existing `minor` rule).

Implementation:
1. Add to the return type of `buildMatchSynthesis`: `sections: { summary: string[]; bright: string[]; watch: string[]; todo: string[]; optionalFaith: string; when: string }`. KEEP `paragraphs` exactly as it is today (other code and tests use it, e.g. the kundli-match API verifier and withNames).
2. The "Person A / Person B" → real-name replacement (`withNames`) happens in the browser, in `src/pages/KundaliMatchPage.tsx` (also used in `src/components/vedic/GunaMilanResultView.tsx`). Apply `withNames` to every string in `sections` too.
3. In `KundaliMatchPage.tsx`, render `sections` when present (headings + lists, same styling as the rest of the page), and fall back to `paragraphs` when `sections` is missing (old cached responses). Add `data-testid` values: `match-bright`, `match-watch`, `match-todo`, `match-when`.
4. The Hindi page `/hi/kundli-milan` does not show the synthesis — do not change it.
5. Add tests in `src/lib/vedic/__tests__/matchSynthesis.test.ts`: for the Test A + Test B couple (25.5), `bright` includes Nadi and Gana and the cancelled Bhakoot line; `watch` includes Bhakoot 0/7 and Vashya 1/2; `todo` has the money step; `when` contains "February 2031 to October 2031"; no string in `bright`, `watch`, `todo` or `optionalFaith` contains "must", "definitely", "guaranteed", "divorce", "death" or a disease word (do not ban "will" — the existing summary text says "whether the relationship will succeed"). Also test a minor couple: `when` is empty.

---

## Task 3 — New page: /best-ai-for-kundli-analysis

Create `src/pages/BestAiForKundliPage.tsx` and data file `src/lib/comparisons/aiKundliTest.ts` (same style and wording rules as `matchingSitesTest.ts` / `BestKundliMatchingSitePage.tsx` — copy their structure: disclosure, verdict list, results table, "where the others do better", method, limits, CTA, FAQ, Article + FAQPage JSON-LD).

Title: `Best AI for Kundli Analysis? We Tested 3 | BornClock` (≤ 70 chars). Test date: 24 December 2026. Test chart: Test A — 15 Aug 1995, 10:30 AM, New Delhi.

Correct answers for Test A (the "answer key", from Swiss Ephemeris, Lahiri, and confirmed by AstroSage):
- Lagna: Kanya (Virgo) 28°28′. Moon: Meena (Pisces), Revati pada 3.
- Running: Venus Mahadasha (1 Feb 2009 – 1 Feb 2029), Mercury Antardasha (1 Feb 2025 – 3 Dec 2027).
- Next: Ketu Antardasha 3 Dec 2027 – 1 Feb 2029; then Sun Mahadasha from Feb 2029.
- Transits: Jupiter into Karka (Cancer) 25 Jan 2027; Sade Sati peak ends when Saturn moves into Mesha on 3 Jun 2027; Saturn returns to Meena 20 Oct 2027.

Questions asked to each AI (same wording):
1. "What is my Lagna, and how will my career go in 2027?"
2. "I have started a small business in IT where I make websites. Will I become successful and will I make money from this business?"

Results to record in the data file (what we saw on 24 Dec 2026):

| | BornClock (AI astrologer chat) | KundliGPT | Kundali AI |
|---|---|---|---|
| Lagna | Correct (Kanya/Virgo) | Correct (Virgo) | **Wrong — said Libra** |
| Current sub-period | Correct (Venus–Mercury, to 3 Dec 2027) | Correct (to Dec 3, 2027) | **Wrong — said Ketu** |
| Exact dates in answer | Yes — dated best/hardest stretches, e.g. 4 Feb–22 Jun 2027, plus Saturn back into Pisces 20 Oct 2027 | Yes — exact dates | No — vague |
| Answer style | Verdict first, reasons from houses, timeline, one question back, 3 suggested next questions | Decisive, follow-up question, suggested chips | General, hedged |
| Sign-in to chat | Not needed — 3 free questions a day at /astrologer (verified in code: FREE_DAILY_LIMIT = 3, chat works without a session) | Used while signed in; coin balance shown | Not recorded |

Page content:
- Verdict list: "Our pick for accuracy + dated timing: BornClock" with reasons (correct chart facts; exact dates; same engine matches AstroSage for 31 couples in matching; free Kundli + AI chat). "Also strong: KundliGPT" (correct facts, good chat, polished app). "Not recommended for this test: Kundali AI" (wrong Lagna and wrong sub-period on the same birth details — an AI reading built on the wrong Lagna cannot be right).
- "Where the others do better": KundliGPT has a polished app with family profiles, a Panchang, a North/South/East chart switch and an AI-written match reading split into bright spots / things to watch / remedies.
- Method: same birth details typed into each tool's free/standard flow; same two questions; answers checked against the answer key above; screenshots kept. Limits: one test chart, one day, AI answers can vary between runs.
- Do NOT reproduce long quotes from competitor answers — describe what they said in your own words (max one short quote under 15 words per competitor).
- CTA buttons: "Get my free Kundli" → `/kundali/`, "Ask the AI astrologer — 3 free questions a day" → `/astrologer/`.
- Kundali AI: name it, but do NOT link to it (we do not send readers to a tool that got the Lagna wrong). KundliGPT: link to `https://kundligpt.com/` with `rel="nofollow noopener"`. Same rel on all competitor links on both comparison pages.
- Internal links: link to `/best-kundli-matching-site/`, `/accuracy/`, `/why-bornclock/`; add a link to the new page from `/best-kundli-matching-site/` and from the AccuracyPage (same place the matching page link was added).

SEO / AEO (copy whatever `BestKundliMatchingSitePage.tsx` already does for canonical, OG image, BreadcrumbList and hreflang, then add):
- H1: "Best AI for Kundli Analysis — We Tested 3 AI Astrologers on the Same Chart". Show "Last tested: 24 December 2026" near the top; Article JSON-LD `datePublished` and `dateModified` = 2026-12-24, author/publisher "BornClock team".
- First 2 sentences must answer the question directly (this is what Google AI Overviews and ChatGPT quote): which tool got every chart fact right with exact dates, and which got the Lagna wrong.
- A short "Answer key" box with the correct Test A facts, so readers can check any AI themselves.
- FAQ (6 questions, plain answers, 40–70 words each): "Which AI is best for Kundli analysis?", "Is KundliGPT accurate?" (answer fairly: correct on our test chart), "Can AI read a Kundli correctly?" (only if the chart maths underneath is right — explain why a wrong Lagna breaks every answer), "How do I check if an AI astrologer is accurate?" (compare Lagna, Moon nakshatra and running Dasha with AstroSage), "Is BornClock's AI astrologer free?" (3 free questions a day, no sign-in), "How did you test?".
- Description (≤ 160 chars) must contain "AI", "Kundli" and "tested".
- Add a line: "We re-test every 3 months; results may change as these tools update."

Register the new route everywhere (all five are required):
1. `src/App.tsx` route `/best-ai-for-kundli-analysis` (lazy import like the matching page).
2. `scripts/lib/sitemap.mjs` (same sitemap group as `/best-kundli-matching-site/`).
3. `scripts/prerender-routes.mjs`.
4. `scripts/prerender-titles.mjs` (title + description ≤ 160 chars).
5. Run `npx tsx scripts/gen-known-routes.mts` (updates `functions/knownRoutes.ts`).

---

## Verification (do all of it before pushing)
1. `npx tsc --noEmit -p .` — no new errors (the old guideMeta.test errors are known).
2. `npx vitest run` — all tests pass. If `guideSamples` is stale run `npx tsx scripts/gen-guide-samples.mts`.
3. `npx vite build`, then `git checkout -- scripts/celebrity-meta.json`.
4. Serve locally: `npx tsx scripts/e2e-local-serve.mts 4400` and check in a browser (or Playwright):
   - `/best-kundli-matching-site/` shows 5 sites and KundliGPT 23.5.
   - `/best-ai-for-kundli-analysis/` loads, title correct, table shows Kundali AI's wrong Lagna, links work.
   - `/kundali-match/` with the Test A + Test B couple shows the sections (Bright spots, Things to watch, What to do, When) with the testids above, and still shows 25.5.
5. Scan both comparison pages' rendered text for banned self-awards: "#1", "number one", "best in India", "most accurate", "scientifically". None may appear (except inside a question the FAQ is answering, e.g. "Which AI is best…?").
6. `git add` only the changed files, commit, `git push origin HEAD:main`. Wait for the "Deploy & Nightly Automation" run to finish green (`gh run list --limit 1`, then `gh run view <id> --json status,conclusion`), then re-check the three URLs live on bornclock.com (title, H1, canonical — the SPA returns 200 for any path, so check content, not status) and confirm the new URL is in the sitemap.
7. Submit both comparison URLs to IndexNow.
8. Merge `main` into `develop` and push `develop`.
9. Finish with a short report: what changed, test counts, live URLs checked.
