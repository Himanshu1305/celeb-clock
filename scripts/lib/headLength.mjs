// Dec 2026 SEO plan step 2 (founder approved 26 Dec): keep titles and meta descriptions
// inside what Google shows. Audit (25 Dec): 367 titles > 65 characters, 1,010 descriptions
// > 165. Applied to every prerendered page's served <title> and <meta name="description">.
export const TITLE_MAX = 65;
export const DESC_MAX = 160;

/** Long title: drop the trailing "| BornClock" brand (Google shows the site name on its own line). */
export function tidyTitle(t) {
  if (!t || t.length <= TITLE_MAX) return t;
  return t.replace(/\s*[|·–-]\s*BornClock\s*$/i, '');
}

/** Long description: end at the last full sentence within DESC_MAX, else at a word with "…". */
export function tidyDescription(d) {
  if (!d || d.length <= DESC_MAX + 5) return d;
  const head = d.slice(0, DESC_MAX);
  const stop = Math.max(head.lastIndexOf('. '), head.lastIndexOf('? '), head.lastIndexOf('! '), head.endsWith('.') ? head.length - 1 : -1);
  if (stop >= 70) return d.slice(0, stop + 1);
  const sp = d.slice(0, DESC_MAX - 1).lastIndexOf(' ');
  return d.slice(0, sp > 100 ? sp : DESC_MAX - 1).replace(/[\s,;:—–-]+$/, '') + '…';
}

const unesc = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const escT = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escA = s => escT(s).replace(/"/g, '&quot;');

/** Rewrite the served <title> and meta description of a full HTML page. */
export function tidyHead(html) {
  html = html.replace(/<title>([^<]*)<\/title>/i, (m, t) => `<title>${escT(tidyTitle(unesc(t)))}</title>`);
  html = html.replace(/(<meta\s+[^>]*name="description"[^>]*content=")([^"]*)(")/i, (m, a, d, b) => `${a}${escA(tidyDescription(unesc(d)))}${b}`);
  html = html.replace(/(<meta\s+[^>]*content=")([^"]*)("\s+name="description"[^>]*)/i, (m, a, d, b) => `${a}${escA(tidyDescription(unesc(d)))}${b}`);
  return html;
}
