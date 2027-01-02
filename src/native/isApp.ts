/**
 * True only in the bundle that goes inside the Android app (scripts/build-android.mjs sets
 * VITE_ANDROID_APP=1). On the website this is a build-time `false`, so app code is dropped.
 */
export const IS_APP: boolean = import.meta.env.VITE_ANDROID_APP === '1';

/** Razorpay may not sell digital items inside a Google Play app. Google Play Billing comes later. */
export const APP_PURCHASE_MESSAGE = {
  en: 'Buying inside the app is coming soon.',
  hi: 'ऐप में खरीदारी की सुविधा जल्द आ रही है।',
} as const;
export function appPurchaseMessage(): string {
  let hi = typeof location !== 'undefined' && /^\/hi(\/|$)/.test(location.pathname);
  try { hi = hi || localStorage.getItem('bc_lang') === 'hi'; } catch { /* the address decides */ }
  return APP_PURCHASE_MESSAGE[hi ? 'hi' : 'en'];
}
