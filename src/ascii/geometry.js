// Sampling geometry, after Alex Harri's "ASCII characters are not pixels"
// (alexharri.com/blog/ascii-rendering).
//
// A cell is not one pixel. Six staggered circles read *where* the ink sits
// inside it, so a glyph can be picked for its shape — an edge running through
// the cell gets a '/' or a '(' instead of a smudge of average grey. Ten more
// circles reach into the neighbouring cells; they let a boundary push ink out
// of the side of the cell that faces it, which is what makes edges crisp.
//
// Coordinates: x in cell widths, y in cell heights, r in cell widths, so the
// circles stay round whatever the cell aspect.

/** Circle index pairs: internal i is sharpened by these external circles. */
export const AFFECTS = [
  [0, 1, 2, 4],
  [0, 1, 3, 5],
  [2, 4, 6],
  [3, 5, 7],
  [4, 6, 8, 9],
  [5, 7, 8, 9],
];

/**
 * @param {number} aspect cell width / cell height
 * @returns {{inner: number[][], outer: number[][], r: number}} [x, y] pairs
 */
export function circles(aspect) {
  const tall = 1 / aspect; // cell height in widths
  // Six circles together cover ~120% of the cell area: full coverage with a
  // little overlap, so no stroke falls between samples.
  const r = Math.sqrt((1.2 * tall) / (6 * Math.PI));
  const xl = 0.28;
  const xr = 0.72;
  const rows = [1 / 6, 3 / 6, 5 / 6];
  const s = 0.05; // left column sits lower, right column higher
  const inner = [];
  for (const y of rows) inner.push([xl, y + s], [xr, y - s]);

  const dx = xr - xl;
  const dy = 1 / 3;
  const outer = [
    [xl, rows[0] + s - dy], // 0 above
    [xr, rows[0] - s - dy], // 1 above
    [xl - dx, rows[0] + s], // 2 left
    [xr + dx, rows[0] - s], // 3 right
    [xl - dx, rows[1] + s], // 4 left
    [xr + dx, rows[1] - s], // 5 right
    [xl - dx, rows[2] + s], // 6 left
    [xr + dx, rows[2] - s], // 7 right
    [xl, rows[2] + s + dy], // 8 below
    [xr, rows[2] - s + dy], // 9 below
  ];
  return { inner, outer, r };
}

/**
 * Pixel offsets (relative to a cell's top-left) whose centres fall inside
 * each circle, for a cell rasterised at cw x ch pixels.
 * @returns {Int16Array[]} flat [dx, dy, dx, dy, ...] per circle
 */
export function footprints(list, r, cw, ch) {
  const rp = r * cw;
  return list.map(([x, y]) => {
    const cx = x * cw;
    const cy = y * ch;
    const out = [];
    for (let py = Math.floor(cy - rp); py <= Math.ceil(cy + rp); py++) {
      for (let px = Math.floor(cx - rp); px <= Math.ceil(cx + rp); px++) {
        const ddx = px + 0.5 - cx;
        const ddy = py + 0.5 - cy;
        if (ddx * ddx + ddy * ddy <= rp * rp) out.push(px, py);
      }
    }
    return Int16Array.from(out);
  });
}
