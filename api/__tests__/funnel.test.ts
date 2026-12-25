/** /api/funnel — cookie-free counter: whitelist, no raw IP, bots ignored, daily anonymous key. */
import { describe, it, expect, vi, beforeEach } from 'vitest';
const inserted: any[] = [];
vi.mock('../_userAuth.js', () => ({ serviceClient: () => ({ from: () => ({ insert: async (row: any) => { inserted.push(row); return { error: null }; } }) }) }));
import { POST } from '../funnel';

const req = (body: unknown, ua = 'Mozilla/5.0 (Linux; Android 14)') => new Request('https://bornclock.com/api/funnel', {
  method: 'POST', body: JSON.stringify(body), headers: { 'user-agent': ua, 'CF-Connecting-IP': '203.0.113.9' },
});
beforeEach(() => { inserted.length = 0; });

describe('/api/funnel', () => {
  it('stores a whitelisted step with page and product, hashed key, no IP', async () => {
    const r = await POST(req({ e: 'paywall_opened', p: '/kundali/?x=1', product: 'chat_pack_mini', lang: 'hi' }));
    expect(r.status).toBe(204);
    expect(inserted).toHaveLength(1);
    const row = inserted[0];
    expect(row).toMatchObject({ event_type: 'funnel_anon', event_name: 'paywall_opened', user_id: null, metadata: { page: '/kundali/', product: 'chat_pack_mini', lang: 'hi' } });
    expect(JSON.stringify(row)).not.toContain('203.0.113.9');
    expect(row.session_id).toMatch(/^[0-9a-f]{32}$/);
  });
  it('same visitor → same key on the same day', async () => {
    await POST(req({ e: 'visit', p: '/' })); await POST(req({ e: 'chat_asked', p: '/astrologer/' }));
    expect(inserted[0].session_id).toBe(inserted[1].session_id);
  });
  it('ignores unknown steps, bots and oversized bodies', async () => {
    await POST(req({ e: 'drop_table', p: '/' }));
    await POST(req({ e: 'visit', p: '/' }, 'Googlebot/2.1'));
    await POST(req({ e: 'visit', p: 'x'.repeat(700) }));
    expect(inserted).toHaveLength(0);
  });
});
