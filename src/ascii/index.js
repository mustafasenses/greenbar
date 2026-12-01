import { circles, footprints, AFFECTS } from './geometry.js';
import { glyphSet, matcher, CHARSETS } from './glyphs.js';
import { rasterize, luminance, toSrgb } from './source.js';
import { subjectMask, circleFrame } from './background.js';
import { inkField } from './tone.js';

import { fontMetrics } from './font.js';

export { CHARSETS, CHARSET_KEYS, resetGlyphs } from './glyphs.js';
export { loadFont, fontMetrics, baselineOffset } from './font.js';

/** Pixels per cell width in the working raster. */
const CELL_PX = 8;

/**
 * Line height, in em, of each medium. The SVG sets its own and runs tight so
 * strokes on neighbouring rows nearly touch and the portrait reads as a
 * continuous image; a GitHub code block is fixed at 1.45.
 */
export const LINE_HEIGHT = { svg: 0.92, text: 1.45 };

/** Cell width / height for a medium. */
export const cellAspect = (medium) => fontMetrics().advance / LINE_HEIGHT[medium];

/**
 * Tuned on a set of real avatars (studio portraits, busy walls, dark stage
 * light, logos). Brightness is a nudge on top of a per-theme bias: glyphs
 * cover at most about half their cell, so a portrait on a dark page reads
 * darker than its photo unless it is lifted a little, and one on a white page
 * loses its lit side unless midtones carry a little more ink.
 */
export const DEFAULTS = { brightness: 0, contrast: 0, detail: 0.55, sharpness: 0.25 };
const THEME_BIAS = { dark: 0.15, light: -0.2 };

/**
 * @typedef {object} AsciiOptions
 * @property {number} cols
 * @property {number} aspect      cell width / height of the target medium
 * @property {boolean} dark       target page is dark (ink = light)
 * @property {string} chars       allowed glyphs
 * @property {number} [brightness] -1..1
 * @property {number} [contrast]   -1..1
 * @property {number} [detail]     0..1 local contrast
 * @property {number} [sharpness]  0..1 edge / shape emphasis
 * @property {boolean} [removeBg]
 * @property {'square'|'circle'} [frame]
 * @property {boolean} [color]     also return a colour per cell
 * @property {number} [zoom]
 * @property {number} [panX]
 * @property {number} [panY]
 * @property {CanvasImageSource} [matte]  same size as img, alpha = subject
 */

/**
 * @typedef {object} AsciiResult
 * @property {number} cols
 * @property {number} rows
 * @property {string[]} lines     exactly cols characters each
 * @property {Uint8Array|null} colors  rgb per cell, sRGB bytes
 * @property {'flat'|'matte'|null} cutout  how the backdrop was separated, if it was
 */

/**
 * Image -> shape-matched ASCII.
 * @param {CanvasImageSource} img
 * @param {AsciiOptions} o
 * @returns {AsciiResult}
 */
