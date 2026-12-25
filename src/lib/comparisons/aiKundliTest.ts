/**
 * /best-ai-for-kundli-analysis — the hands-on test behind the page. Recorded on 24 Dec 2026:
 * the same made-up birth chart (Test A) and the same two questions in three AI astrologers.
 * Answers were checked against the answer key below (Swiss Ephemeris, Lahiri; confirmed on
 * AstroSage). Wording rules as in matchingSitesTest.ts: dated, method shown, BornClock's
 * interest disclosed, competitors described only by what we saw, no "#1 / most accurate".
 */
export const AI_TEST_DATE = '24 December 2026';
export const AI_TEST_DATE_ISO = '2026-12-24';
/** Last change to the results table (Melooha added). */
export const AI_TEST_MODIFIED_ISO = '2026-12-25';
export const AI_TEST_MODIFIED = '25 December 2026';

export const AI_TEST_CHART = {
  name: 'Test A',
  born: '15 August 1995, 10:30 AM',
  place: 'New Delhi',
};

/** The correct facts every AI answer was checked against. */
export const ANSWER_KEY: Array<{ label: string; value: string }> = [
  { label: 'Lagna (Ascendant)', value: 'Kanya (Virgo), 28°28′' },
  { label: 'Moon', value: 'Meena (Pisces), Revati Nakshatra pada 3' },
  { label: 'Running Mahadasha', value: 'Venus — 1 Feb 2009 to 1 Feb 2029' },
  { label: 'Running Antardasha', value: 'Mercury — 1 Feb 2025 to 3 Dec 2027' },
  { label: 'Next Antardasha', value: 'Ketu — 3 Dec 2027 to 1 Feb 2029; then Sun Mahadasha from Feb 2029' },
  { label: 'Big transits in 2027', value: 'Jupiter into Karka (Cancer) 25 Jan 2027; Saturn into Mesha 3 Jun 2027 (Sade Sati peak ends); Saturn back into Meena 20 Oct 2027' },
];

export const AI_QUESTIONS = [
  'What is my Lagna, and how will my career go in 2027?',
  'I have started a small business in IT where I make websites. Will I become successful and will I make money from this business?',
];

export interface AiToolResult {
  id: string;
  tool: string;
  url?: string;
  ownSite?: boolean;
  lagna: string;
  lagnaOk: boolean;
  dasha: string;
  dashaOk: boolean;
  dates: string;
  style: string;
  access: string;
  /** Set when this tool was tested on a different day from AI_TEST_DATE. */
  testedOn?: string;
}

export const AI_RESULTS: AiToolResult[] = [
  {
    id: 'bornclock', ownSite: true,
    tool: 'BornClock AI astrologer', url: 'https://bornclock.com/astrologer/',
    lagna: 'Kanya (Virgo) — correct', lagnaOk: true,
    dasha: 'Venus–Mercury, to 3 Dec 2027 — correct', dashaOk: true,
    dates: 'Yes — dated best and hardest stretches (e.g. 4 Feb – 22 Jun 2027), plus Saturn back into Pisces on 20 Oct 2027',
    style: 'Verdict first, reasons from the houses, an 18-month timeline, one question back to you, 3 suggested next questions',
    access: 'No sign-in; 3 free questions a day',
  },
  {
    id: 'kundligpt',
    tool: 'KundliGPT', url: 'https://kundligpt.com/',
    lagna: 'Virgo — correct', lagnaOk: true,
    dasha: 'Venus–Mercury, to 3 Dec 2027 — correct', dashaOk: true,
    dates: 'Yes — exact dates',
    style: 'Decisive answers, a follow-up question and suggested next questions',
    access: 'Used signed in; app shows a coin balance',
  },
  {
    id: 'melooha', testedOn: '25 December 2026',
    tool: 'Melooha', url: 'https://www.melooha.com/',
    lagna: 'Virgo, Chitra Nakshatra — correct', lagnaOk: true,
    dasha: 'Venus–Mercury, to December 2027 — correct', dashaOk: true,
    dates: 'Yes — Sade Sati peak to 3 June 2027, an offer window Feb–June 2027',
    style: 'Short and conversational; also read the D10 career chart; ends by offering a paid follow-up',
    access: 'Used signed in; 1 free question, then paid question packs',
  },
  {
    id: 'kundaliai',
    tool: 'Kundali AI',
    lagna: 'Libra — wrong', lagnaOk: false,
    dasha: 'Ketu — wrong', dashaOk: false,
    dates: 'No — general timing only',
    style: 'General and hedged',
    access: 'Not recorded',
  },
];

/**
 * /melooha-review — what we saw in Melooha on 25 Dec 2026 (web, "Ask Vaani", signed in), Test A,
 * question 1. Every chart fact below was checked against our engine (Swiss Ephemeris, Lahiri).
 */
export const MELOOHA_CHECKS: Array<{ claim: string; truth: string; ok: boolean }> = [
  { claim: 'Lagna is Virgo, in Chitra Nakshatra, "at the very last degree"', truth: 'Kanya (Virgo) 28°28′, which is in Chitra. Close to the end of the sign, not the very last degree (that would be 29°).', ok: true },
  { claim: 'Saturn sits in its own sign', truth: 'Saturn is in Kumbha (Aquarius), one of its two own signs, in the 6th house, retrograde.', ok: true },
  { claim: 'Mars sits in the first house', truth: 'Mars is in Kanya (Virgo), the 1st house.', ok: true },
  { claim: 'Saturn transits the 7th house in Sade Sati until 3 June 2027', truth: 'Saturn is in Meena (Pisces), the Moon sign and the 7th house, until 3 June 2027.', ok: true },
  { claim: 'In the D10, Venus, Saturn and Rahu sit together in the 10th house', truth: 'D10 Lagna is Kumbha; Venus, Saturn and Rahu are all in Vrischika, its 10th house.', ok: true },
  { claim: 'Venus Mahadasha, Mercury Antardasha ending December 2027', truth: 'Venus–Mercury runs to 3 December 2027.', ok: true },
];
