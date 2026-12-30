/**
 * The device must give the same numbers as the server: both are checked against the server's
 * own handlers here, for an Indian birth, a foreign (DST) birth and a non-default setting.
 */
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { runOnDevice } from '@/lib/deviceCalc';
import { GET as kundali } from '../../../api/kundali';
import { GET as sadeSati } from '../../../api/sade-sati';
import { GET as kundaliMatch } from '../../../api/kundali-match';

const A = 'y=1992&m=4&d=18&h=7&min=25&lat=26.8467&lon=80.9462&tz=5.5';
const NY = 'y=1985&m=7&d=4&h=14&min=30&lat=40.7128&lon=-74.006&tz=-4&tzid=America%2FNew_York';
const call = async (h: (r: Request) => Promise<Response>, path: string) => { const r = await h(new Request(`http://localhost${path}`)); return { status: r.status, body: await r.json() }; };
const strip = (o: Record<string, unknown>) => { const { _cache, ...rest } = o; void _cache; return rest; };

describe('device result = server result', () => {
  // Both sides read "now" (current Dasha, Sade Sati phase): hold the clock still so they agree.
  beforeAll(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T05:00:00Z') }); });
  afterAll(() => { vi.useRealTimers(); });

  for (const [name, q] of [['India', A], ['New York (DST)', NY], ['true node', `${A}&node=true`], ['KP ayanamsa', `${A}&ayanamsa=kp`]] as const) {
    it(`Kundli — ${name}`, async () => {
      const path = `/api/kundali?${q}`;
      const dev = await runOnDevice(path); const srv = await call(kundali, path);
      expect(dev.status).toBe(200); expect(srv.status).toBe(200);
      const d = JSON.parse(dev.body);
      for (const k of ['lagna', 'planets', 'nakshatra', 'rashi', 'dasha', 'birthTimezone', 'divisionalCharts', 'shodashvarga', 'ashtakavarga', 'yoginiDasha', 'doshas', 'dashaTimeline', 'birthSamvat', 'ayanamsa', 'ayanamsaValueDeg', 'nodeMethod']) {
        expect(d[k], k).toEqual(srv.body[k]);
      }
    }, 60_000);
  }
  it('Sade Sati', async () => {
    const path = `/api/sade-sati?${A}`;
    const dev = await runOnDevice(path); const srv = await call(sadeSati, path);
    expect(dev.status).toBe(200);
    expect(strip(JSON.parse(dev.body))).toEqual(strip(srv.body));
  }, 60_000);
  it('Kundli Match', async () => {
    const src = (await import('fs')).readFileSync('src/pages/KundaliMatchPage.tsx', 'utf8');
    expect(src).toContain('/api/kundali-match?');
    const path = '/api/kundali-match?yA=1992&mA=4&dA=18&hA=7&minA=25&latA=26.8467&lonA=80.9462&tzA=5.5&yB=1994&mB=9&dB=3&hB=21&minB=10&latB=18.5204&lonB=73.8567&tzB=5.5';
    const dev = await runOnDevice(path); const srv = await call(kundaliMatch, path);
    expect(dev.status).toBe(200); expect(srv.status).toBe(200);
    expect(strip(JSON.parse(dev.body))).toEqual(strip(srv.body));
  }, 60_000);
  // Second batch (Dec 2026): the remaining pure calculations.
  for (const [route, q] of [
    ['muhurat', 'purpose=marriage&from=2027-03-04&days=60&lat=19.07&lon=72.87&tz=5.5'],
    ['varshphal', `${A}&year=2027&lang=hi`], ['career-report', A], ['life-report', A], ['gemstones', NY], ['chart-events', `${A}&ms=married`],
  ] as const) {
    it(`${route}`, async () => {
      const path = `/api/${route}?${q}`;
      const mod = await import(`../../../api/${route}.ts`);
      const dev = await runOnDevice(path); const srv = await call(mod.GET, path);
      expect(srv.status).toBe(200); expect(dev.status).toBe(200);
      expect(JSON.parse(dev.body)).toEqual(srv.body);
    }, 60_000);
  }
  it('bad input gets the handler\'s own 400, and unknown routes are left to the server', async () => {
    expect((await runOnDevice('/api/sade-sati')).status).toBe(400);
    expect((await runOnDevice('/api/kundali')).status).toBe(0);
    expect((await runOnDevice('/api/panchang?d=1')).status).toBe(0);
  });
});
