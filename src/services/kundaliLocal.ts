/**
 * Dec 2026 — last-resort Kundli calculation in the visitor's own browser.
 *
 * /api/kundali can be cut off by Cloudflare's CPU limit (HTTP 503). After the automatic
 * retries (src/lib/apiRetry.ts) have also failed, the same engine code is loaded here and the
 * chart is computed on the device, so a visitor always gets their Kundli. Same code path as the
 * API's own "computed fresh" branch (api/kundali.ts), so the numbers are identical.
 * Loaded on demand only — it is not part of the normal page bundle.
 */
import type { KundaliData, AyanamsaId, NodeMethod } from './kundaliService';

export async function computeKundaliLocally(params: URLSearchParams, ayanamsa: AyanamsaId, node: NodeMethod): Promise<KundaliData> {
  const [{ calculateBirthChart }, { toKundaliLegacy }, engine, { resolveRequestBirthTz, birthRangeError }] = await Promise.all([
    import('@/lib/vedic/calculateBirthChart'),
    import('@/lib/vedic/legacyAdapters'),
    import('@/lib/vedic/engine/vedicEngine'),
    import('../../api/_birthParams'),
  ]);
  const n = (k: string, def?: number) => { const v = params.get(k); return v === null || v === '' ? def : Number(v); };
  const y = n('y')!, m = n('m')!, d = n('d')!, h = n('h', 12)!, min = n('min', 0)!, lat = n('lat', 28.6139)!, lon = n('lon', 77.209)!;
  const rangeErr = birthRangeError({ m, d, h, min, lat, lon, tz: n('tz', 5.5)! });
  if (rangeErr) throw new Error(rangeErr);
  const btz = resolveRequestBirthTz(k => params.get(k), { y, m, d, h, min, lat, lon });
  if ('error' in btz) throw new Error(btz.error);
  const tz = btz.tz;
  const birthUTC = new Date(Date.UTC(y, m - 1, d, h, min) - tz * 3_600_000);
  const result = await engine.withNodeMethod(node, () => engine.withAyanamsa(ayanamsa, () => calculateBirthChart(
    { year: y, month: m, day: d, hour: h, minute: min, latitude: lat, longitude: lon, timezoneOffset: tz },
  )));
  const chart = toKundaliLegacy(result) as unknown as KundaliData;
  const value = Number(engine.withAyanamsa(ayanamsa, () => engine.getNatalAyanamsa(birthUTC)).toFixed(6));
  return {
    ...chart, birthTimezone: btz.birthTimezone,
    // Same shape as api/kundali.ts: any non-default setting carries the ayanamsa block and the
    // node method; a default chart carries the plain Lahiri value.
    ...(ayanamsa !== 'lahiri' || node === 'true'
      ? { ayanamsa: { id: ayanamsa, name: engine.AYANAMSA_CHOICES[ayanamsa].name, valueDeg: value }, nodeMethod: node }
      : { ayanamsaValueDeg: value }),
  } as KundaliData;
}
