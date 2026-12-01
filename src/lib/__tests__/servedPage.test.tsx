// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render } from '@testing-library/react';

function serve(stamp: string | null, path: string, page = '<main><h1>Served page</h1></main>') {
  document.head.innerHTML = stamp ? `<meta name="bc-head" content="${stamp}">` : '';
  document.body.innerHTML = `<div id="root"><div data-bc-page="" style="display:contents">${page}</div></div>`;
  window.history.replaceState(null, '', path);
}

describe('servedPage — no blank flash on first load', () => {
  beforeEach(() => vi.resetModules());

  it('the first fallback shows the served markup for the stamped route', async () => {
    serve('/gift', '/gift/');
    const m = await import('../servedPage');
    m.captureServedPage();
    const { container } = render(<m.PageFallback />);
    expect(container.querySelector('h1')?.textContent).toBe('Served page');
    // view-only: input typed into the copy would be lost when the live page mounts
    expect(container.querySelector('[data-bc-served]')?.hasAttribute('inert')).toBe(true);
  });

  it('a stamp for another route (the SPA fallback shell) is ignored', async () => {
    serve('/', '/kundali/');
    const m = await import('../servedPage');
    m.captureServedPage();
    const { container } = render(<m.PageFallback />);
    expect(container.querySelector('h1')).toBeNull();
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('a second suspension on the same URL still shows the served page', async () => {
    serve('/gift', '/gift/');
    const m = await import('../servedPage');
    m.captureServedPage();
    render(<m.PageFallback />).unmount();
    const { container } = render(<m.PageFallback />);
    expect(container.querySelector('h1')?.textContent).toBe('Served page');
  });

  it('after navigating to another URL the fallback is plain', async () => {
    serve('/gift', '/gift/');
    const m = await import('../servedPage');
    m.captureServedPage();
    window.history.pushState(null, '', '/coach/');
    const { container } = render(<m.PageFallback />);
    expect(container.querySelector('h1')).toBeNull();
  });

  it('no stamp (dev server, non-prerendered page) → plain fallback', async () => {
    serve(null, '/gift/');
    const m = await import('../servedPage');
    m.captureServedPage();
    const { container } = render(<m.PageFallback />);
    expect(container.querySelector('h1')).toBeNull();
  });
});
