// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { RETURN_KEY, takeSavedReturn } from '@/hooks/useAuth';
import { safeReturnTo } from '@/pages/Auth';

describe('return path after sign-up', () => {
  beforeEach(() => localStorage.clear());

  it('returns a fresh same-site path once, then forgets it', () => {
    localStorage.setItem(RETURN_KEY, JSON.stringify({ path: '/hi/kundali/?krbuy=1', at: 1000 }));
    expect(takeSavedReturn(2000)).toBe('/hi/kundali/?krbuy=1');
    expect(takeSavedReturn(2000)).toBeNull();
  });

  it('ignores a path older than a day', () => {
    localStorage.setItem(RETURN_KEY, JSON.stringify({ path: '/kundali/', at: 0 }));
    expect(takeSavedReturn(25 * 60 * 60 * 1000)).toBeNull();
  });

  it('never returns an off-site address', () => {
    for (const path of ['https://evil.example/', '//evil.example/', 'kundali']) {
      localStorage.setItem(RETURN_KEY, JSON.stringify({ path, at: 1000 }));
      expect(takeSavedReturn(2000)).toBeNull();
    }
    localStorage.setItem(RETURN_KEY, 'not json');
    expect(takeSavedReturn(2000)).toBeNull();
  });

  it('safeReturnTo falls back to the home page', () => {
    expect(safeReturnTo('/kundali/?dob=1992-04-18')).toBe('/kundali/?dob=1992-04-18');
    expect(safeReturnTo('//evil.example')).toBe('/');
    expect(safeReturnTo('https://evil.example')).toBe('/');
    expect(safeReturnTo(null)).toBe('/');
  });
});
