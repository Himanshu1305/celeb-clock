/** Renamed addresses: the Worker answers them with a 301, the router (NotFound) with a redirect. */
export const RENAMED_ROUTES: Record<string, string> = {
  // Targets carry the trailing slash (Batch 11) so the redirect is one hop, not two.
  '/methodology': '/how-it-works/',
  '/methodology/': '/how-it-works/',
  // /rising-sign-calculator retired (a 2-hour-block ascendant is confidently wrong
  // without birth latitude/longitude). The URL was submitted to Google + IndexNow,
  // so 301 to the closest genuinely-useful page rather than waste the crawl on a 404.
  '/rising-sign-calculator': '/moon-sign/',
  '/rising-sign-calculator/': '/moon-sign/',
  // 15 Dec 2026: the most-searched spellings 404'd (audit). One hop to the real page.
  '/kundli': '/kundali/', '/kundli/': '/kundali/',
  '/free-kundli': '/kundali/', '/free-kundli/': '/kundali/',
  '/kundli-match': '/kundali-match/', '/kundli-match/': '/kundali-match/',
  '/kundli-matching': '/kundali-match/', '/kundli-matching/': '/kundali-match/',
  '/kundali-matching': '/kundali-match/', '/kundali-matching/': '/kundali-match/',
  '/kundli-milan': '/kundali-match/', '/kundli-milan/': '/kundali-match/',
  '/kundali-milan': '/kundali-match/', '/kundali-milan/': '/kundali-match/',
  // The Hindi section's front door is the Hindi Kundli.
  '/hi': '/hi/kundali/', '/hi/': '/hi/kundali/',
  '/hi/kundli': '/hi/kundali/', '/hi/kundli/': '/hi/kundali/', '/janam-kundli': '/kundali/', '/janam-kundli/': '/kundali/',
};
