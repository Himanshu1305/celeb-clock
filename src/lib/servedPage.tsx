/**
 * No blank flash on first load.
 *
 * A prerendered page arrives with its full HTML, but the app boots with createRoot (not
 * hydration), so React replaced that HTML with the route Suspense fallback — an empty
 * min-h-screen box — until the page's lazy chunk loaded: the page vanished for ~0.1–1s and
 * came back. Now the first fallback shows the exact markup the page was served with, so
 * nothing disappears; React swaps in the live page when its code is ready.
 *
 * Only on the URL the HTML was prerendered for (the <meta name="bc-head"> stamp written by
 * scripts/prerender.mjs) — including a second suspension on that same URL (a page that lazy-loads
 * again while starting up). Other URLs (client-side navigation) use the plain fallback.
 */
const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);
let served: { path: string; html: string } | null = null;

/** Call before createRoot().render — copies the served page markup before React clears it. */
export function captureServedPage(): void {
  if (typeof document === 'undefined') return;
  const stamp = document.querySelector('meta[name="bc-head"]')?.getAttribute('content');
  if (!stamp || norm(stamp) !== norm(window.location.pathname)) return;
  const page = document.querySelector('#root [data-bc-page]');
  const html = page?.innerHTML.trim();
  if (html) served = { path: norm(stamp), html };
}

/** Route Suspense fallback: the served markup on the first load, else an empty placeholder. */
export function PageFallback() {
  const html = served && norm(window.location.pathname) === served.path ? served.html : null;
  // `inert`: the copy is for looking at only. Typing into a field during the ~0.1s before the
  // live page mounts would be lost when React swaps it in, so the copy can't be focused or clicked.
  if (html) return <div style={{ display: 'contents' }} {...{ inert: '' }} data-bc-served="" dangerouslySetInnerHTML={{ __html: html }} />;
  return <div className="min-h-screen" aria-hidden="true" />;
}
