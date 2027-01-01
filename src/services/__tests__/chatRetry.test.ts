import { afterEach, describe, expect, it, vi } from 'vitest';
import { postChat } from '../chatService';

const cut = () => new Response('error code: 1102', { status: 503, headers: { 'content-type': 'text/plain' } });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });
afterEach(() => vi.unstubAllGlobals());

describe('chat retry', () => {
  it('asks again after Cloudflare cuts a request off', async () => {
    const f = vi.fn().mockResolvedValueOnce(cut()).mockResolvedValueOnce(cut()).mockResolvedValueOnce(json({ reply: 'ok' }));
    vi.stubGlobal('fetch', f);
    expect((await (await postChat({}, [0, 0, 0])).json()).reply).toBe('ok');
    expect(f).toHaveBeenCalledTimes(3);
  });
  it('never repeats an answer from our own server, and gives up in the end', async () => {
    const own = vi.fn(async () => json({ reply: 'limit' }, 429)); vi.stubGlobal('fetch', own);
    await postChat({}, [0, 0]); expect(own).toHaveBeenCalledTimes(1);
    const dead = vi.fn(async () => cut()); vi.stubGlobal('fetch', dead);
    expect((await postChat({}, [0, 0])).status).toBe(503); expect(dead).toHaveBeenCalledTimes(3);
  });
});
