/**
 * Backend-dependent tests (live Supabase data/auth, Razorpay, email delivery, the deployed API's
 * secrets) only run when the backend is reachable: E2E_BACKEND=1, or the suite is pointed at a
 * deployed host (staging/production) rather than the local server (scripts/e2e-local-serve.mts).
 *
 *   import { requireBackend } from '../helpers/backend';
 *   test.beforeEach(requireBackend);           // whole file
 *   test('…', async ({ page }) => { requireBackend(); … });   // one test
 */
import { test } from '@playwright/test';

const BASE = process.env.E2E_BASE_URL || 'https://staging.bornclock.com';
export const HAS_BACKEND = !!process.env.E2E_BACKEND || !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(BASE);

export function requireBackend(): void {
  test.skip(!HAS_BACKEND, 'needs the live backend (Supabase/API secrets) — set E2E_BACKEND=1 or run against staging');
}
