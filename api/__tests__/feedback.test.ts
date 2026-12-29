/** Dec 2026 — visitor feedback endpoint: input cleaning. */
import { describe, it, expect } from 'vitest';
import { cleanFeedback } from '../feedback';

describe('cleanFeedback', () => {
  it('accepts 1–5 stars, trims the comment to 500 characters and strips the query string', () => {
    const f = cleanFeedback({ rating: 5, comment: '  बहुत अच्छा\n\n' + 'x'.repeat(600), tool: 'kundali', page: '/hi/kundali/?dob=1990-01-01', lang: 'hi' })!;
    expect(f.rating).toBe(5);
    expect(f.comment.length).toBe(500);
    expect(f.comment.startsWith('बहुत अच्छा x')).toBe(true);
    expect(f.page).toBe('/hi/kundali/');
    expect(f.lang).toBe('hi');
  });
  it('rejects anything that is not a whole star rating, and maps unknown tools to "other"', () => {
    for (const r of [0, 6, 2.5, 'abc', undefined]) expect(cleanFeedback({ rating: r })).toBeNull();
    expect(cleanFeedback({ rating: 3, tool: 'drop table' })!.tool).toBe('other');
  });
});
