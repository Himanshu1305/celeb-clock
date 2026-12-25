/**
 * /best-kundli-matching-site — the hands-on test behind the page. Every value here was recorded
 * on 24 Dec 2026 from each site's FREE matching page (desktop browser, no sign-in) for the same
 * made-up couple. Wording rules (ASCI code / CCPA 2022): dated, method shown, BornClock's own
 * interest disclosed, competitors described only by what we saw, "untested" ≠ "missing",
 * no "#1 / best in India / most accurate" self-awards — "our pick" with stated reasons.
 * The AstroSage scores are also a test fixture (astrosageCouplesDec2026.json, last couple), so
 * BornClock's 25.5 is re-checked on every release.
 */
export const MATCH_TEST_DATE = '24 December 2026';
export const MATCH_TEST_DATE_ISO = '2026-12-24';

export const TEST_COUPLE = {
  groom: { name: 'Test A (groom)', born: '15 August 1995, 10:30 AM', place: 'New Delhi', moon: 'Meena (Pisces) Moon, Revati Nakshatra' },
  bride: { name: 'Test B (bride)', born: '22 March 1997, 6:15 AM', place: 'Mumbai', moon: 'Simha (Leo) Moon, Purva Phalguni Nakshatra' },
};

export const KOOTA_NAMES = ['Varna', 'Vashya', 'Tara', 'Yoni', 'Graha Maitri', 'Gana', 'Bhakoot', 'Nadi'] as const;
export const KOOTA_MAX = [1, 2, 3, 4, 5, 6, 7, 8];

export interface MatchSiteResult {
  id: string;
  site: string;
  url: string;
  total: number;
  kootas: number[];
  allEightShown: string;
  manglik: string;
  extras: string;
  signIn: string;
  hindi: string;
  paidPrompts: string;
  ownSite?: boolean;
}

export const MATCH_RESULTS: MatchSiteResult[] = [
  {
    id: 'bornclock', ownSite: true,
    site: 'BornClock', url: 'https://bornclock.com/kundali-match/',
    total: 25.5, kootas: [1, 1, 1.5, 3, 5, 6, 0, 8],
    allEightShown: 'Yes — on the first result screen, each with a plain-language meaning',
    manglik: 'Groom: high. Bride: low. Shows the Lagna and Moon reasons and any cancellation.',
    extras: 'Rajju and Vedha next to the score; 10 Porutham (Tamil), Kerala porutham and Papasamyam in the same result; Mangal Dosha rule checklist; North/South system choice; “Ask the AI about this match” (added 25 Dec 2026)',
    signIn: 'No', hindi: 'Yes (separate Hindi page)',
    paidPrompts: 'One optional ₹199 Kundli Matching Report; no consultation pop-ups',
  },
  {
    id: 'astrosage',
    site: 'AstroSage', url: 'https://www.astrosage.com/freechart/matchmaking.asp',
    total: 25.5, kootas: [1, 1, 1.5, 3, 5, 6, 0, 8],
    allEightShown: 'Yes — table plus a paragraph on each koota',
    manglik: 'Groom: high. Bride: low. Advises consulting an astrologer.',
    extras: 'Match PDF download; links to each person’s full Kundli and reports',
    signIn: 'No', hindi: 'Yes, and many other Indian languages',
    paidPrompts: '“Talk to astrologer” prompts and paid reports on the result page',
  },
  {
    id: 'prokerala',
    site: 'Prokerala', url: 'https://www.prokerala.com/astrology/kundali-matching/',
    total: 24.5, kootas: [1, 1, 1.5, 2, 5, 6, 0, 8],
    allEightShown: 'Yes — table with “area of life” for each koota',
    manglik: 'Bride: Manglik, then cancelled by Jupiter and Venus aspects — explained step by step',
    extras: 'Choice of matching system on the form; birth charts for both',
    signIn: 'No', hindi: 'Not tested',
    paidPrompts: '“Buy horoscope @ Rs 999” buttons on the result',
  },
  {
    id: 'astroyogi',
    site: 'Astroyogi', url: 'https://www.astroyogi.com/kundli/kundli-matching',
    total: 24.5, kootas: [1, 1, 1.5, 2, 5, 6, 0, 8],
    allEightShown: 'Yes — under the “Dosha” tab (the first screen shows the verdict)',
    manglik: 'Groom: Manglik. Bride: not Manglik.',
    extras: 'Rajju and Vedha dosha shown next to the score',
    signIn: 'No', hindi: 'Not tested',
    paidPrompts: '“Get first consultation free” pop-up and paid astrologer list',
  },
  {
    id: 'kundligpt',
    site: 'KundliGPT', url: 'https://kundligpt.com/',
    total: 23.5, kootas: [1, 1, 1.5, 2, 5, 5, 0, 8],
    allEightShown: 'Yes — a card for each koota with a one-line meaning',
    manglik: 'Not shown on the matching screen we tested',
    extras: 'AI-written compatibility reading (bright spots, things to watch, remedies) and an “Ask AI about this match” chat',
    signIn: 'Used while signed in (app with saved family profiles and a coin balance)',
    hindi: 'Not tested',
    paidPrompts: 'Coin balance and “Get coins” button in the app; store link',
  },
];
