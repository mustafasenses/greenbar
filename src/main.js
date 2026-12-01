import './styles.css';
import { T, DEFAULT_LANG } from './i18n.js';
import { GITHUB_USER, PROFILE_URL, REPO_URL } from './config.js';
import { AppError, fetchProfile, fetchStats, loadImage } from './github.js';
import { toAscii, charsFor, cellAspect, loadFont, resetGlyphs, DEFAULTS } from './ascii/index.js';
import { personMatte } from './ascii/segment.js';
import { buildCard } from './output/card.js';
import { makeZip } from './output/zip.js';
import { buildBlock } from './readme/compose.js';
import { SECTIONS } from './readme/panel.js';
import { deriveFields, mergeFields, customField } from './readme/fields.js';
import {
  buildReadme,
  buildSvgReadme,
  linkLine,
  mdToHtml,
  fencedBody,
  afterFence,
  SVG_FILES,
} from './readme/markdown.js';

const LANG_KEY = 'greenbar.lang';
const $ = (id) => document.getElementById(id);

const els = Object.fromEntries(
  [
    'username', 'fetchBtn', 'status', 'file', 'copyBtn', 'dlBtn', 'dlDark', 'dlLight', 'svgLinks',
    'ghCard', 'ghImg', 'ghCode', 'ghFoot', 'ghBusy', 'previewNote', 'footnote',
    'ghProfile', 'ghRepo', 'ghRepoFoot', 'detailsCard', 'detailsToggle', 'detailsBody',
    'detailsChevron', 'fieldList', 'addRow', 'outputHint', 'layoutHint', 'bgHint', 'paletteBox',
    'cardBg', 'cols', 'colsVal', 'colsHint', 'zoom', 'zoomVal', 'panY', 'panYVal', 'bright',
    'brightVal', 'contrast', 'contrastVal', 'detail', 'detailVal', 'sharp', 'sharpVal', 'resetTone',
  ].map((id) => [id, $(id)]),
);

els.ghProfile.textContent = '@' + GITHUB_USER;
els.ghProfile.href = PROFILE_URL;
els.ghRepo.href = REPO_URL;
els.ghRepoFoot.href = REPO_URL;

const state = {
  output: 'svg',
  layout: 'side',
  bg: 'remove',
  frame: 'square',
  palette: 'neutral',
  charset: 'full',
  theme: 'dark',
  lang: DEFAULT_LANG,
};

/** Column range per output; each remembers its own setting. */
const COLS = {
  svg: { min: 60, max: 200, value: 120 },
  text: { min: 24, max: 120, value: 56 },
};
const TEXT_SIDE_MAX = 66;

let profile = null;
let sourceImg = null;
let stats = null;
let fields = [];
let lastStatus = null;
let currentMd = '';
let layoutLocked = false;
let fontReady = false;

/** Person matte for the current image, computed at most once per image. */
let matte = { img: null, status: 'idle', canvas: null };

const t = () => T[state.lang];
const hasProfile = () => !!profile?.id;
const layout = () => (layoutLocked ? 'ascii' : state.layout);

// ---------------------------------------------------------------- status

function setStatus(key, tone, arg) {
  lastStatus = key ? { key, tone, arg } : null;
  const v = key ? t()[key] : '';
  els.status.textContent = typeof v === 'function' ? v(arg) : v || '';
  els.status.style.color =
    tone === 'error' ? '#E0796B' : tone === 'ok' ? '#9FD08A' : '#B9C2AE';
}

function setBusy(on) {
  els.ghBusy.classList.toggle('hidden', !on);
}

// ---------------------------------------------------------------- engine

function engineOptions(dark, medium) {
  return {
    cols: COLS[medium].value,
    aspect: cellAspect(medium),
    dark,
    chars: charsFor(state.charset, medium),
    brightness: +els.bright.value / 100,
    contrast: +els.contrast.value / 100,
    detail: +els.detail.value / 100,
    sharpness: +els.sharp.value / 100,
    removeBg: state.bg === 'remove',
    frame: state.frame,
    color: medium === 'svg' && state.palette === 'photo',
    zoom: +els.zoom.value / 100,
    panY: +els.panY.value / 100,
    matte: matte.img === sourceImg && matte.status === 'ready' ? matte.canvas : null,
  };
}

