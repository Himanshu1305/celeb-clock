/**
 * Route → { title, description } map for HTML injection at prerender time.
 * Mirrors the SEO component logic but runs in plain Node, bypassing react-helmet-async timing.
 *
 * All data copied from the TypeScript source files; keep in sync with:
 *   src/data/zodiacData.ts, src/data/numerologyData.ts, src/data/birthstoneData.ts,
 *   src/data/blogPosts.ts, src/services/VedicZodiacExtended.ts, src/pages/*
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
// Batch 9: one shared Chinese-year helper (app + prerender) — the year rolls over at
// Chinese New Year, computed at build time so a rebuild picks up the new year.
import {
  currentChineseYear, chineseHoroscopeIndexTitle, chineseHoroscopeAnimalTitle, chineseHoroscopeIndexDescription, chineseSignDescription, chineseYearTitle, chineseYearDescription,
  CHINESE_BY_YEAR_TITLE, CHINESE_BY_YEAR_DESC,
} from '../src/lib/chineseCalendar.js';
// Batch 9b: year muhurat pages — titles/descriptions shared with MuhuratYearPage.
import { MUHURAT_YEAR_META, MUHURAT_YEAR_META_HI, MUHURAT_YEAR_SLUGS, MUHURAT_YEAR_YEARS } from '../src/lib/muhuratYearMeta.js';
// B14: 2027 pages — titles / descriptions shared with the pages (src/lib/year2027/meta.js).
import { year2027Meta } from '../src/lib/year2027/meta.js';
// B18: regional-language titles (src/lib/lang/vocab/<code>.js meta).
import { langMetaFor } from '../src/lib/lang/registry.js';
// B14: the main astrology landing pages — one shared copy with the pages.
import { guideMetaFor } from '../src/lib/seo/guideMeta.js';

// Indian born-on facet data (slug → {top3, count}) for /born-on/:slug/india titles.
const INDIA_BORNON_MAP = new Map(
  JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/indiaBornOnDates.json'), 'utf-8'))
    .map(d => [d.slug, d])
);

// Audit S13: national life-expectancy figures come from the ONE sourced table
// (UN World Population Prospects 2024, estimates for 2023) — same JSON the app reads.
// Batch 7 / W5: tarot card pages — { route: { title, description } } generated from the
// TypeScript page data by scripts/gen-tarot-meta.mts (drift-checked in tarotCards.test.ts).
const TAROT_META = JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/tarotCards/tarotMeta.json'), 'utf-8'));
// Batch 7 (W7): Panchang city names by slug (50 most-populated Indian cities).
const PANCHANG_CITY_NAMES = Object.fromEntries(
  JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/panchangCities.json'), 'utf-8'))
    .cities.map(c => [c.slug, c.name])
);
const WPP_LE = JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/lifeExpectancyWpp2024.json'), 'utf-8'));
const ANGEL_SEO = JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../src/data/angelNumbersSeo.json'), 'utf-8'));
const LEY = (country, sex = 'both') => WPP_LE.countries[country][sex].toFixed(1);
const LEDIFF = (a, b) => (WPP_LE.countries[a].both - WPP_LE.countries[b].both).toFixed(1);

// Day-8 celebrity titles/descriptions (slug → {title, desc}), generated from the
// TS data by tsx scripts/gen-celebrity-slugs.mts at build start.
let CELEB_META = {};
try {
  CELEB_META = JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), './celebrity-meta.json'), 'utf-8'));
} catch {
  CELEB_META = {};
}

// ── Zodiac ───────────────────────────────────────────────────────────────────
const ZODIAC = {
  aries:       { title: 'Aries Dates (Mar 21 – Apr 19): Traits & Compatibility | BornClock', desc: 'Everything about Aries (March 21–April 19) — personality traits, strengths, love life, career, mythology, famous Aries celebrities, and compatibility. Humanized and fully sourced.' },
  taurus:      { title: 'Taurus Dates (Apr 20 – May 20): Traits & Compatibility | BornClock', desc: 'Complete guide to Taurus (April 20–May 20) — personality traits, love life, career, mythology, famous Taurus celebrities, and compatibility. Fully sourced.' },
  gemini:      { title: 'Gemini Dates (May 21 – Jun 20): Traits & Compatibility | BornClock', desc: 'Complete guide to Gemini (May 21–June 20) — personality traits, love life, career, mythology, famous Gemini celebrities, and compatibility. Fully sourced.' },
  cancer:      { title: 'Cancer Dates (Jun 21 – Jul 22): Traits & Compatibility | BornClock', desc: 'Complete guide to Cancer (June 21–July 22) — personality traits, love life, career, mythology, famous Cancer celebrities, and compatibility. Fully sourced.' },
  leo:         { title: 'Leo Dates (Jul 23 – Aug 22): Traits & Compatibility | BornClock', desc: 'Complete guide to Leo (July 23–August 22) — personality traits, love life, career, mythology, famous Leo celebrities, and compatibility. Fully sourced.' },
  virgo:       { title: 'Virgo Dates (Aug 23 – Sep 22): Traits & Compatibility | BornClock', desc: 'Complete guide to Virgo (August 23–September 22) — personality traits, love life, career, mythology, famous Virgo celebrities, and compatibility. Fully sourced.' },
  libra:       { title: 'Libra Dates (Sep 23 – Oct 22): Traits & Compatibility | BornClock', desc: 'Complete guide to Libra (September 23–October 22) — personality traits, love life, career, mythology, famous Libra celebrities, and compatibility. Fully sourced.' },
  scorpio:     { title: 'Scorpio Dates (Oct 23 – Nov 21): Traits & Compatibility | BornClock', desc: 'Complete guide to Scorpio (October 23–November 21) — personality traits, love life, career, mythology, famous Scorpio celebrities, and compatibility. Fully sourced.' },
  sagittarius: { title: 'Sagittarius Dates (Nov 22–Dec 21): Traits & Compatibility | BornClock', desc: 'Complete guide to Sagittarius (November 22–December 21) — personality traits, love life, career, mythology, famous Sagittarius celebrities, and compatibility. Fully sourced.' },
  capricorn:   { title: 'Capricorn Dates (Dec 22 – Jan 19): Traits & Compatibility | BornClock', desc: 'Complete guide to Capricorn (December 22–January 19) — personality traits, love life, career, mythology, famous Capricorn celebrities, and compatibility. Fully sourced.' },
  aquarius:    { title: 'Aquarius Dates (Jan 20 – Feb 18): Traits & Compatibility | BornClock', desc: 'Complete guide to Aquarius (January 20–February 18) — personality traits, love life, career, mythology, famous Aquarius celebrities, and compatibility. Fully sourced.' },
  pisces:      { title: 'Pisces Dates (Feb 19 – Mar 20): Traits & Compatibility | BornClock', desc: 'Complete guide to Pisces (February 19–March 20) — personality traits, love life, career, mythology, famous Pisces celebrities, and compatibility. Fully sourced.' },
};

// ── Numerology ────────────────────────────────────────────────────────────────
const NUMEROLOGY = {
  1:  { title: 'Life Path 1 — The Leader: Traits & Famous People | BornClock', desc: 'Complete guide to Numerology Life Path 1 — The Leader. Personality, love, career, strengths, challenges, and famous people with verified calculations.' },
  2:  { title: 'Life Path 2 — The Peacemaker: Traits & Famous People | BornClock', desc: 'Complete guide to Numerology Life Path 2 — The Peacemaker. Personality, love, career, and famous people with verified Life Path calculations.' },
  3:  { title: 'Life Path 3 — The Creator: Traits & Famous People | BornClock', desc: 'Complete guide to Numerology Life Path 3 — The Creator. Personality, love, career, and famous people with verified Life Path calculations.' },
  4:  { title: 'Life Path 4 — The Builder: Traits & Famous People | BornClock', desc: 'Complete guide to Numerology Life Path 4 — The Builder. Personality, love, career, and famous people with verified Life Path calculations.' },
  5:  { title: 'Life Path 5 — The Freedom Seeker: Traits & Famous People | BornClock', desc: 'Complete guide to Numerology Life Path 5 — The Freedom Seeker. Personality, love, career, and famous people with verified Life Path calculations.' },
  6:  { title: 'Life Path 6 — The Nurturer: Traits & Famous People | BornClock', desc: 'Complete guide to Numerology Life Path 6 — The Nurturer. Personality, love, career, and famous people with verified Life Path calculations.' },
  7:  { title: 'Life Path 7 — The Seeker: Traits & Famous People | BornClock', desc: 'Complete guide to Numerology Life Path 7 — The Seeker and Philosopher. Personality, love, career, and famous people with verified Life Path calculations.' },
  8:  { title: 'Life Path 8 — The Powerhouse: Traits & Famous People | BornClock', desc: 'Complete guide to Numerology Life Path 8 — The Powerhouse. Personality, love, career, and famous people with verified Life Path calculations.' },
  9:  { title: 'Life Path 9 — The Humanitarian: Traits & Famous People | BornClock', desc: 'Complete guide to Numerology Life Path 9 — The Humanitarian. Personality, love, career, and famous people with verified Life Path calculations.' },
  11: { title: 'Master Number 11 — The Illuminator: Traits & People | BornClock', desc: 'Complete guide to Master Number 11 — The Illuminator. Spiritual gifts, challenges, personality, and famous people with verified Life Path 11 calculations.' },
  22: { title: 'Master Number 22 — The Master Builder: Traits & People | BornClock', desc: 'Complete guide to Master Number 22 — The Master Builder. Vision at scale, manifestation, challenges, and famous people with verified Life Path calculations.' },
  33: { title: 'Master Number 33 — The Master Teacher: Traits & People | BornClock', desc: 'Complete guide to Master Number 33 — the rarest life path, the Master Teacher. Compassionate service, healing, challenges, and famous people including Einstein.' },
};

// ── Birthstone ────────────────────────────────────────────────────────────────
const BIRTHSTONE = {
  january:   { title: 'January Birthstone — Garnet: History, Meaning & Geology | BornClock', desc: "The complete guide to Garnet, January's birthstone — history spanning 5,000 years, geology, mythology, famous garnets, and care tips. Sourced from GIA and Kunz (1913)." },
  february:  { title: 'February Birthstone — Amethyst: History, Meaning & Geology | BornClock', desc: "Complete guide to Amethyst, February's birthstone — Greek mythology, medieval history, geology, famous amethysts, and care instructions. Sourced from GIA and Kunz (1913)." },
  march:     { title: 'March Birthstone — Aquamarine: History, Meaning & Geology | BornClock', desc: "Complete guide to Aquamarine, March's birthstone — sailor mythology, geology, the Dom Pedro aquamarine, and care tips. Sourced from GIA and Kunz (1913)." },
  april:     { title: 'April Birthstone — Diamond: History, Meaning & Geology | BornClock', desc: "Complete guide to Diamond, April's birthstone — from Golconda mines to the Hope Diamond, geology, mythology, and the 4 Cs. Sourced from GIA." },
  may:       { title: 'May Birthstone — Emerald: History, Meaning & Geology | BornClock', desc: "Complete guide to Emerald, May's birthstone — from Cleopatra's mines to Colombian gems, mythology, geology, and care. Sourced from GIA and Kunz (1913)." },
  june:      { title: "June Birthstone — Pearl, Alexandrite & Moonstone | BornClock", desc: "Complete guide to June's birthstones — Pearl, Alexandrite, and Moonstone. History, mythology, geology, and care. Sourced from GIA and American Gem Society." },
  july:      { title: 'July Birthstone — Ruby: History, Meaning & Geology | BornClock', desc: "Complete guide to Ruby, July's birthstone — from Mogok's pigeon blood rubies to the Sunrise Ruby, mythology, geology, and care. Sourced from GIA and Kunz (1913)." },
  august:    { title: 'August Birthstone — Peridot, Spinel & Sardonyx | BornClock', desc: 'Complete guide to August birthstones — Peridot, Spinel, and Sardonyx. Volcanic origins, meteorite connections, mythology, and care. Sourced from GIA.' },
  september: { title: 'September Birthstone — Sapphire: History & Meaning | BornClock', desc: "Complete guide to Sapphire, September's birthstone — from Kashmir to Princess Diana's ring, mythology, geology, and care. Sourced from GIA and Kunz (1913)." },
  october:   { title: 'October Birthstone — Opal & Tourmaline: History | BornClock', desc: "Complete guide to October's birthstones — Opal and Tourmaline. Aboriginal mythology, Roman legend, geology, and care. Sourced from GIA." },
  november:  { title: 'November Birthstone — Topaz & Citrine: History | BornClock', desc: "Complete guide to November's birthstones — Topaz and Citrine. Imperial Topaz history, Citrine geology, mythology, and care. Sourced from GIA and Kunz (1913)." },
  december:  { title: 'December Birthstone — Tanzanite, Turquoise & Zircon | BornClock', desc: "Complete guide to December's birthstones — Tanzanite, Turquoise, and Zircon. Maasai legend, Native American history, geology, and care. Sourced from GIA." },
};

// ── Vedic zodiac: slug → { name, english } ───────────────────────────────────
const VEDIC = {
  mesh:      { name: 'Mesha',     english: 'Aries' },
  vrishabh:  { name: 'Vrishabha', english: 'Taurus' },
  mithun:    { name: 'Mithuna',   english: 'Gemini' },
  kark:      { name: 'Karka',     english: 'Cancer' },
  simha:     { name: 'Simha',     english: 'Leo' },
  kanya:     { name: 'Kanya',     english: 'Virgo' },
  tula:      { name: 'Tula',      english: 'Libra' },
  vrishchik: { name: 'Vrishchika',english: 'Scorpio' },
  dhanu:     { name: 'Dhanu',     english: 'Sagittarius' },
  makar:     { name: 'Makara',    english: 'Capricorn' },
  kumbh:     { name: 'Kumbha',    english: 'Aquarius' },
  meen:      { name: 'Meena',     english: 'Pisces' },
};

// ── Blog posts: slug → metaTitle ─────────────────────────────────────────────
const BLOG = {
  'calculate-exact-age-seconds-minutes-hours':                 'Calculate Your Exact Age in Seconds | Free Age Calculator',
  'celebrities-born-on-my-birthday-famous-birthday-twins':     'Celebrities Born on My Birthday | Find Famous Birthday Twins',
  'zodiac-signs-complete-guide-personality-traits-compatibility': 'Zodiac Signs Guide | Personality Traits & Compatibility',
  'birthstones-by-month-complete-guide-meaning-history':       'Birthstones by Month | Meanings, Colors & Healing Properties',
  'how-to-increase-life-expectancy-science-backed-tips':       'Increase Life Expectancy | 10 Science-Backed Tips',
  'birthday-traditions-around-the-world-unique-celebrations':  'Birthday Traditions Around the World: What Every Culture Celebrates',
  'why-knowing-exact-age-matters-practical-uses':              'Why Know Your Exact Age? 7 Practical Uses You Never Knew',
  'how-sleep-affects-life-expectancy-complete-guide':          'Sleep & Life Expectancy | How Rest Affects How Long You Live',
  'best-foods-to-eat-to-live-longer-longevity-diet':           'Best Foods to Eat to Live Longer: The Science-Backed Longevity Diet Guide (2026)',
  'how-exercise-affects-life-expectancy-workout-guide':        'Exercise & Life Expectancy | Best Workouts to Live Longer',
  'how-stress-affects-health-life-expectancy-management-tips': 'Stress & Life Expectancy | How Stress Shortens Your Life',
  'bmi-weight-life-expectancy-healthy-weight-guide':           'BMI & Life Expectancy | How Weight Affects How Long You Live',
  'smoking-life-expectancy-how-to-quit-complete-guide':        'Smoking & Life Expectancy | How Smoking Shortens Your Life',
  'secrets-of-people-who-live-to-100-centenarian-habits':      'How to Live to 100 | 10 Centenarian Secrets Revealed',
  'hidden-cost-chronic-stress-rewires-brain-body':             'Chronic Stress Effects on Brain & Body | Science-Backed Guide',
  'loneliness-deadly-as-smoking-social-connection-longevity':  'Loneliness & Mortality Risk | Social Connection Science',
  '5-minute-morning-routine-add-years-to-life':                '5-Minute Morning Routine for Longevity | Science-Backed',
  'ultra-processed-foods-shortening-lifespan':                 'Ultra-Processed Foods & Lifespan | NIH Research Explained',
  'walking-vs-running-which-exercise-live-longer':             'Walking vs Running for Longevity | Research Compared',
  'preventive-health-screening-guide':                         'Preventive Health Screenings — The Tests That Could Save Your Life | BornClock',
  'community-social-longevity':                                'Community, Social Bonds and Longevity — Why Relationships Are Your Greatest Health Asset | BornClock',
  'how-long-does-it-take-to-form-a-habit-longevity':           'How Long Does It Take to Form a Habit? Science Says 66 Days',
  'life-expectancy-india-complete-guide-2026':                 'Life Expectancy India 2026: State Data, Gender Gap & How to Beat the Average',
  'what-happens-body-when-you-quit-smoking-timeline':          'What Happens When You Quit Smoking: 20-Minute to 15-Year Timeline',
  'numerology-life-path-numbers-complete-guide':               'Numerology Life Path Numbers 1–9: Meaning, Career & Love Guide',
  'blue-zones-diet-what-centenarians-actually-eat':            'The Blue Zones Diet: What Centenarians Actually Eat Every Day',
  'heart-disease-risk-factors-how-age-affects-heart-health':   'Heart Disease Risk Factors: How Age, Habits and Genetics Determine Your Risk',
  'unique-birthday-gift-ideas-personalised-meaningful-2026':   '30 Unique Birthday Gift Ideas 2026: Personalised & Meaningful',
  // SEO-MAGNET-2 Phase C
  'best-month-to-be-born-what-data-says':                      'Best Month to Be Born? The Data | BornClock',
  'biorhythm-workouts-honest-guide-training-by-cycles':        'Biorhythm Workouts: An Honest Guide | BornClock',
  'born-on-a-national-holiday-birthday-history':               'Born on a National Holiday | BornClock',
  'cycle-syncing-for-men-gender-neutral-version':              'Cycle Syncing for Men | BornClock',
  'how-we-rank-celebrity-birthdays-sitelinks':                 'How We Rank Celebrity Birthdays | BornClock',
  '7-day-energy-forecast-rhythm-awareness':                    'The 7-Day Energy Forecast Explained | BornClock',
};

// ── Answers pages ─────────────────────────────────────────────────────────────
// Optional per-answer meta descriptions (default is generated from the title).
// Keep 'what-is-my-biological-age' in sync with WHAT_IS_BIO_AGE_DESC in
// src/content/biologicalAgeMeta.ts (guarded by a vitest).
const ANSWER_DESC = {
  'what-is-my-biological-age': 'Biological age is an estimate of how your body is doing compared with your calendar age. Try our free 15-question estimate: fitness, BMI, waist, blood pressure, sleep, smoking, alcohol and exercise.',
};

const ANSWERS = {
  'what-is-my-biological-age':             'What Is My Biological Age? The Short Answer + Free Test | BornClock',
  'what-is-my-zodiac-sign':                'What Is My Zodiac Sign? Western, Vedic and Chinese Explained | BornClock',
  'what-is-my-life-path-number':           'What Is My Life Path Number and What Does It Mean? | BornClock',
  'how-to-calculate-age':                  'How to Calculate Your Exact Age in Years, Months, Days and Seconds | BornClock',
  'how-to-live-longer':                    'How to Live Longer: What Science Actually Says | BornClock',
  'what-is-bmi':                           'What Is BMI and What Does Your Number Actually Mean? | BornClock',
  'what-is-life-expectancy':               'What Is Life Expectancy and How Is It Calculated? | BornClock',
  'how-does-stress-affect-life-expectancy':'How Does Stress Affect Life Expectancy? The Science Explained | BornClock',
  'how-many-days-until-my-birthday':        'How Many Days Until My Birthday? Count the Exact Days | BornClock',
  'what-is-my-moon-sign':                  'What Is My Moon Sign? How to Find It by Date of Birth | BornClock',
  'what-affects-life-expectancy-most':     'What Affects Life Expectancy Most? What a Harvard Study Found | BornClock',
  'what-is-epigenetic-age':                'What Is Epigenetic Age? The Science of Biological Aging | BornClock',
  'what-is-vedic-astrology':               'What Is Vedic Astrology? Why Your Sign Is Probably Different | BornClock',
};

// ── Static pages ──────────────────────────────────────────────────────────────
const STATIC = {
  // (homepage '/' title is handled directly in getTitleForRoute above)
  // Day-8 celebrity index + hubs
  '/celebrity':            { title: 'Indian Celebrity Birthdays: Zodiac Sign, Rashi & Age | BornClock', desc: 'Birthday, age, zodiac sign, Moon sign (Rashi) and numerology profiles for Indian celebrities — actors, cricketers, singers, leaders and more.' },
  '/celebrity/bollywood':  { title: 'Bollywood Celebrity Birthday Profiles | BornClock', desc: 'Birthday, age, zodiac and numerology profiles for Bollywood actors and film personalities.' },
  '/celebrity/cricket':    { title: 'Indian Cricket Celebrity Birthday Profiles | BornClock', desc: 'Birthday, age, zodiac and numerology profiles for Indian cricketers.' },
  '/celebrity/politics':   { title: 'Indian Political Celebrity Birthday Profiles | BornClock', desc: 'Birthday, age, zodiac and numerology profiles for Indian political leaders.' },
  '/celebrity/business':   { title: 'Indian Business Leader Birthday Profiles | BornClock', desc: 'Birthday, age, zodiac and numerology profiles for Indian business leaders.' },
  '/celebrity/music':      { title: 'Indian Music Celebrity Birthday Profiles | BornClock', desc: 'Birthday, age, zodiac and numerology profiles for Indian musicians and singers.' },
  '/celebrity/sports':     { title: 'Indian Sports Celebrity Birthday Profiles | BornClock', desc: 'Birthday, age, zodiac and numerology profiles for Indian sports personalities.' },
  '/age-calculator':        { title: 'Age Calculator — Exact Age in Seconds (Free) | BornClock', desc: 'Free age calculator — find your exact age in years, months, days, hours and seconds. Plus celebrity birthday match, zodiac sign, and life expectancy. Instant, accurate, free.' },
  '/age-in-days':           { title: 'Age in Days Calculator — How Many Days Old? | BornClock', desc: 'Find out exactly how many days old you are — updated live, including leap years. Most people are surprised how large the number is. Free, instant, no sign-up.' },
  '/age-in-seconds':        { title: 'Age in Seconds Calculator — Seconds Alive | BornClock', desc: 'Calculate exactly how many seconds old you are — live, updating every second. Most 30-year-olds have passed 946 million seconds. Free, instant, no sign-up.' },
  '/birthday-countdown':    { title: 'Birthday Countdown — Days Until Your Birthday | BornClock', desc: 'Find out exactly how many days until your next birthday — down to the day. See what day of the week it falls on and who shares it. Free, no sign-up.' },
  '/life-expectancy-india-vs-usa': { title: 'Life Expectancy India vs USA — The Gap | BornClock', desc: `India's life expectancy is ${LEY('India')} years; the USA's is ${LEY('United States')}. The gap has specific causes — and India is closing it faster than most people realize.` },
  '/life-expectancy-india':     { title: 'Life Expectancy in India 2026: By State, Gender & Causes | BornClock', desc: `India's life expectancy is ${LEY('India')} years (UN WPP 2024, 2023 estimate). Here's what drives it, how it compares globally, and what Indian adults can do to outlive the national average.` },
  '/life-expectancy-usa':       { title: 'Life Expectancy in the USA — 2026 Data | BornClock', desc: `US life expectancy is ${LEY('United States')} years — after a sharp fall in 2020-21 and a recovery by 2023. Here's why, and what Americans can do about it.` },
  '/life-expectancy-japan':     { title: 'Life Expectancy in Japan — 2026 Data | BornClock', desc: `Japan's life expectancy is ${LEY('Japan')} years — the highest of any large nation. The reasons are specific, evidence-based, and partially replicable anywhere.` },
  '/life-expectancy-uk':        { title: 'Life Expectancy in the UK — 2026 Data | BornClock', desc: `UK life expectancy is ${LEY('United Kingdom')} years, but there's a 10-year gap between the healthiest and least healthy regions. Here's what the data shows.` },
  '/life-expectancy-australia': { title: 'Life Expectancy in Australia — 2026 Data | BornClock', desc: `Australia's life expectancy is ${LEY('Australia')} years — among the highest in the world. Here's what drives it and where the gaps remain.` },
  '/life-expectancy-canada':    { title: 'Life Expectancy in Canada — 2026 Data | BornClock', desc: `Canada's life expectancy is ${LEY('Canada')} years. Here's what drives it, how provinces compare, and why Canada outperforms the USA by ${LEDIFF('Canada', 'United States')} years.` },
  '/life-expectancy-germany':   { title: 'Life Expectancy in Germany — 2026 Data | BornClock', desc: `Germany's life expectancy is ${LEY('Germany')} years — below most Western European neighbours. Here's why, including the persistent east-west divide.` },
  '/life-expectancy-china':     { title: 'Life Expectancy in China — 2026 Data | BornClock', desc: `China's life expectancy is ${LEY('China')} years — up from ${Math.round(WPP_LE.history.China['1970'])} in 1970. Here's one of history's most dramatic health transformations and what still drives gaps.` },
  '/life-expectancy-singapore': { title: "Life Expectancy in Singapore — 2026 Data | BornClock", desc: `Singapore's life expectancy is ${LEY('Singapore')} years — one of the highest globally. Here's how a city-state with no natural resources built one of the world's healthiest populations.` },
  '/life-expectancy-brazil':    { title: 'Life Expectancy in Brazil — 2026 Data | BornClock', desc: `Brazil's life expectancy is ${LEY('Brazil')} years. Here's how inequality, violence, and regional gaps shape Brazilian longevity — and what's improving.` },
  '/meri-umar-kitni-hai':       { title: 'मेरी उम्र कितनी है — Age Calculator in Hindi | BornClock', desc: 'अपनी सटीक उम्र जानें — साल, महीने, दिन, घंटे और सेकंड में। BornClock का मुफ्त age calculator हिंदी में।' },
  '/jivan-kal-calculator':      { title: 'जीवन काल Calculator — Life Expectancy in Hindi | BornClock', desc: 'आप कितने साल जिएंगे? BornClock का मुफ्त life expectancy calculator आपकी lifestyle के आधार पर आपका जीवन काल बताता है।' },
  // Keep in sync with HINDI_BIO_AGE_TITLE / HINDI_BIO_AGE_DESC in src/content/biologicalAgeMeta.ts.
  '/biological-age-hindi':      { title: 'Biological Age Calculator हिंदी में — शरीर की उम्र | BornClock', desc: 'मुफ़्त Biological Age Calculator हिंदी में — 15 सवाल: धड़कन, पुश-अप, संतुलन, नींद, BMI, कमर, ब्लड प्रेशर, धूम्रपान, शराब और व्यायाम। lifestyle पर आधारित अंदाज़ा, लैब टेस्ट नहीं।' },
  '/embed':                     { title: 'Free Age Calculator Widget for Your Website | BornClock', desc: "Embed BornClock's live age calculator on your website in 30 seconds. Copy one line of code — free forever, no API key, we handle hosting and accuracy." },
  '/widget/age-calculator':     { title: 'Age Calculator Widget | BornClock', desc: "Free embeddable age calculator widget by BornClock — shows exact age in years, months, days and seconds." },
  '/sun-vs-moon-sign':      { title: 'Sun Sign vs Moon Sign — What They Mean | BornClock', desc: "Your sun sign is your public face. Your moon sign is your 2am self. Most people find their moon sign more accurate once they discover it. Here's why." },
  // B23: the Worker replaces both with today's dated title and list (daily kinds birthdays-today*).
  '/todays-birthdays':      { title: 'Famous Birthdays Today — Celebrities Born Today | BornClock', desc: 'Which celebrities were born today? The famous people — Indian and global — who share today’s birthday, with their ages, each with a full birthday and zodiac profile.' },
  '/todays-birthdays/india': { title: 'Aaj Kiska Birthday Hai? Indian Celebrity Birthdays Today | BornClock', desc: 'Aaj kiska birthday hai? The Indian actors, cricketers, singers and leaders born today, with their ages — each with a birthday, zodiac and Rashi profile.' },
  '/numerology':            { title: 'Numerology Calculator — Mulank, Bhagyank & Name Number | BornClock', desc: 'Free numerology calculator: your Mulank and Bhagyank (Indian method), Chaldean name number and Western Life Path from your date of birth — with the working shown.' },
  '/generation':            { title: 'Which Generation Are You? — Complete Generational Guide | BornClock', desc: 'Find your generation — Baby Boomer, Gen X, Millennial, Gen Z, or Gen Alpha — from your birth year. Characteristics, defining events, and cultural context.' },
  '/planetary-age':         { title: 'Planetary Age Calculator — Your Age on Every Planet | BornClock', desc: 'Calculate your age on all 8 planets plus the Moon. See how planetary orbital periods compare to life on Earth. Free, instant, accurate.' },
  '/weight-on-planets':     { title: 'Weight on Other Planets — Free Calculator | BornClock', desc: 'Enter your weight and see it on all 8 planets and the Moon — from bouncy Moon gravity to crushing Jupiter — using NASA surface-gravity data. Fun, free, nothing stored.' },
  '/upgrade':               { title: 'Upgrade to BornClock Premium | BornClock', desc: 'Unlock your Birthday Blueprint — personalised 11-section report covering celebrity twins, zodiac, numerology, life path, tarot, and more. Monthly or annual subscription.' },
  '/pricing':               { title: 'Pricing — Free Forever, Premium When You Want More | BornClock', desc: 'BornClock pricing: a free birthday & age toolkit forever, optional Premium for the full longevity suite, and a one-time ₹199 Birthday Blueprint. Premium members get 3 birthday report credits a month with carry-forward.' },
  '/answers':               { title: 'Answers — Birthday, Age & Longevity Questions | BornClock', desc: 'Straight, sourced answers to the questions people ask about age, birthdays, zodiac, life path, biological age and life expectancy — each with a free tool to try yourself.' },
  '/born-on/india':         { title: 'Indian Celebrities by Birth Date — Born On Any Day | BornClock', desc: 'Browse notable Indians by the day they were born. Pick any date to see the Indian actors, leaders, scientists and legends who share it — 350+ dates covered.' },
  '/zodiac':                { title: 'Zodiac Signs — Dates, Traits, Science & History | BornClock', desc: 'Complete guide to all 12 Western zodiac signs — Aries through Pisces. Dates, personality traits, compatible signs, ruling planets, mythology and more. Fully sourced.' },
  '/birthstone':            { title: 'Birthstone by Month — History, Meaning & Geology | BornClock', desc: 'Find your birthstone by birth month — January (Garnet) through December (Tanzanite). Full history, mythology, geology, and care tips. Sourced from GIA.' },
  '/life-expectancy':       { title: 'Life Expectancy Calculator — How Long Will I Live? | BornClock', desc: 'Science-based life expectancy calculator using WHO, CDC, and Harvard longevity research. Get your personalised lifespan estimate and longevity score.' },
  '/longevity-calculator':  { title: 'Longevity Calculator — How Long Will You Live? | BornClock', desc: 'Free longevity calculator using WHO, Harvard and NIH research. 8-factor quiz gives your personalised life expectancy and 90-day action plan. Takes 3 minutes.' },
  '/how-long-will-i-live': { title: 'How Long Will I Live? Life Expectancy Quiz | BornClock', desc: 'Answer 8 questions to get your personalised life expectancy based on WHO, Harvard and NIH research. Free instant result with a 90-day action plan.' },
  // Batch 11 (GSC): the target page for "who do i share a birthday with" / "what famous person shares my birthday".
  '/celebrity-birthday':    { title: 'Celebrity Birthday Twin Finder — Who Shares My Birthday? | BornClock', desc: "Who shares your birthday? Enter your date to see the famous people born on the same day — real profiles ranked by recognition — plus today's celebrity birthdays." },
  '/birthday':              { title: 'Birthday Personality by Date — All 365 Days | BornClock', desc: 'Explore birthday personality profiles for every day of the year. Zodiac sign, life path number, famous people, and personality traits for your exact birthday.' },
  '/blog':                  { title: 'Health & Longevity Blog — Science-Backed Articles | BornClock', desc: 'Science-backed articles on longevity, life expectancy, birthday science, zodiac, and healthy ageing. Written by BornClock editorial team with sourced references.' },
  '/about':                 { title: 'About BornClock — Built in India, Designed for the World | BornClock', desc: 'BornClock is a science-first birthday and longevity platform. Learn about our data sources, methodology, editorial standards, and the team behind the product.' },
  '/privacy':               { title: 'Privacy Policy | BornClock', desc: 'BornClock privacy policy — how we collect, use, and protect your data. GDPR compliant. Updated regularly.' },
  '/terms':                 { title: 'Terms of Service | BornClock', desc: 'BornClock terms of service — your rights and responsibilities when using our platform.' },
  '/faq':                   { title: 'Frequently Asked Questions | BornClock', desc: 'Answers to common questions about BornClock — calculators, birthday reports, subscriptions, data sources, and more.' },
  '/contact':               { title: 'Contact BornClock — Get in Touch', desc: 'Contact the BornClock team — support, editorial corrections, partnership enquiries, or general feedback.' },
  '/how-it-works':          { title: 'How BornClock Works — Tools, Data & Methodology', desc: 'How BornClock works: the Birthday Blueprint report, life expectancy calculator, celebrity birthday matching, the Indian celebrities facet and the Answers library — each with its data sources, formulas and citations.' },
  '/why-bornclock':         { title: 'Why Trust BornClock — Tested, Free, No Ads | BornClock', desc: 'Professional-grade accuracy, free. 220/220 planet positions matched the professional reference; Kundli matching matched AstroSage for 38/38 couples. How we calculate, what we test and what we never do.' },
  '/best-kundli-matching-site': { title: 'Best Kundli Matching Site? 5 Tested, Same Couple | BornClock', desc: 'Same couple on BornClock, AstroSage, Prokerala, Astroyogi and KundliGPT (24 Dec 2026): all 8 Guna Milan scores, Manglik, sign-in and why totals differ.' },
  '/best-ai-for-kundli-analysis': { title: 'Best AI for Kundli Analysis? We Tested 4 | BornClock', desc: 'We tested 4 AI astrologers — BornClock, KundliGPT, Melooha, Kundali AI — on the same Kundli (December 2026): who got the Lagna, Dasha and dates right, and who is free.' },
  '/numerology-chart': { title: 'Complete Numerology Chart — All Your Numbers Free | BornClock', desc: 'Your full numerology chart on one page: Life Path, Destiny, Soul Urge, Personality, Maturity, Balance, Karmic Lessons, Pinnacles, Challenges, Life Cycles and Personal Year — plus Mulank, Bhagyank and lucky profile. Matches Prokerala.' },
  '/melooha-review': { title: 'Melooha Review: Is It Accurate & Free? Tested (2026) | BornClock', desc: 'We tested Melooha on a known chart (25 Dec 2026): all 6 chart facts correct, but 1 free question then paid packs. Fair verdict and a free alternative.' },
  '/accuracy':              { title: 'How We Check Our Accuracy — Dated Test Results | BornClock', desc: 'In our tests (October 2026), BornClock Kundali positions were within 1 arc-minute of the Swiss Ephemeris for 22 test births, and Panchang sunrise and Rahu Kaal times within 1 minute of Drik Panchang. Every check, reference, date and limit.' },
  '/editorial-policy':      { title: 'Editorial Policy — Accuracy, Sources & Corrections | BornClock', desc: 'BornClock editorial policy — how we write, source, fact-check, and correct our content. Committed to accuracy and transparency.' },
  '/leaderboard':           { title: 'Longevity Leaderboard — Top Forecasts Worldwide | BornClock', desc: 'See the top life expectancy forecasts on BornClock. Anonymous leaderboard of the highest longevity scores globally.' },
  // Keep in sync with BIO_AGE_META_DESCRIPTION in src/content/biologicalAgeMeta.ts (guarded by a vitest).
  '/biological-age':        { title: 'Biological Age Calculator — Free Body Age Test | BornClock', desc: 'Free biological age calculator — no sign-up. A lifestyle and fitness estimate from 15 questions: heart rate, push-ups, balance, sleep, BMI, waist, blood pressure, smoking, alcohol and exercise.' },
  '/country-comparison':    { title: 'Country Life Expectancy Comparison Tool | BornClock', desc: 'Compare life expectancy across 195 countries. See where your country ranks globally and what factors drive national longevity differences.' },
  '/birthday-report':       { title: 'Birthday Blueprint — Personalised Birthday Gift | BornClock', desc: 'Generate a personalised 11-section Birthday Blueprint — celebrity twins, Western & Vedic zodiac, numerology, tarot, Chinese zodiac, planetary age and more. The perfect birthday gift.' },
  '/birthday-report/sample': { title: 'Sample Birthday Intelligence Report — Preview | BornClock', desc: 'See a complete Birthday Intelligence Report before creating yours. Preview zodiac, life path, Vedic Rashi, lucky elements, and more.' },
  '/articles/numerology-by-date-of-birth': { title: 'Mulank vs Bhagyank vs Life Path — India Numerology Guide | BornClock', desc: 'Numerology by date of birth, explained for India: what Mulank, Bhagyank and the Western Life Path are, how each is worked out, and why 11 can become 2.' },
  '/articles/life-expectancy-by-country-2026': { title: 'Life Expectancy by Country 2026 — Global Rankings | BornClock', desc: 'Life expectancy by country in 2026 — UN World Population Prospects 2024 data. See rankings, what drives the differences, and how to improve your own.' },
  '/articles/how-long-will-i-live-in-india': { title: 'How Long Will I Live in India? Life Expectancy Guide | BornClock', desc: `Life expectancy in India by state — SRS data. Kerala 75.1 leads; national average ${LEY('India')} (UN WPP 2024). See your state and how to beat the average.` },
  '/biological-age-vs-chronological-age': { title: 'Biological Age vs Chronological Age — The Science | BornClock', desc: 'Biological age vs chronological age explained — Horvath epigenetic clock, 5 well-studied ways to support a younger biological age, and how to measure it.' },
  '/articles/vedic-astrology-birth-chart': { title: 'Vedic Astrology Birth Chart — Rashi & Nakshatra Guide | BornClock', desc: 'Vedic astrology birth chart explained — your Moon Rashi, Nakshatra, and Lagna from date of birth. Free calculator with all 12 Rashis and 27 Nakshatras.' },
  '/articles/longevity-quiz': { title: 'Longevity Quiz — How Long Will You Live? 8 Factors | BornClock', desc: 'Take the longevity quiz — 8 science-backed factors (WHO, Harvard) that determine how long you will live. Free, 3 minutes, with worked example.' },
  '/articles/bryan-johnson-blueprint-alternative': { title: 'Bryan Johnson Blueprint — Free Alternative | BornClock', desc: 'Bryan Johnson Blueprint costs millions a year. Here is a free, science-backed longevity alternative — the habits that actually matter, no budget needed.' },
  '/articles/how-to-live-to-100': { title: 'How to Live to 100 — Blue Zones & Science-Backed Habits | BornClock', desc: 'How to live to 100 — the Blue Zones Power 9, Harvard Study findings, and an India-specific longevity plan. Evidence-based habits for a longer life.' },
  '/articles/exercise-and-longevity': { title: 'Exercise and Longevity — How Movement Adds Years | BornClock', desc: 'Exercise and longevity — the science on how movement adds years. JAMA and Lancet data, step counts, resistance training, and a 30-day plan for Indians.' },
  '/articles/blue-zones-diet': { title: 'Blue Zones Diet — What the World\'s Longest-Lived Eat | BornClock', desc: 'The Blue Zones diet — how Okinawa, Sardinia, Ikaria, Nicoya and Loma Linda eat to reach 100. The Power 9, plant-slant rules, and Indian equivalents.' },
  '/articles/nakshatra-by-date-of-birth': { title: 'Nakshatra by Date of Birth — All 27 Lunar Mansions | BornClock', desc: 'Find your Nakshatra by date of birth — all 27 lunar mansions with lord, deity, gana and personality. Free calculator plus the meaning of each Nakshatra.' },
  '/articles/longevity-foods-india': { title: 'Longevity Foods in India — 15 Foods for a Longer Life | BornClock', desc: '15 Indian longevity foods backed by evidence — turmeric, dal, amla, ghee, millets and more. What to eat for a longer, healthier life, the Indian way.' },
  '/articles/life-path-number-compatibility': { title: 'Life Path Number Compatibility — Numerology Love Match | BornClock', desc: 'Life Path number compatibility — how numbers 1-9 and master numbers 11, 22, 33 match in love. Free calculator plus a full compatibility matrix.' },
  '/articles/death-clock-alternative': { title: 'Death Clock Alternative — A Science-Backed Longevity Tool | BornClock', desc: 'A better Death Clock alternative — a science-backed life expectancy estimate from 8 real lifestyle factors, with actionable advice. Free.' },
  '/articles/retirement-planning-life-expectancy': { title: 'Retirement Planning & Life Expectancy in India | BornClock', desc: 'Retirement planning meets life expectancy — how long your corpus must last in India, longevity risk, EPF/NPS/PPF, and the FIRE movement.' },
  '/articles/zodiac-compatibility': { title: 'Zodiac Compatibility — Which Signs Match Best? | BornClock', desc: 'Zodiac compatibility guide — how all 12 signs match in love and friendship. Free compatibility checker plus the best and worst matches for every sign.' },
  '/articles/biorhythm-calculator': { title: 'Biorhythm Calculator — Physical, Emotional, Intellectual | BornClock', desc: 'Free biorhythm calculator — track your physical (23-day), emotional (28-day) and intellectual (33-day) cycles from your date of birth.' },
  '/articles/tarot-card-by-date-of-birth': { title: 'Tarot Card by Date of Birth — Find Your Card | BornClock', desc: 'Find your tarot card by date of birth — your zodiac Major Arcana card and your Life Path tarot card, with meanings. Free tarot-by-birthday guide.' },
  '/articles/chinese-zodiac-by-year': { title: CHINESE_BY_YEAR_TITLE, desc: CHINESE_BY_YEAR_DESC },
  '/articles/birth-month-personality': { title: 'Birth Month Personality — What Your Month Says | BornClock', desc: 'Birth month personality guide — the zodiac sign and traits linked to each of the 12 months, plus the science of seasonal birth effects.' },
  '/articles/epigenetics-and-longevity': { title: 'Epigenetics and Longevity — How Lifestyle Rewrites Genes | BornClock', desc: 'Epigenetics and longevity — how diet, exercise and sleep change gene expression. The Horvath clock, telomeres, and 3 well-studied habits.' },
  '/articles/longevity-supplements': { title: 'Longevity Supplements — What Works, What is Hype (India) | BornClock', desc: 'Longevity supplements ranked by evidence — Vitamin D, omega-3, magnesium, ashwagandha, NMN and more. India availability, real science, food-first.' },
  '/articles/how-indian-celebrities-stay-fit': { title: 'How Indian Celebrities Stay Fit — Habits & Life Paths | BornClock', desc: 'How Indian celebrities stay fit — Virat Kohli, Milind Soman, Amitabh Bachchan and more. Verified habits, their Life Path numbers, and lessons for you.' },
  '/articles/famous-people-lived-to-100': { title: 'Famous People Who Lived to 100 — Centenarian Secrets | BornClock', desc: 'Famous people who lived to 100+ — Kane Tanaka, Bob Hope, Olivia de Havilland and more. What the world centenarians had in common, and how to apply it.' },
  '/articles/famous-indians-born-in-january': { title: 'Famous Indians Born in January — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in January — birthdays, Capricorn and Aquarius zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-february': { title: 'Famous Indians Born in February — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in February — birthdays, Aquarius and Pisces zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-march': { title: 'Famous Indians Born in March — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in March — birthdays, Pisces and Aries zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-april': { title: 'Famous Indians Born in April — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in April — birthdays, Aries and Taurus zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-may': { title: 'Famous Indians Born in May — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in May — birthdays, Taurus and Gemini zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-june': { title: 'Famous Indians Born in June — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in June — birthdays, Gemini and Cancer zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-july': { title: 'Famous Indians Born in July — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in July — birthdays, Cancer and Leo zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-august': { title: 'Famous Indians Born in August — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in August — birthdays, Leo and Virgo zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-september': { title: 'Famous Indians Born in September — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in September — birthdays, Virgo and Libra zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-october': { title: 'Famous Indians Born in October — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in October — birthdays, Libra and Scorpio zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-november': { title: 'Famous Indians Born in November — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in November — birthdays, Scorpio and Sagittarius zodiac profiles, and celebrity birthday twins.' },
  '/articles/famous-indians-born-in-december': { title: 'Famous Indians Born in December — Birthdays & Zodiac | BornClock', desc: 'Famous Indians born in December — birthdays, Sagittarius and Capricorn zodiac profiles, and celebrity birthday twins.' },
  '/articles/age-in-days-hours-minutes': { title: 'Age in Days, Hours & Minutes — Life Countdown | BornClock', desc: 'How many days, hours and minutes have you lived? Free calculator — exact days, hours, minutes, heartbeats, breaths, full moons and Mercury years from your DOB.' },
  '/articles/life-expectancy-how-it-is-calculated': { title: 'How Is Life Expectancy Calculated? WHO Method | BornClock', desc: 'How life expectancy is calculated — WHO methodology, period vs cohort life tables, the 5 data sources, and why India\'s figure may be underestimated.' },
  '/articles/retirement-age-india-life-expectancy': { title: 'Retirement Age & Life Expectancy in India | BornClock', desc: 'Retirement age and life expectancy in India — EPFO pension, NPS, when early retirement makes sense given your longevity, and the FIRE approach.' },
  '/articles/longevity-habits-of-indian-billionaires': { title: 'Longevity Habits of Indian Billionaires | BornClock', desc: 'Longevity habits of Indian billionaires — Ratan Tata, Azim Premji, Mukesh Ambani. Documented health habits, their Life Path numbers, and lessons for you.' },
  '/articles': { title: 'All Articles — Longevity, Numerology & Astrology Guides | BornClock', desc: 'Browse all BornClock articles — longevity science, numerology, Vedic and Western astrology, Chinese zodiac, and Hindi guides. Free, evidence-based.' },
  '/hi/life-expectancy-calculator': { title: 'जीवन प्रत्याशा कैलकुलेटर — आप कितने साल जिएंगे? | BornClock', desc: 'UN WPP 2024 डेटा पर आधारित मुफ्त जीवन प्रत्याशा कैलकुलेटर। धूम्रपान, व्यायाम, आहार, नींद और तनाव जैसे 5 कारक जानें और स्वस्थ लंबा जीवन जिएं।' },
  '/hi/numerology-by-date-of-birth': { title: 'मूलांक, भाग्यांक, नामांक कैलकुलेटर — जन्मतिथि से | BornClock', desc: 'जन्मतिथि से अपना मूलांक और भाग्यांक, और नाम से नामांक (कैल्डियन) मुफ्त निकालें — गणना के साथ। मूलांक 1 से 9 का अर्थ, स्वामी ग्रह सहित, हिंदी में।' },
  '/hi/meri-jeevan-pratyasha': { title: 'मेरी जीवन प्रत्याशा क्या है? | BornClock', desc: 'जानें आपकी जीवन प्रत्याशा क्या है। UN WPP 2024 डेटा और धूम्रपान, व्यायाम, आहार जैसे 5 कारकों के साथ अपनी अनुमानित आयु की मुफ्त गणना करें।' },
  '/life-expectancy-calculator-singapore-uae': { title: 'Life Expectancy Calculator — Singapore & UAE | BornClock', desc: `Life expectancy in Singapore (${LEY('Singapore')}) and UAE (${LEY('United Arab Emirates')}) — UN WPP 2024 data for the Indian diaspora. Compare with India ${LEY('India')} and calculate your own with 8 factors.` },
  '/articles/moon-sign-by-date-of-birth': { title: 'Moon Sign by Date of Birth — Find Your Vedic Rashi India | BornClock', desc: 'Find your Vedic Rashi (moon sign) by date of birth. All 12 Rashis with lucky stone, mantra, personality, Devanagari names, and free Rashi calculator.' },
  '/chinese-zodiac':        { title: 'Chinese Zodiac Calculator — Find Your Chinese Zodiac Sign | BornClock', desc: 'Find your Chinese Zodiac animal from your birth year — Rat, Ox, Tiger, Rabbit, Dragon, Snake, Horse, Goat, Monkey, Rooster, Dog, or Pig. Full personality guides.' },
  '/vedic-zodiac':          { title: 'Vedic Rashi Calculator — Find Your Jyotish Sign | BornClock', desc: 'Calculate your Vedic Rashi (Moon sign) from date of birth. Full guides for all 12 Rashis — Mesha through Meena. Jyotish astrology explained.' },
  '/western-birth-chart':   { title: 'Free Western Birth Chart — Sun, Moon, Rising & Houses | BornClock', desc: 'Calculate your full Western (tropical) natal chart free: Sun, Moon and Rising signs, every planet in its sign and house, and your major aspects — each with a plain-language reading.' },
  '/born-on':               { title: 'Celebrities Born On — Browse by Birthday | BornClock', desc: 'Browse celebrities by birthday month and day. Discover famous people born on every date of the year, ranked by global recognition.' },
  '/born-in':               { title: 'Born in Each Month — Birthstones & Zodiac | BornClock', desc: 'Browse all 12 birth months: the zodiac signs, birthstone and birth flowers of each, plus the famous people born in it. Cultural tradition and celebration — never a prediction.' },
  '/tarot-card-by-birthday':{ title: 'Tarot Card by Birthday — Your Major Arcana | BornClock', desc: 'Find your personal Major Arcana tarot card from your date of birth. Full card meaning, symbolism, and how it relates to your life path.' },
  '/tarot-reading':         { title: 'Free Interactive Tarot Reading — Daily, Yes/No & Love | BornClock', desc: 'Draw your own tarot cards free: a daily card and a 3-card love spread from the Major Arcana, plus a one-card yes/no answer from all 78 cards — each card explained.' },
  '/gift':                  { title: 'Gift a Birthday Blueprint — The Perfect Gift | BornClock', desc: 'Anyone can send a gift card. The Birthday Blueprint is a personalised 9-section keepsake built from their birth date — celebrity twins, zodiac, numerology, birthstone and more. Instant delivery.' },
  '/coach':                 { title: 'AI Longevity Coach — Your Life-Expectancy Forecast | BornClock', desc: 'A personal AI longevity coach that explains your life-expectancy forecast and health factors in plain language, with evidence-based next steps. It explains your data — it never diagnoses.' },
  '/name-numerology':       { title: 'Name Numerology Calculator — Chaldean Number & Meaning | BornClock', desc: 'Free name number calculator: your Chaldean name number, compound number and its traditional meaning (Cheiro), plus Western Expression, Soul Urge and Personality numbers.' },
  '/biorhythm':             { title: 'Biorhythm Calculator — Physical & Emotional Cycles | BornClock', desc: 'Calculate your biorhythm cycles — 23-day physical, 28-day emotional, and 33-day intellectual. See your cycle status for any date.' },
  '/compatibility':         { title: 'Zodiac Compatibility Calculator — How Compatible Are You? | BornClock', desc: 'Calculate zodiac compatibility between any two signs. Western, Vedic, and Chinese compatibility scores with detailed analysis.' },
  '/wish':                  { title: 'Free Birthday Wish Card Maker — Send a Wish | BornClock', desc: 'Create a personalised birthday wish card in seconds — with their zodiac and Life Path — and share it on WhatsApp. Free, no signup.' },
  '/birthday-report/gift':  { title: 'Gift a Birthday Report — Thoughtful & Personal | BornClock', desc: 'Gift a personalised Birthday Report — zodiac, numerology, life path and celebrity twins — with your own message. The gift that proves you know them.' },
  '/for-business':          { title: 'Birthday & Astrology API — Coming Soon | BornClock', desc: 'A BornClock API for birthday, zodiac, Vedic rashi, numerology and compatibility data is coming soon. Join the waitlist to hear when it opens.' },
  '/vedic-astrology':        { title: 'Vedic Astrology — Your Birth Chart, Computed | BornClock', desc: "Your real Vedic birth chart, computed from your exact birth details — Kundli, Dasha timing, yoga detection, Kundali matching and an AI astrologer. Not a horoscope template." },
  '/science-longevity':      { title: 'Life Expectancy & Longevity — A Real Statistical Model | BornClock', desc: 'Not a guess, not a horoscope — a real actuarial-style life-expectancy model factoring your exercise, stress, diet, sleep and 15+ health variables, benchmarked against UN, WHO and GBD data across 54 countries.' },
  '/birthday-fun':           { title: 'Birthday Fun & Celebrity Twins — Who Shares Your Birthday | BornClock', desc: "Find your celebrity birthday twin and the real depth most sites skip — their Nakshatra, zodiac sign and numerology. See who's celebrating today, your exact age to the second, and more. 3,000+ celebrities." },
  '/mystic-corner':          { title: 'Mystic Corner — Numerology, Zodiac & Chinese Sign | BornClock', desc: 'The mystical side of your birth date: numerology Life Path, Western zodiac, Chinese zodiac, tarot and compatibility — each one actually computed, not a templated horoscope.' },
  '/hi/naam-se-kundli-milan': { title: 'नाम से कुंडली मिलान — बिना जन्म तिथि गुण मिलान | BornClock', desc: 'नाम से कुंडली मिलान: नाम के पहले अक्षर से नक्षत्र और राशि, फिर 36 गुणों का मिलान। यह अनुमान है — सटीक मिलान के लिए जन्म तिथि, समय और स्थान डालें।' },
  // Part AM: these were added to STATIC_ROUTES (prerendered) but had no title entry, so they
  // served the generic homepage <title> and got no WebPage schema. Real per-page metadata now:
  '/personal-year-number':   { title: 'Personal Year Number Calculator — Numerology Cycle | BornClock', desc: 'Personal year number calculator — numerology cycle for this year and next. Enter birth day and month; no birth year needed. Pythagorean method, honestly framed.' },
  '/angel-numbers':          { title: 'Angel Numbers — Meanings of 111, 222, 333 & More | BornClock', desc: 'Angel number meanings: 111, 222, 333, 444, 777, 888, 999, 1111, 1212 and more. Honest guide — modern spiritual belief, not science, not birthday numerology.' },
  '/muhurat':                { title: 'Muhurat Finder — Auspicious Dates (Panchang) | BornClock', desc: 'Find auspicious Muhurat dates for marriage, house-warming, business, a vehicle, naming or travel — by Tithi, Nakshatra, Yoga and weekday for your own location, with the Rahu Kalam window to avoid.' },
  '/gemstones':              { title: 'Gemstone Suggestions (Vedic) — Ascendant-Lord Stone | BornClock', desc: 'Informational Vedic gemstone suggestions based on your Ascendant lord and computed planetary strength — a traditional association, not a medical or guaranteed-effect claim. No sales.' },
  '/astrologer':             { title: 'Ask Your Personal Astrologer — AI Vedic Chat | BornClock', desc: 'Chat privately with a personal AI astrologer grounded in your own Vedic birth chart. Ask about career, relationships and life — thoughtful, judgment-free, never a verdict.' },
  '/career-report':          { title: 'Career Analysis Report (Vedic) — 10th House, D10 & Timing | BornClock', desc: 'A deeper Vedic career report: your 10th house and its lord, the Dasamsa (D10) career chart, career-relevant Yogas, and the real classical timing windows for professional moves.' },
  '/baby-names':             { title: 'Baby Names by Nakshatra — Birth Star Syllables | BornClock', desc: 'Find auspicious baby-name starting syllables (aksharas) by Nakshatra (birth star), the traditional Vedic way. Enter birth details or pick the Nakshatra.' },
  '/articles/kundali-compatibility': { title: 'Kundali Matching Guide — Ashtakoota (36 Guna) Explained | BornClock', desc: 'A complete guide to Kundali matching by Ashtakoota (Guna Milan): all eight kootas, scores, doshas and what a good match really means.' },
  '/diwali-gift':            { title: 'Diwali Gift — Personalised Birthday Blueprint | BornClock', desc: 'This Diwali, gift a personalised Birthday Blueprint report: zodiac, numerology, life path and celebrity birthday twins, delivered with your own festive message.' },
  '/reminders':              { title: 'Birthday Reminders — Never Miss a Birthday | BornClock', desc: 'Save your friends and family birthdays and get a reminder before the big day. Free — never miss a birthday again.' },
  '/rashi-ratna':           { title: 'Rashi Ratna — Gemstone by Zodiac Sign | BornClock', desc: 'Find your Vedic gemstone (Rashi Ratna) by zodiac sign. Full guides for all 12 Rashis — mythology, benefits, wearing instructions, and care.' },
};

// ── Born-on helpers ───────────────────────────────────────────────────────────
const MONTH_NAMES = ['','January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTH_DAYS_BORN_ON = [0,31,29,31,30,31,30,31,31,30,31,30,31];

function getZodiacSign(month, day) {
  const d = month * 100 + day;
  if (d >= 321 && d <= 419) return 'Aries';
  if (d >= 420 && d <= 520) return 'Taurus';
  if (d >= 521 && d <= 620) return 'Gemini';
  if (d >= 621 && d <= 722) return 'Cancer';
  if (d >= 723 && d <= 822) return 'Leo';
  if (d >= 823 && d <= 922) return 'Virgo';
  if (d >= 923 && d <= 1022) return 'Libra';
  if (d >= 1023 && d <= 1121) return 'Scorpio';
  if (d >= 1122 && d <= 1221) return 'Sagittarius';
  if ((d >= 1222) || (d <= 119)) return 'Capricorn';
  if (d >= 120 && d <= 218) return 'Aquarius';
  return 'Pisces';
}

function parseBornOnSlug(slug) {
  // e.g. "july-9" → { month: 7, day: 9, monthName: 'July' }
  const parts = slug.split('-');
  if (parts.length < 2) return null;
  const dayStr = parts[parts.length - 1];
  const monthStr = parts.slice(0, -1).join('-');
  const monthIdx = MONTH_NAMES.findIndex(m => m.toLowerCase() === monthStr.toLowerCase());
  if (monthIdx < 1) return null;
  const day = parseInt(dayStr, 10);
  if (isNaN(day) || day < 1 || day > MONTH_DAYS_BORN_ON[monthIdx]) return null;
  return { month: monthIdx, day, monthName: MONTH_NAMES[monthIdx] };
}

// CTR-optimised born-on India title/meta (mirrors src/utils/seoHelpers.ts —
// keep in sync). Names come from entry.top3; count is the authoritative
// entry.count, so the meta reports the true total, not just the top-3 length.
// Batch 6 SEO: India-specific wording ("Indian Celebrities Born on …") so the India
// facet no longer shares the global date page's title/meta.
function bornOnIndiaTitle(monthName, day, top) {
  const d = Number(day);
  const head = `${d} ${monthName} Birthday: Indian Celebrities`;
  const first = (top && top[0]) || '';
  const opts = [
    ...(first ? [`${head} — ${first} & More | BornClock`, `${head} — ${first} & More`] : []),
    `${head} Born on ${monthName} ${d} | BornClock`,
    `${head} | BornClock`,
  ];
  return opts.find(t => t.length <= 70) || opts[opts.length - 1];
}

function bornOnIndiaMeta(monthName, day, top, count) {
  const dayNum = Number(day);
  const n1 = (top && top[0]) || '';
  const n2 = (top && top[1]) || '';
  const tail = 'Ranked by recognition, with ages and professions.';
  if (!count || !n1) {
    return `Whose birthday is on ${dayNum} ${monthName}? Famous Indians born on ${monthName} ${dayNum} — actors, cricketers, leaders and more. ${tail}`;
  }
  const who = count === 1 ? 'famous Indian shares it' : 'famous Indians share it';
  const build = (a, b) => `Whose birthday is on ${dayNum} ${monthName}? ${count} ${who}, including ${a}${b ? ` and ${b}` : ''}. ${tail}`;
  const full = build(n1, n2);
  if (full.length <= 160) return full;
  const short = build(n1.split(' ')[0], n2 ? n2.split(' ')[0] : '');
  return short.length <= 160 ? short : short.slice(0, 157) + '...';
}

/** Global /born-on/:slug title (mirrors generateBornOnTitle in src/utils/seoHelpers.ts). */
export function bornOnTitle(monthName, day, fullName = '', sign = '') {
  const d = Number(day);
  if (sign) {
    const z = [
      `${monthName} ${d} Birthday: ${sign} Zodiac Sign & Famous People | BornClock`,
      `${monthName} ${d} Birthday: ${sign} Zodiac Sign & Famous People`,
      `${monthName} ${d} Birthday: ${sign} Zodiac Sign | BornClock`,
    ];
    return z.find(t => t.length <= 70) || z[2];
  }
  const first = fullName.split(' ')[0];
  const opts = [
    ...(fullName ? [`${monthName} ${d} Birthdays: ${fullName} & More Famous People | BornClock`] : []),
    ...(first && first !== fullName ? [`${monthName} ${d} Birthdays: ${first} & More Famous People | BornClock`] : []),
    `${monthName} ${d} Birthdays: Famous People Born on ${monthName} ${d} | BornClock`,
    `${monthName} ${d} Birthdays — Famous People | BornClock`,
  ];
  return opts.find(t => t.length <= 70) || opts[opts.length - 1];
}

