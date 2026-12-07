// @vitest-environment jsdom
// GSC Dec 2026: /born-on/:date collects "<date> zodiac", "<date> star sign" searches —
// the page answers "What zodiac sign is <date>?" in an H2 and in the FAQ (schema + visible).
import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

vi.mock('@/services/BirthdaySearchService', () => ({
  getRankedBirthdayCelebrities: vi.fn(async () => []),
}));
vi.mock('@/services/WikipediaImageService', () => ({ fetchCelebrityImage: vi.fn(async () => null) }));

import BornOnDay from '../BornOnDay';

afterEach(cleanup);

describe('born-on zodiac answer', () => {
  it('answers "What zodiac sign is May 24?" with the sign and date range', async () => {
    const { container } = render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/born-on/may-24/']}>
          <Routes><Route path="/born-on/:slug" element={<BornOnDay />} /></Routes>
        </MemoryRouter>
      </HelmetProvider>,
    );
    await waitFor(() => {
      const h2s = Array.from(container.querySelectorAll('h2')).map(h => h.textContent);
      expect(h2s).toContain('What zodiac sign is May 24?');
    });
    const text = container.textContent || '';
    expect(text).toContain('Gemini (May 21–Jun 20)');
    const ld = Array.from(container.querySelectorAll('script[type="application/ld+json"]')).map(s => s.textContent || '').join('\n');
    expect(ld).toContain('What zodiac sign is May 24?');
  });
});