// Editing a panel row re-renders the card but not the portrait.
const artCache = new Map();
let artCacheImg = null;
function artFor(dark, medium) {
  if (artCacheImg !== sourceImg) {
    artCache.clear();
    artCacheImg = sourceImg;
  }
  const o = engineOptions(dark, medium);
  const key = JSON.stringify({ ...o, matte: !!o.matte });
  let art = artCache.get(key);
  if (!art) {
    art = toAscii(sourceImg, o);
    if (artCache.size > 8) artCache.clear();
    artCache.set(key, art);
  }
  return art;
}

/**
 * A photo whose backdrop did not flood away gets the segmentation model —
 * once per image, and only while "Remove" is selected.
 */
function maybeSegment(art) {
  if (state.bg !== 'remove' || art.cutout || matte.img === sourceImg) return;
  const img = sourceImg;
  matte = { img, status: 'loading', canvas: null };
  setBusy(true);
  updateBgHint(art);
  personMatte(img)
    .then(({ canvas, coverage }) => {
      if (matte.img !== img) return;
      matte = coverage > 0.03 ? { img, status: 'ready', canvas } : { img, status: 'none', canvas: null };
    })
    .catch((e) => {
      console.warn('[greenbar] segmentation unavailable:', e);
      if (matte.img === img) matte = { img, status: 'failed', canvas: null };
    })
    .finally(() => {
      if (matte.img !== img) return;
      setBusy(false);
      schedule();
    });
}

function updateBgHint(art) {
  const d = t();
  let h = '';
  if (state.bg === 'keep') h = d.hBgKeep;
  else if (art?.cutout === 'flat') h = d.hBgFlat;
  else if (art?.cutout === 'matte') h = d.hBgModel;
  else if (matte.img === sourceImg && matte.status === 'loading') h = d.hBgLoading;
  else if (matte.img === sourceImg && matte.status === 'none') h = d.hBgNoPerson;
  else if (matte.img === sourceImg && matte.status === 'failed') h = d.hBgFail;
  els.bgHint.textContent = sourceImg ? h : '';
}

/** Trailing blanks and empty top/bottom rows mean nothing in a code block. */
function trimLines(lines) {
  const out = lines.map((l) => l.replace(/\s+$/, ''));
  while (out.length && !out[0]) out.shift();
  while (out.length && !out[out.length - 1]) out.pop();
  return out.length ? out : [' '];
}

function cardFor(dark) {
  return buildCard({
    art: artFor(dark, 'svg'),
    dark,
    palette: state.palette,
    layout: layout(),
    login: hasProfile() ? profile.login : null,
    rows: fields,
    card: els.cardBg.checked,
    title: profile?.name || profile?.login || 'ASCII portrait',
  });
}

let imgUrl = null;

function render() {
  if (!sourceImg || !profile || !fontReady) return;
  const dark = state.theme === 'dark';
  let art;
  try {
    art = artFor(dark, state.output);
  } catch (e) {
    console.error(e);
    setStatus('stCors', 'error');
    return;
  }
  maybeSegment(art);
  updateBgHint(art);

  if (state.output === 'svg') {
    const svg = cardFor(dark);
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    imgUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    els.ghImg.src = imgUrl;
    els.ghImg.alt = profile.name || profile.login || '';
    currentMd = buildSvgReadme(profile, layout(), fields, hasProfile());
    els.ghFoot.innerHTML =
      layout() !== 'ascii' && hasProfile() ? mdToHtml(linkLine(profile, fields)) : '';
  } else {
    const block = buildBlock(trimLines(art.lines), profile, layout(), fields);
    currentMd = buildReadme(block, profile, layout(), fields);
    els.ghCode.textContent = fencedBody(currentMd) || block.join('\n');
    els.ghFoot.innerHTML = mdToHtml(afterFence(currentMd));
  }
  paintMode();
}