// ── Main export ───────────────────────────────────────────────────────────────

/**
 * Returns { title, description } for a route, or null for '/' (keep default).
 * The description may be a template — born-on pages get celeb names injected
 * by the caller after querying the live DOM.
 */
// Fitness & rhythm pages (Phase B) — exact-match titles (mirror src/data/fitnessPages.ts).
const FITNESS = {
  '/biorhythm-workout-calculator': { title: 'Biorhythm Workout Calculator — A Daily Training Check-In | BornClock', description: 'A free biorhythm workout check-in: enter your birth date to see today’s physical, emotional and mental rhythm plus a 7-day outline. A reflection prompt, not a training prescription.' },
  '/best-day-to-start-a-habit':    { title: 'Best Day to Start a Habit — Timing vs. Consistency | BornClock', description: 'When is the best day to start a new habit? The honest answer is “the next day you’ll actually do it.” See your next rhythm upswing as a gentle nudge, and the real science of habit formation.' },
  '/cycle-syncing-for-men':        { title: 'Cycle Syncing for Men — Rhythm Awareness for Everyone | BornClock', description: 'Cycle syncing isn’t only about the menstrual cycle. Everyone has daily and longer rhythms worth noticing. A plain, honest look at rhythm awareness for men — with a birth-date rhythm check-in.' },
  '/why-am-i-tired-some-days':     { title: 'Why Am I Tired Some Days and Not Others? | BornClock', description: 'Why do some days feel low-energy for no clear reason? An honest look at sleep, circadian rhythm and natural day-to-day variation — plus a birth-date rhythm check-in to notice your own pattern.' },
  '/best-time-to-work-out':        { title: 'Best Time to Work Out — What the Science Actually Says | BornClock', description: 'Morning or evening workouts? The honest answer: the best time is the one you’ll do consistently. A clear look at chronotype, consistency and sleep — with a rhythm check-in alongside.' },
  '/energy-forecast':              { title: 'Energy Forecast — Your 7-Day Rhythm Check-In | BornClock', description: 'When will you have energy this week? A birth-date rhythm check-in that outlines your next 7 days as a gentle awareness prompt — plus the real drivers of weekly energy. Not a prediction.' },
};

