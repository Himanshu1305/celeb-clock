import { describe, it, expect } from 'vitest';
import { bornOnDescription, SIGN_RANGES, BORN_ON_META_MAX } from '../bornOnMeta.js';
import { getZodiacSign } from '@/data/birthdayPersonality';
import { getTitleForRoute, BLOG_DESC } from '../../../../scripts/prerender-titles.mjs';
import { blogPosts } from '@/data/blogPosts';

const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const LONG = ['Alexandria Ocasio-Cortez', 'Arnold Schwarzenegger', 'Chimamanda Ngozi Adichie'];

describe('born-on meta description', () => {
  it('opens with the zodiac answer and stays within the limit for every date', () => {
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= DAYS[m]; d++) {
        const sign = getZodiacSign(m, d).sign;
        for (const names of [[], LONG.slice(0, 1), LONG]) {
          const desc = bornOnDescription(MONTHS[m], d, sign, names, "Also India's Some Very Long National Holiday Name.");
          expect(desc.startsWith(`${MONTHS[m]} ${d} zodiac sign: ${sign} (${(SIGN_RANGES as Record<string, string>)[sign]}).`)).toBe(true);
          expect(desc.length).toBeLessThanOrEqual(BORN_ON_META_MAX);
        }
      }
    }
  });

  it('includes celebrity names when they fit', () => {
    expect(bornOnDescription('May', 24, 'Gemini', ['Bob Dylan', 'Queen Victoria'])).toContain('Bob Dylan and Queen Victoria');
  });

  it('prerender uses the same description', () => {
    expect(getTitleForRoute('/born-on/may-24')?.description).toBe(bornOnDescription('May', 24, 'Gemini'));
  });
});

describe('blog prerender descriptions', () => {
  it("serve each post's own metaDescription", () => {
    for (const p of blogPosts) {
      if (!BLOG_DESC.has(p.slug)) continue;
      expect(BLOG_DESC.get(p.slug)).toBe(p.metaDescription);
    }
    expect(BLOG_DESC.size).toBeGreaterThan(25);
    expect(getTitleForRoute('/blog/bmi-weight-life-expectancy-healthy-weight-guide')?.description)
      .toBe(blogPosts.find(p => p.slug === 'bmi-weight-life-expectancy-healthy-weight-guide')?.metaDescription);
  });
});
