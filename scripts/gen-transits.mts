/**
 * Dec 2026 — build-time Jupiter/Saturn/Rahu transit series for "Dasha + transits" on /kundali.
 * Was computed inside /api/kundali on every request (~9 ms of Worker CPU, on cache hits too),
 * which pushed fresh charts over Cloudflare's CPU limit (HTTP 503, error 1102). It is the same
 * for every visitor, so it is generated once per build: src/data/transitSeries.json.
 */
import { writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { transitSeries } from '../src/lib/vedic/engine/transitSeries';

const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'transitSeries.json');
const now = process.env.TRANSITS_NOW ? new Date(process.env.TRANSITS_NOW) : new Date();
const points = transitSeries(now, 18);
writeFileSync(out, JSON.stringify({ generatedAt: now.toISOString().slice(0, 10), points }) + '\n', 'utf-8');
console.log(`gen-transits: ${points.length} points ${points[0].date} → ${points[points.length - 1].date}`);
