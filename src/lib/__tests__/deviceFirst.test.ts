// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { deviceTarget, withDeviceFirst, statusLang, STATUS_TEXT, STATUS_DELAY_MS, STATUS_SECOND_MS, WARM_PATHS } from '@/lib/deviceFirst';
import { deviceRouteOf } from '@/lib/deviceCalc';

const O = 'https://bornclock.com';

describe('which requests are computed on the device', () => {
  it('the three chart routes, same-origin GET only', () => {
    expect(deviceTarget('/api/kundali?y=1992&m=4&d=18', undefined, O)).toBe(`${O}/api/kundali?y=1992&m=4&d=18`);
    expect(deviceTarget('/api/sade-sati?y=1992', undefined, O)).toContain('/api/sade-sati');
    expect(deviceTarget(new URL(`${O}/api/kundali-match?a=1`), undefined, O)).toContain('/api/kundali-match');
    expect(deviceTarget('/api/kundali?y=1', { method: 'POST' }, O)).toBeNull();
    expect(deviceTarget('https://other.example/api/kundali?y=1', undefined, O)).toBeNull();
    for (const r of ['muhurat', 'varshphal', 'career-report', 'life-report', 'gemstones', 'chart-events']) expect(deviceTarget(`/api/${r}?y=1`, undefined, O), r).toContain(`/api/${r}`);
    // anything with a sign-in, a payment, a database or an AI call stays on the server
    for (const r of ['vedic-chat', 'vedic-reading', 'vedic-profile', 'month-ahead', 'verify-payment', 'create-order', 'report']) expect(deviceTarget(`/api/${r}?y=1`, undefined, O), r).toBeNull();
    expect(deviceTarget('/api/panchang?d=1', undefined, O)).toBeNull();
    expect(deviceTarget('/api/kundali-report?x=1', undefined, O)).toBeNull();
    expect(deviceTarget('/api/kundali?y=1&_server=1', undefined, O)).toBeNull();
  });
  it('route matching is exact', () => {
    expect(deviceRouteOf('/api/kundali')).toBe('/api/kundali');
    expect(deviceRouteOf('/api/kundali/')).toBe('/api/kundali');
    expect(deviceRouteOf('/api/kundali-chat')).toBeNull();
  });
  it('warms up on tool pages only', () => {
    for (const p of ['/kundali/', '/hi/kundali/', '/sade-sati/', '/kundali-match/', '/hi/kundli-milan/', '/manglik/']) expect(WARM_PATHS.test(p)).toBe(true);
    for (const p of ['/', '/pricing/', '/festivals/2027/diwali/']) expect(WARM_PATHS.test(p)).toBe(false);
  });
});

describe('withDeviceFirst', () => {
  const server = vi.fn(async () => new Response('{"from":"server"}', { status: 200 }));
  beforeEach(() => { server.mockClear(); });

  it('answers from the device and never calls the server', async () => {
    const f = withDeviceFirst(server as unknown as typeof fetch, async () => ({ status: 200, body: '{"from":"device"}' }));
    const res = await f('/api/kundali?y=1992&m=4&d=18');
    expect(await res.json()).toEqual({ from: 'device' });
    expect(res.headers.get('X-Computed-On')).toBe('device');
    expect(server).not.toHaveBeenCalled();
  });
  it('passes a clean 400 from the device straight through', async () => {
    const f = withDeviceFirst(server as unknown as typeof fetch, async () => ({ status: 400, body: '{"error":"Missing y/m/d"}' }));
    const res = await f('/api/sade-sati');
    expect(res.status).toBe(400);
    expect(server).not.toHaveBeenCalled();
  });
  it('falls back to the server when the device cannot do it, or throws', async () => {
    for (const run of [async () => ({ status: 0, body: '' }), async () => { throw new Error('boom'); }]) {
      server.mockClear();
      const f = withDeviceFirst(server as unknown as typeof fetch, run);
      expect(await (await f('/api/kundali-match?a=1')).json()).toEqual({ from: 'server' });
      expect(server).toHaveBeenCalledTimes(1);
    }
  });
  it('leaves every other request alone', async () => {
    const run = vi.fn(async () => ({ status: 200, body: '{}' }));
    const f = withDeviceFirst(server as unknown as typeof fetch, run);
    await f('/api/panchang?d=1'); await f('/api/kundali?y=1', { method: 'POST' });
    expect(run).not.toHaveBeenCalled();
    expect(server).toHaveBeenCalledTimes(2);
  });
});

describe('waiting message', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });
  const q = () => document.querySelector('[data-testid="calc-status"]');

  it('speaks Hindi on Hindi pages', () => {
    expect(statusLang('/hi/kundali/')).toBe('hi');
    expect(statusLang('/kundali/')).toBe('en');
    expect(statusLang('/hindu-calendar-2027/')).toBe('en');
  });
  it('stays hidden for a fast result, appears after half a second, changes, then goes away', async () => {
    let finish!: (r: { status: number; body: string }) => void;
    const f = withDeviceFirst((async () => new Response('{}')) as unknown as typeof fetch, () => new Promise(r => { finish = r; }));
    const pending = f('/api/kundali?y=1992&m=4&d=18');
    await vi.advanceTimersByTimeAsync(STATUS_DELAY_MS - 50);
    expect(q()).toBeNull();
    await vi.advanceTimersByTimeAsync(100);
    expect(q()?.textContent).toBe(STATUS_TEXT.en[0]);
    expect(q()?.getAttribute('role')).toBe('status');
    await vi.advanceTimersByTimeAsync(STATUS_SECOND_MS);
    expect(q()?.textContent).toBe(STATUS_TEXT.en[1]);
    finish({ status: 200, body: '{}' });
    await pending;
    expect(q()).toBeNull();
  });
  it('never shows for a result that arrives quickly', async () => {
    const f = withDeviceFirst((async () => new Response('{}')) as unknown as typeof fetch, async () => ({ status: 200, body: '{}' }));
    await f('/api/kundali?y=1992&m=4&d=18');
    await vi.advanceTimersByTimeAsync(5000);
    expect(q()).toBeNull();
  });
});
