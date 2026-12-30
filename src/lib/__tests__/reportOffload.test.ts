/**
 * Dec 2026 — reports: free answers on the device, full reports on Supabase, Worker as fallback.
 */
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { runOnDevice, isFreeReportRequest } from '@/lib/deviceCalc';
import { deviceTarget, isReportRequest, REPORT_STATUS_TEXT } from '@/lib/deviceFirst';
import { buildReport, previewResponse, sampleResponse } from '@/lib/vedic/reportBuild';
import { buildElsewhere } from '../../../api/_reportOffload';
import { handler } from '../../../api/kundli-report';
// @ts-ignore -- plain .mjs build script (typed on some setups, untyped on others)
import { bundleReportCode } from '../../../scripts/build-edge-report.mjs';

const O = 'https://bornclock.com';
const B = { y: 1990, m: 3, d: 14, h: 9, min: 41, lat: 19.07, lon: 72.87, tz: 5.5 };
const M = { a: { ...B, name: 'Rohan' }, b: { ...B, y: 1993, m: 7, d: 2, name: 'Priya' }, groom: 'A' };
const post = (body: unknown) => handler(new Request('http://localhost/api/kundli-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }));

beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T05:00:00Z') }); });
afterAll(() => { vi.useRealTimers(); });

describe('what the device may answer on the report route', () => {
  const sp = (q: string) => new URLSearchParams(q);
  it('the free preview and the public samples — nothing else', () => {
    expect(isFreeReportRequest('/api/kundli-report', sp(''), 'POST', JSON.stringify({ action: 'preview', ...B }))).toBe(true);
    expect(isFreeReportRequest('/api/kundli-report', sp('sample=1&lang=hi'), 'GET')).toBe(true);
    expect(isFreeReportRequest('/api/kundli-report', sp('sample=year'), 'GET')).toBe(true);
    // paid / signed-in paths must reach the server
    expect(isFreeReportRequest('/api/kundli-report', sp(''), 'POST', JSON.stringify({ action: 'create', ...B }))).toBe(false);
    expect(isFreeReportRequest('/api/kundli-report', sp('slug=krabc123'), 'GET')).toBe(false);
    expect(isFreeReportRequest('/api/kundli-report', sp('slug=krabc123&sample=1'), 'GET')).toBe(false);
    expect(isFreeReportRequest('/api/kundli-report', sp(''), 'POST', 'not json')).toBe(false);
    expect(isFreeReportRequest('/api/verify-payment', sp(''), 'POST', JSON.stringify({ action: 'preview' }))).toBe(false);
  });
  it('the fetch layer routes the same way', () => {
    const init = (b: unknown) => ({ method: 'POST', body: JSON.stringify(b) });
    expect(deviceTarget('/api/kundli-report', init({ action: 'preview', ...B }), O)).toBe(`${O}/api/kundli-report`);
    expect(deviceTarget('/api/kundli-report', init({ action: 'create', ...B }), O)).toBeNull();
    expect(deviceTarget('/api/kundli-report?slug=krabc123&lang=en', undefined, O)).toBeNull();
    expect(deviceTarget('/api/kundli-report?sample=match&lang=en', undefined, O)).toContain('sample=match');
    expect(isReportRequest('/api/kundli-report?slug=krabc123', O)).toBe(true);
    expect(isReportRequest('/api/kundali?y=1', O)).toBe(false);
    expect(REPORT_STATUS_TEXT.hi[0]).toMatch(/रिपोर्ट/);
  });
  it('a paid report is never made on the device', async () => {
    expect((await runOnDevice('/api/kundli-report?slug=krabc123')).status).toBe(0);
    expect((await runOnDevice('/api/kundli-report', JSON.stringify({ action: 'create', ...B }))).status).toBe(0);
    expect(await previewResponse({ action: 'create', ...B })).toBeNull();
    expect(await sampleResponse(null, 'en')).toBeNull();
  });
});

describe('device answer = server answer', () => {
  it('Kundli preview, in English and Hindi', async () => {
    for (const lang of ['en', 'hi']) {
      const body = { action: 'preview', lang, ...B };
      const dev = await runOnDevice('/api/kundli-report', JSON.stringify(body));
      const srv = await post(body);
      expect(dev.status).toBe(200); expect(srv.status).toBe(200);
      expect(JSON.parse(dev.body)).toEqual(await srv.json());
    }
  }, 120_000);
  it('Year-Ahead and Matching previews', async () => {
    for (const body of [{ action: 'preview', product: 'year_report', ...B }, { action: 'preview', product: 'match_report', ...M }]) {
      const dev = await runOnDevice('/api/kundli-report', JSON.stringify(body));
      const srv = await post(body);
      expect(dev.status).toBe(200);
      expect(JSON.parse(dev.body)).toEqual(await srv.json());
    }
  }, 120_000);
  it('the preview holds back the paid part', async () => {
    const full = await buildReport({ kind: 'kundli', b: B, now: new Date().toISOString(), lang: 'en' });
    const prev = (await previewResponse({ action: 'preview', ...B }))!.body as { report: unknown };
    expect(JSON.stringify(prev.report).length).toBeLessThan(JSON.stringify(full).length * 0.8);
  }, 120_000);
  it('bad input gets the same 400', async () => {
    const body = { action: 'preview', y: 1990 };
    const dev = await runOnDevice('/api/kundli-report', JSON.stringify(body));
    const srv = await post(body);
    expect(dev.status).toBe(400); expect(srv.status).toBe(400);
    expect(JSON.parse(dev.body).error).toBe((await srv.json()).error);
  });
  it('public sample', async () => {
    const dev = await runOnDevice('/api/kundli-report?sample=1&lang=en');
    const srv = await handler(new Request('http://localhost/api/kundli-report?sample=1&lang=en'));
    expect(JSON.parse(dev.body)).toEqual(await srv.json());
  }, 120_000);
});

describe('handing the full report to Supabase', () => {
  const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k' };
  const job = { kind: 'kundli' as const, b: B, now: '2026-12-30T05:00:00.000Z', lang: 'en' as const };
  const reply = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

  it('sends the build hash and the service key, and returns the report', async () => {
    const f = reply(200, { report: { version: 1 } });
    const r = await buildElsewhere(job, f as unknown as typeof fetch, env);
    expect(r).toEqual({ ok: true, report: { version: 1 } });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://x.supabase.co/functions/v1/report-build');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer k');
    const sent = JSON.parse(init.body as string);
    expect(sent.hash).toMatch(/^[a-f0-9]{64}$/);
    expect(sent.job).toEqual(job);
  });
  it('falls back (ok:false) when Supabase is down, slow, wrong or not set up', async () => {
    expect((await buildElsewhere(job, reply(500, { error: 'x' }) as unknown as typeof fetch, env)).ok).toBe(false);
    expect((await buildElsewhere(job, reply(200, { nope: 1 }) as unknown as typeof fetch, env)).ok).toBe(false);
    expect((await buildElsewhere(job, (async () => { throw new Error('net'); }) as unknown as typeof fetch, env)).ok).toBe(false);
    expect((await buildElsewhere(job, reply(200, { report: {} }) as unknown as typeof fetch, {})).ok).toBe(false);
    expect((await buildElsewhere(job, reply(200, { report: {} }) as unknown as typeof fetch, { ...env, REPORT_OFFLOAD: 'off' })).ok).toBe(false);
  });
  it('passes on a builder message meant for the buyer', async () => {
    const r = await buildElsewhere(job, reply(422, { userError: 'The matching report is for adults (both 18 or older).' }) as unknown as typeof fetch, env);
    expect(r).toMatchObject({ ok: false, userError: 'The matching report is for adults (both 18 or older).' });
  });
});

describe('month-ahead email', () => {
  it('is built by the shared builder, and the API falls back to it when Supabase is not set up', async () => {
    const { monthAheadFor } = await import('../../../api/month-ahead');
    const viaApi = await monthAheadFor(B, 2027, 2, 'en');
    expect(viaApi).toEqual(await buildReport({ kind: 'month', b: B, year: 2027, monthIdx: 2, lang: 'en' }));
    expect(viaApi.monthLabel).toMatch(/2027/);
  }, 60_000);
});

describe('the code Supabase runs', () => {
  it('is the same builders, packed into one self-contained file', async () => {
    const code: string = await bundleReportCode();
    expect(code.length).toBeLessThan(4_000_000);
    const mod = new Function(`${code}\n;return __ReportBuild;`)();
    const job = { kind: 'kundli', b: B, now: '2026-12-30T05:00:00.000Z', lang: 'hi' };
    expect(await mod.buildReport(job)).toEqual(await buildReport(job as never));
    const month = { kind: 'month', b: B, year: 2027, monthIdx: 2, lang: 'en' };
    expect(await mod.buildReport(month)).toEqual(await buildReport(month as never));
    await expect(mod.buildReport({ ...month, monthIdx: 12 })).rejects.toThrow();
    await expect(mod.buildReport({ kind: 'nope' })).rejects.toThrow();
  }, 120_000);
  it('the function checks the caller and the code hash before running anything', () => {
    const src = readFileSync('supabase/functions/report-build/index.ts', 'utf8');
    expect(src).toContain("const SITE = 'https://bornclock.com'");
    expect(src.indexOf('forbidden')).toBeLessThan(src.indexOf('builderFor(hash)'));
    expect(src.indexOf('code-hash-mismatch')).toBeLessThan(src.indexOf('new Function('));
    expect(src).toMatch(/\^\[a-f0-9\]\{64\}\$/);
  });
  it('the recorded hash names a file of exactly that content, when the file exists', () => {
    const j = JSON.parse(readFileSync('src/data/edgeReport.json', 'utf8'));
    expect(j.hash).toMatch(/^[a-f0-9]{64}$/);
    let code: string | null = null;
    try { code = readFileSync(`public/edge/${j.file}`, 'utf8'); } catch { /* not built in this checkout */ }
    if (code !== null) expect(createHash('sha256').update(code, 'utf8').digest('hex')).toBe(j.hash);
  });
});
