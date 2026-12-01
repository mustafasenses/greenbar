import { clamp01, blur } from './source.js';

/**
 * Luminance -> ink, 0 = empty cell, 1 = densest glyph.
 *
 * levels (percentile stretch over the subject only) -> local contrast
 * ("detail": unsharp mask at roughly face-feature scale) -> contrast S-curve
 * -> brightness gamma -> theme inversion. Background pixels are pushed to
 * zero ink last, through the soft mask.
 *
 * @param {Float32Array} lum   0..1 per pixel
 * @param {Float32Array} mask  0..1 subject weight per pixel
 * @param {number} w
 * @param {number} h
 * @param {object} o
 * @param {boolean} o.dark       light glyphs on a dark page
 * @param {number} o.brightness  -1..1
 * @param {number} o.contrast    -1..1
 * @param {number} o.detail      0..1
 * @param {number} o.featureRadius  px, size of the local-contrast blur
 */
export function inkField(lum, mask, w, h, o) {
  const n = w * h;

  const hist = new Uint32Array(1024);
  let total = 0;
  for (let i = 0; i < n; i++) {
    if (mask[i] < 0.5) continue;
    hist[Math.min(1023, (lum[i] * 1024) | 0)]++;
    total++;
  }
  let lo = 0;
  let hi = 1;
  if (total > 64) {
    const cut = total * 0.005;
    let acc = 0;
    for (let b = 0; b < 1024; b++) { acc += hist[b]; if (acc > cut) { lo = b / 1024; break; } }
    acc = 0;
    for (let b = 1023; b >= 0; b--) { acc += hist[b]; if (acc > cut) { hi = (b + 1) / 1024; break; } }
    if (hi - lo < 0.05) { lo = 0; hi = 1; }
  }
  const span = hi - lo;
  let v = new Float32Array(n);
  for (let i = 0; i < n; i++) v[i] = clamp01((lum[i] - lo) / span);

  if (o.detail > 0) {
    const base = blur(v, w, h, o.featureRadius);
    const k = o.detail * 1.6;
    for (let i = 0; i < n; i++) v[i] = clamp01(v[i] + k * (v[i] - base[i]));
  }

  // Symmetric S-curve; contrast < 0 flattens it toward linear-ish and below.
  const a = Math.pow(2, o.contrast * 1.5);
  const g = Math.pow(2, -o.brightness * 1.2);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let x = v[i];
    const p = Math.pow(x, a);
    x = p / (p + Math.pow(1 - x, a));
    x = Math.pow(x, g);
    const ink = o.dark ? x : 1 - x;
    out[i] = ink * mask[i];
  }
  return out;
}
