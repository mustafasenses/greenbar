// The fonts ship inside the app and inside every SVG it exports, so the glyph
// shapes the matcher measured are exactly the ones a viewer sees.
//
// JetBrains Mono (OFL-1.1, see assets/JetBrainsMono-OFL.txt), subset to
// printable ASCII, ~5 KB each. The portrait uses ExtraBold: a heavier stroke
// lets the densest glyph cover more of its cell, which is the whole tonal
// range a portrait has to work with. The panel text uses Regular.
import ART_FONT from '../assets/jbmono-art.woff2?inline';
import TEXT_FONT from '../assets/jbmono-text.woff2?inline';

export const FONT_FAMILY = 'GreenbarArt';
export const TEXT_FAMILY = 'GreenbarText';
export const FONT_DATA_URL = ART_FONT;
export const TEXT_DATA_URL = TEXT_FONT;

/** CSS font stack: the embedded face first, generic fallbacks after. */
export const FONT_STACK = `${FONT_FAMILY}, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;

let loading = null;

/** Register both embedded faces with the document once. */
export function loadFont() {
  if (!loading) {
    const faces = [
      new FontFace(FONT_FAMILY, `url(${ART_FONT})`),
      new FontFace(TEXT_FAMILY, `url(${TEXT_FONT})`),
    ];
    loading = Promise.all(faces.map((f) => f.load())).then((list) => {
      for (const f of list) document.fonts.add(f);
      metrics = null;
    });
  }
  return loading;
}

let metrics = null;

/**
 * Advance width and vertical extents, in em, measured from the real face.
 * The CSS line box centres [ascent, descent] in the line height; glyph
 * rasterisation and the SVG writer both follow that rule.
 */
export function fontMetrics() {
  if (metrics) return metrics;
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `100px ${FONT_STACK}`;
  const m = ctx.measureText('M');
  metrics = {
    advance: m.width / 100,
    ascent: (m.fontBoundingBoxAscent ?? 102) / 100,
    descent: (m.fontBoundingBoxDescent ?? 30) / 100,
  };
  return metrics;
}

/** Baseline offset from the top of a line box, in em. */
export function baselineOffset(lineHeight) {
  const { ascent, descent } = fontMetrics();
  return (lineHeight - (ascent + descent)) / 2 + ascent;
}
