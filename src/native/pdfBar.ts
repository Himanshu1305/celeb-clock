/** The strip at the bottom of the app while a PDF is made, and after it is saved. */
import { palette } from '@/theme/palette';

const TEXT = {
  en: { busy: 'Making your PDF…', saved: 'PDF saved in your Downloads folder', ready: 'Your PDF is ready', failed: 'The PDF could not be made. Please try again.', open: 'Open', share: 'Share', close: 'Close' },
  hi: { busy: 'आपकी PDF बन रही है…', saved: 'PDF आपके Downloads फ़ोल्डर में सेव हो गई', ready: 'आपकी PDF तैयार है', failed: 'PDF नहीं बन सकी। कृपया फिर से कोशिश करें।', open: 'खोलें', share: 'शेयर करें', close: 'बंद करें' },
};
const words = () => {
  let hi = /^\/hi(\/|$)/.test(location.pathname);
  try { hi = hi || localStorage.getItem('bc_lang') === 'hi'; } catch { /* the address decides */ }
  return TEXT[hi ? 'hi' : 'en'];
};

export function pdfBar(state: 'busy' | 'saved' | 'ready' | 'failed', actions?: { open(): void; share(): void }): void {
  const w = words();
  document.getElementById('app-pdf-bar')?.remove();
  const bar = document.createElement('div');
  bar.id = 'app-pdf-bar';
  bar.dataset.state = state;
  bar.setAttribute('role', 'status');
  bar.style.cssText = `position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483000;background:${palette.navy};color:#fff;border-radius:12px;padding:12px 14px;box-shadow:0 6px 24px rgba(0,0,0,.35);font:600 14px/1.4 system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:10px;align-items:center`;
  const text = document.createElement('span');
  text.textContent = w[state];
  text.style.cssText = 'flex:1 1 180px';
  bar.append(text);
  const button = (label: string, run: () => void, main = false) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.onclick = run;
    b.style.cssText = `min-height:40px;padding:6px 14px;border-radius:8px;font:inherit;border:1px solid #fff;${main ? `background:#fff;color:${palette.navy}` : 'background:transparent;color:#fff'}`;
    bar.append(b);
  };
  if (actions) { button(w.open, actions.open, true); button(w.share, actions.share); }
  if (state !== 'busy') button(w.close, () => bar.remove());
  document.body.append(bar);
}
