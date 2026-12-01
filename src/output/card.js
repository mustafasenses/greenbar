import { panelLines } from '../readme/panel.js';
import { fontMetrics } from '../ascii/font.js';
import { portraitSvg, svgStyle, esc, num } from './svg.js';

/** Colours follow GitHub's own palettes so the card sits naturally on a profile. */
export const THEMES = {
  dark: {
    bg: '#0d1117',
    border: '#3d444d',
    head: '#f0f6fc',
    label: '#ffa657',
    dim: '#59636e',
    value: '#a5d6ff',
    ink: { neutral: '#e6edf3', green: '#7ee787', amber: '#ffa657', photo: '#e6edf3' },
  },
  light: {
    bg: '#ffffff',
    border: '#d1d9e0',
    head: '#1f2328',
    label: '#953800',
    dim: '#a0a9b3',
    value: '#0a3069',
    ink: { neutral: '#1f2328', green: '#1a7f37', amber: '#953800', photo: '#1f2328' },
  },
};

export const PALETTES = ['neutral', 'green', 'amber', 'photo'];

const PAD = 28;
const GAP = 40;
const PANEL_FS = 14;
const PANEL_LH = 1.6;

/** Panel width in characters per layout. */
export const PANEL_CHARS = { side: 50, stack: 60 };

/**
 * Split one panel line (as panelLines prints it) into coloured runs.
 * @returns {{text: string, role: string, col: number}[]}
 */
function tokens(line) {
  if (!line.trim()) return [];
  let m = line.match(/^(.*\S) (-+)(-·-)$/);
  if (m) {
    return [
      { text: m[1], role: 'head', col: 0 },
      { text: m[2] + m[3], role: 'dim', col: m[1].length + 1 },
    ];
  }
  m = line.match(/^(\. )(.+?)(: )(\.+ )(.*)$/);
  if (m) {
    let col = 0;
    const out = [];
    for (const [text, role] of [[m[1], 'dim'], [m[2], 'label'], [m[3], 'head'], [m[4], 'dim'], [m[5], 'value']]) {
      out.push({ text, role, col });
      col += text.length;
    }
    return out;
  }
  const lead = line.length - line.trimStart().length;
  return [{ text: line.trim(), role: 'value', col: lead }];
}

function panelSvg(lines, x, y, theme) {
  const { advance } = fontMetrics();
  const cw = PANEL_FS * advance;
  const lh = PANEL_FS * PANEL_LH;
  const out = [`<g class="txt" font-size="${PANEL_FS}">`];
  lines.forEach((line, i) => {
    const runs = tokens(line);
    if (!runs.length) return;
    // Baseline roughly centred in the line box.
    const by = y + i * lh + lh * 0.68;
    const spans = runs
      .filter((r) => r.text)
      .map((r) => {
        const weight = r.role === 'head' ? ' font-weight="700"' : '';
        return `<tspan x="${num(x + r.col * cw)}" fill="${theme[r.role]}"${weight}>${esc(r.text)}</tspan>`;
      })
      .join('');
    out.push(`<text y="${num(by)}">${spans}</text>`);
  });
  out.push('</g>');
  return { svg: out.join('\n'), width: lines.reduce((m, l) => Math.max(m, l.length), 0) * cw, height: lines.length * lh };
}

/**
 * The full profile card: portrait plus neofetch-style panel, one SVG.
 * @param {object} o
 * @param {import('../ascii/index.js').AsciiResult} o.art
 * @param {boolean} o.dark
 * @param {string} o.palette   key of PALETTES
 * @param {'side'|'stack'|'ascii'} o.layout
 * @param {string} [o.login]
 * @param {object[]} [o.rows]  panel rows (readme/fields.js)
 * @param {boolean} [o.card]   draw a framed background instead of transparent
 * @param {string} [o.title]   accessible name
 */
export function buildCard(o) {
  const theme = THEMES[o.dark ? 'dark' : 'light'];
  const color = o.palette === 'photo';
  const fill = theme.ink[o.palette] || theme.ink.neutral;

  const lines = o.layout !== 'ascii' && o.login ? panelLines(o.login, o.rows || [], PANEL_CHARS[o.layout]) : [];
  const hasPanel = lines.length > 1;
  const layout = hasPanel ? o.layout : 'ascii';

  const { advance } = fontMetrics();
  const panelW = hasPanel ? PANEL_CHARS[layout] * PANEL_FS * advance : 0;
  const panelH = hasPanel ? lines.length * PANEL_FS * PANEL_LH : 0;

  let P;
  let W;
  let H;
  let px;
  let py;
  let tx = 0;
  let ty = 0;
  if (layout === 'side') {
    P = 440;
    const inner = Math.max(P, panelH);
    W = PAD + P + GAP + panelW + PAD;
    H = PAD + inner + PAD;
    px = PAD;
    py = PAD + (inner - P) / 2;
    tx = PAD + P + GAP;
    ty = PAD + (inner - panelH) / 2;
  } else if (layout === 'stack') {
    P = 480;
    W = PAD + Math.max(P, panelW) + PAD;
    H = PAD + P + GAP * 0.75 + panelH + PAD;
    px = (W - P) / 2;
    py = PAD;
    tx = (W - panelW) / 2;
    ty = PAD + P + GAP * 0.75;
  } else {
    P = 520;
    W = P + PAD * 2;
    H = P + PAD * 2;
    px = PAD;
    py = PAD;
  }
  W = Math.ceil(W);
  H = Math.ceil(H);

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.title || 'ASCII portrait')}">`,
    `<style>${svgStyle(hasPanel)}</style>`,
  ];
  if (o.card) {
    parts.push(`<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${theme.bg}" stroke="${theme.border}"/>`);
  }
  parts.push(portraitSvg(o.art, { x: px, y: py, size: P, fill, dark: o.dark, color }));
  if (hasPanel) parts.push(panelSvg(lines, tx, ty, theme).svg);
  parts.push('</svg>');
  return parts.join('\n');
}
