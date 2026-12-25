# BornClock — competitor parity: 5 matching upgrades + market-leader audit of 6 pages

Repo: celeb-clock (React/Vite/TS, Cloudflare Worker, Supabase, Gemini). Work on `main`.
Do PART A fully, then PART B, then the VERIFICATION. Never `git add -A` — add only files you changed.
Every commit message ends with:
```
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

## Standing rules (every task)
- Founder stays anonymous; byline "BornClock team".
- Claims only from tests we ran — dated, method shown. No "#1", "number one", "best in India", "most accurate", "scientifically". "Rigorously computed" is fine.
- Remedies: free practical steps first; prayers/pujas/gems only as optional ("if it suits your faith").
- No death, lifespan or disease names in astrology text. Body areas + "regular check-ups" are fine.
- Never invent a competitor result. If you could not see it, write "Not tested" / "Could not access" — never a guess.
- Page titles ≤ 70 characters, meta descriptions ≤ 160.
- Things that ALREADY EXIST — do not rebuild: 5-level Dasha incl. Prana (`src/lib/vedic/dashaDeep.ts`), free Kundli PDF (`kundali-download-pdf` button), PWA install (`public/manifest.json` + `sw.js`), ₹199 match report (`MatchReportOffer`), North/South/East chart styles, Family dashboard, Panchang, 10 Porutham + Kerala Papasamyam on the match page.

---

# PART A — five matching upgrades (`/kundali-match/`)

Files you will mainly touch: `src/pages/KundaliMatchPage.tsx`, `api/kundali-match.ts`, `src/lib/vedic/manglik.ts`, `src/lib/vedic/porutham.ts` (read only), `api/vedic-chat.ts`, `src/lib/vedic/chatGuardrails.ts`, `src/components/AstrologerChat.tsx`, `src/services/chatService.ts`, `src/pages/KundaliPage.tsx`.

## A1. Rajju + Vedha flags next to the total (from Astroyogi)
- Directly under the 36-point total (before the koota cards) show two small badges from the existing `porutham` result:
  - `Rajju: OK` (green) / `Rajju Dosha` (amber) — `data-testid="kmatch-rajju-flag"`
  - `Vedha: OK` / `Vedha Dosha` — `data-testid="kmatch-vedha-flag"`
- Each badge has a one-line plain explanation on hover/tap (TermTip) and a link "See all 10 Porutham ↓" that scrolls to the Porutham section.
- Use the values already computed in `calculatePorutham` — do not recompute or change the logic.

## A2. Mangal Dosha step-by-step checklist (from Prokerala)
- Today `assessManglik` returns only the cancellations that APPLY. Add a display-only `checks: Array<{ rule: string; applies: boolean; detail: string }>` to `ManglikAssessment`, listing EVERY rule BornClock evaluates, each marked applies / does not apply, with the chart fact behind it (e.g. "Mars is in Leo — not its own sign (Aries/Scorpio)").
- Rules to show (these four already drive `cancelled` — keep that logic EXACTLY as is):
  1. Mars in its own sign (Aries/Scorpio)
  2. Mars exalted (Capricorn)
  3. Jupiter aspects Mars
  4. Venus aspects Mars
- On the MATCH page only, add rule 5 as a match-level line: "Both partners are Manglik — the doshas balance each other (mutual cancellation)". Show it when both are Manglik.
- Then a short note under the checklist: "Some traditions also count more exceptions (for example Mars in certain signs by house). BornClock follows the AstroSage convention (Lagna + Moon, houses 1/4/7/8/12), so the result matches AstroSage." Do NOT add those extra exceptions to the logic — the Manglik verdict must keep matching AstroSage (existing evidence tests must stay green).
- Render the checklist on `/kundali-match/` for each person (✓ applies / – does not apply) and on `/manglik` (same component). `data-testid="manglik-checklist"`.
- Tests: Test A + Test B couple — every rule row present with correct applies flags; `hasDosha` and `cancelled` unchanged versus before (snapshot the old values first).

## A3. Choose the matching system on the form (from Prokerala)
- Add a 2-option toggle above the Calculate button: "North Indian — 36-point Guna Milan" (default) / "South Indian — 10 Porutham". `data-testid="kmatch-system"`. Remember the choice in `localStorage` (try/catch).
- The chosen system's result is shown FIRST (its own summary line at the top); the other system stays visible below, collapsed under "Also see: …".
- Add `?system=south` support in the URL so South-India landing pages and the Tamil/Telugu/Malayalam/Kannada language pages can link straight to it. Add that link on those language pages' matching links if they have one.
- No change to any calculation.

## A4. "Ask the AI about this match" (from KundliGPT)
- Button under the match reading: "Ask the AI astrologer about this match" — `data-testid="kmatch-ask-ai"`. It opens the existing `AstrologerChat` inline (below the result), in a new MATCH mode.
- Client: `AstrologerChat` gets an optional prop `match?: { a: SavedBirthProfile-like; b: ...; groom: 'A'|'B'; names: {a,b} }`. `sendChatMessage` sends `partner` (the second birth, same shape as `birth`) and `mode: 'match'`.
- Server (`api/vedic-chat.ts`): when `mode === 'match'` and `partner` is valid:
  - compute both charts and the match exactly as `api/kundali-match.ts` does (today the file only exports `GET`: move the match computation into an exported helper, e.g. `computeMatch(a, b, groom)` in `src/lib/vedic/matchCompute.ts`, and use it from both `api/kundali-match.ts` and `api/vedic-chat.ts` — the kundali-match response must stay byte-for-byte the same; add a test that compares it before/after for Test A + Test B): 8 koota scores + total, doshas with cancelled flags, Manglik both, Rajju/Vedha, joint windows (`timing.overlaps`) and each person's next window;
  - add a `MATCH FACTS (computed — copy exactly)` block to the system prompt, plus both people's planet lines (`planetLines`) and each person's current Dasha;
  - extra rules for match mode: talk about the couple, use "Person A"/"Person B" or the names given; never say the marriage will fail or succeed; no divorce/separation/death words; dates only from MATCH FACTS or the timelines; end with the usual `NEXT:` suggestions (match-themed, e.g. "What should we do about Bhakoot?").
  - keep ALL existing scanners/guards (safety, date guard, exact-day guard, retries). Add the joint-window months to `validMonths`.
  - Free limit: the same 3 free questions a day (counted with normal chat), paid tiers unchanged.
- Suggested starter chips in match mode: "Is this a good match for marriage?", "What should we watch out for?", "When is a good time for us to marry?".
- Hindi: if the page is `/hi/kundli-milan` do nothing now (out of scope).
- Tests: unit test for the match-facts block builder (Test A + Test B → contains "25.5/36", "Bhakoot 0/7", "February 2031"); API test that `mode:'match'` without a valid partner falls back to normal chat (no crash); scanner test that a reply containing "divorce" is rejected in match mode.

## A5. Each person's full Kundli from the match result (from AstroSage)
- Under the result, two buttons: "See {name A}'s full Kundli →" and "See {name B}'s full Kundli →" (`data-testid="kmatch-kundli-a"` / `-b`), linking to `/kundali/?dob=YYYY-MM-DD&time=HH:MM&lat=..&lon=..&place=..&name=..`.
- `KundaliPage.tsx`: support those query params to PRE-FILL the form only (the user still presses the button; do not overwrite their saved profile until they submit). Validate every param; ignore bad ones. No personal data goes anywhere except this URL the user clicks.
- Keep the existing ₹199 `MatchReportOffer` exactly where it is.

---

# PART B — market-leader audit of 6 pages + dated comparison boxes

Goal: for each page below, test BornClock against the market leader with the same test chart, record where we match / are better / they are better, fix small gaps, and show a dated comparison box on the page.

Test chart (Test A): 15 Aug 1995, 10:30 AM, New Delhi (28.6139 N, 77.2090 E, IST). Correct facts: Lagna Kanya 28°28′; Moon Meena, Revati pada 3; Venus MD 1 Feb 2009–1 Feb 2029; Mercury AD 1 Feb 2025–3 Dec 2027; Sade Sati peak ends 3 Jun 2027 (Saturn into Mesha).

| Our page | Compare with | What to compare |
|---|---|---|
| `/kundali/` | AstroSage free Kundli, Prokerala Kundli | Lagna, Moon nakshatra/pada, all planet degrees (±0.1°), Dasha dates, what sections each offers (yogas, doshas, divisional charts, PDF, Hindi), sign-in needed, paid prompts |
| `/panchang/` (New Delhi, 25 Dec 2026) | Drik Panchang | Tithi + end time, Nakshatra + end time, Yoga, Karana, sunrise/sunset, Rahu Kaal, Abhijit, Choghadiya, festivals listed |
| `/rashifal/:rashi/2027` (Meena) | AstroSage 2027 Pisces | Transit dates used (Jupiter/Saturn/Rahu), sections offered, length, remedies, Hindi |
| `/manglik/` | AstroSage + Prokerala | Verdict for Test A, cancellation explanation depth |
| `/sade-sati/` | AstroSage | Phase dates for Moon in Meena |
| `/numerology/` (DOB 15 Aug 1995, name "Test A") | the top Google result for "numerology calculator" in India | Life path/Mulank/Bhagyank values and sections |

How to collect competitor data:
1. Use `curl` (with a normal browser User-Agent) or WebFetch on each competitor page. For a form-based tool, first fetch the form page, read its `<form action>` and field names from the HTML, then POST the Test A values. Known working example (AstroSage matching, used for our Dec 2026 fixture): POST `https://ascloud.astrosage.com/cloud/matchmakingoutput.asp` with fields `formfirst, name1, sex1, day1, month1, year1, hrs1, min1, sec1, longdeg1, longmin1, longew1, latdeg1, latmin1, latns1, timezone1, dst1` and the same with `2`. AstroSage's free Kundli uses a similar `ascloud.astrosage.com/cloud/…` form — discover its action and fields the same way.
2. If a site blocks automated access (Cloudflare check, login wall), DO NOT guess. Mark it "Could not access automatically" and add it to a list "Manual screenshots needed" in the report, with the exact URL, the inputs to type and what to capture.
3. Save every raw response under `docs/competitor-audit-2026-12/raw/` (gitignored if large) and the parsed values in `src/lib/comparisons/pageComparisons.ts`.

