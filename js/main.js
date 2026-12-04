import {
  TEMPLATES, TEMPLATE_BY_ID, THEMES, THEME_BY_ID, STICKER_GROUPS, STICKER_NAMES,
  stickerSrc, FESTIVALS, FESTIVAL_BY_ID, BRAND_DEFAULTS, BUNDLED_LOGO,
} from './templates.js';
import { renderPost, drawLogo, POST_SIZE, ZOOM_RANGE, cleanText } from './renderer.js';
import { loadPhoto, readImage, grayscale } from './photo.js';

// v2 stores only what the volunteer changed, so new sample defaults always show through.
const STORAGE_KEY = 'jnvs-post-studio/v2';
const LOGO_UPLOAD_EDGE = 512;
const THUMB_PX = 240;
const SVG_NS = 'http://www.w3.org/2000/svg';

const $ = (sel, root = document) => root.querySelector(sel);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mobile = window.matchMedia('(max-width: 859px)');

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of [].concat(children)) if (child != null) node.append(child);
  return node;
}

function icon(id, extra = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', `icon ${extra}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG_NS, 'use');
  use.setAttribute('href', `#i-${id}`);
  svg.append(use);
  return svg;
}

// ---------------------------------------------------------------- state

const freshPost = (t) => ({
  values: { ...t.defaults },
  theme: t.theme,
  stickers: [...t.stickers],
  bw: Boolean(t.blackAndWhite),
  ...(t.presets ? { festival: '' } : {}),
});

const freshTx = () => ({ zoom: 1, px: 0, py: 0 });
// Posts in one photo slot share a photo: every person post shows the same person, while
// festival greetings keep their own (say, a Ganpati idol) instead of borrowing a person's.
const slotOf = (t) => (t.photo ? t.photoSlot || 'person' : null);

const state = {
  templateId: TEMPLATES[0].id,
  posts: Object.fromEntries(TEMPLATES.map((t) => [t.id, freshPost(t)])),
  // logoData holds an uploaded logo (PNG data URL); when empty posts use the association logo (brand.logo).
  brand: { ...BRAND_DEFAULTS, logoData: '', logoName: '' },
  exportOpts: { size: 1080 },
  // photo and tx belong to photoSlot; the other slots wait in photoStash.
  photoSlot: slotOf(TEMPLATES[0]),
  photo: null,
  tx: freshTx(),
};
const photoStash = {};

const template = () => TEMPLATE_BY_ID[state.templateId];
const post = () => state.posts[state.templateId];
const photoActive = () => Boolean(template().photo && state.photo);

function switchPhotoSlot(t) {
  const slot = slotOf(t);
  if (!slot || slot === state.photoSlot) return;
  photoStash[state.photoSlot] = { photo: state.photo, tx: state.tx };
  const next = photoStash[slot] || { photo: null, tx: freshTx() };
  state.photo = next.photo;
  state.tx = next.tx;
  state.photoSlot = slot;
}

function photoFor(t) {
  const slot = slotOf(t);
  if (!slot) return null;
  return slot === state.photoSlot ? { photo: state.photo, tx: state.tx } : photoStash[slot] || null;
}

// Stores a photo change for the slot it was made in, even if the volunteer has since switched post type.
function setSlotPhoto(slot, photo, tx) {
  if (slot === state.photoSlot) {
    state.photo = photo;
    state.tx = tx;
  } else {
    photoStash[slot] = { photo, tx };
  }
}

function restore() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  } catch {
    return;
  }
  if (!saved || typeof saved !== 'object') return;
  if (TEMPLATE_BY_ID[saved.templateId]) state.templateId = saved.templateId;
  for (const t of TEMPLATES) {
    const s = saved.posts?.[t.id];
    if (!s || typeof s !== 'object') continue;
    const p = state.posts[t.id];
    for (const f of t.fields) {
      if (typeof s.values?.[f.id] === 'string') p.values[f.id] = s.values[f.id].slice(0, f.maxLength);
    }
    if (THEME_BY_ID[s.theme]) p.theme = s.theme;
    if (Array.isArray(s.stickers)) p.stickers = s.stickers.filter((id) => STICKER_NAMES[id]).slice(0, t.maxStickers);
    if (typeof s.bw === 'boolean') p.bw = s.bw;
    if (t.presets && FESTIVAL_BY_ID[s.festival]) p.festival = s.festival;
  }
  for (const key of ['name', 'tagline']) {
    if (typeof saved.brand?.[key] === 'string') state.brand[key] = saved.brand[key].slice(0, 80);
  }
  if (typeof saved.brand?.showLogo === 'boolean') state.brand.showLogo = saved.brand.showLogo;
  if (/^data:image\/png;base64,/.test(saved.brand?.logoData || '')) {
    state.brand.logoData = saved.brand.logoData;
    state.brand.logoName = String(saved.brand.logoName || 'Uploaded logo').slice(0, 120);
  }
  if ([1080, 2160].includes(saved.exportOpts?.size)) state.exportOpts.size = saved.exportOpts.size;
}

function snapshot({ withLogo = true } = {}) {
  const posts = {};
  for (const t of TEMPLATES) {
    const p = state.posts[t.id];
    const d = freshPost(t);
    const out = {};
    const values = {};
    for (const f of t.fields) if ((p.values[f.id] ?? '') !== (d.values[f.id] ?? '')) values[f.id] = p.values[f.id] ?? '';
    if (Object.keys(values).length) out.values = values;
    if (p.theme !== d.theme) out.theme = p.theme;
    if (p.stickers.join() !== d.stickers.join()) out.stickers = p.stickers;
    if (p.bw !== d.bw) out.bw = p.bw;
    if ((p.festival || '') !== (d.festival || '')) out.festival = p.festival;
    if (Object.keys(out).length) posts[t.id] = out;
  }
  const brand = {};
  for (const key of Object.keys(BRAND_DEFAULTS)) if (state.brand[key] !== BRAND_DEFAULTS[key]) brand[key] = state.brand[key];
  if (withLogo && state.brand.logoData) {
    brand.logoData = state.brand.logoData;
    brand.logoName = state.brand.logoName;
  }
  return { templateId: state.templateId, posts, brand, exportOpts: state.exportOpts };
}

let saveTimer = 0;
let warnedLogoStorage = false;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot()));
    } catch {
      // Storage is full (usually a large uploaded logo) or unavailable (private browsing).
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot({ withLogo: false })));
        if (state.brand.logoData && !warnedLogoStorage) {
          warnedLogoStorage = true;
          toast('The uploaded logo is too large to remember. It will be used until you close this page.', 'warning');
        }
      } catch {
        // The post still works; it just won't be remembered.
      }
    }
  }, 300);
}

