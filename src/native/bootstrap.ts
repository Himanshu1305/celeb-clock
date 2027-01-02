/** Browser features the website uses that an Android WebView lacks. Loaded only in the app. */
import { App } from '@capacitor/app';
import { Capacitor, CapacitorHttp, registerPlugin } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { pdfBar } from './pdfBar';
import { SITE, withNativeApi, type NativeRequest } from './appFetch';

const SavePdf = registerPlugin<{
  save(o: { html: string; name: string }): Promise<{ uri: string; downloads: boolean; bytes: number }>;
  open(o: { uri: string }): Promise<void>;
  share(o: { uri: string }): Promise<void>;
}>('SavePdf');

// ── files: save to the app's cache, then Android's share sheet (Save to Files, WhatsApp, …) ──
const base64 = (b: Blob) => new Promise<string>((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1] ?? '');
  r.onerror = () => no(r.error);
  r.readAsDataURL(b);
});
const safeName = (n: string) => n.replace(/[^\p{L}\p{M}\p{N}._ -]+/gu, '-').slice(-100) || 'BornClock';
async function saveToCache(blob: Blob, name: string): Promise<string> {
  const { uri } = await Filesystem.writeFile({ path: safeName(name), data: await base64(blob), directory: Directory.Cache });
  return uri;
}
const cancelled = (e: unknown) => /cancel/i.test(String((e as Error)?.message ?? e));

async function share(d: ShareData = {}): Promise<void> {
  try {
    const files = d.files?.length ? await Promise.all([...d.files].map(f => saveToCache(f, f.name))) : undefined;
    const url = d.url ? new URL(d.url, SITE).href : undefined;
    await Share.share({ title: d.title, text: d.text, url, files });
  } catch (e) {
    if (cancelled(e)) throw new DOMException('Share cancelled', 'AbortError');
    throw e;
  }
}

/** `<a download href="blob:…">` does nothing in a WebView; pages also revoke the blob URL at once. */
function installDownloads(): void {
  const blobs = new Map<string, Blob>();
  const create = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (o: Blob | MediaSource) => {
    const u = create(o);
    if (o instanceof Blob) { blobs.set(u, o); if (blobs.size > 12) blobs.delete(blobs.keys().next().value as string); }
    return u;
  };
  const take = (a: HTMLAnchorElement): boolean => {
    if (!a.hasAttribute('download') || !/^(blob|data):/.test(a.href)) return false;
    const href = a.href, name = a.download || 'BornClock';
    void (async () => {
      const blob = blobs.get(href) ?? await (await fetch(href)).blob();
      await Share.share({ files: [await saveToCache(blob, name)] });
    })().catch(e => { if (!cancelled(e)) console.error('[app] save failed', e); });
    return true;
  };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) { if (!take(this)) click.call(this); };
  document.addEventListener('click', e => {
    const a = (e.target as Element | null)?.closest?.('a');
    if (!a) return;
    if (take(a)) { e.preventDefault(); return; }
    // Our own pages opened "in a new tab" stay in the app instead of jumping to Chrome.
    if (a.target === '_blank' && a.origin === SITE) a.removeAttribute('target');
  }, true);
}

// ── print / "Download PDF" ──
function snapshot(doc: Document): string {
  const css = [...doc.styleSheets].map(s => {
    try { const t = [...s.cssRules].map(r => r.cssText).join('\n'); return s.media.mediaText ? `@media ${s.media.mediaText}{${t}}` : t; } catch { return ''; }
  }).join('\n').replace(/<\/style/gi, '<\\/style');
  const root = doc.documentElement.cloneNode(true) as HTMLElement;
  const live = doc.querySelectorAll('canvas');
  root.querySelectorAll('canvas').forEach((c, i) => {
    const img = doc.createElement('img');
    try { img.src = live[i].toDataURL(); } catch { return; }
    img.style.cssText = c.style.cssText; img.className = c.className;
    c.replaceWith(img);
  });
  root.querySelectorAll('script,style,link,iframe,noscript,#app-pdf-bar').forEach(n => n.remove());
  const style = doc.createElement('style');
  style.textContent = css;
  (root.querySelector('head') ?? root).append(style);
  return '<!doctype html>' + root.outerHTML;
}
// Jan 2027: the print screen picked the home printer and then hung on "Preparing preview", so
// every print / "Download PDF" button now saves a PDF straight into Downloads.
let making = false;
const printDoc = (doc: Document) => {
  if (making) return;
  making = true;
  pdfBar('busy');
  const title = (doc.title || document.title || 'BornClock').split('|')[0].trim();
  void SavePdf.save({ html: snapshot(doc), name: safeName(title).slice(0, 80).trim() })
    .then(r => {
      const share = () => void SavePdf.share(r).catch(e => console.error('[app] share failed', e));
      pdfBar(r.downloads ? 'saved' : 'ready', { open: () => void SavePdf.open(r).catch(share), share });
    })
    .catch(e => { console.error('[app] PDF failed', e); pdfBar('failed'); })
    .finally(() => { making = false; });
};
function installPrint(): void {
  window.print = () => printDoc(document);
  const d = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentWindow');
  if (!d?.get) return;
  const get = d.get;
  Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', {
    ...d,
    get(this: HTMLIFrameElement) {
      const w = get.call(this) as Window | null;
      try { if (w?.document) w.print = () => printDoc(w.document); } catch { /* another site's frame */ }
      return w;
    },
  });
}

function installWindowOpen(): void {
  const open = window.open.bind(window);
  window.open = (url?: string | URL, target?: string, features?: string) => {
    if (url) {
      const u = new URL(String(url), location.href);
      if (u.origin === SITE) { location.assign(u.href); return window; }
    }
    return open(url, target, features);
  };
}

export function installApp(): void {
  document.documentElement.dataset.app = 'android';
  // (In a desktop browser CapacitorHttp itself calls window.fetch, which would loop.)
  if (Capacitor.isNativePlatform()) window.fetch = withNativeApi(window.fetch.bind(window), CapacitorHttp.request as unknown as NativeRequest);
  Object.defineProperty(navigator, 'share', { configurable: true, value: share });
  Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
  // App visits are not website visits: keep them out of the site's anonymous visit counter.
  Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: () => true });
  installDownloads();
  installPrint();
  installWindowOpen();
  // React Router numbers its entries (state.idx). Android's own canGoBack ignores pages reached
  // without a tap, which would close the app too early. On the first page, Back leaves the app.
  void App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack || Number(history.state?.idx) > 0) history.back(); else void App.minimizeApp();
  });
}
