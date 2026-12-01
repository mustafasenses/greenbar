import { FONT_STACK, fontMetrics, baselineOffset } from './font.js';
import { circles, footprints } from './geometry.js';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCharCode(a + i)).join('');
const PRINTABLE = range(32, 126);
const ALNUM = range(48, 57) + range(65, 90) + range(97, 122);

/**
 * Glyph pools. Order does not matter — every glyph is measured, not ranked by
 * hand — so a set is just which characters are allowed to appear.
 */
export const CHARSETS = {
  full: PRINTABLE,
  symbols: [...PRINTABLE].filter((c) => !ALNUM.includes(c)).join(''),
  letters: ' ' + ALNUM,
};

export const CHARSET_KEYS = Object.keys(CHARSETS);

const GLYPH_W = 48; // raster width of one measured cell, px
const cache = new Map();

/** Forget measurements, e.g. if they were taken before the font loaded. */
export function resetGlyphs() {
  cache.clear();
}

/**
 * Shape vector per glyph: ink coverage inside each of the six sampling
 * circles, each dimension normalised by its maximum over the set so the
 * densest glyph spans the full 0..1 range the image is sampled in.
 * @param {string} chars
 * @param {number} aspect cell width / height
 * @returns {{chars: string[], vecs: Float32Array}} vecs is n x 6
 */
export function glyphSet(chars, aspect) {
  const key = chars + '|' + aspect.toFixed(4);
  const hit = cache.get(key);
  if (hit) return hit;

  const list = [...new Set(chars)];
  if (!list.includes(' ')) list.push(' ');

  const { advance } = fontMetrics();
  const cw = GLYPH_W;
  const ch = Math.round(cw / aspect);
  const fs = cw / advance;
  const lineHeight = advance / aspect; // cell height in em
  const base = baselineOffset(lineHeight) * fs;

  const cv = document.createElement('canvas');
  cv.width = cw;
  cv.height = ch;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.font = `${fs}px ${FONT_STACK}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff';

  const { inner, r } = circles(aspect);
  const feet = footprints(inner, r, cw, ch);

  const n = list.length;
  const vecs = new Float32Array(n * 6);
  for (let g = 0; g < n; g++) {
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillText(list[g], 0, base);
    const a = ctx.getImageData(0, 0, cw, ch).data;
    for (let k = 0; k < 6; k++) {
      const f = feet[k];
      let sum = 0;
      let cnt = 0;
      for (let i = 0; i < f.length; i += 2) {
        const x = f[i];
        const y = f[i + 1];
        if (x < 0 || y < 0 || x >= cw || y >= ch) { cnt++; continue; }
        sum += a[(y * cw + x) * 4 + 3];
        cnt++;
      }
      vecs[g * 6 + k] = sum / (255 * cnt);
    }
  }

  for (let k = 0; k < 6; k++) {
    let max = 0;
    for (let g = 0; g < n; g++) max = Math.max(max, vecs[g * 6 + k]);
    if (max > 0) for (let g = 0; g < n; g++) vecs[g * 6 + k] /= max;
  }

  const out = { chars: list, vecs };
  cache.set(key, out);
  return out;
}

/**
 * Nearest glyph by squared Euclidean distance in shape space. Answers are
 * memoised on a 5-bit-per-dimension key; neighbouring cells in a portrait
 * repeat vectors constantly, so most lookups never reach the scan.
 */
export function matcher(set) {
  const { chars, vecs } = set;
  const n = chars.length;
  const memo = new Map();
  return (v) => {
    let key = 0;
    for (let k = 0; k < 6; k++) {
      const q = Math.min(31, Math.max(0, (v[k] * 32) | 0));
      key = key * 32 + q;
    }
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    let best = 0;
    let bestD = Infinity;
    for (let g = 0; g < n; g++) {
      let d = 0;
      for (let k = 0; k < 6; k++) {
        const e = vecs[g * 6 + k] - v[k];
        d += e * e;
      }
      if (d < bestD) { bestD = d; best = g; }
    }
    const ch = chars[best];
    memo.set(key, ch);
    return ch;
  };
}