// ---------------------------------------------------------------- images & fonts

const images = new Map();
function image(src, { retry = false } = {}) {
  let entry = images.get(src);
  if (entry && retry && entry.failed) entry = null;
  if (!entry) {
    const img = new Image();
    img.decoding = 'async';
    // Remote images must allow sharing (CORS); otherwise the canvas could not be exported.
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous';
    entry = { img, ready: false, failed: false };
    entry.promise = new Promise((resolve) => {
      img.onload = () => {
        entry.ready = true;
        resolve();
      };
      img.onerror = () => {
        entry.failed = true;
        resolve();
      };
    });
    img.src = src;
    images.set(src, entry);
  }
  return entry;
}

const logoSrc = () => state.brand.logoData || state.brand.logo || BRAND_DEFAULTS.logo;

async function loadLogo() {
  const entry = image(logoSrc());
  await entry.promise;
  if (entry.ready) return entry.img;
  const fallback = image(BUNDLED_LOGO);
  await fallback.promise;
  return fallback.ready ? fallback.img : null;
}

const fontsReady = (document.fonts
  ? Promise.all([400, 600, 700].map((w) => document.fonts.load(`${w} 32px Selawik`)))
  : Promise.resolve()
).catch(() => {});

async function buildModel(id) {
  const t = TEMPLATE_BY_ID[id];
  const p = state.posts[id];
  const stickers = p.stickers.map((s) => image(stickerSrc(s)));
  const facts = Object.entries(t.facts || {}).map(([key, s]) => [key, image(stickerSrc(s))]);
  const [logo] = await Promise.all([loadLogo(), ...stickers.map((e) => e.promise), ...facts.map(([, e]) => e.promise)]);
  const ph = photoFor(t);
  return {
    template: t,
    values: p.values,
    theme: THEME_BY_ID[p.theme] || THEME_BY_ID[t.theme],
    stickers: stickers.filter((e) => e.ready).map((e) => e.img),
    photo: ph?.photo ? { image: p.bw ? grayscale(ph.photo) : ph.photo.image, tx: ph.tx } : null,
    brand: state.brand,
    logo,
    factIcons: Object.fromEntries(facts.map(([key, e]) => [key, e.ready ? e.img : null])),
  };
}

// ---------------------------------------------------------------- elements

const ui = {
  preview: $('#preview'),
  frame: $('#stageFrame'),
  stage: $('#stage'),
  stageCta: $('#stageCta'),
  stageHint: $('#stageHint'),
  tabs: [...document.querySelectorAll('[role="tab"]')],
  panels: $('#panels'),
  typeList: $('#typeList'),
  festivalQuick: $('#festivalQuick'),
  textFields: $('#textFields'),
  sampleNote: $('#sampleNote'),
  photoInput: $('#photoInput'),
  photoUnavailable: $('#photoUnavailable'),
  photoEmpty: $('#photoEmpty'),
  photoEmptyTitle: $('#photoEmptyTitle'),
  photoEmptyText: $('#photoEmptyText'),
  photoLoaded: $('#photoLoaded'),
  photoError: $('#photoError'),
  photoThumb: $('#photoThumb'),
  photoName: $('#photoName'),
  zoom: $('#zoom'),
  bw: $('#bw'),
  themeList: $('#themeList'),
  stickerGroups: $('#stickerGroups'),
  stickerHint: $('#stickerHint'),
  stickerPicks: $('#stickerPicks'),
  picksHint: $('#picksHint'),
  picksStatus: $('#picksStatus'),
  brandName: $('#brandName'),
  brandTagline: $('#brandTagline'),
  showLogo: $('#showLogo'),
  logoField: $('#logoField'),
  logoPreview: $('#logoPreview'),
  logoHint: $('#logoHint'),
  logoError: $('#logoError'),
  logoInput: $('#logoInput'),
  logoDefault: $('#resetLogo'),
  download: $('#downloadBtn'),
  share: $('#shareBtn'),
  copy: $('#copyBtn'),
  menu: $('#exportMenu'),
  menuBtn: $('#exportMenuBtn'),
  toast: $('#toast'),
};

// ---------------------------------------------------------------- rendering

let info = { photo: null, overflow: new Set() };
let frameQueued = false;
let renderSeq = 0;

function requestRender() {
  if (frameQueued) return;
  frameQueued = true;
  requestAnimationFrame(() => {
    frameQueued = false;
    drawPreview();
  });
}

async function drawPreview() {
  const seq = ++renderSeq;
  await fontsReady;
  const model = await buildModel(state.templateId);
  if (seq !== renderSeq) return;
  const canvas = ui.preview;
  info = renderPost(canvas.getContext('2d'), canvas.width / POST_SIZE, model);
  ui.frame.classList.remove('is-loading');
  syncAfterRender();
  queueThumb(state.templateId, 300);
}

const thumbs = new Map();
const thumbTimers = new Map();
function queueThumb(id, delay = 0) {
  clearTimeout(thumbTimers.get(id));
  thumbTimers.set(id, setTimeout(async () => {
    await fontsReady;
    const canvas = thumbs.get(id);
    if (!canvas) return;
    renderPost(canvas.getContext('2d'), canvas.width / POST_SIZE, await buildModel(id));
  }, delay));
}
const queueAllThumbs = (delay = 0) => TEMPLATES.forEach((t, i) => queueThumb(t.id, delay + i * 16));

// Grow-only backing store so the preview stays sharp on high-density screens.
new ResizeObserver(([entry]) => {
  const needed = clamp(Math.round(entry.contentRect.width * (window.devicePixelRatio || 1)), 540, 2160);
  if (needed > ui.preview.width + 8) {
    ui.preview.width = needed;
    ui.preview.height = needed;
    requestRender();
  }
}).observe(ui.frame);

function describePost() {
  const t = template();
  const v = post().values;
  const subject = cleanText(v.name || v.headline);
  return `${t.label} post${subject ? `: ${subject}` : ''}${photoActive() ? ', with photo' : ''}`;
}

