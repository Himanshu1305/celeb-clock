/**
 * Language pages show the site chrome (header menus, sign-in buttons, footer) in their language,
 * and the EN / हि switch goes to the same page in the other language (src/lib/lang/chrome.ts).
 */
import { test, expect } from './fixtures';

const latinWords = (s: string) => (s.match(/\b[A-Za-z]{3,}\b/g) || []).filter(w => !/^(BornClock|bornclock|English)$/.test(w));

for (const [path, lang] of [['/hi/rashifal/', 'hi'], ['/ta/', 'ta'], ['/hi/rashifal/mesha/', 'hi']] as const) {
  test(`${path}: header and footer are in ${lang}, not English`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const nav = page.locator('nav.hidden.md\\:flex').first();
    const triggers = (await nav.locator('[data-testid^="nav-cat-"]').allInnerTexts()).join(' ');
    expect(latinWords(triggers), triggers).toEqual([]);
    // Directory names in the "Featured on" row are brand names, not untranslated chrome.
    const footer = (await page.locator('footer').last().evaluate(el => {
      const c = el.cloneNode(true) as HTMLElement;
      c.querySelectorAll('[data-testid="footer-featured-on"] a').forEach(a => a.remove());
      document.body.appendChild(c); const t = c.innerText; c.remove(); return t;
    })).replace(/\s+/g, ' ');
    expect(latinWords(footer), footer).toEqual([]);
    await expect(page.getByRole('button', { name: /Sign In|Join Free/ })).toHaveCount(0);
  });
}

test('Hindi menus link to Hindi pages where they exist, English ones are marked EN', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/hi/rashifal/');
  await page.waitForLoadState('networkidle');
  await page.locator('nav.hidden.md\\:flex [data-testid="nav-cat-vedic"]').click();
  const menu = page.locator('[role="menu"]').last();
  await expect(menu.locator('a[href="/hi/kundli-milan/"]')).toHaveCount(1);
  await expect(menu.locator('a[href="/hi/panchang/"]')).toHaveCount(1);
  await expect(menu.locator('a[href="/kundali/"]')).toContainText('EN');
});

for (const [from, btn, to] of [
  ['/panchang/delhi/', 'हि', '/hi/panchang/delhi/'],
  ['/sade-sati/dhanu/', 'हि', '/hi/sade-sati/dhanu/'],
  ['/gift/', 'हि', '/hi/rashifal/'],
  ['/hi/varshphal/', 'EN', '/varshphal/'],
] as const) {
  test(`the ${btn} switch on ${from} goes to ${to}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(from);
    await page.waitForLoadState('networkidle');
    await page.locator('[data-testid="language-toggle"] button', { hasText: btn }).click();
    await expect(page).toHaveURL(new RegExp(`${to.replace(/\//g, '\\/')}$`));
  });
}
