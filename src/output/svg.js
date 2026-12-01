import {
  FONT_DATA_URL,
  FONT_FAMILY,
  TEXT_DATA_URL,
  TEXT_FAMILY,
  fontMetrics,
  baselineOffset,
} from '../ascii/font.js';

export const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const num = (v) => {
  const r = Math.round(v * 100) / 100;
  return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/0$/, '');
};

const hex = (r, g, b) =>
  '#' + [r, g, b].map((c) => Math.max(0, Math.min(255, Math.round(c))).toString(16).padStart(2, '0')).join('');

/**
 * Colour of one glyph in photo-colour mode. A stroke covers a fraction of its
 * cell, so a glyph painted the cell's mean colour reads darker and duller than
 * the patch it stands for; on a dark page the colour is lifted toward full
 * brightness, on a light page it is pulled down so pale patches stay legible.
 * Channels are quantised to 5 bits, which lets neighbouring glyphs share runs.
 */
export function glyphColor(r, g, b, dark) {
  let m = Math.max(r, g, b, 1);
  if (dark) {
    const k = 0.55 + 0.45 * (255 / m);
    r *= k; g *= k; b *= k;
  } else {
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const k = lum > 150 ? 150 / lum : 1;
    r *= k * 0.92; g *= k * 0.92; b *= k * 0.92;
  }
  const q = (c) => Math.min(255, (Math.round(c / 8) * 8));
  return hex(q(r), q(g), q(b));
}

/**
 * The SVG's own stylesheet. Fonts are embedded as data URIs: GitHub serves a
 * README image through its proxy as a plain <img>, which may not fetch
 * anything else, so whatever the SVG needs has to be inside it.
 * @param {boolean} withText  also embed the panel face
 */
export function svgStyle(withText) {
  const face = (fam, url) => `@font-face{font-family:${fam};src:url(${url}) format("woff2")}`;
  return [
    face(FONT_FAMILY, FONT_DATA_URL),
    withText ? face(TEXT_FAMILY, TEXT_DATA_URL) : '',
    `text{white-space:pre}`,
    `.art{font-family:${FONT_FAMILY},monospace}`,
    withText ? `.txt{font-family:${TEXT_FAMILY},monospace}` : '',
  ].join('');
}

/**
 * Portrait as SVG <text> rows inside a size x size square.
 * Every run of non-space glyphs is placed at an explicit x, so alignment
 * never depends on how a renderer measures spaces.
 * @param {import('../ascii/index.js').AsciiResult} art
 * @param {{x: number, y: number, size: number, fill: string, dark: boolean, color: boolean}} o
 */
export function portraitSvg(art, o) {
  const { advance } = fontMetrics();
  const { cols, rows, lines, colors } = art;
  const fs = o.size / (cols * advance);
  const lh = o.size / rows;
  const base = baselineOffset(lh / fs) * fs;
  const cellW = fs * advance;

  const out = [`<g class="art" font-size="${num(fs)}" fill="${o.fill}">`];
  for (let row = 0; row < rows; row++) {
    const line = lines[row];
    if (!line.trim()) continue;
    const y = o.y + row * lh + base;
    let spans = '';
    let col = 0;
    while (col < cols) {
      if (line[col] === ' ') { col++; continue; }
      const start = col;
      let fill = null;
      if (o.color && colors) {
        const c = (row * cols + col) * 3;
        fill = glyphColor(colors[c], colors[c + 1], colors[c + 2], o.dark);
      }
      col++;
      while (col < cols && line[col] !== ' ') {
        if (fill) {
          const c = (row * cols + col) * 3;
          if (glyphColor(colors[c], colors[c + 1], colors[c + 2], o.dark) !== fill) break;
        }
        col++;
      }
      const attrs = `x="${num(o.x + start * cellW)}"` + (fill ? ` fill="${fill}"` : '');
      spans += `<tspan ${attrs}>${esc(line.slice(start, col))}</tspan>`;
    }
    out.push(`<text y="${num(y)}">${spans}</text>`);
  }
  out.push('</g>');
  return out.join('\n');
}

/** A bare portrait SVG, for previews and the portrait-only layout. */
export function standaloneSvg(art, { size = 480, dark, fill, color, background = null }) {
  const bg = background ? `<rect width="100%" height="100%" fill="${background}"/>` : '';
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">`,
    `<style>${svgStyle(false)}</style>`,
    bg,
    portraitSvg(art, { x: 0, y: 0, size, fill, dark, color }),
    '</svg>',
  ].join('\n');
}
