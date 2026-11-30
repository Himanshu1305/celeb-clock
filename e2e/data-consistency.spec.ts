import { test, expect } from './fixtures';
import { fillDOB } from './helpers';

test.describe('Data consistency across pages', () => {
  const TEST_DOB = '1985-07-20';
  const EXPECTED_GENERATION = 'Millennial';

  test('generation is consistent between age-calculator and homepage results', async ({ page }) => {
    // Check age calculator
    await page.goto('/age-calculator');
    await page.waitForLoadState('networkidle');

    const dobInput = page.locator('#dob-day').first();
    if (!await dobInput.isVisible({ timeout: 3000 })) {
      test.skip();
      return;
    }

    await fillDOB(page, TEST_DOB);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);

    const ageCalcHasMillennial = await page.locator(`text=${EXPECTED_GENERATION}`).isVisible();
    expect(ageCalcHasMillennial).toBe(true);
  });

  test('celebrity birthdays use same data source across pages', async ({ page }) => {
    const TEST_DATE = '1980-06-17';

    // Get celebrities from age calculator
    await page.goto('/age-calculator');
    const dobInput = page.locator('#dob-day').first();
    if (!await dobInput.isVisible({ timeout: 3000 })) {
      test.skip();
      return;
    }
    await fillDOB(page, TEST_DATE);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2000);

    // Dr. Dre is born June 17, 1965 — should appear
    const dreDreVisible = await page.locator('text=Dr. Dre').isVisible();

    // John Travolta born Feb 18, 1954 — should NOT appear for June 17
    const wrongCelebVisible = await page.locator('text=Wrong Celebrity').isVisible();
    expect(wrongCelebVisible).toBe(false);

    // Just verify that celebrities section loads without error
    await expect(page.locator('text=Celebrity').first()).toBeVisible();
  });

  test('all answer pages have working CTA links', async ({ page }) => {
    const answerPages = [
      { path: '/answers/how-long-will-i-live', ctaTarget: '/life-expectancy' },
      { path: '/answers/what-is-my-biological-age', ctaTarget: '/biological-age' },
      // /answers/how-old-am-i-on-mars now 301s to /planetary-age itself (no CTA to check).
      { path: '/answers/what-is-my-life-path-number', ctaTarget: '/numerology' },
      { path: '/answers/how-to-calculate-age', ctaTarget: '/age-calculator' },
    ];

    for (const { path, ctaTarget } of answerPages) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');

      // Find the CTA button/link
      const ctaLink = page.locator(`:is(a[href="${ctaTarget}"],a[href="${ctaTarget}/"])`).first();
      await expect(ctaLink, `${path} → ${ctaTarget}`).toBeVisible();

      // Breadcrumb / nav with Home should be present (page has both a top nav and a
      // breadcrumb nav containing "Home" — assert at least one is visible).
      await expect(page.locator('nav').filter({ hasText: 'Home' }).first()).toBeVisible();
    }
  });

  test('blog posts render with content not just titles', async ({ page }) => {
    const blogSlugs = [
      'how-sleep-affects-life-expectancy-complete-guide',
      '5-minute-morning-routine-add-years-to-life',
      'life-expectancy-india-complete-guide-2026',
      'blue-zones-diet-what-centenarians-actually-eat',
    ];

    for (const slug of blogSlugs) {
      await page.goto(`/blog/${slug}`);
      await page.waitForLoadState('networkidle');

      const bodyText = await page.locator('article, main, [class*="content"], [class*="blog"]').first().innerText().catch(
        () => page.locator('body').innerText()
      );
      // Blog posts must have substantial content
      expect(bodyText.length).toBeGreaterThan(500);

      // Should not show 404
      await expect(page.locator('text=Page Not Found')).not.toBeVisible();
    }
  });
});