function syncAfterRender() {
  const t = template();
  ui.textFields.querySelectorAll('[data-field]').forEach((field) => {
    const over = info.overflow.has(field.dataset.field);
    setWarning(field, over);
  });
  [[ui.brandName, 'brandName'], [ui.brandTagline, 'brandTagline']].forEach(([input, key]) => {
    setWarning(input.closest('.field'), info.overflow.has(key));
  });

  const seal = info.photo;
  // An optional photo never gets a prompt over the post: the festival sticker stays visible.
  const showCta = Boolean(t.photo && !t.photoOptional && !state.photo && seal);
  ui.stageCta.hidden = !showCta;
  if (showCta) {
    ui.stageCta.style.left = `${(seal.cx / POST_SIZE) * 100}%`;
    ui.stageCta.style.top = `${((seal.cy + seal.r * 0.62) / POST_SIZE) * 100}%`;
  }
  const active = photoActive();
  ui.preview.tabIndex = active ? 0 : -1;
  ui.preview.setAttribute('aria-label', describePost());
  ui.stage.classList.toggle('has-photo', active);
  ui.stageHint.textContent = active
    ? (mobile.matches ? 'Drag the photo to move it. Pinch to zoom.' : 'Drag the photo to move it. Scroll or use the arrow keys to adjust.')
    : '';
}

function setWarning(field, on) {
  if (!field) return;
  const warn = field.querySelector('.field__warn');
  const control = field.querySelector('.input');
  if (!warn || !control) return;
  warn.hidden = !on;
  const ids = (control.getAttribute('aria-describedby') || '').split(' ').filter((id) => id && id !== warn.id);
  if (on) ids.push(warn.id);
  if (ids.length) control.setAttribute('aria-describedby', ids.join(' '));
  else control.removeAttribute('aria-describedby');
}

function changed() {
  requestRender();
  scheduleSave();
}

// ---------------------------------------------------------------- tabs

function selectTab(id, focus = false) {
  ui.tabs.forEach((tab) => {
    const on = tab.dataset.tab === id;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    if (on && focus) tab.focus();
  });
  document.querySelectorAll('[role="tabpanel"]').forEach((panel) => {
    panel.hidden = panel.id !== `panel-${id}`;
  });
  ui.panels.scrollTop = 0;
}

ui.tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab.dataset.tab));
  tab.addEventListener('keydown', (e) => {
    const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ui.tabs.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = ui.tabs[(keys[e.key] + ui.tabs.length) % ui.tabs.length];
    selectTab(next.dataset.tab, true);
  });
});

// ---------------------------------------------------------------- post type

function buildTypeList() {
  for (const t of TEMPLATES) {
    const input = el('input', { type: 'radio', name: 'post-type', value: t.id, class: 'sr-only' });
    const canvas = el('canvas', { width: THUMB_PX, height: THUMB_PX, 'aria-hidden': 'true' });
    thumbs.set(t.id, canvas);
    input.addEventListener('change', () => selectTemplate(t.id));
    ui.typeList.append(el('label', { class: 'type-option' }, [input, canvas, el('span', { text: t.label })]));
  }
}

function selectTemplate(id) {
  state.templateId = id;
  switchPhotoSlot(template());
  const radio = ui.typeList.querySelector(`input[value="${id}"]`);
  if (radio) radio.checked = true;
  buildTextFields();
  syncPhotoPanel();
  syncThemes();
  buildStickerHint();
  syncStickers();
  syncFestivalPickers();
  ui.frame.classList.remove('is-switching');
  void ui.frame.offsetWidth;
  ui.frame.classList.add('is-switching');
  changed();
}

// ---------------------------------------------------------------- festival templates

const FESTIVAL_TEMPLATE = TEMPLATES.find((t) => t.presets === 'festivals');

// A greeting remembers the festival template it started from, so it stays selected through small edits.
// Every greeting starts as custom text ('').
const currentFestival = (t, p) => (t.presets === 'festivals' ? FESTIVAL_BY_ID[p.festival] || null : null);

const festivalOptions = () => [
  el('option', { value: '', text: 'Custom' }),
  ...FESTIVALS.map((f) => el('option', { value: f.id, text: f.label })),
];

// Works from any post type: it switches to Festival greetings, and Undo goes back to where the volunteer was.
function applyFestival(f, message = `${f.label} template applied.`) {
  const from = state.templateId;
  state.templateId = FESTIVAL_TEMPLATE.id;
  const next = { ...structuredClone(post()), values: { ...f.values }, stickers: [...f.stickers], theme: f.theme, festival: f.id };
  replacePost(next, message, { returnTo: from });
}

// Choosing Custom keeps the post as it is; it just stops being tied to a festival template.
function chooseFestival(id) {
  const f = FESTIVAL_BY_ID[id];
  if (f) {
    applyFestival(f);
    return;
  }
  if (!currentFestival(template(), post())) return;
  post().festival = '';
  syncFestivalPickers();
  scheduleSave();
}

function syncFestivalPickers() {
  const id = currentFestival(template(), post())?.id || '';
  ui.festivalQuick.value = id;
  const picker = $('#festival');
  if (picker) picker.value = id;
}

function buildFestivalQuick() {
  ui.festivalQuick.replaceChildren(...festivalOptions());
  ui.festivalQuick.addEventListener('change', () => chooseFestival(ui.festivalQuick.value));
}

// ---------------------------------------------------------------- text

// Preset greetings are finished text, so only posts with real sample details carry the warning.
const hasSample = () => {
  const t = template();
  if (t.presets) return false;
  return t.fields.some((f) => {
    const sample = t.defaults[f.id];
    return sample && post().values[f.id] === sample;
  });
};

function updateSampleNote() {
  ui.sampleNote.hidden = !hasSample();
}

function autoGrow(area) {
  area.style.height = 'auto';
  area.style.height = `${area.scrollHeight + 2}px`;
}

function festivalPicker(t, p) {
  if (t.presets !== 'festivals') return null;
  const select = el('select', { id: 'festival', class: 'input select', 'aria-describedby': 'festival-hint' }, festivalOptions());
  select.value = currentFestival(t, p)?.id || '';
  select.addEventListener('change', () => {
    chooseFestival(select.value);
    $('#festival')?.focus();
  });
  return el('div', { class: 'field field--picker' }, [
    el('label', { for: 'festival', text: 'Festival template' }),
    select,
    el('p', { class: 'field__hint', id: 'festival-hint', text: 'Fills in the greeting, stickers and colours. You can still change everything.' }),
  ]);
}

