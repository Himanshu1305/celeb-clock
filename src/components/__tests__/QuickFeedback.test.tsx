// @vitest-environment jsdom
/** Dec 2026 — "How was this for you?" box. */
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { QuickFeedback } from '../QuickFeedback';

beforeEach(() => { localStorage.clear(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('QuickFeedback', () => {
  it('sends stars + comment once, thanks the visitor, and stays hidden next time', async () => {
    const f = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', f);
    const ui = render(<QuickFeedback tool="kundali" lang="hi" />);
    expect(ui.queryByTestId('quick-feedback-send')).toBeNull(); // nothing to send before a rating
    fireEvent.click(ui.getByTestId('quick-feedback-star-4'));
    fireEvent.change(ui.getByTestId('quick-feedback-comment'), { target: { value: 'अच्छा है' } });
    fireEvent.click(ui.getByTestId('quick-feedback-send'));
    await waitFor(() => expect(ui.getByTestId('quick-feedback-thanks').textContent).toMatch(/धन्यवाद/));
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('/api/feedback');
    expect(JSON.parse(init.body)).toMatchObject({ rating: 4, comment: 'अच्छा है', tool: 'kundali', lang: 'hi' });
    cleanup();
    expect(render(<QuickFeedback tool="kundali" />).queryByTestId('quick-feedback')).toBeNull();
    expect(render(<QuickFeedback tool="match" />).queryByTestId('quick-feedback')).not.toBeNull();
  });
});
