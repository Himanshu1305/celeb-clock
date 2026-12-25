import { describe, it, expect } from 'vitest';
import { checkQuota, consumePack } from '../../../../api/_chatQuota';

/** Tiny chainable fake of the two tables the quota reads. */
function fakeDb(state: { used: number; packs: Array<{ slug: string; report_data: any }> }) {
  return {
    from(table: string) {
      const q: any = { _f: {} as Record<string, string>, _update: null as any };
      q.select = (_c?: string, opts?: any) => { q._count = !!opts?.count; return q; };
      q.eq = (k: string, v: string) => { q._f[k] = v; return q; };
      q.gte = () => q; q.order = () => q; q.or = () => q; q.limit = () => q; q.in = () => q;
      q.update = (v: any) => { q._update = v; return q; };
      q.insert = async () => ({ error: null });
      q.then = (res: any) => {
        if (table === 'analytics_events') return res({ count: state.used, error: null });
        if (q._update) {
          const p = state.packs.find(x => x.slug === q._f.slug);
          const want = q._f['report_data->>used'];
          if (p && (want === undefined ? !p.report_data.used : String(p.report_data.used) === want)) { p.report_data = q._update.report_data; return res({ data: [{ slug: p.slug }], error: null }); }
          return res({ data: [], error: null });
        }
        return res({ data: state.packs, error: null });
      };
      return q;
    },
  };
}

describe('durable chat quota + packs', () => {
  it('daily allowance first, then the pack, then refuse', async () => {
    const st = { used: 1, packs: [{ slug: 'cpaaaaaaaaaaaa', report_data: { kind: 'chat_pack', questions: 30, used: 29 } }] };
    expect(await checkQuota(fakeDb(st), 'k', 'u1', 'free')).toMatchObject({ allowed: true, via: 'daily', dailyLeft: 2, packLeft: 1 });
    st.used = 3;
    expect(await checkQuota(fakeDb(st), 'k', 'u1', 'free')).toMatchObject({ allowed: true, via: 'pack', packLeft: 1 });
    expect(await consumePack(fakeDb(st), 'u1')).toEqual({ ok: true, remaining: 0 });
    expect(await checkQuota(fakeDb(st), 'k', 'u1', 'free')).toMatchObject({ allowed: false, via: 'none' });
  });
  it('signed-out visitors have no pack', async () => {
    expect(await checkQuota(fakeDb({ used: 3, packs: [] }), 'k', null, 'free')).toMatchObject({ allowed: false });
  });
  it('fails open when the count cannot be read', async () => {
    const broken = { from: () => { throw new Error('db down'); } };
    expect(await checkQuota(broken, 'k', 'u1', 'free')).toMatchObject({ allowed: true, durable: false });
  });

  it('starter (10) and value (30) packs share one balance, oldest first', async () => {
    const st = { used: 3, packs: [
      { slug: 'cmaaaaaaaaaaaa', report_data: { kind: 'chat_pack_mini', questions: 10, used: 9 } },
      { slug: 'cpbbbbbbbbbbbb', report_data: { kind: 'chat_pack', questions: 30, used: 0 } },
    ] };
    expect(await checkQuota(fakeDb(st), 'k', 'u1', 'free')).toMatchObject({ allowed: true, via: 'pack', packLeft: 31 });
    const r = await consumePack(fakeDb(st) as any, 'u1');
    expect(r).toEqual({ ok: true, remaining: 30 });
    expect(st.packs[0].report_data.used).toBe(10);
    expect(st.packs[1].report_data.used ?? 0).toBe(0);
  });
});
