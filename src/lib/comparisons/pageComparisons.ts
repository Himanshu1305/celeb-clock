/**
 * Dec 2026 — hands-on comparisons with market leaders, one per page. Every value below was
 * checked on 25 Dec 2026 with the same test inputs (Test A: 15 Aug 1995, 10:30, New Delhi;
 * Panchang: New Delhi, 25 Dec 2026). Raw notes: docs/competitor-audit-2026-12/REPORT.md.
 * Rules: only what we tested, dated, honest "where they do better", no self-awarded "#1".
 */
export const COMPARE_DATE = '25 December 2026';

export interface PageComparison {
  id: string;
  competitor: string;
  /** The tested result, one sentence. */
  result: string;
  better: string[];
  theyDoBetter: string[];
  link?: { to: string; label: string };
}

export const PAGE_COMPARISONS: Record<string, PageComparison> = {
  kundali: {
    id: 'kundali', competitor: 'Prokerala and KundliGPT',
    result: 'Lagna and all 9 planet positions for our test chart matched Prokerala to the arc-minute (10 of 10) and KundliGPT to 0.1°; birth Tithi, Nakshatra, Yoga, Karana, Gana and Yoni matched Prokerala (6 of 6).',
    better: [
      'A free written reading with dated best and hardest stretches for the next 18 months',
      'Birth Panchang with a plain meaning for each item, plus the Sudarshana Chakra (added 25 Dec 2026)',
      'Dasha down to the 5th level (Prana), plus free Varshphal, Lal Kitab and KP views',
      'Free PDF download and a free AI astrologer (3 questions a day) — no sign-in',
    ],
    theyDoBetter: [
      'Prokerala also lists Gothram and Bhutham rows in its birth details',
    ],
    link: { to: '/best-ai-for-kundli-analysis/', label: 'See our AI Kundli test' },
  },
  panchang: {
    id: 'panchang', competitor: 'Drik Panchang',
    result: 'For New Delhi on 25 December 2026, sunrise, sunset, Tithi, Nakshatra, Yoga, Karana, Rahu Kaal, Gulika, Yamaganda, Abhijit, Brahma Muhurta, Amrit Kalam, Varjyam and Dur Muhurtam all matched within 1 minute; Hindu month, Samvat, moonrise and moonset matched exactly on 5 test dates.',
    better: [
      'Every time window explained in plain words, with what to do',
      'Special yogas (Sarvartha Siddhi, Amrit Siddhi, Ravi Yoga, Pushkar yogas), Panchaka Rahita and Udaya Lagna — checked against Drik on every January 2027 day (added 25 Dec 2026)',
      'Choghadiya, Gowri Nalla Neram, Tarabalam and Chandrabalam on the same page',
      'Panchang in 9 Indian languages',
    ],
    theyDoBetter: [
      'Drik Panchang also shows Shiva Vasa, Agni Vasa, Anandadi Yoga and the Tamil Yoga of the day',
    ],
  },
  rashifal2027: {
    id: 'rashifal2027', competitor: 'AstroSage',
    result: 'We compared our Meen (Pisces) 2027 page with AstroSage’s: all 9 transit periods for Saturn, Jupiter, Rahu and Ketu matched to the day (Jupiter 25 Jan, 26 Jun, 26 Nov; Saturn 3 Jun and 20 Oct 2027), and so did every retrograde date and the Venus and Saturn combust dates.',
    better: [
      'A month-by-month guide for all 12 months, plus the houses each 2027 eclipse touches',
      'Free remedies first, and a personal 2027 report from your own chart',
      'Business, studies, family and property sections plus a retrograde and combust table (added 25 Dec 2026)',
    ],
    theyDoBetter: [
      'AstroSage’s yearly pages are longer and lead into paid astrologer consultations if you want a human reading',
    ],
  },
  manglik: {
    id: 'manglik', competitor: 'Prokerala',
    result: 'Results can differ by convention: for our test chart Prokerala says “mild Manglik, cancelled” using a wider set of cancellation rules, while BornClock follows the AstroSage convention (Mars from the Lagna and the Moon, houses 1, 4, 7, 8 and 12) so its verdict matches AstroSage.',
    better: [
      'The Lagna check and the Moon check shown separately, and every cancellation rule listed as applies / does not apply',
      'Free, practical remedies first; pujas only as optional',
      'The wider rules other traditions use (Jupiter on the 7th, 7th lord, Moon in a Kendra) shown separately, so you see both readings (added 25 Dec 2026)',
    ],
    theyDoBetter: [
      'Prokerala folds its wider cancellation rules into the verdict and offers a downloadable Manglik report',
    ],
    link: { to: '/kundali-match/', label: 'Check Manglik for a couple' },
  },
  sadeSati: {
    id: 'sadeSati', competitor: 'Prokerala',
    result: 'For Moon in Meena (Pisces), all 9 Sade Sati phase dates from 2022 to 2030 matched Prokerala exactly (peak 29 Mar 2025 – 3 Jun 2027, and the retrograde returns); the next Kantaka Shani period matched within a day.',
    better: [
      'Each phase explained in plain words, with free practical remedies first',
      'Hindi pages for every Moon sign',
    ],
    theyDoBetter: [
      'Prokerala’s table runs further ahead (to 2115); ours covers 1950–2060',
    ],
  },
  numerology: {
    id: 'numerology', competitor: 'AstroSage and Prokerala',
    result: 'For our test name (Rahul Sharma, 15 Aug 1995) the Mulank 6, Bhagyank 2 and Chaldean name number 6 matched AstroSage, and Life Path 2, Destiny 3, Balance 1, all four Pinnacles (5, 3, 8, 5) and Challenges (2, 0, 2, 2) and Personal Year 6 matched Prokerala.',
    better: [
      'Indian and Western numbers side by side, each labelled, with the working shown',
      'A complete chart on one page — core numbers, karmic lessons, pinnacles, challenges, life cycles and personal year (Prokerala uses 8 separate calculators) (added 25 Dec 2026)',
      'A lucky profile with the same favourable days, numbers and dates as AstroSage, plus Lo Shu grid, Kua number and mobile, vehicle, house and business-name numerology',
    ],
    theyDoBetter: [
      'AstroSage offers name and birth-date compatibility between two people and a daily numerology forecast',
    ],
    link: { to: '/numerology-chart/', label: 'See your complete numerology chart' },
  },
};
