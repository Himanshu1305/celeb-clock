/**
 * Kundali chart geometry (pure, no React) — shared by the on-page chart
 * (src/components/KundaliChart.tsx), the printable Kundali PDF and the share image,
 * so all three draw the SAME chart. Moved verbatim from KundaliChart.tsx (Batch 9b).
 */
export const PLANET_ABBR: Record<string, string> = {
  Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju',
  Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke',
};

// South Indian: grid cell (col,row) for each sign 1..12 (Pisces top-left, clockwise).
export const SIGN_CELL: Record<number, { col: number; row: number }> = {
  12: { col: 0, row: 0 }, 1: { col: 1, row: 0 }, 2: { col: 2, row: 0 }, 3: { col: 3, row: 0 },
  4: { col: 3, row: 1 }, 5: { col: 3, row: 2 }, 6: { col: 3, row: 3 }, 7: { col: 2, row: 3 },
  8: { col: 1, row: 3 }, 9: { col: 0, row: 3 }, 10: { col: 0, row: 2 }, 11: { col: 0, row: 1 },
};

export interface ChartPlanet { name: string; house: number; sign?: string; signIndex?: number }

/** Hindi chart labels — the same short forms the Hindi "कैसे पढ़ें" legend explains. */
export const PLANET_ABBR_HI: Record<string, string> = {
  Sun: 'सू', Moon: 'चं', Mars: 'मं', Mercury: 'बु', Jupiter: 'गु',
  Venus: 'शु', Saturn: 'श', Rahu: 'रा', Ketu: 'के',
};

export const abbr = (name: string, lang: 'en' | 'hi' = 'en') =>
  (lang === 'hi' ? PLANET_ABBR_HI[name] : PLANET_ABBR[name]) || PLANET_ABBR[name] || name.slice(0, 2);

// ── K12: label layout that always stays inside its own house ─────────────────
// Previously every planet in a house was drawn on ONE centred line, so 4+ planets
// spilled into the neighbouring house (P7: "Mo Me" appeared in house 8, not 9).
// Labels are now wrapped into rows and each row's estimated box is checked
// against the house polygon; the font shrinks / rows re-flow until it fits.
export type Pt = [number, number];
export interface LabelRow { text: string; x: number; y: number; fontSize: number; kind: 'sign' | 'planets' }

// North Indian house polygons in the 300×300 viewBox (outer square 2..298).
export const NORTH_HOUSE_POLY: Record<number, Pt[]> = {
  1: [[150, 2], [224, 76], [150, 150], [76, 76]],
  2: [[2, 2], [150, 2], [76, 76]],
  3: [[2, 2], [76, 76], [2, 150]],
  4: [[76, 76], [150, 150], [76, 224], [2, 150]],
  5: [[2, 150], [76, 224], [2, 298]],
  6: [[76, 224], [150, 298], [2, 298]],
  7: [[150, 150], [224, 224], [150, 298], [76, 224]],
  8: [[224, 224], [298, 298], [150, 298]],
  9: [[298, 150], [298, 298], [224, 224]],
  10: [[224, 76], [298, 150], [224, 224], [150, 150]],
  11: [[298, 2], [298, 150], [224, 76]],
  12: [[150, 2], [298, 2], [224, 76]],
};

/** Approximate rendered width of bold sans text (conservative: ~0.75em per glyph; bold Arial "Mo" is 1.44em). */
export const textWidth = (text: string, fontSize: number) => {
  let w = 0;
  for (const ch of text) w += ch === ' ' ? 0.3 : 0.75;
  return w * fontSize;
};

const cross = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** Point inside (or on the edge of) a convex polygon, shrunk by `pad` px. */
export function insideConvex(poly: Pt[], p: Pt, pad = 0): boolean {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const c = cross(a, b, p) / len; // signed distance from edge
    if (Math.abs(c) < pad) return false;
    const sg = Math.sign(c);
    if (sg === 0) continue;
    if (sign === 0) sign = sg; else if (sg !== sign) return false;
  }
  return true;
}
/** Bounding box of a text row drawn with textAnchor="middle" and baseline y. */
export const rowBox = (r: LabelRow): [Pt, Pt, Pt, Pt] => {
  const w = textWidth(r.text, r.fontSize), top = r.y - r.fontSize * 0.8, bot = r.y + r.fontSize * 0.22;
  return [[r.x - w / 2, top], [r.x + w / 2, top], [r.x + w / 2, bot], [r.x - w / 2, bot]];
};
const rowFits = (poly: Pt[], r: LabelRow, pad: number) => rowBox(r).every(pt => insideConvex(poly, pt, pad));