let pending = false;
function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    render();
  });
}

// ---------------------------------------------------------------- view

/** Show the right preview surface and labels for the current output. */
function paintMode() {
  const svg = state.output === 'svg';
  const ready = !!currentMd;
  els.ghImg.classList.toggle('hidden', !svg || !ready);
  els.ghCode.classList.toggle('hidden', svg && ready);
  if (!ready) els.ghCode.textContent = t().previewEmpty;
  els.ghCard.className = 'gh ' + (state.theme === 'dark' ? 'gh-dark' : 'gh-light');
  els.svgLinks.classList.toggle('hidden', !svg || !ready);
  els.dlBtn.textContent = svg ? t().downloadZip : t().downloadMd;
  els.previewNote.textContent = svg ? t().noteSvg : t().noteText;
  els.footnote.textContent = svg ? t().footnoteSvg : t().footnoteText;
  els.paletteBox.classList.toggle('hidden', !svg);
}

/**
 * Side/stack layouts print "login@github" in the panel header, which only
 * exists for a profile actually fetched from GitHub. A photo uploaded on its
 * own has no login to put there, so it is locked to the portrait layout.
 */
function updateLayoutLock() {
  layoutLocked = !!sourceImg && !hasProfile();
  for (const b of document.querySelectorAll('.chip[data-opt="layout"]')) {
    b.disabled = layoutLocked && b.dataset.val !== 'ascii';
    b.setAttribute('aria-pressed', String(b.dataset.val === layout()));
  }
}

function updateDetailsVisibility() {
  els.detailsCard.classList.toggle('hidden', !hasProfile() || layout() === 'ascii');
}

function syncControls() {
  updateDetailsVisibility();
  const d = t();
  const c = COLS[state.output];
  const max = state.output === 'text' && layout() === 'side' ? TEXT_SIDE_MAX : c.max;
  els.cols.min = String(c.min);
  els.cols.max = String(max);
  c.value = Math.min(c.value, max);
  els.cols.value = String(c.value);
  els.colsVal.textContent = String(c.value);

  els.zoomVal.textContent = els.zoom.value + '%';
  els.panYVal.textContent = els.panY.value;
  const signed = (v) => (+v > 0 ? '+' + v : v);
  els.brightVal.textContent = signed(els.bright.value);
  els.contrastVal.textContent = signed(els.contrast.value);
  els.detailVal.textContent = els.detail.value;
  els.sharpVal.textContent = els.sharp.value;

  els.outputHint.textContent = state.output === 'svg' ? d.hSvg : d.hText;
  els.colsHint.textContent =
    state.output === 'svg' ? d.hDensitySvg
      : layout() === 'side' && c.value > 60 ? d.hNarrow
        : layout() !== 'side' && c.value > 80 ? d.hWide
          : '';
  els.layoutHint.textContent =
    sourceImg && !hasProfile() ? d.hLoginNeeded
      : layout() === 'side' ? d.hSide : layout() === 'stack' ? d.hStack : d.hAscii;

  for (const b of document.querySelectorAll('.chip[data-opt]')) {
    const { opt, val } = b.dataset;
    if (opt === 'layout') continue;
    b.setAttribute('aria-pressed', String(state[opt] === val));
  }
  updateLayoutLock();
  paintMode();
}

/**
 * One editable row per panel line: include it or not, retitle it, rewrite it,
 * move it to another section, and drop the ones added by hand.
 */