function buildTextFields() {
  const t = template();
  const p = post();
  const picker = festivalPicker(t, p);
  const fields = t.fields.map((f) => {
    const id = `field-${f.id}`;
    const attrs = {
      id, class: 'input', maxlength: f.maxLength, placeholder: f.placeholder, autocomplete: 'off', spellcheck: 'true',
    };
    const control = f.kind === 'para'
      ? el('textarea', { ...attrs, rows: 3 })
      : el('input', { ...attrs, type: 'text', enterkeyhint: 'next' });
    control.value = p.values[f.id] ?? '';
    const hint = f.hint ? el('p', { class: 'field__hint', id: `${id}-hint`, text: f.hint }) : null;
    if (hint) control.setAttribute('aria-describedby', hint.id);
    const warn = el('p', { class: 'field__warn', id: `${id}-warn`, hidden: true }, [
      icon('error', 'icon--16'), 'Too long to fit, so the post shows a shortened version.',
    ]);
    control.addEventListener('input', () => {
      p.values[f.id] = control.value;
      if (f.kind === 'para') autoGrow(control);
      updateSampleNote();
      changed();
    });
    return el('div', { class: 'field', 'data-field': f.id }, [el('label', { for: id, text: f.label }), control, hint, warn]);
  });
  ui.textFields.replaceChildren(...[picker, ...fields].filter(Boolean));
  ui.textFields.querySelectorAll('textarea').forEach((a) => requestAnimationFrame(() => autoGrow(a)));
  updateSampleNote();
}

// returnTo: the post type Undo goes back to (a festival template can switch type as it applies).
function replacePost(next, message, { returnTo = state.templateId } = {}) {
  const id = state.templateId;
  const before = structuredClone(state.posts[id]);
  state.posts[id] = next;
  selectTemplate(id);
  queueThumb(id);
  toast(message, 'info', {
    label: 'Undo',
    run: () => {
      state.posts[id] = before;
      selectTemplate(returnTo);
      queueThumb(id);
    },
  });
}

$('#clearText').addEventListener('click', () => {
  const next = structuredClone(post());
  Object.keys(next.values).forEach((k) => { next.values[k] = ''; });
  if (next.festival) next.festival = '';
  replacePost(next, 'Text cleared.');
  ui.textFields.querySelector('[data-field] .input')?.focus();
});

// Starts the current post over: text, colours, stickers and its photo. A greeting made from a festival
// template goes back to that template. Undo brings all of it back, photo included.
function resetPost() {
  const t = template();
  const id = state.templateId;
  const slot = slotOf(t);
  const ph = slot ? photoFor(t) : null;
  const before = { post: structuredClone(state.posts[id]), photo: ph?.photo ? { photo: ph.photo, tx: { ...ph.tx } } : null };
  const f = currentFestival(t, post());
  state.posts[id] = f
    ? { ...freshPost(t), values: { ...f.values }, stickers: [...f.stickers], theme: f.theme, festival: f.id }
    : freshPost(t);
  if (before.photo) setSlotPhoto(slot, null, freshTx());
  selectTemplate(id);
  queueAllThumbs(100);
  toast(f ? `Post reset to the ${f.label} template.` : 'Post reset to the sample.', 'info', {
    label: 'Undo',
    run: () => {
      state.posts[id] = before.post;
      if (before.photo) setSlotPhoto(slot, before.photo.photo, before.photo.tx);
      selectTemplate(id);
      queueAllThumbs(100);
    },
  });
}

$('#resetPost').addEventListener('click', resetPost);
$('#resetBtn').addEventListener('click', resetPost);

// ---------------------------------------------------------------- photo

function syncPhotoPanel() {
  const t = template();
  ui.photoUnavailable.hidden = Boolean(t.photo);
  ui.photoEmpty.hidden = !t.photo || Boolean(state.photo);
  ui.photoLoaded.hidden = !t.photo || !state.photo;
  if (!t.photo) ui.photoError.hidden = true;
  ui.photoEmptyTitle.textContent = t.photoOptional ? 'Add a photo (optional)' : 'Add a photo of the person';
  ui.photoEmptyText.textContent = t.photoOptional
    ? `${t.photoHint} It appears in a circle with the stickers around it, and stays on this device.`
    : 'A clear, front-facing photo works best. It stays on this device and is never uploaded.';
  if (state.photo) {
    ui.photoThumb.style.backgroundImage = `url("${state.photo.thumb}")`;
    ui.photoName.textContent = state.photo.name;
    ui.zoom.value = String(state.tx.zoom);
    syncZoomFill();
  }
  ui.bw.checked = post().bw;
}

function syncZoomFill() {
  const pct = ((state.tx.zoom - ZOOM_RANGE.min) / (ZOOM_RANGE.max - ZOOM_RANGE.min)) * 100;
  ui.zoom.style.setProperty('--fill', `${pct}%`);
}

function showPhotoError(message) {
  ui.photoError.hidden = !message;
  ui.photoError.querySelector('span').textContent = message;
}

async function usePhotoFile(file) {
  if (!file) return;
  if (!template().photo) {
    toast(`${template().label} posts don’t include a photo.`, 'error');
    return;
  }
  showPhotoError('');
  const slot = state.photoSlot;
  const optional = template().photoOptional;
  try {
    const photo = await loadPhoto(file);
    setSlotPhoto(slot, photo, { zoom: 1, px: 0, py: photo.portrait ? 0.35 : 0 });
    syncPhotoPanel();
    requestRender();
    queueAllThumbs(200);
    toast(optional ? 'Photo added. Drag it in the preview to position it.' : 'Photo added. Drag it in the preview to frame the face.');
  } catch (err) {
    const message = err.code === 'type'
      ? 'That file isn’t a photo. Choose a JPG, PNG or WebP image.'
      : 'This photo couldn’t be opened. Try a JPG or PNG, or use a screenshot of it.';
    showPhotoError(message);
    selectTab('photo');
  }
}

function openPicker() {
  ui.photoInput.value = '';
  ui.photoInput.click();
}

ui.photoInput.addEventListener('change', () => usePhotoFile(ui.photoInput.files?.[0]));
$('#choosePhoto').addEventListener('click', openPicker);
$('#replacePhoto').addEventListener('click', openPicker);
ui.stageCta.addEventListener('click', openPicker);
$('#removePhoto').addEventListener('click', () => {
  const slot = state.photoSlot;
  const before = { photo: state.photo, tx: { ...state.tx } };
  state.photo = null;
  syncPhotoPanel();
  requestRender();
  queueAllThumbs(100);
  toast('Photo removed.', 'info', {
    label: 'Undo',
    run: () => {
      setSlotPhoto(slot, before.photo, before.tx);
      syncPhotoPanel();
      requestRender();
      queueAllThumbs(100);
    },
  });
});
$('#resetPhoto').addEventListener('click', () => {
  state.tx = { zoom: 1, px: 0, py: state.photo?.portrait ? 0.35 : 0 };
  syncPhotoPanel();
  requestRender();
});

