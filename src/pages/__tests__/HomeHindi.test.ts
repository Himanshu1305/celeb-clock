import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HOME_HI } from '@/content/homeHi';

/** Every English string the home page passes to t() must have Hindi, so no half-English home page. */
describe('Hindi home page', () => {
  const src = readFileSync('src/pages/Index.tsx', 'utf8');
  it('has Hindi for every string', () => {
    const used = [
      ...[...src.matchAll(/\bt\('([^']+)'\)/g)].map(m => m[1]), ...[...src.matchAll(/\bt\("([^"]+)"\)/g)].map(m => m[1]),
      ...[...src.matchAll(/label: (?:'([^']+)'|"([^"]+)"), tag: '([^']+)'/g)].flatMap(m => [m[1] ?? m[2], m[3]]),
      ...[...src.matchAll(/<FootCol .*?title="([^"]+)"/g)].map(m => m[1]),
      ...[...src.matchAll(/\[(?:'([^']+)'|"([^"]+)"), '\//g)].map(m => m[1] ?? m[2]),
    ];
    expect(used.length).toBeGreaterThan(150);
    expect([...new Set(used)].filter(s => !HOME_HI[s])).toEqual([]);
  });
});
