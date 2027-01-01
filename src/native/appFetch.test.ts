import { describe, it, expect, vi } from 'vitest';
import { apiPath, toResponse, withNativeApi } from './appFetch';

describe('app network', () => {
  it('sends only our own /api calls natively', async () => {
    expect(apiPath('/api/geo?x=1')).toBe('/api/geo?x=1');
    expect(apiPath('https://bornclock.com/api/geo')).toBe('/api/geo');
    expect(apiPath('/daily/panchang/x.json')).toBeNull();
    expect(apiPath('https://en.wikipedia.org/api/rest_v1/x')).toBeNull();
    const web = vi.fn(async () => new Response('web')), native = vi.fn();
    await withNativeApi(web as never, native)('/daily/x.json');
    expect(web).toHaveBeenCalled(); expect(native).not.toHaveBeenCalled();
  });
  it('posts the body and login token to the live site', async () => {
    const native = vi.fn(async () => ({ status: 200, headers: { 'Content-Type': 'application/json' }, data: { ok: 1 } }));
    const r = await withNativeApi(vi.fn() as never, native)('/api/vedic-chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer t' }, body: '{"a":1}' });
    expect(await r.json()).toEqual({ ok: 1 });
    expect(native).toHaveBeenCalledWith(expect.objectContaining({ url: 'https://bornclock.com/api/vedic-chat', method: 'POST', data: '{"a":1}', headers: expect.objectContaining({ authorization: 'Bearer t' }) }));
  });
  it('keeps error status, text errors, empty answers and binary files intact', async () => {
    const e = toResponse({ status: 429, headers: { 'content-type': 'application/json' }, data: { error: 'limit' } });
    expect(e.status).toBe(429); expect(await e.json()).toEqual({ error: 'limit' });
    expect(await toResponse({ status: 503, headers: { 'content-type': 'text/html' }, data: 'down' }).text()).toBe('down');
    expect(toResponse({ status: 204, headers: {}, data: '' }).status).toBe(204);
    const pdf = toResponse({ status: 200, headers: { 'content-type': 'application/pdf' }, data: btoa('%PDF-é') });
    expect(new Uint8Array(await pdf.arrayBuffer())[0]).toBe(37);
  });
  it('stops waiting when the page cancels', async () => {
    const c = new AbortController();
    const p = withNativeApi(vi.fn() as never, () => new Promise(() => {}))('/api/geo', { signal: c.signal });
    c.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });
});
