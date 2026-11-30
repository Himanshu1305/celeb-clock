/**
 * Site navigation helpers. Links carry the canonical trailing slash (CanonicalLink), so hrefs
 * are compared on the bare path via norm().
 */
import type { Page } from '@playwright/test';

export const norm = (h: string) => (h.length > 1 ? h.replace(/\/$/, '').replace(/\/(?=[?#])/, '') : h);

/** Every in-site href in the desktop header's category dropdowns (opens each one in turn). */
export async function navHrefs(page: Page): Promise<string[]> {
  const nav = page.locator('nav.hidden.md\\:flex').first();
  const keys = await nav.locator('[data-testid^="nav-cat-"]').evaluateAll(els => els.map(e => (e as HTMLElement).dataset.testid!));
  const all: string[] = [];
  for (const k of keys) {
    await nav.locator(`[data-testid="${k}"]`).click();
    const menu = page.locator('[role="menu"]').last();
    await menu.waitFor({ state: 'visible' });
    all.push(...(await menu.locator('a[href^="/"]').evaluateAll(els => els.map(e => e.getAttribute('href')!))).map(norm));
    await page.keyboard.press('Escape');
    await page.locator('[role="menu"]').waitFor({ state: 'detached' }).catch(() => {});
  }
  return all;
}
