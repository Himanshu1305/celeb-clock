# Competitor audit — 25 December 2026

Test inputs: Test A = 15 Aug 1995, 10:30, New Delhi (28.6139 N, 77.2090 E, IST). Panchang = New Delhi, 25 Dec 2026.
Collected in a real browser (Drik Panchang, Prokerala, AstroSage) on 25 Dec 2026. KundliGPT values from the 24 Dec screenshots.

## 1. Kundli — vs Prokerala + KundliGPT
| Item | BornClock | Prokerala | Match |
|---|---|---|---|
| Ascendant | 178.46° (Kanya 28°28′) | 178°27′ | ✓ |
| Sun / Moon / Mercury / Venus / Mars | 118.12 / 354.93 / 135.27 / 116.53 / 171.32 | 118°7′ / 354°55′ / 135°16′ / 116°31′ / 171°19′ | ✓ ×5 |
| Jupiter / Saturn / Rahu / Ketu | 221.97 / 329.70 / 185.99 / 5.99 | 221°58′ / 329°42′ / 185°59′ / 5°59′ | ✓ ×4 |
| Birth Tithi / Nakshatra / Yoga / Karana | Krishna Panchami / Revati 3 / Shula / Taitila | same (Soola) | ✓ ×4 |
| Gana / Yoni | Deva / Elephant | Deva / Elephant | ✓ ×2 |
KundliGPT planet degrees (24 Dec screenshot) also match to 0.1°.
- BornClock better: free dated reading, 5-level Dasha, free PDF, free AI chat, Varshphal/Lal Kitab/KP, no sign-in.
- They're better: Prokerala writes long traditional meanings for each birth item; Sudarshana Chakra; Vikram Samvat date of birth, God/Gothram/Bhutham rows.
- Gap fixed now (SMALL): birth Panchang + Gana/Yoni/Nadi/Varna card shown up front (was only in the closed advanced section).
- LARGE: Sudarshana Chakra; birth Vikram Samvat date + God/Gothram/Bhutham; long per-item meanings.

## 2. Panchang — vs Drik Panchang (New Delhi, 25 Dec 2026)
| Item | BornClock | Drik | Match |
|---|---|---|---|
| Sunrise / Sunset | 07:11 / 17:31 | 07:11 / 17:31 | ✓ |
| Tithi end | 23:26 | 23:25 | ✓ (1 min) |
| Nakshatra end | 22:51 | 22:50 | ✓ (1 min) |
| Yoga / Karana end | 08:29 / 13:15 | 08:28 / 13:14 | ✓ (1 min) |
| Rahu / Gulika / Yamaganda | 11:04–12:21 / 08:29–09:46 / 14:56–16:13 | same | ✓ |
| Abhijit / Brahma Muhurta | 12:00–12:42 / 05:22–06:17 | 12:01–12:42 / 05:22–06:17 | ✓ |
| Amrit Kalam / Varjyam | 20:44–22:08 / 12:19–13:43 | 20:43–22:07 / 12:18–13:42 | ✓ (1 min) |
| Dur Muhurtam | 09:15–09:57, 12:42–13:23 | same | ✓ |
| Hindu month, Samvat, moonrise, moonset (NEW) | Pausha/Margashirsha, VS 2083, 19:06, 08:22 | same | ✓ (5 dates) |
- Gaps fixed now (SMALL): Hindu month (Purnimanta + Amanta), Vikram + Shaka Samvat, moonrise/moonset, Disha Shool, Pratah/Sayahna Sandhya, Nishita (all verified vs Drik; tests in panchangDrikExtras.test.ts).
- LARGE: Panchaka Rahita Muhurta, Udaya Lagna table, special yogas (Sarvartha Siddhi, Amrit Siddhi, Dwipushkar…), Godhuli (Drik formula not confirmed), Shiva/Agni vasa, Anandadi yoga.

## 3. Rashifal 2027 — vs AstroSage (Meen / Pisces)
All 9 transit periods match (Jupiter 25 Jan / 26 Jun / 26 Nov 2027; Saturn 3 Jun / 20 Oct 2027; Rahu Makara 11th, Ketu Karka 5th all year). Drik Panchang confirms the same ingress dates.
- BornClock better: month-by-month for 12 months, eclipse houses, lucky months/colours, personal ₹149 report.
- They're better: separate Business, Education, Family, Property & Vehicle sections; combust + retrograde dates for Mercury, Venus, Mars; life-area "best / caution months" table; ~4,700 words vs ~3,100.
- LARGE: the extra sections (12 rashis × English + Hindi) and inner-planet retro/combust dates.

## 4. Manglik — vs Prokerala
Different by convention: Prokerala → "Manglik (mild, Mars in 1st) — cancelled" by 4 rules (Mars in Kanya in 1st; Jupiter aspects 7th; 7th lord aspects 7th; Moon in a Kendra). BornClock → Manglik High (Lagna 1st + Moon 7th), no cancellation under the AstroSage convention we follow.
- Fixed now: every rule BornClock checks shown as applies / does not apply (manglik page + matching), with a note on other traditions.
- LARGE (decision needed): show Prokerala-style extra rules as "other traditions also say…" for the chart.

## 5. Sade Sati — vs Prokerala (Moon in Meena)
All 9 phase segments 2022–2030 identical (e.g. Peak 29 Mar 2025 – 3 Jun 2027; Setting 3 Jun – 20 Oct 2027; Peak 20 Oct 2027 – 23 Feb 2028). Kantaka (Small Panoti) 30 May 2032 vs 31 May 2032 (1 day, time-zone edge).
- They're better: table runs to 2115 (ours 1950–2060). LARGE? No — small, but low value.

## 6. Numerology — Not tested (no competitor run this round). No comparison box shown.

## Manual screenshots needed
None this round (all sites opened in the browser).

## Update — 25 Dec 2026 (second pass): all four large gaps closed
- **Panchang** — special yogas (Sarvartha Siddhi, Amrit Siddhi, Guru/Ravi Pushya, Dwipushkar, Tripushkar, Ravi Yoga), Panchaka Rahita Muhurta, Udaya Lagna and Godhuli Muhurta added. Verified vs Drik: every January 2027 day (Godhuli 31/31; yogas within 2 min), 2027 yearly lists (Amrit Siddhi 27/27, Guru Pushya 5/5, Dwipushkar 10/10, Tripushkar 19/19), Panchaka + Udaya Lagna on 4 dates. Tests: panchangExtrasDrik.test.ts.
- **Manglik** — "Other traditions also check" (Jupiter on the 7th, 7th lord on the 7th, Moon in a Kendra, Mars with Jupiter/Moon), display only. For Test A it lists the same 3 rules Prokerala cites.
- **Kundli** — birth Panchang with a plain meaning per item (weekday, Tithi, Nakshatra + deity, Yoga, Karana), Vikram Samvat + Hindu month of birth (Test A: Shravana, VS 2052 — same as Prokerala), Sudarshana Chakra table with strong houses.
- **Rashifal 2027** — Business, Education, Family, Property & vehicles sections (12 rashis, English + Hindi); retrograde + combust table. Retro dates and Venus/Saturn combust match AstroSage to the day; Jupiter combust within 2 days (orb difference).
- Still theirs: Drik's Shiva/Agni Vasa, Anandadi & Tamil yoga; Prokerala's Gothram/Bhutham rows and downloadable Manglik report; AstroSage's longer pages and paid consultations.
