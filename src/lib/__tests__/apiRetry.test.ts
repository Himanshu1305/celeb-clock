/** Dec 2026 — quiet retries for /api GETs (Worker CPU limit → 503) and the on-device Kundli fallback. */
import { describe, it, expect, vi } from 'vitest';
import { withApiRetry, isRetryable } from '../apiRetry';
import { computeKundaliLocally } from '@/services/kundaliLocal';
import { GET } from '../../../api/kundali';

const res = (status: number) => new Response('{}', { status });
const noSleep = () => Promise.resolve();

describe('api retry', () => {
  it('retries a 503 on GET /api/* and returns the first good answer', async () => {
    const base = vi.fn().mockResolvedValueOnce(res(503)).mockResolvedValueOnce(res(503)).mockResolvedValueOnce(res(200));
    const r = await withApiRetry(base as never, [1, 1, 1], noSleep)('/api/kundali?y=1990');
    expect(r.status).toBe(200);
    expect(base).toHaveBeenCalledTimes(3);
  });
  it('gives up after 3 retries and hands back the last 503', async () => {
    const base = vi.fn().mockResolvedValue(res(503));
    expect((await withApiRetry(base as never, [1, 1, 1], noSleep)('/api/sade-sati?x=1')).status).toBe(503);
    expect(base).toHaveBeenCalledTimes(4);
  });
  it('never repeats a POST, a 4xx, or a call to another site', async () => {
    const base = vi.fn().mockResolvedValue(res(503));
    await withApiRetry(base as never, [1], noSleep)('/api/create-order', { method: 'POST' });
    expect(base).toHaveBeenCalledTimes(1);
    expect(isRetryable('https://example.com/api/x', undefined, 'https://bornclock.com')).toBe(false);
    expect(isRetryable('/kundali')).toBe(false);
    const bad = vi.fn().mockResolvedValue(res(400));
    await withApiRetry(bad as never, [1], noSleep)('/api/kundali');
    expect(bad).toHaveBeenCalledTimes(1);
  });
});

describe('on-device Kundli fallback', () => {
  it('gives the same chart as the API (true-node request = the API’s computed-fresh path)', async () => {
    const q = 'y=1995&m=8&d=15&h=10&min=30&lat=28.6139&lon=77.209&tz=5.5&tzid=Asia/Kolkata';
    const api: any = await (await GET(new Request(`https://x/api/kundali?${q}&node=true`), {})).json();
    const local: any = await computeKundaliLocally(new URLSearchParams(q), 'lahiri', 'true');
    expect(local.lagna).toEqual(api.lagna);
    expect(local.planets.map((p: any) => [p.name, p.sign, p.longitude])).toEqual(api.planets.map((p: any) => [p.name, p.sign, p.longitude]));
    expect(local.shodashvarga).toEqual(api.shodashvarga);
    expect(local.birthTimezone).toEqual(api.birthTimezone);
    expect(local.nodeMethod).toBe('true');
    const mean: any = await computeKundaliLocally(new URLSearchParams(q), 'lahiri', 'mean');
    expect(typeof mean.ayanamsaValueDeg).toBe('number');
    expect(mean.dashaTimeline.length).toBeGreaterThan(5);
  });
});
