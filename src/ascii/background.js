// Subject mask. 1 = subject, 0 = backdrop, soft in between.
//
// Only two cases are handled without a model: transparent pixels, and a
// backdrop flat enough that a flood from the frame edge can peel it off
// (logos, octocat, studio portraits on a plain wall). Anything busier is left
// alone rather than guessed at — eating into a face is worse than a backdrop.

import { toSrgb, blur } from './source.js';

const GRID = 96;

/** Downsample the raster to a GRID x GRID sRGB colour + alpha grid. */
function coarse({ w, h, rgb, alpha }) {
  const col = new Float32Array(GRID * GRID * 3);
  const a = new Float32Array(GRID * GRID);
  for (let gy = 0; gy < GRID; gy++) {
    const y0 = Math.floor((gy * h) / GRID);
    const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * h) / GRID));
    for (let gx = 0; gx < GRID; gx++) {
      const x0 = Math.floor((gx * w) / GRID);
      const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * w) / GRID));
      let r = 0, g = 0, b = 0, al = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y * w + x;
          r += rgb[i * 3]; g += rgb[i * 3 + 1]; b += rgb[i * 3 + 2]; al += alpha[i]; n++;
        }
      }
      const c = gy * GRID + gx;
      col[c * 3] = toSrgb(r / n);
      col[c * 3 + 1] = toSrgb(g / n);
      col[c * 3 + 2] = toSrgb(b / n);
      a[c] = al / n;
    }
  }
  return { col, a };
}

const dist = (col, i, r, g, b) => {
  const dr = col[i * 3] - r;
  const dg = col[i * 3 + 1] - g;
  const db = col[i * 3 + 2] - b;
  return Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11);
};

/**
 * @param {{w: number, h: number, rgb: Float32Array, alpha: Float32Array}} ras
 * @param {boolean} remove  try to drop a flat backdrop
 * @returns {{mask: Float32Array, removed: boolean}} mask at raster resolution
 */
export function subjectMask(ras, remove) {
  const { w, h, alpha } = ras;
  const n = w * h;
  let transparent = 0;
  for (let i = 0; i < n; i++) if (alpha[i] < 0.5) transparent++;

  const mask = Float32Array.from(alpha);
  if (!remove) return { mask, removed: transparent > n * 0.02 };

  const { col, a } = coarse(ras);
  // Backdrop colour = median-ish of the opaque frame cells.
  const border = [];
  for (let i = 0; i < GRID; i++) {
    border.push(i, (GRID - 1) * GRID + i, i * GRID, i * GRID + GRID - 1);
  }
  const opaque = border.filter((i) => a[i] > 0.5);
  if (opaque.length < border.length * 0.3) {
    return { mask, removed: transparent > n * 0.02 };
  }
  // Mean and spread of the frame, in colour.
  let r = 0, g = 0, b = 0;
  for (const i of opaque) { r += col[i * 3]; g += col[i * 3 + 1]; b += col[i * 3 + 2]; }
  r /= opaque.length; g /= opaque.length; b /= opaque.length;
  const ds = opaque.map((i) => dist(col, i, r, g, b)).sort((x, y) => x - y);
  // A frame that is mostly one colour (a subject may touch the bottom edge).
  const p60 = ds[Math.floor(ds.length * 0.6)];
  if (p60 > 0.08) return { mask, removed: transparent > n * 0.02 };

  // Re-centre on the frame cells that agree, then flood with a tolerance
  // scaled to how noisy the backdrop actually is.
  const agree = opaque.filter((i) => dist(col, i, r, g, b) <= p60 * 1.5 + 0.02);
  r = 0; g = 0; b = 0;
  for (const i of agree) { r += col[i * 3]; g += col[i * 3 + 1]; b += col[i * 3 + 2]; }
  r /= agree.length; g /= agree.length; b /= agree.length;
  const tol = Math.min(0.16, Math.max(0.06, p60 * 3 + 0.04));

  const bg = new Uint8Array(GRID * GRID);
  const stack = [];
  const visit = (i) => {
    if (bg[i]) return;
    if (a[i] < 0.5 || dist(col, i, r, g, b) <= tol) {
      bg[i] = 1;
      stack.push(i);
    }
  };
  for (const i of border) visit(i);
  while (stack.length) {
    const i = stack.pop();
    const x = i % GRID;
    const y = (i / GRID) | 0;
    if (x > 0) visit(i - 1);
    if (x < GRID - 1) visit(i + 1);
    if (y > 0) visit(i - GRID);
    if (y < GRID - 1) visit(i + GRID);
  }
  let count = 0;
  for (let i = 0; i < bg.length; i++) count += bg[i];
  const frac = count / bg.length;
  // Flood that took (almost) everything or nothing did not find a subject.
  if (frac < 0.04 || frac > 0.92) return { mask, removed: transparent > n * 0.02 };

  // Upsample with a soft edge so the outline is not a staircase.
  const up = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    const gy = Math.min(GRID - 1, ((y * GRID) / h) | 0);
    for (let x = 0; x < w; x++) {
      const gx = Math.min(GRID - 1, ((x * GRID) / w) | 0);
      up[y * w + x] = bg[gy * GRID + gx] ? 0 : 1;
    }
  }
  const soft = blur(up, w, h, w / GRID / 1.5);
  for (let i = 0; i < n; i++) mask[i] = Math.min(mask[i], soft[i]);
  return { mask, removed: true };
}

/** Elliptical frame, 1 inside, soft 1-px edge. */
export function circleFrame(w, h) {
  const out = new Float32Array(w * h);
  const cx = w / 2;
  const cy = h / 2;
  const rx = w / 2;
  const ry = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const d = Math.sqrt(dx * dx + dy * dy);
      out[y * w + x] = Math.min(1, Math.max(0, (1 - d) * rx));
    }
  }
  return out;
}