function setZoom(z) {
  state.tx.zoom = clamp(z, ZOOM_RANGE.min, ZOOM_RANGE.max);
  ui.zoom.value = String(state.tx.zoom);
  syncZoomFill();
  requestRender();
}
ui.zoom.min = String(ZOOM_RANGE.min);
ui.zoom.max = String(ZOOM_RANGE.max);
ui.zoom.addEventListener('input', () => setZoom(Number(ui.zoom.value)));
ui.bw.addEventListener('change', () => {
  post().bw = ui.bw.checked;
  changed();
});

function pan(dx, dy) {
  const g = info.photo;
  if (!g) return;
  if (g.maxX > 0) state.tx.px = clamp(state.tx.px + dx / g.maxX, -1, 1);
  if (g.maxY > 0) state.tx.py = clamp(state.tx.py + dy / g.maxY, -1, 1);
  requestRender();
}

const toPost = (e) => {
  const r = ui.preview.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * POST_SIZE, y: ((e.clientY - r.top) / r.height) * POST_SIZE };
};
const overPhoto = (p) => {
  const g = info.photo;
  return Boolean(photoActive() && g && !g.empty && Math.hypot(p.x - g.cx, p.y - g.cy) <= g.r);
};

const pointers = new Map();
let pinch = null;

ui.preview.addEventListener('pointerdown', (e) => {
  const p = toPost(e);
  if (!pointers.size && !overPhoto(p)) return;
  if (!photoActive()) return;
  e.preventDefault();
  ui.preview.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, p);
  ui.preview.style.cursor = 'grabbing';
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom: state.tx.zoom };
  }
});

ui.preview.addEventListener('pointermove', (e) => {
  const p = toPost(e);
  if (!pointers.has(e.pointerId)) {
    ui.preview.style.cursor = overPhoto(p) ? 'grab' : '';
    return;
  }
  const last = pointers.get(e.pointerId);
  pointers.set(e.pointerId, p);
  if (pointers.size === 1) {
    pan(p.x - last.x, p.y - last.y);
  } else if (pinch) {
    const [a, b] = [...pointers.values()];
    setZoom(pinch.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.dist));
    pan((p.x - last.x) / 2, (p.y - last.y) / 2);
  }
});

function endPointer(e) {
  if (!pointers.delete(e.pointerId)) return;
  if (pointers.size < 2) pinch = null;
  if (!pointers.size) ui.preview.style.cursor = 'grab';
}
ui.preview.addEventListener('pointerup', endPointer);
ui.preview.addEventListener('pointercancel', endPointer);

// Stop the page from scrolling only when a touch starts on the photo itself.
ui.preview.addEventListener('touchstart', (e) => {
  if (pointers.size || overPhoto(toPost(e.touches[0]))) e.preventDefault();
}, { passive: false });

ui.preview.addEventListener('wheel', (e) => {
  if (!overPhoto(toPost(e))) return;
  e.preventDefault();
  setZoom(state.tx.zoom * Math.exp(-e.deltaY * 0.0015));
}, { passive: false });

ui.preview.addEventListener('keydown', (e) => {
  if (!photoActive()) return;
  const step = e.shiftKey ? 24 : 8;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[e.key]) {
    e.preventDefault();
    pan(...moves[e.key]);
  } else if (e.key === '+' || e.key === '=') {
    e.preventDefault();
    setZoom(state.tx.zoom * 1.1);
  } else if (e.key === '-') {
    e.preventDefault();
    setZoom(state.tx.zoom / 1.1);
  }
});

function firstImageFile(list) {
  return [...(list || [])].find((f) => f.type.startsWith('image/') || !f.type);
}

