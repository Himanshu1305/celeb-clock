/** Dec 2026 — deploys need 100% of pages prerendered (scripts/prerender-retry.mjs). */
import { describe, it, expect } from 'vitest';
import { missingRoutes, mergeEntries } from '../prerender-retry.mjs';

describe('prerender completeness', () => {
  const entries = [{ route: '/', status: 'ok' }, { route: '/a', status: 'failed' }, { route: '/b', status: 'skipped' }];
  it('lists every route without an ok entry, including ones never attempted', () => {
    expect(missingRoutes(['/', '/a', '/b', '/c'], entries)).toEqual(['/a', '/b', '/c']);
  });
  it('a retry result replaces the earlier entry for that route only', () => {
    const merged = mergeEntries(entries, [{ route: '/a', status: 'ok' }, { route: '/c', status: 'ok' }]);
    expect(missingRoutes(['/', '/a', '/b', '/c'], merged)).toEqual(['/b']);
    expect(merged.filter(e => e.route === '/a')).toHaveLength(1);
  });
});