Write the report to `docs/competitor-audit-2026-12/REPORT.md`:
- One table per page: Item | BornClock | Competitor | Match? 
- "Where BornClock is better" / "Where they are better" (honest) / "Gap we can fix".
- Classify each gap: SMALL (≤ half a day, no new paid API) or LARGE.

Then:
- Fix every SMALL gap now (one commit per page). If a "gap" turns out to be a BornClock calculation mismatch, STOP on that item, write it in the report with both values, and do not change the calculation without a second source (Swiss Ephemeris check via the existing test helpers).
- LARGE gaps: list only (I will decide).

Dated comparison box on each of the 6 pages:
- New component `src/components/vedic/ComparedWithLeaders.tsx`, data from `pageComparisons.ts`. Content: "Tested against {competitor} on {date} with the same test chart: {n} of {m} values matched." + 2–3 "Where BornClock is better" bullets + 1–2 "Where {competitor} does better" bullets + link to the full report page if one exists (matching → `/best-kundli-matching-site/`, Kundli/AI → `/best-ai-for-kundli-analysis/`). `data-testid="compared-with-leaders"`.
- Show the box ONLY where we have real tested values. A page whose competitor could not be accessed gets no box (and is in "Manual screenshots needed").
- Place it right after the existing TrustStrip on pages that have one (Kundali, Manglik, Sade Sati, Numerology); on Panchang and Rashifal (no TrustStrip) place it just above the FAQ. Don't repeat the TrustStrip's claim.
- Update the "Where the others do better" list on `/best-kundli-matching-site/`: remove the points Part A has now matched (Rajju/Vedha next to the score, step-by-step Mangal Dosha, choose system, AI chat about the match, per-person full Kundli) and keep the ones still true (phone apps, more languages, live astrologers). Do the same on `/best-ai-for-kundli-analysis/` if anything there changed.