for (const zone of [ui.frame, ui.photoEmpty]) {
  zone.addEventListener('dragover', (e) => {
    if (!template().photo || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    zone.classList.add('is-over');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('is-over'));
  zone.addEventListener('drop', (e) => {
    zone.classList.remove('is-over');
    const file = firstImageFile(e.dataTransfer.files);
    if (!file) return;
    e.preventDefault();
    usePhotoFile(file);
  });
}

document.addEventListener('paste', (e) => {
  const file = firstImageFile(e.clipboardData?.files);
  if (!file || !template().photo) return;
  e.preventDefault();
  usePhotoFile(file);
});

// ---------------------------------------------------------------- style

function swatchBackground(theme) {
  const [a, b, c, d] = theme.blobs;
  return [
    `radial-gradient(circle at 28% 30%, ${a} 0 22%, transparent 62%)`,
    `radial-gradient(circle at 78% 72%, ${b} 0 20%, transparent 60%)`,
    `radial-gradient(circle at 22% 82%, ${c} 0 16%, transparent 56%)`,
    `radial-gradient(circle at 80% 18%, ${d} 0 14%, transparent 52%)`,
    theme.base,
  ].join(', ');
}

function buildThemes() {
  for (const theme of THEMES) {
    const input = el('input', { type: 'radio', name: 'theme', value: theme.id, class: 'sr-only' });
    input.addEventListener('change', () => {
      post().theme = theme.id;
      changed();
    });
    const dot = theme.gradient ? `linear-gradient(135deg, ${theme.gradient.join(', ')})` : theme.accent;
    const chip = el('span', { class: 'swatch__chip', style: `background:${swatchBackground(theme)}` }, [
      el('span', { class: 'swatch__dot', style: `background:${dot}` }),
    ]);
    ui.themeList.append(el('label', { class: 'swatch' }, [input, chip, el('span', { class: 'swatch__name', text: theme.name })]));
  }
}

function syncThemes() {
  const radio = ui.themeList.querySelector(`input[value="${post().theme}"]`);
  if (radio) radio.checked = true;
}

function buildStickers() {
  for (const group of STICKER_GROUPS) {
    const grid = el('div', { class: 'stickers', role: 'group', 'aria-label': group.label });
    for (const id of group.items) {
      const button = el('button', {
        type: 'button', class: 'sticker', 'data-sticker': id, 'aria-pressed': 'false', title: STICKER_NAMES[id],
      }, [
        el('img', { src: stickerSrc(id), alt: STICKER_NAMES[id], loading: 'lazy', width: 32, height: 32 }),
        el('span', { class: 'sticker__badge', 'aria-hidden': 'true' }),
      ]);
      button.addEventListener('click', () => toggleSticker(id));
      grid.append(button);
    }
    ui.stickerGroups.append(el('div', { class: 'sticker-group' }, [el('p', { class: 'sticker-group__label', text: group.label }), grid]));
  }
}

function buildStickerHint() {
  const t = template();
  const hints = {
    person: 'Pick up to 3. Without a photo, the first one fills the photo circle.',
    text: t.photo
      ? 'Pick up to 3. The first one fills the circle on the right and the others sit around it; with a photo, they all sit around it.'
      : 'Pick up to 3. The first one fills the circle on the right; the others sit around it.',
    greeting: 'Pick up to 3. The first is drawn largest, the others beside it; with a photo, they sit around it. Picking a festival template chooses them for you.',
  };
  ui.stickerHint.textContent = hints[t.layout];
}

function toggleSticker(id) {
  const t = template();
  const p = post();
  const at = p.stickers.indexOf(id);
  if (at >= 0) p.stickers.splice(at, 1);
  else if (t.maxStickers === 1) p.stickers = [id];
  else if (p.stickers.length >= t.maxStickers) {
    toast(`You can use up to ${t.maxStickers} stickers. Remove one above to add another.`, 'error');
    return;
  } else p.stickers.push(id);
  syncStickers();
  changed();
}

function syncStickers() {
  const p = post();
  const numbered = template().maxStickers > 1;
  ui.stickerGroups.querySelectorAll('.sticker').forEach((button) => {
    const order = p.stickers.indexOf(button.dataset.sticker);
    button.setAttribute('aria-pressed', String(order >= 0));
    button.querySelector('.sticker__badge').textContent = order >= 0 && numbered ? String(order + 1) : '';
  });
  renderPicks();
}

// ---------------------------------------------------------------- selected stickers

// The chosen stickers in order, above the catalog: drag (or use the arrow keys) to reorder, × to remove.
function renderPicks() {
  const t = template();
  const ids = post().stickers;
  const numbered = t.maxStickers > 1;
  const items = ids.map((id, i) => {
    const name = STICKER_NAMES[id];
    return el('li', { class: 'pick' }, [
      el('button', {
        type: 'button', class: 'pick__body', 'data-index': i,
        'aria-label': numbered ? `${name}, ${i + 1} of ${ids.length}` : name,
      }, [
        el('img', { src: stickerSrc(id), alt: '', width: 40, height: 40, draggable: 'false' }),
        numbered ? el('span', { class: 'pick__num', 'aria-hidden': 'true', text: String(i + 1) }) : null,
      ]),
      el('button', { type: 'button', class: 'pick__remove', 'data-index': i, 'aria-label': `Remove ${name}`, title: 'Remove' }, [icon('dismiss', 'icon--12')]),
    ]);
  });
  for (let i = ids.length; i < t.maxStickers; i += 1) {
    items.push(el('li', { class: 'pick pick--empty', 'aria-hidden': 'true', text: numbered ? String(i + 1) : '' }));
  }
  ui.stickerPicks.replaceChildren(...items);
  const left = t.maxStickers - ids.length;
  ui.picksHint.textContent = !ids.length ? 'None selected yet. Pick from the list below.'
    : ids.length > 1 ? 'Drag to change the order.'
      : left ? `Pick up to ${left} more below.` : '';
}

function announce(message) {
  ui.picksStatus.textContent = '';
  requestAnimationFrame(() => { ui.picksStatus.textContent = message; });
}

const pickBodies = () => [...ui.stickerPicks.querySelectorAll('.pick__body')];

function moveSticker(from, to, { focus = false } = {}) {
  const ids = post().stickers;
  if (to < 0 || to >= ids.length || from === to) return;
  const [id] = ids.splice(from, 1);
  ids.splice(to, 0, id);
  syncStickers();
  changed();
  announce(`${STICKER_NAMES[id]} moved to place ${to + 1} of ${ids.length}.`);
  if (focus) pickBodies()[to]?.focus();
}

function removeStickerAt(index) {
  const ids = post().stickers;
  const [id] = ids.splice(index, 1);
  syncStickers();
  changed();
  announce(`${STICKER_NAMES[id]} removed.`);
  const bodies = pickBodies();
  (bodies[Math.min(index, bodies.length - 1)] || ui.stickerPicks).focus();
}

let pickDrag = null;

function endPickDrag(commit) {
  const d = pickDrag;
  if (!d) return;
  pickDrag = null;
  ui.stickerPicks.classList.remove('is-sorting');
  if (d.active && commit && d.target !== d.index) {
    moveSticker(d.index, d.target);
    return;
  }
  d.items.forEach((item) => { item.style.transform = ''; });
  d.li.classList.remove('is-dragging');
}

function initPicks() {
  const list = ui.stickerPicks;
  list.addEventListener('click', (e) => {
    const remove = e.target.closest('.pick__remove');
    if (remove) removeStickerAt(Number(remove.dataset.index));
  });
  list.addEventListener('keydown', (e) => {
    const body = e.target.closest('.pick__body');
    if (!body) return;
    const i = Number(body.dataset.index);
    const n = post().stickers.length;
    const to = { ArrowLeft: i - 1, ArrowUp: i - 1, ArrowRight: i + 1, ArrowDown: i + 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      moveSticker(i, to, { focus: true });
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      removeStickerAt(i);
    }
  });
  // Horizontal drag reorders. Touch keeps vertical swipes for scrolling the panel (touch-action: pan-y).
  list.addEventListener('pointerdown', (e) => {
    const body = e.target.closest('.pick__body');
    if (!body || pickDrag || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const items = [...list.querySelectorAll('.pick:not(.pick--empty)')];
    if (items.length < 2) return;
    body.setPointerCapture(e.pointerId);
    pickDrag = {
      li: body.parentElement, items, index: Number(body.dataset.index), id: e.pointerId,
      x0: e.clientX, y0: e.clientY, active: false,
      step: items[1].getBoundingClientRect().left - items[0].getBoundingClientRect().left,
    };
    pickDrag.target = pickDrag.index;
  });
  list.addEventListener('pointermove', (e) => {
    const d = pickDrag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0;
    if (!d.active) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(e.clientY - d.y0) > Math.abs(dx)) {
        endPickDrag(false);
        return;
      }
      d.active = true;
      d.li.classList.add('is-dragging');
      list.classList.add('is-sorting');
    }
    const n = d.items.length;
    const x = clamp(dx, -d.index * d.step, (n - 1 - d.index) * d.step);
    d.li.style.transform = `translateX(${x}px)`;
    const target = clamp(Math.round(d.index + x / d.step), 0, n - 1);
    if (target === d.target) return;
    d.target = target;
    d.items.forEach((item, i) => {
      if (item === d.li) return;
      let shift = 0;
      if (d.index < target && i > d.index && i <= target) shift = -d.step;
      if (d.index > target && i < d.index && i >= target) shift = d.step;
      item.style.transform = shift ? `translateX(${shift}px)` : '';
    });
  });
  list.addEventListener('pointerup', (e) => {
    if (pickDrag && e.pointerId === pickDrag.id) endPickDrag(true);
  });
  list.addEventListener('pointercancel', (e) => {
    if (pickDrag && e.pointerId === pickDrag.id) endPickDrag(false);
  });
}

function initBrandFields() {
  ui.brandName.value = state.brand.name;
  ui.brandTagline.value = state.brand.tagline;
  ui.showLogo.checked = state.brand.showLogo;
  ui.logoField.hidden = !state.brand.showLogo;
  ui.showLogo.addEventListener('change', () => {
    state.brand.showLogo = ui.showLogo.checked;
    ui.logoField.hidden = !state.brand.showLogo;
    changed();
    queueAllThumbs(100);
  });
  for (const [input, key] of [[ui.brandName, 'name'], [ui.brandTagline, 'tagline']]) {
    input.addEventListener('input', () => {
      state.brand[key] = input.value;
      changed();
      queueAllThumbs(400);
    });
  }
  refreshLogo({ initial: true });
}
$('#resetBrand').addEventListener('click', () => {
  state.brand.name = BRAND_DEFAULTS.name;
  state.brand.tagline = BRAND_DEFAULTS.tagline;
  ui.brandName.value = state.brand.name;
  ui.brandTagline.value = state.brand.tagline;
  changed();
  queueAllThumbs(100);
});

// ---------------------------------------------------------------- logo

function showLogoError(message) {
  ui.logoError.hidden = !message;
  ui.logoError.querySelector('span').textContent = message;
}

function drawLogoPreview(img) {
  const canvas = ui.logoPreview;
  const size = canvas.width;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.clip();
  if (img) drawLogo(ctx, img, size / 2, size / 2, size * 0.96, 1);
  ctx.restore();
}

async function refreshLogo({ initial = false } = {}) {
  const src = logoSrc();
  await image(src).promise;
  if (src !== logoSrc()) return;
  showLogoError('');
  drawLogoPreview(await loadLogo());
  ui.logoHint.textContent = state.brand.logoData
    ? `Using the uploaded file ${state.brand.logoName}.`
    : 'Using the association logo.';
  ui.logoDefault.disabled = !state.brand.logoData;
  if (initial) return;
  changed();
  queueAllThumbs(100);
}

$('#uploadLogo').addEventListener('click', () => {
  ui.logoInput.value = '';
  ui.logoInput.click();
});
ui.logoInput.addEventListener('change', async () => {
  const file = ui.logoInput.files?.[0];
  if (!file) return;
  try {
    const canvas = await readImage(file, LOGO_UPLOAD_EDGE);
    state.brand.logoData = canvas.toDataURL('image/png');
    state.brand.logoName = file.name || 'logo';
    await refreshLogo();
    toast('Logo updated on every post.', 'success');
  } catch (err) {
    showLogoError(err.code === 'type'
      ? 'That file isn’t an image. Choose a PNG, JPG, SVG or WebP logo.'
      : 'This file couldn’t be opened. Try a PNG or JPG version of the logo.');
  }
});

ui.logoDefault.addEventListener('click', () => {
  state.brand.logo = BRAND_DEFAULTS.logo;
  state.brand.logoData = '';
  state.brand.logoName = '';
  refreshLogo();
});

// ---------------------------------------------------------------- export

function fileName() {
  const t = template();
  const v = post().values;
  const slug = cleanText(v.name || v.headline || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `jnvs-${t.id}${slug ? `-${slug}` : ''}.png`;
}

// Always PNG: lossless, so text and stickers stay crisp after apps recompress the image.
async function renderBlob() {
  await fontsReady;
  const size = state.exportOpts.size;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  renderPost(canvas.getContext('2d'), size / POST_SIZE, await buildModel(state.templateId));
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('empty'))), 'image/png');
  });
}