const centroid = (poly: Pt[]): Pt => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];

/**
 * Lay out an optional small sign number plus the planet labels as centred rows
 * inside `poly`. Tries the largest font first, then fewer items per row, then a
 * few offsets around the centroid, and returns the first layout whose every row
 * box lies inside the polygon (with a small padding).
 */
export function layoutInPolygon(poly: Pt[], labels: string[], signLabel?: string, center?: Pt): LabelRow[] {
  const [cx, cy] = center ?? centroid(poly);
  const pad = 1.5;
  const build = (fs: number, perRow: number, dx: number, dy: number): LabelRow[] => {
    const rows: Array<{ text: string; fs: number; kind: LabelRow['kind'] }> = [];
    if (signLabel) rows.push({ text: signLabel, fs: Math.min(9, fs), kind: 'sign' });
    for (let i = 0; i < labels.length; i += perRow) rows.push({ text: labels.slice(i, i + perRow).join(' '), fs, kind: 'planets' });
    const gap = 1.5;
    const heights = rows.map(r => r.fs + gap);
    const total = heights.reduce((s, h) => s + h, 0) - gap;
    let y = cy + dy - total / 2;
    return rows.map((r, i) => {
      y += r.fs * 0.8;
      const row: LabelRow = { text: r.text, x: cx + dx, y: Math.round(y * 10) / 10, fontSize: r.fs, kind: r.kind };
      y += heights[i] - r.fs * 0.8;
      return row;
    });
  };
  const offsets: Pt[] = [[0, 0]];
  for (const d of [4, 8, 12, 16, 20]) offsets.push([0, d], [0, -d], [d, 0], [-d, 0], [d, d], [-d, d], [d, -d], [-d, -d]);
  for (const fs of [11, 10, 9, 8, 7]) {
    for (let perRow = Math.min(3, Math.max(1, labels.length)); perRow >= 1; perRow--) {
      for (const [dx, dy] of offsets) {
        const rows = build(fs, perRow, dx, dy);
        if (rows.every(r => rowFits(poly, r, pad))) return rows;
      }
    }
  }
  return build(7, 1, 0, 0); // degenerate fallback (never reached for ≤9 planets)
}


/**
 * B21 — East Indian (Bengali / Odia) chart: a 3×3 grid on the 300×300 frame with the centre
 * left empty. Signs are FIXED: Aries top-centre, then anticlockwise; each corner square is split
 * by a diagonal running from the outer corner to the inner corner into two signs.
 * Keys are 1-based sign numbers (1 = Aries … 12 = Pisces).
 */
export const EAST_SIGN_POLY: Record<number, Pt[]> = {
  1: [[100, 2], [200, 2], [200, 100], [100, 100]],
  2: [[2, 2], [100, 2], [100, 100]],
  3: [[2, 2], [100, 100], [2, 100]],
  4: [[2, 100], [100, 100], [100, 200], [2, 200]],
  5: [[2, 200], [100, 200], [2, 298]],
  6: [[100, 200], [100, 298], [2, 298]],
  7: [[100, 200], [200, 200], [200, 298], [100, 298]],
  8: [[200, 200], [298, 298], [200, 298]],
  9: [[200, 200], [298, 200], [298, 298]],
  10: [[200, 100], [298, 100], [298, 200], [200, 200]],
  11: [[200, 100], [298, 2], [298, 100]],
  12: [[200, 2], [298, 2], [200, 100]],
};
/** Where the small sign number sits in each East Indian cell. */
export const EAST_SIGN_LABEL: Record<number, Pt> = {
  1: [106, 12], 2: [88, 12], 3: [6, 92], 4: [6, 110], 5: [6, 212], 6: [88, 292], 7: [106, 292], 8: [204, 292], 9: [286, 212], 10: [286, 110], 11: [286, 92], 12: [204, 12],
};