---

# VERIFICATION (all before pushing)
1. `npx tsc --noEmit -p .` — no new errors (known guideMeta.test errors excepted).
2. `npx vitest run` — all pass. Stale `guideSamples` → `npx tsx scripts/gen-guide-samples.mts`. New routes → `npx tsx scripts/gen-known-routes.mts`.
3. `npx vite build`, then `git checkout -- scripts/celebrity-meta.json`.
4. `npx tsx scripts/e2e-local-serve.mts 4400` + Playwright (`/usr/bin/google-chrome` if needed). Fill the match form with Test A (groom) + Test B (22 Mar 1997, 06:15, Mumbai) and check:
   - total still 25.5; Rajju and Vedha badges visible; Manglik checklist rows visible for both;
   - system toggle: South puts Porutham first; reload keeps the choice; `?system=south` works;
   - "Ask the AI astrologer about this match" opens chat (call the local API only if a Gemini key is configured locally; otherwise assert the request payload contains `mode:'match'` and `partner`);
   - both "full Kundli" buttons open `/kundali/` with the form pre-filled.
   - each of the 6 pages renders `compared-with-leaders` only if it has data.
5. Scan rendered text of every changed page for banned words: "#1", "number one", "best in India", "most accurate", "scientifically", "divorce", "death".
6. Commit, `git push origin HEAD:main`, wait for "Deploy & Nightly Automation" to finish green (`gh run list --limit 1`, `gh run view <id> --json status,conclusion`). Re-check live: content, not HTTP status (the SPA returns 200 for every path). Run one real match-mode chat on bornclock.com with Test A + Test B and confirm the answer uses 25.5 and a real joint window.
7. Submit changed URLs to IndexNow; merge `main` into `develop` and push.
8. Final short report: what shipped, test counts, gaps found (SMALL fixed / LARGE listed), and the "Manual screenshots needed" list.