function exportError(err) {
  if (err?.name === 'SecurityError') {
    return 'The browser blocked the image because the app was opened as a file. Open it from draft.jnvsitamarhi.org or a local web server.';
  }
  return 'The image couldn’t be created. Try again, or choose the 1080 px size.';
}

function setBusy(button, busy) {
  button.disabled = busy;
  button.setAttribute('aria-busy', String(busy));
}

async function download() {
  setBusy(ui.download, true);
  try {
    const blob = await renderBlob();
    const name = fileName();
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    if (hasSample()) toast(`Saved ${name}. It still contains sample text.`, 'warning');
    else toast(`Saved ${name}`, 'success');
  } catch (err) {
    toast(exportError(err), 'error');
  } finally {
    setBusy(ui.download, false);
  }
}

let shareJob = null;
async function share() {
  setBusy(ui.share, true);
  try {
    const blob = await (shareJob || renderBlob());
    const file = new File([blob], fileName(), { type: blob.type });
    if (!navigator.canShare?.({ files: [file] })) throw new Error('unsupported');
    await navigator.share({ files: [file], title: template().label });
  } catch (err) {
    if (err?.name !== 'AbortError') {
      toast(err?.message === 'unsupported' ? 'This device can’t share images. Use Download instead.' : exportError(err), 'error');
    }
  } finally {
    shareJob = null;
    setBusy(ui.share, false);
  }
}

async function copyImage() {
  closeMenu();
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': renderBlob() })]);
    toast('Image copied. Paste it into a chat or post.', 'success');
  } catch (err) {
    toast(err?.name === 'SecurityError' && location.protocol === 'file:' ? exportError(err) : 'Copying images isn’t allowed here. Use Download instead.', 'error');
  }
}

ui.download.addEventListener('click', download);
ui.share.addEventListener('pointerdown', () => {
  shareJob ??= renderBlob();
});
ui.share.addEventListener('click', share);
ui.copy.addEventListener('click', copyImage);
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    if (!ui.download.disabled) download();
  }
});

