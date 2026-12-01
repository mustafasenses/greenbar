// Image -> linear-light raster. Every later step (averaging, blurring,
// sampling circles) mixes pixels, and mixing gamma-encoded values darkens
// edges and muddies skin, so the raster is linear from the start.

/** sRGB byte -> linear 0..1. */
export const LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Linear 0..1 -> sRGB 0..1. */
export const toSrgb = (v) =>
  v <= 0 ? 0 : v >= 1 ? 1 : v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Draw the square crop of an image at w x h.
 * @param {CanvasImageSource & {naturalWidth?: number, naturalHeight?: number}} img
 * @param {number} w
 * @param {number} h
 * @param {{zoom?: number, panX?: number, panY?: number}} view
 *   zoom >= 1 tightens the crop; pan in -1..1 slides it within the image
 * @returns {{w: number, h: number, rgb: Float32Array, alpha: Float32Array}}
 */
export function rasterize(img, w, h, { zoom = 1, panX = 0, panY = 0 } = {}) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const side = Math.min(iw, ih) / Math.max(1, zoom);
  const sx = (iw - side) / 2 + (panX * (iw - side)) / 2;
  const sy = (ih - side) / 2 + (panY * (ih - side)) / 2;

  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, side, side, 0, 0, w, h);

  const px = ctx.getImageData(0, 0, w, h).data;
  const n = w * h;
  const rgb = new Float32Array(n * 3);
  const alpha = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    rgb[i * 3] = LIN[px[p]];
    rgb[i * 3 + 1] = LIN[px[p + 1]];
    rgb[i * 3 + 2] = LIN[px[p + 2]];
    alpha[i] = px[p + 3] / 255;
  }
  return { w, h, rgb, alpha };
}

/** Perceptual (sRGB-encoded) luminance per pixel, 0..1. */
export function luminance({ w, h, rgb }) {
  const n = w * h;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = toSrgb(0.2126 * rgb[i * 3] + 0.7152 * rgb[i * 3 + 1] + 0.0722 * rgb[i * 3 + 2]);
  }
  return out;
}

/** Separable box blur, run three times: a cheap, close Gaussian. */
export function blur(src, w, h, radius) {
  const r = Math.max(1, Math.round(radius));
  let a = Float32Array.from(src);
  let b = new Float32Array(src.length);
  const pass = (from, to, horizontal) => {
    const len = horizontal ? w : h;
    const lines = horizontal ? h : w;
    const step = horizontal ? 1 : w;
    for (let l = 0; l < lines; l++) {
      const start = horizontal ? l * w : l;
      let acc = 0;
      for (let k = -r; k <= r; k++) acc += from[start + Math.min(len - 1, Math.max(0, k)) * step];
      for (let i = 0; i < len; i++) {
        to[start + i * step] = acc / (2 * r + 1);
        const add = Math.min(len - 1, i + r + 1);
        const sub = Math.max(0, i - r);
        acc += from[start + add * step] - from[start + sub * step];
      }
    }
  };
  for (let it = 0; it < 3; it++) {
    pass(a, b, true);
    pass(b, a, false);
  }
  return a;
}