function renderFields() {
  const d = t();
  updateDetailsVisibility();
  els.fieldList.replaceChildren();

  fields.forEach((f, i) => {
    const row = document.createElement('div');
    row.className = 'fieldrow' + (f.on ? '' : ' off');

    const on = document.createElement('input');
    on.type = 'checkbox';
    on.checked = f.on;
    on.addEventListener('change', () => {
      f.on = on.checked;
      row.classList.toggle('off', !f.on);
      schedule();
    });

    const label = document.createElement('input');
    label.type = 'text';
    label.value = f.label;
    label.placeholder = d.phLabel;
    label.addEventListener('input', () => {
      f.label = label.value;
      schedule();
    });

    const value = document.createElement('input');
    value.type = 'text';
    value.value = f.value;
    value.placeholder = d.phValue;
    value.addEventListener('input', () => {
      f.value = value.value;
      f.edited = true;
      schedule();
    });

    const section = document.createElement('select');
    for (const key of SECTIONS) {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = d['sec' + key[0].toUpperCase() + key.slice(1)];
      section.append(opt);
    }
    section.value = f.section;
    section.addEventListener('change', () => {
      f.section = section.value;
      schedule();
    });

    const del = document.createElement('button');
    del.className = 'rowdel';
    del.textContent = '×';
    del.title = d.removeRow;
    del.setAttribute('aria-label', d.removeRow);
    del.style.visibility = f.custom ? 'visible' : 'hidden';
    del.addEventListener('click', () => {
      fields.splice(i, 1);
      renderFields();
      schedule();
    });

    row.append(on, label, value, section, del);
    els.fieldList.append(row);
  });
}

function applyLang() {
  const d = t();
  document.documentElement.lang = d.htmlLang;
  document.title = d.title;
  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.textContent = d[el.dataset.i18n];
  }
  for (const el of document.querySelectorAll('[data-i18n-html]')) {
    el.innerHTML = d[el.dataset.i18nHtml];
  }
  for (const b of document.querySelectorAll('.lang')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang));
  }
  if (lastStatus) setStatus(lastStatus.key, lastStatus.tone, lastStatus.arg);
  renderFields();
  syncControls();
  schedule();
}

// ---------------------------------------------------------------- input

function newImage(img) {
  sourceImg = img;
  matte = { img: null, status: 'idle', canvas: null };
  setBusy(false);
}

async function run() {
  const login = els.username.value
    .trim()
    .replace(/^@/, '')
    .replace(/^.*github\.com\//, '')
    .replace(/\/.*$/, '');
  if (!login) {
    setStatus('stNoUser', 'error');
    els.username.focus();
    return;
  }

  const sameUser = profile?.login?.toLowerCase() === login.toLowerCase();
  els.fetchBtn.disabled = true;
  setStatus('stFetching');
  try {
    profile = await fetchProfile(login);
    setStatus('stAvatar');
    const [img, st] = await Promise.all([
      loadImage(profile.avatar_url + '&s=512', true),
      fetchStats(profile.login),
    ]);
    newImage(img);
    stats = st;
    const fresh = deriveFields(profile, stats);
    fields = sameUser ? mergeFields(fresh, fields) : fresh;
    renderFields();
    syncControls();
    render();
    setStatus('stPrinted', 'ok', profile.name || profile.login);
  } catch (e) {
    setStatus(e instanceof AppError ? e.key : 'stImgFail', 'error', e?.arg);
  } finally {
    els.fetchBtn.disabled = false;
  }
}

els.fetchBtn.addEventListener('click', run);
els.username.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') run();
});

els.cols.addEventListener('input', () => {
  COLS[state.output].value = +els.cols.value;
  syncControls();
  schedule();
});

for (const input of [els.zoom, els.panY, els.bright, els.contrast, els.detail, els.sharp]) {
  input.addEventListener('input', () => {
    syncControls();
    schedule();
  });
}

els.cardBg.addEventListener('change', schedule);

els.resetTone.addEventListener('click', () => {
  els.bright.value = String(DEFAULTS.brightness * 100);
  els.contrast.value = String(DEFAULTS.contrast * 100);
  els.detail.value = String(DEFAULTS.detail * 100);
  els.sharp.value = String(DEFAULTS.sharpness * 100);
  syncControls();
  schedule();
});

