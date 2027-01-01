#!/usr/bin/env node
// Builds the web bundle that goes inside the Android app and copies it into android/.
//   npm run build:app-android            (then: cd android && ./gradlew assembleDebug)
// Same pages as the website, minus prerendering, sitemaps and social preview images.
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
const run = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, ...env } });
  if (r.status !== 0) process.exit(r.status || 1);
};
run('npx', ['vite', 'build', '--outDir', 'dist-app', '--emptyOutDir'], { VITE_ANDROID_APP: '1' });
// Website-only files the app never reads.
for (const f of ['sw.js', 'manifest.json', 'offline.html', 'robots.txt', 'llms.txt', 'og']) rmSync(join('dist-app', f), { recursive: true, force: true });
run('npx', ['cap', 'sync', 'android']);