const canShareFiles = (() => {
  try {
    return Boolean(navigator.canShare?.({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' })] }));
  } catch {
    return false;
  }
})();
// Sharing straight to an app is for phones and tablets; on a desktop the image is downloaded instead.
const touchFirst = window.matchMedia('(pointer: coarse)');
const syncShare = () => { ui.share.hidden = !(canShareFiles && touchFirst.matches); };
syncShare();
touchFirst.addEventListener('change', syncShare);
ui.copy.hidden = !(navigator.clipboard?.write && typeof ClipboardItem !== 'undefined');

function initExportMenu() {
  for (const input of ui.menu.querySelectorAll('input[name="size"]')) {
    input.checked = input.value === String(state.exportOpts.size);
    input.addEventListener('change', () => {
      state.exportOpts.size = Number(input.value);
      scheduleSave();
    });
  }
}

const supportsPopover = Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover');
function placeMenu() {
  const r = ui.menuBtn.getBoundingClientRect();
  const width = ui.menu.offsetWidth || 296;
  ui.menu.style.top = `${Math.round(r.bottom + 6)}px`;
  // Lined up with the button's right edge, but never past either edge of the screen.
  ui.menu.style.right = `${Math.round(clamp(window.innerWidth - r.right, 8, Math.max(8, window.innerWidth - width - 8)))}px`;
}
function closeMenu() {
  if (supportsPopover) {
    if (ui.menu.matches(':popover-open')) ui.menu.hidePopover();
  } else {
    ui.menu.hidden = true;
    ui.menuBtn.setAttribute('aria-expanded', 'false');
  }
}
if (supportsPopover) {
  ui.menu.addEventListener('beforetoggle', (e) => {
    if (e.newState === 'open') placeMenu();
    ui.menuBtn.setAttribute('aria-expanded', String(e.newState === 'open'));
  });
} else {
  ui.menuBtn.removeAttribute('popovertarget');
  ui.menu.removeAttribute('popover');
  ui.menu.hidden = true;
  ui.menuBtn.addEventListener('click', () => {
    const open = ui.menu.hidden;
    if (open) placeMenu();
    ui.menu.hidden = !open;
    ui.menuBtn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!ui.menu.hidden && !ui.menu.contains(e.target) && !ui.menuBtn.contains(e.target)) closeMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });
}

// ---------------------------------------------------------------- toast

let toastTimer = 0;
let toastClear = 0;
let toastReturn = null;
let swipe = null;
const toastOpen = () => ui.toast.classList.contains('is-open');

function toast(message, tone = 'info', action = null) {
  clearTimeout(toastTimer);
  clearTimeout(toastClear);
  swipe = null;
  const icons = { success: 'success', error: 'error', warning: 'error', info: 'success' };
  const children = [icon(icons[tone], 'icon--16'), el('span', { class: 'toast__text', text: message })];
  if (action) {
    children.push(el('button', {
      type: 'button',
      class: 'toast__action',
      text: action.label,
      onclick: () => {
        action.run();
        hideToast();
      },
    }));
  }
  children.push(el('button', { type: 'button', class: 'toast__close', 'aria-label': 'Dismiss', title: 'Dismiss', onclick: () => hideToast() }, [icon('dismiss-16', 'icon--16')]));
  ui.toast.replaceChildren(el('div', { class: `toast__card toast__card--${tone}` }, children));
  ui.toast.classList.add('is-open');
  toastTimer = setTimeout(hideToast, action ? 7000 : 4200);
}

function hideToast() {
  clearTimeout(toastTimer);
  if (!toastOpen()) return;
  ui.toast.classList.remove('is-open');
  if (ui.toast.contains(document.activeElement)) {
    if (toastReturn?.isConnected) toastReturn.focus({ preventScroll: true });
    else document.activeElement.blur();
  }
  // Once it has faded, empty it so its buttons leave the tab order.
  toastClear = setTimeout(() => {
    if (!toastOpen()) ui.toast.replaceChildren();
  }, 320);
}

// The toast waits while the pointer or keyboard focus is on it.
const holdToast = () => clearTimeout(toastTimer);
function releaseToast() {
  clearTimeout(toastTimer);
  if (toastOpen()) toastTimer = setTimeout(hideToast, 2500);
}
ui.toast.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') holdToast(); });
ui.toast.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') releaseToast(); });
ui.toast.addEventListener('focusin', (e) => {
  if (!ui.toast.contains(e.relatedTarget)) toastReturn = e.relatedTarget;
  holdToast();
});
ui.toast.addEventListener('focusout', (e) => {
  if (!ui.toast.contains(e.relatedTarget)) releaseToast();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && toastOpen()) hideToast();
});

// Swipe the toast sideways or down to dismiss it on a touch screen.
ui.toast.addEventListener('pointerdown', (e) => {
  const card = e.target.closest('.toast__card');
  if (!card || e.pointerType === 'mouse' || e.target.closest('button')) return;
  card.setPointerCapture(e.pointerId);
  swipe = { card, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
  holdToast();
});
ui.toast.addEventListener('pointermove', (e) => {
  if (!swipe || e.pointerId !== swipe.id) return;
  swipe.dx = e.clientX - swipe.x0;
  swipe.dy = Math.max(0, e.clientY - swipe.y0);
  const sideways = Math.abs(swipe.dx) >= swipe.dy;
  swipe.card.style.transition = 'none';
  swipe.card.style.transform = sideways ? `translateX(${swipe.dx}px)` : `translateY(${swipe.dy}px)`;
  swipe.card.style.opacity = String(1 - Math.min(0.7, Math.max(Math.abs(swipe.dx), swipe.dy) / 220));
});
function endSwipe(e) {
  if (!swipe || e.pointerId !== swipe.id) return;
  const { card, dx, dy } = swipe;
  swipe = null;
  card.style.transition = '';
  if (e.type === 'pointerup' && (Math.abs(dx) > 56 || dy > 36)) {
    card.style.transform = Math.abs(dx) >= dy ? `translateX(${Math.sign(dx) * 110}%)` : 'translateY(120%)';
    card.style.opacity = '0';
    hideToast();
  } else {
    card.style.transform = '';
    card.style.opacity = '';
    releaseToast();
  }
}
ui.toast.addEventListener('pointerup', endSwipe);
ui.toast.addEventListener('pointercancel', endSwipe);

// ---------------------------------------------------------------- typing mode (phones)

document.addEventListener('focusin', (e) => {
  if (e.target.matches?.('.inspector .input')) document.body.classList.add('is-typing');
});
document.addEventListener('focusout', (e) => {
  if (!e.target.matches?.('.inspector .input')) return;
  setTimeout(() => {
    if (!document.activeElement?.matches?.('.inspector .input')) document.body.classList.remove('is-typing');
  }, 150);
});
mobile.addEventListener('change', () => syncAfterRender());

// ---------------------------------------------------------------- start

restore();
initBrandFields();
initExportMenu();
buildTypeList();
buildFestivalQuick();
buildThemes();
buildStickers();
initPicks();
selectTemplate(state.templateId);
selectTab('type');
queueAllThumbs(0);