for (const btn of document.querySelectorAll('.chip[data-opt]')) {
  btn.addEventListener('click', () => {
    const { opt, val } = btn.dataset;
    if (btn.disabled) return;
    state[opt] = val;
    if (opt === 'layout') {
      for (const b of document.querySelectorAll('.chip[data-opt="layout"]')) {
        b.setAttribute('aria-pressed', String(b === btn));
      }
    }
    if (opt === 'output') currentMd = '';
    syncControls();
    render();
  });
}

for (const btn of document.querySelectorAll('.lang')) {
  btn.addEventListener('click', () => {
    state.lang = btn.dataset.lang;
    try {
      localStorage.setItem(LANG_KEY, state.lang);
    } catch {
      // private mode; language just will not persist
    }
    applyLang();
  });
}

els.detailsToggle.addEventListener('click', () => {
  const open = els.detailsToggle.getAttribute('aria-expanded') !== 'true';
  els.detailsToggle.setAttribute('aria-expanded', String(open));
  els.detailsBody.classList.toggle('hidden', !open);
  els.detailsChevron.classList.toggle('-rotate-90', !open);
});

els.addRow.addEventListener('click', () => {
  fields.push(customField());
  renderFields();
  els.detailsToggle.setAttribute('aria-expanded', 'true');
  els.detailsBody.classList.remove('hidden');
  els.detailsChevron.classList.remove('-rotate-90');
  els.fieldList.lastElementChild?.querySelector('input[type=text]')?.focus();
  schedule();
});

els.file.addEventListener('change', async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const url = URL.createObjectURL(f);
  try {
    newImage(await loadImage(url, false));
    if (!profile) {
      profile = { login: els.username.value.trim() || 'user' };
      stats = null;
      fields = [];
      renderFields();
    }
    syncControls();
    render();
    setStatus('stPrinted', 'ok', f.name);
  } catch {
    setStatus('stFileFail', 'error');
  }
  // The object URL stays alive: the segmenter may still need to read the image.
});

// ---------------------------------------------------------------- export

function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const svgBlob = (svg) => new Blob([svg], { type: 'image/svg+xml' });
const slug = () => (profile?.login || 'greenbar').replace(/[^\w.-]+/g, '_');

els.copyBtn.addEventListener('click', async () => {
  if (!currentMd) {
    setStatus('stNeedReadme', 'error');
    return;
  }
  try {
    await navigator.clipboard.writeText(currentMd);
    els.copyBtn.textContent = t().copied;
    setTimeout(() => {
      els.copyBtn.textContent = t().copy;
    }, 1600);
  } catch {
    setStatus('stCopyFail', 'error');
  }
});

els.dlBtn.addEventListener('click', () => {
  if (!currentMd) {
    setStatus('stNeedReadme', 'error');
    return;
  }
  if (state.output === 'text') {
    save(new Blob([currentMd], { type: 'text/markdown;charset=utf-8' }), 'README.md');
    return;
  }
  const zip = makeZip([
    { name: 'README.md', data: currentMd },
    { name: SVG_FILES.dark, data: cardFor(true) },
    { name: SVG_FILES.light, data: cardFor(false) },
  ]);
  save(zip, `greenbar-${slug()}.zip`);
});

els.dlDark.addEventListener('click', () => {
  if (currentMd) save(svgBlob(cardFor(true)), SVG_FILES.dark);
});
els.dlLight.addEventListener('click', () => {
  if (currentMd) save(svgBlob(cardFor(false)), SVG_FILES.light);
});

// ---------------------------------------------------------------- boot

try {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved && T[saved]) state.lang = saved;
} catch {
  // ignore
}

applyLang();

// Glyph shapes are measured from the embedded font; nothing renders before it.
loadFont()
  .catch((e) => console.warn('[greenbar] font failed to load, using fallback:', e))
  .finally(() => {
    resetGlyphs();
    fontReady = true;
    render();
  });
