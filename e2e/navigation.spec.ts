import { test, expect } from './fixtures';

const PUBLIC_ROUTES = [
  { path: '/', title: 'BornClock', h1Contains: 'birth date reveals' },
  { path: '/age-calculator', title: 'Age Calculator', h1Contains: 'Age' },
  { path: '/life-expectancy', title: 'Life Expectancy', h1Contains: 'How long could you live' },
  { path: '/biological-age', title: 'Biological Age', h1Contains: 'Biological Age' },
  { path: '/planetary-age', title: 'Planetary Age', h1Contains: 'universe' },
  { path: '/country-comparison', title: 'Country', h1Contains: 'countries' },
  { path: '/zodiac', title: 'Zodiac', h1Contains: 'Zodiac' },
  { path: '/chinese-zodiac', title: 'Chinese Zodiac', h1Contains: 'Chinese' },
  { path: '/vedic-zodiac', title: 'Vedic', h1Contains: 'Indian' },
  { path: '/numerology', title: 'Numerology', h1Contains: 'Numerology' },
  { path: '/birthstone', title: 'Birthstone', h1Contains: 'Birthstone' },
  { path: '/generation', title: 'Generation', h1Contains: 'Generation' },
  { path: '/celebrity-birthday', title: 'Celebrity', h1Contains: 'shares my birthday' },
  { path: '/todays-birthdays', title: "Today's Birthdays", h1Contains: 'Birthday' },
  { path: '/birthday-report', title: 'Birthday Report', h1Contains: 'Birthday' },
  { path: '/upgrade', title: 'Upgrade', h1Contains: 'Premium' },
  { path: '/blog', title: 'Blog', h1Contains: 'Guide' },
  { path: '/about', title: 'About', h1Contains: 'About' },
  { path: '/methodology', title: 'Methodology', h1Contains: 'Works' },
  // New feature pages
  { path: '/tarot-card-by-birthday', title: 'Tarot', h1Contains: 'Tarot' },
  { path: '/moon-sign', title: 'Moon Sign', h1Contains: 'Moon' },
  { path: '/name-numerology', title: 'Name Numerology', h1Contains: 'Numerology' },
  { path: '/biorhythm', title: 'Biorhythm', h1Contains: 'Biorhythm' },
  { path: '/compatibility', title: 'Compatibility', h1Contains: 'Compatibility' },
  { path: '/rashi-ratna', title: 'Rashi Ratna', h1Contains: 'Rashi' },
  // B25: /birthday/* now 301s to the one-page-per-date /born-on/ pages
  { path: '/born-on/', title: 'Born On', h1Contains: 'born on' },
  { path: '/born-on/june-17/', title: 'June 17', h1Contains: 'June 17' },
  { path: '/contact', title: 'Contact', h1Contains: 'Contact' },
  { path: '/privacy', title: 'Privacy', h1Contains: 'Privacy' },
  { path: '/terms', title: 'Terms', h1Contains: 'Terms' },
  { path: '/faq', title: 'FAQ', h1Contains: 'asked' },
  { path: '/answers/how-long-will-i-live', title: 'How Long', h1Contains: 'How Long' },
  { path: '/answers/what-is-my-biological-age', title: 'Biological Age', h1Contains: 'Biological Age' },
  { path: '/celebrity-birthday/', title: 'Birthday', h1Contains: 'Birthday' },
  { path: '/answers/how-old-am-i-on-mars', title: 'Mars', h1Contains: 'universe' },
  { path: '/answers/what-is-my-zodiac-sign', title: 'Zodiac', h1Contains: 'Zodiac' },
  { path: '/answers/what-is-my-life-path-number', title: 'Life Path', h1Contains: 'Life Path' },
  { path: '/answers/how-to-calculate-age', title: 'Calculate', h1Contains: 'Age' },
  { path: '/answers/what-generation-am-i', title: 'Generation', h1Contains: 'Generation' },
  { path: '/answers/how-to-live-longer', title: 'Live Longer', h1Contains: 'Live Longer' },
  { path: '/answers/what-is-bmi', title: 'BMI', h1Contains: 'BMI' },
  { path: '/answers/what-is-life-expectancy', title: 'Life Expectancy', h1Contains: 'Life Expectancy' },
  { path: '/answers/how-does-stress-affect-life-expectancy', title: 'Stress', h1Contains: 'Stress' },
];

test.describe('All public routes load without errors', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route.path} loads correctly`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', err => errors.push(err.message));

      await page.goto(route.path);
      await page.waitForLoadState('networkidle');
      // Ensure JS hydration is complete before checking content
      await page.waitForSelector('h1', { timeout: 10000 });

      // No blank page — use page.evaluate() to bypass Playwright visibility filtering
      const bodyText = await page.evaluate(
        () => (document.body?.innerText || document.body?.textContent || '').trim()
      );
      expect(bodyText.length).toBeGreaterThan(100);

      // No error boundary shown
      await expect(page.locator('text=Something went wrong')).not.toBeVisible();
      await expect(page.locator('text=Cannot read')).not.toBeVisible();
      await expect(page.locator('text=undefined is not')).not.toBeVisible();

      // H1 exists and contains expected text
      const h1 = page.locator('h1').first();
      await expect(h1).toBeVisible();
      const h1Text = await h1.innerText();
      expect(h1Text.toLowerCase()).toContain(route.h1Contains.toLowerCase());

      // No JS console errors (filter out known third-party noise)
      const criticalErrors = errors.filter(e =>
        !e.includes('favicon') &&
        !e.includes('analytics') &&
        !e.includes('gtag') &&
        !e.includes('clarity') &&
        !e.includes('ipapi.co') &&
        !e.includes('CORS') &&
        !e.includes('net::ERR_FAILED') &&
        !e.includes('net::ERR_BLOCKED')
      );
      expect(criticalErrors).toHaveLength(0);
    });
  }
});

test.describe('Navigation bar', () => {
  test('nav is visible and readable (light text on the dark site header)', async ({ page }) => {
    // The site header is the brand navy on every page; its links must be light so they read.
    for (const path of ['/biological-age', '/country-comparison']) {
      await page.goto(path);
      const header = page.locator('header').first();
      await expect(header).toBeVisible();
      const { bg, fg } = await header.evaluate(el => {
        const cs = window.getComputedStyle(el);
        return { bg: cs.backgroundColor, fg: window.getComputedStyle(el.querySelector('nav') ?? el).color };
      });
      const lum = (c: string) => { const [r, g, b] = (c.match(/\d+/g) ?? ['255', '255', '255']).map(Number); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      expect(Math.abs(lum(fg) - lum(bg)), `nav text ${fg} on header ${bg}`).toBeGreaterThan(120);
    }
  });

  test('404 page renders for unknown route', async ({ page }) => {
    await page.goto('/this-route-does-not-exist-xyz');
    await page.waitForTimeout(1000);
    // Either SPA 404 (with BornClock branding) or server-level 404 — either way not blank
    const bodyText = await page.evaluate(
      () => (document.body?.textContent || '').trim()
    );
    expect(bodyText.length).toBeGreaterThan(10);
  });

  test('no Upgrade button flash on authenticated pages', async ({ page }) => {
    await page.goto('/life-expectancy');
    await page.waitForLoadState('networkidle');
    await page.locator('h1').first().waitFor();
    const upgradeVisible = await page.locator('text=Upgrade').first().isVisible();
    await page.waitForTimeout(1000);
    const upgradeVisibleAfter = await page.locator('text=Upgrade').first().isVisible();
    expect(upgradeVisible).toBe(upgradeVisibleAfter);
  });
});