export function toAscii(img, o) {
  const cols = o.cols;
  const rows = Math.max(1, Math.round(cols * o.aspect));
  const cw = CELL_PX;
  const ch = Math.max(2, Math.round(cw / o.aspect));
  const w = cols * cw;
  const h = rows * ch;

  const view = { zoom: o.zoom, panX: o.panX, panY: o.panY };
  const ras = rasterize(img, w, h, view);
  let { mask, removed } = subjectMask(ras, !!o.removeBg);
  let cutout = removed ? 'flat' : null;
  // A flat backdrop peels off without a model; otherwise use the person
  // matte if the caller has one for this image.
  if (o.removeBg && !removed && o.matte) {
    const m = rasterize(o.matte, w, h, view).alpha;
    for (let i = 0; i < mask.length; i++) mask[i] = Math.min(mask[i], m[i]);
    cutout = 'matte';
  }
  if (o.frame === 'circle') {
    const f = circleFrame(w, h);
    for (let i = 0; i < mask.length; i++) mask[i] *= f[i];
  }

  const lum = luminance(ras);
  const ink = inkField(lum, mask, w, h, {
    dark: o.dark,
    brightness: (o.brightness ?? DEFAULTS.brightness) + THEME_BIAS[o.dark ? 'dark' : 'light'],
    contrast: o.contrast ?? DEFAULTS.contrast,
    detail: o.detail ?? DEFAULTS.detail,
    // Eyes, nostrils, lips: a few cells across at portrait sizes.
    featureRadius: Math.max(2, (w / 40)),
  });

  const { inner, outer, r } = circles(o.aspect);
  const fin = footprints(inner, r, cw, ch);
  const fout = footprints(outer, r, cw, ch);

  const sampleAt = (foot, x0, y0) => {
    let s = 0;
    for (let i = 0; i < foot.length; i += 2) {
      let x = x0 + foot[i];
      let y = y0 + foot[i + 1];
      x = x < 0 ? 0 : x >= w ? w - 1 : x;
      y = y < 0 ? 0 : y >= h ? h - 1 : y;
      s += ink[y * w + x];
    }
    return s / (foot.length / 2);
  };

  // Sharpness maps to the contrast exponent. 1 = plain nearest shape;
  // higher pulls weak components toward zero, so glyphs commit to a side.
  const sharp = o.sharpness ?? DEFAULTS.sharpness;
  const gDir = 1 + sharp * 3;
  const gGlob = 1 + sharp * 1.5;

  const pick = matcher(glyphSet(o.chars, o.aspect));
  const v = new Float32Array(6);
  const e = new Float32Array(10);
  const lines = [];

  for (let cy = 0; cy < rows; cy++) {
    let line = '';
    for (let cx = 0; cx < cols; cx++) {
      const x0 = cx * cw;
      const y0 = cy * ch;
      let any = 0;
      for (let k = 0; k < 6; k++) { v[k] = sampleAt(fin[k], x0, y0); any += v[k]; }
      if (any < 1e-3) { line += ' '; continue; }
      for (let k = 0; k < 10; k++) e[k] = sampleAt(fout[k], x0, y0);

      // Directional contrast: a neighbour with more ink than this side of
      // the cell pulls that side down, so the boundary lands on a stroke.
      for (let k = 0; k < 6; k++) {
        let m = v[k];
        for (const j of AFFECTS[k]) if (e[j] > m) m = e[j];
        if (m > 0) v[k] = m * Math.pow(v[k] / m, gDir);
      }
      // Global contrast inside the cell.
      let m = 0;
      for (let k = 0; k < 6; k++) if (v[k] > m) m = v[k];
      if (m > 0) for (let k = 0; k < 6; k++) v[k] = m * Math.pow(v[k] / m, gGlob);

      line += pick(v);
    }
    lines.push(line);
  }

  let colors = null;
  if (o.color) {
    colors = new Uint8Array(cols * rows * 3);
    const { rgb } = ras;
    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        let r0 = 0, g0 = 0, b0 = 0, wt = 0;
        for (let y = cy * ch; y < (cy + 1) * ch; y++) {
          for (let x = cx * cw; x < (cx + 1) * cw; x++) {
            const i = y * w + x;
            const m = mask[i] + 1e-4;
            r0 += rgb[i * 3] * m; g0 += rgb[i * 3 + 1] * m; b0 += rgb[i * 3 + 2] * m; wt += m;
          }
        }
        const c = (cy * cols + cx) * 3;
        colors[c] = Math.round(toSrgb(r0 / wt) * 255);
        colors[c + 1] = Math.round(toSrgb(g0 / wt) * 255);
        colors[c + 2] = Math.round(toSrgb(b0 / wt) * 255);
      }
    }
  }

  return { cols, rows, lines, colors, cutout };
}

/** Allowed glyphs for a charset key in a given medium. */
export function charsFor(key, medium) {
  let s = CHARSETS[key] || CHARSETS.full;
  // A run of backticks would close the Markdown fence around the art.
  if (medium === 'text') s = s.replace(/`/g, '');
  return s;
}
