/**
 * Dec 2026 — saves the engine's 2027 festival data to src/data/festivals2027.json so the
 * festival pages do not compute a whole year's calendar in the visitor's browser (~5 s).
 * Run after any change to the festival engine:  npx tsx scripts/gen-festivals-2027.mts
 * (festivals2027Json.test.ts fails when the file is out of date.)
 */
import { writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { computeFestivals2027 } from '../src/lib/year2027/festivalData';
import { festivalDetails } from '../src/lib/vedic/festivals';

const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'festivals2027.json');
const narakISO = festivalDetails(2027).find(f => f.name === 'Narak Chaturdashi')?.dateISO;
if (!narakISO) throw new Error('Narak Chaturdashi 2027 not found');
const data = { en: computeFestivals2027('en'), hi: computeFestivals2027('hi'), narakISO };
writeFileSync(out, JSON.stringify(data) + '\n', 'utf-8');
console.log(`gen-festivals-2027: ${data.en.length} festivals, narak ${narakISO}`);
