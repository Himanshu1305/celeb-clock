/** Dec 2026 SEO plan steps 1–2: sitemap focus and title/description length. */
import { describe, it, expect } from 'vitest';
import { leftOutOfSitemap } from '../lib/sitemap.mjs';
import { tidyTitle, tidyDescription, tidyHead } from '../lib/headLength.mjs';

describe('sitemap focus', () => {
  it('templated families and the longevity tools leave the sitemap', () => {
    for (const r of ['/planet-in-sign/mars/aries', '/planet-in-house/sun/10', '/born-on/may-25', '/panchang/delhi', '/rahu-kaal/mumbai',
      '/chinese-zodiac/1990', '/tarot/cards/death', '/compatibility/aries/leo', '/zodiac/taurus', '/angel-numbers/111',
      '/life-expectancy-india', '/blue-zones/purpose', '/longevity-calculator', '/science-longevity']) expect(leftOutOfSitemap(r), r).toBe(true);
  });
  it('hubs, Vedic tools and pages with Google impressions stay', () => {
    for (const r of ['/', '/kundali', '/hi/kundali', '/panchang', '/rahu-kaal', '/chinese-zodiac', '/chinese-zodiac/rabbit', '/tarot', '/zodiac',
      '/zodiac/leo', '/born-on/may-24', '/life-expectancy', '/biological-age', '/nakshatra/ashwini', '/muhurat/marriage/2027', '/rashifal-2027']) expect(leftOutOfSitemap(r), r).toBe(false);
  });
});

describe('title and description length', () => {
  it('drops the brand from a long title only', () => {
    expect(tidyTitle('Kundli | BornClock')).toBe('Kundli | BornClock');
    expect(tidyTitle('Sagittarius Dates (Nov 22–Dec 21): Traits & Compatibility | BornClock')).toBe('Sagittarius Dates (Nov 22–Dec 21): Traits & Compatibility');
  });
  it('ends a long description at a sentence, else a word with …', () => {
    const a = tidyDescription('First sentence is here and it is long enough to count as a real description for search. Second sentence pushes it far beyond the limit of one hundred and sixty characters.');
    expect(a).toBe('First sentence is here and it is long enough to count as a real description for search.');
    const b = tidyDescription('word '.repeat(50).trim());
    expect(b.length).toBeLessThanOrEqual(160);
    expect(b.endsWith('…')).toBe(true);
  });
  it('rewrites the served head', () => {
    const html = tidyHead(`<title>${'x'.repeat(60)} | BornClock</title><meta name="description" content="${'Short. '.repeat(40)}">`);
    expect(html).toMatch(/<title>x{60}<\/title>/);
    expect(/content="([^"]*)"/.exec(html)![1].length).toBeLessThanOrEqual(160);
  });
});
