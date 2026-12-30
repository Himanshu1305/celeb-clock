#!/usr/bin/env node
// scripts/build-edge-report.mjs — Dec 2026.
//
// Packs the report builders (src/lib/vedic/reportBuild.ts) into ONE plain-JavaScript file that
// the Supabase Edge Function "report-build" downloads and runs:
//
//   public/edge/report-build.<sha256>.js     (served as https://bornclock.com/edge/…)
//   src/data/edgeReport.json                 ({ hash, file, bytes } — read by the Worker)
//
// The file name is the SHA-256 of its contents, so the function can prove it received exactly
// the code this build produced. Runs first in `npm run build` / `build:app`.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'public', 'edge');

export async function bundleReportCode() {
  const res = await build({
    entryPoints: [join(ROOT, 'src/lib/vedic/reportBuild.ts')],
    bundle: true, write: false, format: 'iife', globalName: '__ReportBuild',
    platform: 'neutral', target: 'es2022', minify: true, legalComments: 'none',
    mainFields: ['module', 'main'], conditions: ['import', 'default'],
    alias: { '@': join(ROOT, 'src') },
    logLevel: 'silent',
  });
  // esbuild emits `var __ReportBuild=(()=>{…})();` — keep it exactly; the function appends `return __ReportBuild`.
  return res.outputFiles[0].text;
}

async function main() {
  const code = await bundleReportCode();
  const hash = createHash('sha256').update(code, 'utf8').digest('hex');
  mkdirSync(OUT_DIR, { recursive: true });
  for (const f of readdirSync(OUT_DIR)) if (/^report-build\.[a-f0-9]{64}\.js$/.test(f)) rmSync(join(OUT_DIR, f));
  const file = `report-build.${hash}.js`;
  writeFileSync(join(OUT_DIR, file), code);
  writeFileSync(join(ROOT, 'src/data/edgeReport.json'), JSON.stringify({ hash, file, bytes: Buffer.byteLength(code) }, null, 2) + '\n');
  console.log(`[edge-report] ${file} (${(Buffer.byteLength(code) / 1024).toFixed(0)} KB)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(e => { console.error('[edge-report] failed:', e); process.exit(1); });
}