export function getTitleForRoute(route) {
  if (route === '/') return {
    // Part AN: title keeps the proven ranking key terms (≤70); the new positioning leads the H1 + description.
    title: 'Free Kundli, Birthday, Zodiac & Longevity Tools | BornClock',
    description: 'Everything your birth date reveals: your free Vedic Kundli, celebrity birthday twins, numerology and zodiac, and longevity science — free birthday, zodiac & longevity calculators.',
  };
  if (FITNESS[route]) return FITNESS[route];
  {
    const y = year2027Meta(route);
    if (y) return { title: y.title, description: y.description };
  }
  { const l = langMetaFor(route); if (l) return { title: l.title, description: l.description }; }
  { const g = guideMetaFor(route); if (g) return { title: g.title, description: g.description }; }

  // Batch 9b: /sade-sati/:rashi and /hi/sade-sati/:rashi — mirrors ssPageMeta() in
  // src/lib/vedic/sadeSatiRashiText.ts (checked by src/lib/vedic/__tests__/sadeSatiRashi.test.ts).
  {
    const se = route.match(/^\/sade-sati\/([a-z]+)$/);
    if (se) {
      const v = VEDIC[se[1]];
      if (!v) return null;
      return {
        title: `${v.name} Rashi Sade Sati Start and End Dates | BornClock`,
        description: `When does Sade Sati start and end for ${v.name} (${v.english}) Moon sign? Every Sade Sati and Shani Dhaiya period 1950–2060 with exact Saturn transit dates, retrograde re-entries, the three phases and simple remedies.`,
      };
    }
    const sh = route.match(/^\/hi\/sade-sati\/([a-z]+)$/);
    if (sh) {
      const HI = { mesha: ['मेष', 'Aries'], vrisha: ['वृषभ', 'Taurus'], mithuna: ['मिथुन', 'Gemini'], karka: ['कर्क', 'Cancer'], simha: ['सिंह', 'Leo'], kanya: ['कन्या', 'Virgo'], tula: ['तुला', 'Libra'], vrischika: ['वृश्चिक', 'Scorpio'], dhanu: ['धनु', 'Sagittarius'], makara: ['मकर', 'Capricorn'], kumbha: ['कुंभ', 'Aquarius'], meena: ['मीन', 'Pisces'] };
      const h = HI[sh[1]];
      if (!h) return null;
      return {
        title: `${h[0]} राशि साढ़ेसाती — शुरू और खत्म होने की तारीख | BornClock`,
        description: `${h[0]} राशि (${h[1]}) की साढ़ेसाती और शनि ढैया कब शुरू और कब खत्म होती है? 1950–2060 की हर अवधि, शनि के राशि-परिवर्तन की सटीक तारीखें, वक्री वापसी, तीनों चरण और सरल उपाय।`,
      };
    }
  }

  // /hi/rashifal/:rashi — Hindi daily horoscope (Task 16)
  const rf = route.match(/^\/hi\/rashifal\/([a-z]+)$/);
  if (rf) {
    const RASHI_HI = { mesha: 'मेष', vrisha: 'वृष', mithuna: 'मिथुन', karka: 'कर्क', simha: 'सिंह', kanya: 'कन्या', tula: 'तुला', vrischika: 'वृश्चिक', dhanu: 'धनु', makara: 'मकर', kumbha: 'कुम्भ', meena: 'मीन' };
    const hi = RASHI_HI[rf[1]];
    if (hi) return {
      title: `${hi} राशिफल — आज का राशिफल | BornClock`,
      description: `${hi} राशि का आज का राशिफल — प्रेम, करियर और स्वास्थ्य के लिए दैनिक भविष्यवाणी। BornClock पर पढ़ें।`,
    };
  }

  // /zodiac/:sign/tomorrow — tomorrow's Western horoscope (Batch 10). Like /today, the
  // Worker replaces this with the dated title ("Leo Horoscope Tomorrow, <date> — …").
  {
    const zm = route.match(/^\/zodiac\/([a-z]+)\/tomorrow$/);
    if (zm) {
      if (!ZODIAC[zm[1]]) return null;
      const name = zm[1].charAt(0).toUpperCase() + zm[1].slice(1);
      return {
        title: `${name} Horoscope Tomorrow — Western Astrology | BornClock`,
        description: `Tomorrow's ${name} horoscope (Western, tropical) from where the Moon, Sun, Mercury, Venus and Mars will be tomorrow — love, work and wellbeing, with why.`,
      };
    }
  }

  // /zodiac/:sign/today — daily Western horoscope (Batch 7). The Worker replaces this with
  // the dated title/description each India day (src/lib/daily); this is the build-time base.
  {
    const zt = route.match(/^\/zodiac\/([a-z]+)\/today$/);
    if (zt) {
      const z = ZODIAC[zt[1]];
      if (!z) return null;
      const name = zt[1].charAt(0).toUpperCase() + zt[1].slice(1);
      return {
        title: `${name} Horoscope Today — Western Astrology | BornClock`,
        description: `Today's ${name} horoscope (Western, tropical) from the real positions of the Moon, Sun, Mercury, Venus and Mars — love, work and wellbeing, with why.`,
      };
    }
  }

  // B23: /zodiac/:sign/celebrities (mirrors zodiacCelebritiesTitle in src/pages/ZodiacCelebritiesPage.tsx)
  {
    const zc = route.match(/^\/zodiac\/([a-z]+)\/celebrities$/);
    if (zc && ZODIAC[zc[1]]) {
      const n = zc[1].charAt(0).toUpperCase() + zc[1].slice(1);
      const t = `${n} Celebrities: Famous Indian & Global ${n} Birthdays | BornClock`;
      return { title: t.length <= 70 ? t : `${n} Celebrities — Indian & Global | BornClock`, description: `Famous ${n} celebrities — Indian and global — born under the Sun sign ${n}, each with a birthday, zodiac and Moon sign (Rashi) profile.` };
    }
  }
  // /zodiac/:sign
  if (route.startsWith('/zodiac/')) {
    const sign = route.slice(8);
    const z = ZODIAC[sign];
    return z ? { title: z.title, description: z.desc } : null;
  }

  // /numerology/:n
  if (route.startsWith('/numerology/')) {
    const n = parseInt(route.slice(12), 10);
    const z = NUMEROLOGY[n];
    return z ? { title: z.title, description: z.desc } : null;
  }

  // /birthstone/:month
  if (route.startsWith('/birthstone/') && route !== '/birthstone') {
    const month = route.slice(12);
    const z = BIRTHSTONE[month];
    return z ? { title: z.title, description: z.desc } : null;
  }

  // /born-in-:month  (month hub pages)
  if (route.startsWith('/born-in-')) {
    const slug = route.slice(9);
    const idx = MONTH_NAMES.findIndex(m => m.toLowerCase() === slug);
    if (idx < 1) return null;
    const monthName = MONTH_NAMES[idx];
    return {
      title: `Born in ${monthName} — Zodiac, Birthstone & Famous Birthdays | BornClock`,
      description: `What does being born in ${monthName} mean? Your ${monthName} zodiac signs, birthstone, birth flowers, famous people born in ${monthName}, and every date in the month.`,
    };
  }

  // B23: /chinese-zodiac/:year
  {
    const ym = route.match(/^\/chinese-zodiac\/(\d{4})$/);
    if (ym) return { title: chineseYearTitle(Number(ym[1])), description: chineseYearDescription(Number(ym[1])) };
  }
  // /chinese-zodiac/:animal
  if (route.startsWith('/chinese-zodiac/') && route !== '/chinese-zodiac') {
    const slug = route.slice(16);
    const capitalised = slug.charAt(0).toUpperCase() + slug.slice(1);
    return {
      title: `Year of the ${capitalised} — Chinese Zodiac Sign Guide | BornClock`,
      description: chineseSignDescription(capitalised),
    };
  }

  // /chinese-horoscope is THE yearly page: its title names the current Chinese year and its
  // exact dates, computed at build time (same helper as the live <SEO>, so they match).
  // /chinese-horoscope/:animal titles name the current and next Chinese year (same helper as
  // the live <SEO>, Batch 9b).
  if (route === '/chinese-horoscope') {
    const cy = currentChineseYear();
    return {
      title: chineseHoroscopeIndexTitle(cy),
      description: chineseHoroscopeIndexDescription(cy),
    };
  }
  if (route.startsWith('/chinese-horoscope/')) {
    const slug = route.slice(19);
    const capitalised = slug.charAt(0).toUpperCase() + slug.slice(1);
    return {
      title: chineseHoroscopeAnimalTitle(capitalised, currentChineseYear()),
      description: `${capitalised} Chinese zodiac yearly forecast: career, finance, love and health, graded strong/moderate/mild from the ${capitalised}'s relationship to the year's ruling animal.`,
    };
  }

  // /on-this-day hub (dated pages are evergreen, content fetched at request time)
  if (route === '/on-this-day') {
    return {
      title: `On This Day in History — Events, Births & Deaths | BornClock`,
      description: `What happened on this day in history — notable events, famous births and deaths from Wikipedia. Look up what happened on your birthday.`,
    };
  }

  // /rashifal/:rashi/:period  (computed horoscope by Moon sign; the /rashifal index is in guideMeta.js)
  {
    const m = route.match(/^\/rashifal\/([a-z]+)(?:\/(today|tomorrow|week|month|year))?$/);
    if (m) {
      const v = VEDIC[m[1]];
      if (!v) return null;
      // Batch 10: /rashifal/:rashi/tomorrow — mirrors RashifalDailyView's static title (the
      // Worker injects the dated "Mesh Rashifal Tomorrow, <date> — …" each India day).
      if (m[2] === 'tomorrow') {
        const n = m[1].charAt(0).toUpperCase() + m[1].slice(1);
        return {
          title: `${n} Rashifal Tomorrow — ${v.english} Horoscope | BornClock`,
          description: `Tomorrow's rashifal for ${v.name} (${v.english}), computed from tomorrow's real sidereal planetary positions — love, career, health and the good time of day.`,
        };
      }
      const period = m[2] || 'today';
      const word = { today: 'Daily', week: 'Weekly', month: 'Monthly', year: 'Yearly' }[period];
      return {
        title: `${v.name} (${v.english}) ${word} Horoscope — Rashifal | BornClock`,
        description: `${word} rashifal for ${v.name} (${v.english}), computed from the real sidereal planetary transits — graded, plain-language predictions for love, career, money and health.`,
      };
    }
  }

  {
    // Batch 7 (W7): 50 Panchang cities from src/data/panchangCities.json. These strings
    // mirror pageMeta()/indexMeta() in src/lib/vedic/panchangText.ts (checked by
    // src/lib/vedic/__tests__/panchangPages.test.ts).
    const pc = PANCHANG_CITY_NAMES;
    if (route === '/glossary') return {
      title: 'Astrology Glossary — Every Vedic Term Explained Simply | BornClock',
      description: 'Plain-language meanings of every astrology term on BornClock — Lagna, Nakshatra, Dasha, Guna Milan kootas, Porutham, Tithi, Rahu Kaal, Choghadiya, Shadbala, Navamsa, doshas and more — with Hindi names.',
    };
    if (route === '/panchang') return {
      title: "Today's Panchang — Tithi, Nakshatra & Rahu Kaal | BornClock",
      description: "Today's Panchang: Tithi, Nakshatra, Yoga, Karana, sunrise, sunset, Rahu Kaal, Brahma Muhurta, Amrit Kalam, Varjyam and the day & night Choghadiya — for any city and any date.",
    };
    if (route === '/rahu-kaal') return {
      title: 'Rahu Kaal Today — Any City, Any Date | BornClock',
      description: "Today's Rahu Kaal, Gulika Kaal and Yamaganda for 50 Indian cities or any place you search — worked out from real sunrise and sunset, with the week ahead and any date.",
    };
    if (route === '/choghadiya') return {
      title: 'Choghadiya Today — Day & Night, Any City | BornClock',
      description: "Today's day and night Choghadiya — Amrit, Shubh, Labh, Char, Udveg, Kaal and Rog — for 50 Indian cities or any place you search, from real sunrise and sunset, for any date.",
    };
    const m = route.match(/^\/(panchang|rahu-kaal|choghadiya)\/([a-z-]+)$/);
    if (m && pc[m[2]]) {
      const n = pc[m[2]];
      if (m[1] === 'rahu-kaal') return {
        title: `Rahu Kaal Today in ${n} — Gulika & Yamaganda | BornClock`,
        description: `Today's Rahu Kaal for ${n}, with Gulika Kaal, Yamaganda, Dur Muhurtam and Varjyam — worked out from the real sunrise and sunset in ${n}, plus the week ahead.`,
      };
      if (m[1] === 'choghadiya') return {
        title: `Choghadiya Today in ${n} — Day & Night | BornClock`,
        description: `Today's day and night Choghadiya for ${n} — Amrit, Shubh, Labh, Char, Udveg, Kaal and Rog slots from the real sunrise and sunset in ${n}.`,
      };
      return {
        title: `Panchang for ${n} — Tithi, Nakshatra & Rahu Kaal | BornClock`,
        description: `Today's Panchang for ${n}: Tithi, Nakshatra, Yoga, Karana, sunrise, sunset, Rahu Kaal, Brahma Muhurta, Amrit Kalam, Varjyam and Choghadiya — from real sunrise/sunset.`,
      };
    }
    // Hindi Panchang (P4-LANG)
    const pcHi = { delhi: 'दिल्ली', mumbai: 'मुंबई', bengaluru: 'बेंगलुरु', kolkata: 'कोलकाता', chennai: 'चेन्नई', hyderabad: 'हैदराबाद', pune: 'पुणे', ahmedabad: 'अहमदाबाद', jaipur: 'जयपुर', lucknow: 'लखनऊ' };
    if (route === '/hi/panchang') return {
      title: 'आज का पंचांग — तिथि, नक्षत्र, राहु काल व चौघड़िया | BornClock',
      description: 'आज का पंचांग: तिथि, नक्षत्र, योग, करण, सूर्योदय, सूर्यास्त, राहु काल, गुलिक, यमगण्ड और दिन-रात का चौघड़िया — वास्तविक सूर्योदय/सूर्यास्त से गणना।',
    };
    const mh = route.match(/^\/hi\/panchang\/([a-z-]+)$/);
    if (mh && pcHi[mh[1]]) return {
      title: `${pcHi[mh[1]]} का आज का पंचांग — तिथि, नक्षत्र व राहु काल | BornClock`,
      description: `${pcHi[mh[1]]} का आज का पंचांग: तिथि, नक्षत्र, योग, करण, सूर्योदय, सूर्यास्त, राहु काल और चौघड़िया — वास्तविक सूर्योदय/सूर्यास्त से गणना।`,
    };
  }

  // Batch 10 — static titles mirror PANCHANG_CALENDAR_STATIC / PLANETS_TODAY_STATIC /
  // MOON_PHASE_STATIC (src/lib/daily/kinds/*Template.ts) and eclipsesMeta (src/lib/vedic/eclipses.ts);
  // the Worker swaps in the dated title each day on the three daily pages.
  if (route === '/panchang-calendar') return {
    title: 'Panchang Calendar — Monthly Tithi, Nakshatra & Festivals | BornClock',
    description: 'Monthly Hindu Panchang calendar: the Tithi and Nakshatra at sunrise for every day, sunrise and sunset, and the festivals, Ekadashi, Purnima and Amavasya dates — for any city and any month.',
  };
  if (route === '/planets-today') return {
    title: 'Planets Today — Sidereal Positions, Retrograde & Combust | BornClock',
    description: "Where all nine grahas are today in the sidereal (Lahiri) zodiac — sign, degree, Nakshatra and pada, retrograde and combust status, and when each next changes sign. Updated every day.",
  };
  if (route === '/moon-phase') return {
    title: 'Moon Phase Today — Illumination, Tithi & Next Full Moon | BornClock',
    description: "Today's Moon phase: its name, how much of the disc is lit, the Moon's age, the Tithi, and the exact time of the next full Moon (Purnima) and new Moon (Amavasya) in IST — for any date.",
  };
  if (route === '/eclipses') return {
    title: 'Eclipses 2026–2030 — Surya & Chandra Grahan in India | BornClock',
    description: 'Every solar and lunar eclipse from 2026 to 2030 — date, time of greatest eclipse in IST, type, how long it lasts, where it is seen, and which ones are visible from India and Delhi.',
  };
  {
    const m = route.match(/^\/eclipses\/(20(?:2[6-9]|30))$/);
    if (m) return {
      title: `Eclipses ${m[1]} — Surya & Chandra Grahan, IST Times | BornClock`,
      description: `Every solar (Surya Grahan) and lunar (Chandra Grahan) eclipse of ${m[1]}: date, time of greatest eclipse in IST, type, duration, where it is seen, and whether it is visible from India.`,
    };
  }

  // /transit, /transit/:planet/:year, /mercury-retrograde[/:year]
  if (route === '/transit') return {
    title: 'Planetary Transits — Saturn, Jupiter, Rahu & Ketu by Year | BornClock',
    description: 'Free Vedic transit (gochar) pages for the slow planets — Saturn, Jupiter, Rahu and Ketu — by year, with real ingress dates and the graded effect on every Moon sign.',
  };
  {
    const tp = { saturn: 'Saturn (Shani)', jupiter: 'Jupiter (Guru)', rahu: 'Rahu', ketu: 'Ketu' };
    const m = route.match(/^\/transit\/([a-z]+)\/(\d{4})$/);
    if (m && tp[m[1]]) return {
      title: `${tp[m[1]]} Transit ${m[2]} — Effect on Every Rashi | BornClock`,
      description: `${tp[m[1]]} transit (gochar) for ${m[2]}: the sign it occupies, the real ingress date(s), and a graded, plain-language reading of its effect on each of the 12 Moon signs.`,
    };
  }
  if (route === '/mercury-retrograde') return {
    title: 'Mercury Retrograde — Exact Dates & Meaning | BornClock',
    description: 'Mercury retrograde dates with exact start and end days, computed from Mercury\'s real apparent motion, plus what the tradition reads into it and how to use the time.',
  };
  {
    const m = route.match(/^\/mercury-retrograde\/(\d{4})$/);
    if (m) return {
      title: `Mercury Retrograde ${m[1]} — Exact Dates & Meaning | BornClock`,
      description: `Every Mercury retrograde in ${m[1]} with exact start and end dates, computed from Mercury's real apparent motion, plus its meaning and how to use the time.`,
    };
  }

  // /muhurat/:type/:year
  {
    const m = route.match(/^\/muhurat\/([a-z-]+)\/(\d{4})$/);
    if (m && MUHURAT_YEAR_SLUGS[m[1]] && MUHURAT_YEAR_YEARS.includes(Number(m[2]))) {
      const meta = MUHURAT_YEAR_META[m[1]];
      return { title: meta.title(Number(m[2])), description: meta.description(Number(m[2])) };
    }
    const h = route.match(/^\/hi\/muhurat\/([a-z-]+)\/(\d{4})$/);
    if (h && MUHURAT_YEAR_SLUGS[h[1]] && MUHURAT_YEAR_YEARS.includes(Number(h[2]))) {
      const meta = MUHURAT_YEAR_META_HI[h[1]];
      return { title: meta.title(Number(h[2])), description: meta.description(Number(h[2])) };
    }
  }

  // /festivals[/:year]
  if (route === '/festivals') return {
    title: 'Hindu Festival & Vrat Calendar — Dates | BornClock',
    description: 'Computed Hindu festival and vrat calendar: Diwali, Holi, Navratri, Janmashtami, every Ekadashi, Purnima, Amavasya, Pradosh, Sankashti and the 12 Sankrantis, with exact dates.',
  };
  {
    const m = route.match(/^\/festivals\/(\d{4})$/);
    if (m) return {
      title: `Hindu Festival & Vrat Calendar ${m[1]} — Dates | BornClock`,
      description: `Computed Hindu festival and vrat calendar for ${m[1]}: Diwali, Holi, Navratri, Janmashtami, every Ekadashi, Purnima, Amavasya, Pradosh, Sankashti and the 12 Sankrantis.`,
    };
  }

  // /vrat[/:slug] and /hi/vrat[/:slug] — Batch 10 (mirrors vratMeta in src/lib/vedic/vrats/meta.ts;
  // vrats.test.ts checks they are identical). The Worker keeps these titles (static).
  {
    const VN = {
      'ekadashi': ['Ekadashi', 'एकादशी'], 'satyanarayan-katha': ['Satyanarayan Katha (Purnima)', 'सत्यनारायण कथा (पूर्णिमा)'],
      'pradosh-vrat': ['Pradosh Vrat', 'प्रदोष व्रत'], 'sankashti-chaturthi': ['Sankashti Chaturthi', 'संकष्टी चतुर्थी'],
      'karwa-chauth': ['Karwa Chauth', 'करवा चौथ'], 'somvar-vrat': ['Somvar (Monday) Vrat', 'सोमवार व्रत'],
      'mangalvar-vrat': ['Mangalvar (Tuesday) Hanuman Vrat', 'मंगलवार हनुमान व्रत'], 'navratri': ['Navratri', 'नवरात्रि'],
      'mahashivratri': ['Mahashivratri', 'महाशिवरात्रि'], 'janmashtami': ['Janmashtami', 'जन्माष्टमी'],
    };
    if (route === '/vrat') return { title: 'Vrat Katha & Puja Vidhi — 10 Hindu Fasts with Next Dates | BornClock', description: 'Ekadashi, Satyanarayan, Pradosh, Sankashti, Karwa Chauth, Somvar, Mangalvar, Navratri, Mahashivratri and Janmashtami — sourced katha, a simple puja vidhi and the next date from our Panchang.' };
    if (route === '/hi/vrat') return { title: 'व्रत कथा और पूजा विधि — 10 प्रमुख व्रत, अगली तिथि सहित | BornClock', description: 'एकादशी, सत्यनारायण, प्रदोष, संकष्टी, करवा चौथ, सोमवार, मंगलवार, नवरात्रि, महाशिवरात्रि और जन्माष्टमी — स्रोत-सहित कथा, सरल पूजा विधि और हमारे पंचांग से अगली तिथि।' };
    const m = route.match(/^\/(hi\/)?vrat\/([a-z-]+)$/);
    if (m && VN[m[2]]) {
      const [en, hi] = VN[m[2]];
      return m[1]
        ? { title: `${hi} — व्रत कथा, पूजा विधि और अगली तिथि | BornClock`, description: `${hi}: स्रोत-सहित व्रत कथा सरल भाषा में, पूजा सामग्री और विधि के आसान चरण, क्षेत्रीय परंपराएँ, और हमारे पंचांग से अगली तिथि व समय।` }
        : { title: `${en} — Vrat Katha, Puja Vidhi & Next Date | BornClock`, description: `${en}: the vrat katha in plain words with sources, puja samagri and simple steps, regional customs, and the next date and timings from our Panchang.` };
    }
  }

  // /planet-in-sign[/:planet/:sign] and /planet-in-house[/:planet/:house]
  {
    const PL = { sun: 'Sun', moon: 'Moon', mars: 'Mars', mercury: 'Mercury', jupiter: 'Jupiter', venus: 'Venus', saturn: 'Saturn', rahu: 'Rahu', ketu: 'Ketu' };
    const SG = { aries: 'Aries', taurus: 'Taurus', gemini: 'Gemini', cancer: 'Cancer', leo: 'Leo', virgo: 'Virgo', libra: 'Libra', scorpio: 'Scorpio', sagittarius: 'Sagittarius', capricorn: 'Capricorn', aquarius: 'Aquarius', pisces: 'Pisces' };
    const ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
    if (route === '/planet-in-sign') return {
      title: 'Planet in Sign — All 9 Planets Through 12 Rashis | BornClock',
      description: 'What each of the 9 Vedic planets means in each of the 12 signs — dignity (exalted, debilitated, own), strength and a graded, plain-language reading. 108 placements.',
    };
    if (route === '/planet-in-house') return {
      title: 'Planet in House — All 9 Planets Through 12 Houses | BornClock',
      description: 'What each of the 9 Vedic planets means in each of the 12 houses (bhavas) — the life area it activates, what it gives and the care points. 108 placements.',
    };
    let m;
    if ((m = route.match(/^\/planet-in-sign\/([a-z]+)\/([a-z]+)$/)) && PL[m[1]] && SG[m[2]]) return {
      title: `${PL[m[1]]} in ${SG[m[2]]} — Vedic Meaning | BornClock`,
      description: `${PL[m[1]]} in ${SG[m[2]]}: its dignity, strength, how ${SG[m[2]]} colours it, what it gives and the care points — a graded, plain-language Vedic reading.`,
    };
    if ((m = route.match(/^\/planet-in-house\/([a-z]+)\/(\d{1,2})$/)) && PL[m[1]] && +m[2] >= 1 && +m[2] <= 12) return {
      title: `${PL[m[1]]} in the ${ORD[+m[2]]} House — Vedic Meaning | BornClock`,
      description: `${PL[m[1]]} in the ${ORD[+m[2]]} house (bhava): the life areas it activates, what it gives at its best and where to take care — a plain-language Vedic reading.`,
    };
  }

  // /yoga[/:slug]
  if (route === '/yoga') return {
    title: 'Vedic Yogas — Raja, Dhana & Pancha Mahapurusha | BornClock',
    description: 'The important Vedic yogas (planetary combinations) explained plainly — Raja Yoga, Dhana Yoga, Gaja Kesari, the five Pancha Mahapurusha yogas, Neecha Bhanga and more.',
  };
  {
    const yg = {
      'raja-yoga': 'Raja Yoga', 'dhana-yoga': 'Dhana Yoga', 'gaja-kesari-yoga': 'Gaja Kesari Yoga',
      'budha-aditya-yoga': 'Budha-Aditya Yoga', 'chandra-mangal-yoga': 'Chandra-Mangal Yoga',
      'ruchaka-yoga': 'Ruchaka Yoga', 'bhadra-yoga': 'Bhadra Yoga', 'hamsa-yoga': 'Hamsa Yoga',
      'malavya-yoga': 'Malavya Yoga', 'shasha-yoga': 'Shasha Yoga',
      'neecha-bhanga-raja-yoga': 'Neecha Bhanga Raja Yoga', 'vipreet-raja-yoga': 'Vipreet Raja Yoga',
      'kemadruma-yoga': 'Kemadruma Yoga',
    };
    const m = route.match(/^\/yoga\/([a-z-]+)$/);
    if (m && yg[m[1]]) return {
      title: `${yg[m[1]]} — Formation, Meaning & Strength | BornClock`,
      description: `${yg[m[1]]}: how it forms, what the Vedic tradition reads into it, how strongly it actually delivers, and a balanced reading. Check yours with a free Kundli.`,
    };
  }

  // /remedies[/:slug] and /hi/upay[/:slug] — Batch 5 (mirrors src/pages/RemediesPage.tsx remedyMeta)
  if (route === '/remedies') return {
    title: 'Vedic Remedies — Doshas, Sade Sati, Matching & Planets | BornClock',
    description: 'Calm, sourced remedies for Manglik, Kaal Sarp, Pitra Dosha, Sade Sati, Nadi dosha and the nine planets — free remedies first, then daan, puja, temples and gemstones with caution.',
  };
  if (route === '/hi/upay') return {
    title: 'ज्योतिषीय उपाय — दोष, साढ़ेसाती, मिलान और ग्रहों के उपाय | BornClock',
    description: 'मांगलिक, कालसर्प, पितृ दोष, साढ़ेसाती, नाड़ी दोष और नवग्रहों के शांत, स्रोत-सहित उपाय — पहले निःशुल्क उपाय, फिर दान, पूजा, मंदिर और सावधानी के साथ रत्न।',
  };
  {
    const rm = {
      'manglik-dosha': ['Manglik (Mangal Dosha)', 'मांगलिक (मंगल दोष)'],
      'kaal-sarp-dosha': ['Kaal Sarp Dosha', 'कालसर्प दोष'],
      'pitra-dosha': ['Pitra Dosha', 'पितृ दोष'],
      'grahan-dosha': ['Grahan Dosha', 'ग्रहण दोष'],
      'mool-nakshatra': ['Mool (Gandamool) Nakshatra', 'मूल (गंडमूल) नक्षत्र'],
      'sade-sati': ['Sade Sati (Saturn’s 7½ years)', 'साढ़ेसाती (शनि के साढ़े सात वर्ष)'],
      'shani-dhaiya': ['Shani Dhaiya (small Panoti)', 'शनि ढैया (लघु पनौती)'],
      'nadi-dosha': ['Nadi Dosha (matching)', 'नाड़ी दोष (मिलान)'],
      'bhakoot-dosha': ['Bhakoot Dosha (matching)', 'भकूट दोष (मिलान)'],
      'gana-dosha': ['Gana Dosha (matching)', 'गण दोष (मिलान)'],
      'surya-sun': ['Surya (Sun)', 'सूर्य'],
      'chandra-moon': ['Chandra (Moon)', 'चंद्र'],
      'mangal-mars': ['Mangal (Mars)', 'मंगल'],
      'budh-mercury': ['Budh (Mercury)', 'बुध'],
      'guru-jupiter': ['Guru (Jupiter)', 'गुरु (बृहस्पति)'],
      'shukra-venus': ['Shukra (Venus)', 'शुक्र'],
      'shani-saturn': ['Shani (Saturn)', 'शनि'],
      'rahu': ['Rahu', 'राहु'],
      'ketu': ['Ketu', 'केतु'],
    };
    const m = route.match(/^\/(remedies|hi\/upay)\/([a-z-]+)$/);
    if (m && rm[m[2]]) {
      const [en, hi] = rm[m[2]];
      return m[1] === 'remedies'
        ? { title: `${en} — Meaning & Remedies | BornClock`, description: `${en}: what it means for you in plain language, how common it is, and calm traditional remedies — mantra, daan, puja, temples and gemstone (with caution). Every remedy cites its source.` }
        : { title: `${hi} — अर्थ और उपाय | BornClock`, description: `${hi}: आपके लिए इसका सरल अर्थ, यह कितना आम है, और शांत पारंपरिक उपाय — मंत्र, दान, पूजा, मंदिर और रत्न (सावधानी सहित)। हर उपाय का स्रोत दिया गया है।` };
    }
  }

  // /angel-numbers/:number (Batch 7, W6) — descriptions shared with the page via JSON;
  // title template mirrors angelTitle() in src/data/angelNumbers.ts.
  {
    const m = route.match(/^\/angel-numbers\/(\d+)$/);
    if (m && ANGEL_SEO[m[1]]) return {
      title: `Angel Number ${m[1]} Meaning — Love, Career & Twin Flame | BornClock`,
      description: ANGEL_SEO[m[1]],
    };
  }

  // /divisional-charts[/:slug]
  if (route === '/divisional-charts') return {
    title: 'Divisional Charts (Vargas) — D1 to D60 Explained | BornClock',
    description: 'The Vedic divisional charts (vargas) explained plainly — D9 Navamsa (marriage), D10 Dasamsa (career), D7 Saptamsha (children), D4 (property), D24 (education) and more.',
  };
  {
    const vg = {
      'd1-rashi': 'D1 Rashi', 'd2-hora': 'D2 Hora', 'd3-drekkana': 'D3 Drekkana',
      'd4-chaturthamsha': 'D4 Chaturthamsha', 'd7-saptamsha': 'D7 Saptamsha', 'd9-navamsa': 'D9 Navamsa',
      'd10-dasamsa': 'D10 Dasamsa', 'd12-dwadashamsha': 'D12 Dwadashamsha', 'd16-shodashamsha': 'D16 Shodashamsha',
      'd20-vimshamsha': 'D20 Vimshamsha', 'd24-chaturvimshamsha': 'D24 Chaturvimshamsha', 'd27-bhamsha': 'D27 Bhamsha',
      'd30-trimshamsha': 'D30 Trimshamsha', 'd60-shashtiamsha': 'D60 Shashtiamsha',
    };
    const m = route.match(/^\/divisional-charts\/([a-z0-9-]+)$/);
    if (m && vg[m[1]]) return {
      title: `${vg[m[1]]} — Meaning & How to Read It | BornClock`,
      description: `${vg[m[1]]}: the divisional chart’s life area, what it shows, how it is computed and how to read it against your main (D1) chart.`,
    };
  }

  // /life-expectancy/factors[/:factor]
  if (route === '/life-expectancy/factors') return {
    title: 'What Affects Life Expectancy — Factor by Factor | BornClock',
    description: 'How much each factor changes life expectancy — smoking, exercise, diet, weight, sleep, alcohol, blood pressure, diabetes and social connection — with the years, evidence and what to do.',
  };
  {
    const lf = {
      smoking: 'Smoking', exercise: 'Physical Activity', diet: 'Diet Quality', bmi: 'Body Weight (BMI)',
      sleep: 'Sleep', alcohol: 'Alcohol', hypertension: 'High Blood Pressure', diabetes: 'Type 2 Diabetes',
      'social-connection': 'Social Connection',
    };
    const m = route.match(/^\/life-expectancy\/factors\/([a-z-]+)$/);
    if (m && lf[m[1]]) return {
      title: `How ${lf[m[1]]} Affects Life Expectancy | BornClock`,
      description: `${lf[m[1]]} and life expectancy — the typical number of years it adds or subtracts, why (the mechanism), the published evidence, and what to do about it.`,
    };
  }

  if (route === '/blue-zones') return {
    title: "Blue Zones Power 9 — 9 Habits of the Longest-Lived | BornClock",
    description: 'The nine habits (the Power 9) shared by the world\'s five Blue Zones, each explained plainly with how to apply it and honest sources.',
  };
  {
    const bz = {
      'move-naturally': 'Move Naturally', 'purpose': 'Know Your Purpose', 'downshift': 'Downshift Stress',
      '80-percent-rule': 'The 80% Rule (Hara Hachi Bu)', 'plant-slant': 'Plant Slant', 'wine-at-5': 'Wine at 5',
      'belong': 'Belong (Faith Community)', 'loved-ones-first': 'Loved Ones First', 'right-tribe': 'Right Tribe',
    };
    const m = route.match(/^\/blue-zones\/([a-z0-9-]+)$/);
    if (m && bz[m[1]]) return {
      title: `${bz[m[1]]} — Blue Zones Power 9 | BornClock`,
      description: `${bz[m[1]]}: what it is, why it works, where it's seen and how to apply it — one of the Blue Zones Power 9 longevity habits, with honest sources.`,
    };
  }

  if (route === '/attitude-number') return {
    title: 'Birthday & Attitude Number Calculator — Numerology | BornClock',
    description: 'Free calculator for your Birthday number and Attitude (Sun) number from your date of birth, with plain-language meanings.',
  };
  if (route === '/chaldean-numerology') return {
    title: 'Chaldean Numerology Chart — Letters & Compound Numbers | BornClock',
    description: "The Chaldean numerology chart explained: letter values 1–8, how to add a name, and what the compound numbers 10–52 mean in Cheiro's tradition. Free calculator linked.",
  };
  if (route === '/name-correction') return {
    title: 'Name Correction Numerology — Check Spelling Variants | BornClock',
    description: 'Free name-correction calculator in the Chaldean tradition: your name number, its compound meaning, and how it sits with your birth numbers. Reflection-first.',
  };
  if (route === '/business-name-numerology') return {
    title: 'Business Name Numerology — Chaldean Company Number | BornClock',
    description: 'Free business-name numerology calculator: your company name number, its ruling planet and compound meaning, and which numbers the tradition favours for enterprise.',
  };
  if (route === '/mobile-number-numerology') return {
    title: "Mobile Number Numerology — Your Phone Number's Number | BornClock",
    description: 'Free mobile-number numerology: reduce your phone number to its single digit, with ruling planet and plain-language meaning. Honest, reflection-first.',
  };
  // Batch 10 tools — mirror the *_META constants in the page files (checked by
  // src/pages/__tests__/Batch10Tools.test.tsx).
  if (route === '/vehicle-number-numerology') return {
    title: 'Vehicle Number Numerology — Car & Bike Number Plate | BornClock',
    description: 'Vehicle number numerology calculator: reduce your car or bike number plate to one digit three ways (all digits, last four, full plate with Chaldean letters) and see how it sits with your birth number.',
  };
  if (route === '/lo-shu-grid-calculator') return {
    title: 'Lo Shu Grid Calculator — Missing Numbers & Planes | BornClock',
    description: 'Make your Lo Shu grid from your date of birth: which numbers you have, which are missing, repeated numbers and the complete planes (Mind, Emotional, Practical, Thought, Will, Action).',
  };
  if (route === '/kua-number-calculator') return {
    title: 'Kua Number Calculator — Feng Shui Lucky Directions | BornClock',
    description: 'Find your Kua (Gua) number from your birth date and gender, counted from the exact Chinese solar new year (Lichun), with your East or West group and four best directions.',
  };
  if (route === '/love-calculator') return {
    title: 'Love Calculator by Name — Just for Fun, No Random | BornClock',
    description: 'A love calculator by name that is honest: each name’s Chaldean number and how the two numbers get along, the same result every time. For fun — use Kundali matching for real matching.',
  };
  if (route === '/prashna') return {
    title: 'Prashna Kundli — Free KP Horary Answer (1–249) | BornClock',
    description: 'Ask one question — marriage, job, money, going abroad or an exam — and get a KP Prashna (horary) answer from a number 1–249 or the moment you ask. No birth time needed; every step shown.',
  };
  if (route === '/janma-tithi-calculator') return {
    title: 'Janma Tithi Calculator — Hindu Birthday by Tithi | BornClock',
    description: 'Find your Janma Tithi (birth tithi) and lunar month — amanta and purnimanta — and the dates of your Hindu tithi birthday for the next 10 years, with Adhik Maas and kshaya tithi handled.',
  };
  if (route === '/marriage-biodata-maker') return {
    title: 'Marriage Biodata Maker — Printable PDF, Hindi/English | BornClock',
    description: 'Make a marriage biodata in minutes: personal, family, education and horoscope details (rashi, nakshatra, Manglik from your birth chart), three clean templates, Hindi or English, saved as an A4 PDF.',
  };
  if (route === '/house-number-numerology') return {
    title: "House Number Numerology — Your Home's Number & Meaning | BornClock",
    description: 'Free house-number numerology: reduce your house or flat number (including 12B-style) to a single digit and read the atmosphere the tradition links to it.',
  };
  if (route === '/pitra-dosha') return {
    title: 'Pitra Dosha Calculator — Check Your Chart Free | BornClock',
    description: 'Free Pitra Dosha calculator from your real birth chart: whether the classical ancestral-karma signatures are present, graded calmly and honestly — no fear.',
  };
  if (route === '/mool-dosha') return {
    title: 'Mool Nakshatra Dosha — Gandanta Birth Star Check | BornClock',
    description: 'Free Mool (Mula) Nakshatra dosha check: whether your Moon falls in one of the six gandanta birth stars, with calm, honest, tradition-only framing.',
  };
  if (route === '/grahan-dosha') return {
    title: 'Grahan Dosha Calculator — Sun/Moon with Rahu-Ketu | BornClock',
    description: 'Free Grahan (eclipse) dosha calculator: whether the Sun or Moon sits with Rahu or Ketu in your chart, graded by closeness. Calm, honest reading.',
  };
  if (route === '/nadi-dosha') return {
    title: 'Nadi Dosha — Your Nadi & What It Means in Matching | BornClock',
    description: 'Find your own Nadi (Adi/Madhya/Antya) from your birth star and understand Nadi dosha in marriage matching — honestly framed, never an affliction you carry alone.',
  };
  if (route === '/year-ahead-report') {
    const y = new Date().getUTCFullYear() + (new Date().getUTCMonth() >= 10 ? 1 : 0);
    return {
      title: `Year-Ahead Report ${y} — Sample & Price | BornClock`,
      description: `A full sample of the ${y} Year-Ahead Report: every month graded from your own chart, the best months for career, money and relationships, months to be careful, and your Varshphal.`,
    };
  }
  if (route === '/gift-kundli-report') return {
    title: 'Gift a Kundli Report — for a birthday, wedding or new baby | BornClock',
    description: `Gift someone their Complete Kundli Report or Year-Ahead Report, built from their own birth details, with your name and a note. Send it on WhatsApp.`,
  };
  if (route === '/kundli-match-report') return {
    title: 'Kundli Matching Report — Sample & Price | BornClock',
    description: 'A full sample of the Kundli Matching Report: both 7th houses and Navamsas, how two charts meet, and a shared year-by-year timeline. One-time price.',
  };
  if (route === '/hi/kundli-report') return {
    title: 'पूरी कुंडली रिपोर्ट हिंदी में — सैंपल और मूल्य | BornClock',
    description: 'पूरी कुंडली रिपोर्ट का हिंदी सैंपल: आपकी कुंडली से जीवन का हर क्षेत्र, अगले 10 साल और आने वाला साल महीने-दर-महीने। एक बार का मूल्य।',
  };
  if (route === '/hi/kundli-match-report') return {
    title: 'कुंडली मिलान रिपोर्ट हिंदी में — सैंपल और मूल्य | BornClock',
    description: 'कुंडली मिलान रिपोर्ट का हिंदी सैंपल: दोनों का सातवाँ भाव और नवांश, दो कुंडलियाँ कैसे मिलती हैं, और साल-दर-साल साझा समय-रेखा। एक बार का मूल्य।',
  };
  if (route === '/hi/year-ahead-report') {
    const y = new Date().getUTCFullYear() + (new Date().getUTCMonth() >= 10 ? 1 : 0);
    return {
      title: `${y} वार्षिक रिपोर्ट हिंदी में — सैंपल और मूल्य | BornClock`,
      description: `${y} वार्षिक रिपोर्ट का हिंदी सैंपल: आपकी कुंडली से हर महीने का फल, करियर-धन-रिश्तों के सबसे अच्छे महीने, सावधानी वाले महीने और वर्षफल।`,
    };
  }
  if (route === '/hi/gift-kundli-report') return {
    title: 'कुंडली रिपोर्ट उपहार दें — जन्मदिन, शादी या नए शिशु के लिए | BornClock',
    description: 'किसी को उनकी पूरी कुंडली रिपोर्ट या वार्षिक रिपोर्ट उपहार दें, उन्हीं के जन्म विवरण से बनी, आपके नाम और संदेश के साथ। WhatsApp पर भेजें।',
  };
  if (route === '/kundli-report') return {
    title: 'Complete Kundli Report — Sample & Price | BornClock',
    description: 'A full sample of the Complete Kundli Report: each life area from your chart, your next 10 years and the coming year month by month. One-time price.',
  };
  if (route === '/life-report') return {
    title: 'Life Report (Vedic) — Wealth, Education, Foreign & Health | BornClock',
    description: 'A graded Vedic life report: wealth & finances, education & learning, foreign travel & settlement, and health & wellbeing — each read from your real chart, honestly.',
  };

  // /tarot/cards and /tarot/cards/:slug (Batch 7 / W5)
  if (TAROT_META[route]) return { title: TAROT_META[route].title, description: TAROT_META[route].description };

  // /nakshatra/:slug (the /nakshatra index is in guideMeta.js)
  {
    const m = route.match(/^\/nakshatra\/([a-z-]+)$/);
    if (m) {
      const NAK = {
        'ashwini': 'Ashwini', 'bharani': 'Bharani', 'krittika': 'Krittika', 'rohini': 'Rohini',
        'mrigashira': 'Mrigashira', 'ardra': 'Ardra', 'punarvasu': 'Punarvasu', 'pushya': 'Pushya',
        'ashlesha': 'Ashlesha', 'magha': 'Magha', 'purva-phalguni': 'Purva Phalguni',
        'uttara-phalguni': 'Uttara Phalguni', 'hasta': 'Hasta', 'chitra': 'Chitra', 'swati': 'Swati',
        'vishakha': 'Vishakha', 'anuradha': 'Anuradha', 'jyeshtha': 'Jyeshtha', 'mula': 'Mula',
        'purva-ashadha': 'Purva Ashadha', 'uttara-ashadha': 'Uttara Ashadha', 'shravana': 'Shravana',
        'dhanishtha': 'Dhanishtha', 'shatabhisha': 'Shatabhisha', 'purva-bhadrapada': 'Purva Bhadrapada',
        'uttara-bhadrapada': 'Uttara Bhadrapada', 'revati': 'Revati',
      };
      const name = NAK[m[1]];
      if (!name) return null;
      return {
        title: `${name} Nakshatra — Meaning, Pada & Ruling Planet | BornClock`,
        description: `${name} Nakshatra: meaning, ruling planet and Vimshottari period, deity, symbol, Gana, Yoni, Nadi, sign span and traditional baby-name sounds for each pada.`,
      };
    }
  }

  // Batch 7 (W8): /baby-names/nakshatra/:slug — must match babyNamesTitle() in
  // src/pages/BabyNamesNakshatraPage.tsx (a test checks both stay in step).
  {
    const m = route.match(/^\/baby-names\/nakshatra\/([a-z-]+)$/);
    if (m) {
      const BN = {
        'ashwini': ['Ashwini', 'Chu, Che, Cho, La'], 'bharani': ['Bharani', 'Li, Lu, Le, Lo'],
        'krittika': ['Krittika', 'A, I, U, E'], 'rohini': ['Rohini', 'O, Va, Vi, Vu'],
        'mrigashira': ['Mrigashira', 'Ve, Vo, Ka, Ki'], 'ardra': ['Ardra', 'Ku, Gha, Ing, Chha'],
        'punarvasu': ['Punarvasu', 'Ke, Ko, Ha, Hi'], 'pushya': ['Pushya', 'Hu, He, Ho, Da'],
        'ashlesha': ['Ashlesha', 'Di, Du, De, Do'], 'magha': ['Magha', 'Ma, Mi, Mu, Me'],
        'purva-phalguni': ['Purva Phalguni', 'Mo, Ta, Ti, Tu'], 'uttara-phalguni': ['Uttara Phalguni', 'Te, To, Pa, Pi'],
        'hasta': ['Hasta', 'Pu, Sha, Na, Tha'], 'chitra': ['Chitra', 'Pe, Po, Ra, Ri'],
        'swati': ['Swati', 'Ru, Re, Ro, Ta'], 'vishakha': ['Vishakha', 'Ti, Tu, Te, To'],
        'anuradha': ['Anuradha', 'Na, Ni, Nu, Ne'], 'jyeshtha': ['Jyeshtha', 'No, Ya, Yi, Yu'],
        'mula': ['Mula', 'Ye, Yo, Bha, Bhi'], 'purva-ashadha': ['Purva Ashadha', 'Bhu, Dha, Pha, Dha'],
        'uttara-ashadha': ['Uttara Ashadha', 'Bhe, Bho, Ja, Ji'], 'shravana': ['Shravana', 'Khi, Khu, Khe, Kho'],
        'dhanishtha': ['Dhanishtha', 'Ga, Gi, Gu, Ge'], 'shatabhisha': ['Shatabhisha', 'Go, Sa, Si, Su'],
        'purva-bhadrapada': ['Purva Bhadrapada', 'Se, So, Da, Di'], 'uttara-bhadrapada': ['Uttara Bhadrapada', 'Du, Tha, Jha, Yna'],
        'revati': ['Revati', 'De, Do, Cha, Chi'],
      };
      const e = BN[m[1]];
      if (!e) return null;
      return {
        title: `${e[0]} Nakshatra Baby Names — Letters ${e[1]} | BornClock`,
        description: `Baby names for ${e[0]} Nakshatra: the four pada starting letters ${e[1]}, the Moon sign of each pada, the presiding deity and names with meanings.`,
      };
    }
  }

  // /vedic-zodiac/:rashi
  if (route.startsWith('/vedic-zodiac/') && route !== '/vedic-zodiac') {
    const slug = route.slice(14);
    const v = VEDIC[slug];
    if (!v) return null;
    return {
      title: `${v.name} Rashi (${v.english}) — Vedic Astrology Guide | BornClock`,
      description: `${v.name} Rashi in Jyotish: personality, compatible signs, lucky gemstone, and Ayurveda connection. Complete Vedic astrology guide for ${v.english} (${v.name}).`,
    };
  }

  // /compatibility/:a/:b  (zodiac pair — real % renders in-body; title stays unique+keyworded)
  {
    const m = route.match(/^\/compatibility\/([a-z]+)\/([a-z]+)$/);
    if (m) {
      const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
      const a = cap(m[1]), b = cap(m[2]);
      return {
        // P7: trimmed to ≤65 chars — keeps the head term "{A} & {B} Compatibility"; the
        // "love / friendship / work" descriptor lives in the H1 and description.
        title: `${a} & ${b} Compatibility | BornClock`,
        description: `How compatible are ${a} and ${b}? Zodiac compatibility for love, friendship and work — with match scores, strengths and challenges.`,
      };
    }
  }

  // /born-on/:slug/india  (Indian celebrity facet — must match before the generic born-on handler)
  {
    const m = route.match(/^\/born-on\/([a-z]+-\d+)\/india$/);
    if (m) {
      const entry = INDIA_BORNON_MAP.get(m[1]);
      const parsed = parseBornOnSlug(m[1]);
      if (!entry || !parsed) return null;
      const { monthName, day } = parsed;
      const top = entry.top3 || [];
      return {
        title: bornOnIndiaTitle(monthName, day, top),
        description: bornOnIndiaMeta(monthName, day, top, entry.count),
      };
    }
  }

  // /born-on/:slug  (NOT the index, NOT the India hub — that has a STATIC entry)
  if (route.startsWith('/born-on/') && route !== '/born-on' && route !== '/born-on/india') {
    const slug = route.slice(9);
    const parsed = parseBornOnSlug(slug);
    if (!parsed) return null;
    const { month, day, monthName } = parsed;
    const zodiac = getZodiacSign(month, day);
    return {
      title: bornOnTitle(monthName, day, '', zodiac),
      // description is a template; caller injects celeb names if available
      description: `Discover celebrities born on ${monthName} ${day} — ${zodiac} sign, birthstone, day-of-year facts, and birthday insights. Ranked by global recognition.`,
      // carry these for the caller to build a richer description
      _month: monthName,
      _day: day,
      _zodiac: zodiac,
    };
  }

  // /blog/:slug
  if (route.startsWith('/blog/') && route !== '/blog') {
    const slug = route.slice(6);
    const t = BLOG[slug];
    // P7 brand-suffix: append "| BornClock" only when it won't push the title past ~65 chars
    // (per the "unless length would overflow" rule) — most article titles keep their natural form.
    return t ? { title: (!/\bBornClock\b/i.test(t) && t.length + 12 <= 65) ? `${t} | BornClock` : t, description: `Read ${t} on the BornClock Health & Longevity Blog. Science-backed, sourced, updated regularly.` } : null;
  }

  // /birthday/:month (index page for a month)
  if (/^\/birthday\/\d+$/.test(route)) {
    const m = parseInt(route.slice(10), 10); // "/birthday/" is 10 chars; slice(9) left a leading "/" → NaN → empty month
    const monthName = MONTH_NAMES[m] || '';
    return {
      title: `${monthName} Birthdays — Personality, Zodiac & Famous People | BornClock`,
      description: `Birthday personality profiles for every day in ${monthName} — zodiac signs, life path numbers, famous birthdays, and more.`,
    };
  }

  // /birthday/:month/:day
  if (/^\/birthday\/\d+\/\d+$/.test(route)) {
    const parts = route.slice(1).split('/');
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    const monthName = MONTH_NAMES[m] || '';
    return {
      title: [`${monthName} ${d} Zodiac Sign: ${getZodiacSign(m, d)} — Birthday Personality | BornClock`, `${monthName} ${d} Zodiac Sign: ${getZodiacSign(m, d)} — Personality | BornClock`, `${monthName} ${d} Zodiac Sign: ${getZodiacSign(m, d)} | BornClock`].find(t => t.length <= 70),
      description: `Birthday personality for ${monthName} ${d} — zodiac sign, Birth Day Number, Vedic rashi and nakshatra, strengths, lucky day and compatible signs.`,
    };
  }

  // /answers/:slug
  if (route.startsWith('/answers/')) {
    const slug = route.slice(9);
    const t = ANSWERS[slug];
    return t ? { title: t, description: ANSWER_DESC[slug] ?? `${t} — answered with science-backed sources at BornClock.` } : null;
  }

  // /celebrity/:slug — individual celebrity pages (hubs + index handled by STATIC below)
  const cm = route.match(/^\/celebrity\/([^/]+)$/);
  if (cm && CELEB_META[cm[1]]) {
    const e = CELEB_META[cm[1]];
    return { title: e.title, description: e.desc };
  }

  // Static lookup
  const s = STATIC[route];
  return s ? { title: s.title, description: s.desc } : null;
}
