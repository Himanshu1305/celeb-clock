// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';

function serve(stamp: string | null, path: string) {
  document.head.innerHTML = `<title>Tuned Title | BornClock</title><meta name="description" content="Tuned description.">`
    + (stamp ? `<meta name="bc-head" content="${stamp}">` : '');
  window.history.replaceState(null, '', path);
}

async function renderSEO() {
  const { SEO } = await import('../SEO');
  render(<HelmetProvider><SEO title="Old Longer Component Title" description="Old description." canonicalUrl="/gift" /></HelmetProvider>);
}

describe('SEO keeps the served head on the first render of a prerendered route', () => {
  beforeEach(() => vi.resetModules());

  it('served title + description win on the stamped route', async () => {
    serve('/gift', '/gift/');
    await renderSEO();
    await waitFor(() => expect(document.title).toBe('Tuned Title | BornClock'));
    const descs = [...document.querySelectorAll('meta[name="description"]')].map(m => m.getAttribute('content'));
    expect(descs).toContain('Tuned description.');
    expect(descs).not.toContain('Old description.');
  });

  it('on another route (client-side navigation / SPA shell) the component values apply', async () => {
    serve('/', '/gift/');
    await renderSEO();
    await waitFor(() => expect(document.title).toBe('Old Longer Component Title | BornClock - Age & Birthday Calculator'));
  });
});
