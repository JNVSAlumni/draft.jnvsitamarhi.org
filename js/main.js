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
  // logoData holds an uploaded logo (PNG data URL); when empty the logo comes from brand.logo.
  brand: { ...BRAND_DEFAULTS, logoData: '', logoName: '' },
  exportOpts: { format: 'png', size: 1080 },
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
const isWebUrl = (value) => /^https?:\/\/\S+$/i.test(value);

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
  if (isWebUrl(saved.brand?.logo || '')) state.brand.logo = saved.brand.logo;
  if (/^data:image\/png;base64,/.test(saved.brand?.logoData || '')) {
    state.brand.logoData = saved.brand.logoData;
    state.brand.logoName = String(saved.brand.logoName || 'Uploaded logo').slice(0, 120);
  }
  if (['png', 'jpg'].includes(saved.exportOpts?.format)) state.exportOpts.format = saved.exportOpts.format;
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
  brandName: $('#brandName'),
  brandTagline: $('#brandTagline'),
  logoUrl: $('#logoUrl'),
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

$('#resetPost').addEventListener('click', () => {
  const f = currentFestival(template(), post());
  if (f) applyFestival(f, `Post reset to the ${f.label} template.`);
  else replacePost(freshPost(template()), 'Post reset to the sample.');
});

// ---------------------------------------------------------------- photo

function syncPhotoPanel() {
  const t = template();
  ui.photoUnavailable.hidden = Boolean(t.photo);
  ui.photoEmpty.hidden = !t.photo || Boolean(state.photo);
  ui.photoLoaded.hidden = !t.photo || !state.photo;
  if (!t.photo) ui.photoError.hidden = true;
  ui.photoEmptyTitle.textContent = t.photoOptional ? 'Add a photo (optional)' : 'Add a photo of the person';
  ui.photoEmptyText.textContent = t.photoOptional
    ? 'For example, a Ganpati photo for Ganesh Chaturthi. It appears in a circle with the stickers around it, and stays on this device.'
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
    text: 'Pick up to 3. The first one fills the circle on the right; the others sit around it.',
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
    toast(`You can use up to ${t.maxStickers} stickers. Remove one to add another.`, 'error');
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
}

function initBrandFields() {
  ui.brandName.value = state.brand.name;
  ui.brandTagline.value = state.brand.tagline;
  ui.logoUrl.value = state.brand.logoData ? '' : state.brand.logo;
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

const LOGO_LOAD_ERROR = 'This logo couldn’t be loaded. Use a direct link to a PNG, JPG, SVG or WebP image from a site that allows it, such as cdn.jnvsitamarhi.org, or upload the file. Posts use the default logo until then.';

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

async function refreshLogo({ retry = false, initial = false } = {}) {
  const src = logoSrc();
  const entry = image(src, { retry });
  await entry.promise;
  if (src !== logoSrc()) return;
  showLogoError(entry.failed && src !== BRAND_DEFAULTS.logo ? LOGO_LOAD_ERROR : '');
  drawLogoPreview(await loadLogo());
  ui.logoHint.textContent = state.brand.logoData
    ? `Using the uploaded file ${state.brand.logoName}.`
    : 'Paste a direct link to an image, or upload one from this device.';
  ui.logoDefault.disabled = !state.brand.logoData && state.brand.logo === BRAND_DEFAULTS.logo;
  if (initial) return;
  changed();
  queueAllThumbs(100);
}

function applyLogoUrl() {
  const value = ui.logoUrl.value.trim();
  if (!value) {
    if (state.brand.logoData) return;
    state.brand.logo = BRAND_DEFAULTS.logo;
  } else if (!isWebUrl(value)) {
    showLogoError('Enter the full address of the image, starting with https://');
    return;
  } else {
    state.brand.logo = value;
    state.brand.logoData = '';
    state.brand.logoName = '';
  }
  refreshLogo({ retry: true });
}

let logoTimer = 0;
ui.logoUrl.addEventListener('input', () => {
  clearTimeout(logoTimer);
  logoTimer = setTimeout(applyLogoUrl, 700);
});
ui.logoUrl.addEventListener('change', () => {
  clearTimeout(logoTimer);
  applyLogoUrl();
});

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
    ui.logoUrl.value = '';
    await refreshLogo({ retry: true });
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
  ui.logoUrl.value = state.brand.logo;
  refreshLogo();
});

// ---------------------------------------------------------------- export

function fileName(format = state.exportOpts.format) {
  const t = template();
  const v = post().values;
  const slug = cleanText(v.name || v.headline || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `jnvs-${t.id}${slug ? `-${slug}` : ''}.${format === 'jpg' ? 'jpg' : 'png'}`;
}

async function renderBlob(format = state.exportOpts.format) {
  await fontsReady;
  const size = state.exportOpts.size;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  renderPost(canvas.getContext('2d'), size / POST_SIZE, await buildModel(state.templateId));
  const type = format === 'jpg' ? 'image/jpeg' : 'image/png';
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('empty'))), type, 0.92);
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
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': renderBlob('png') })]);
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
ui.share.hidden = !canShareFiles;
ui.copy.hidden = !(navigator.clipboard?.write && typeof ClipboardItem !== 'undefined');

function initExportMenu() {
  for (const input of ui.menu.querySelectorAll('input[name="format"], input[name="size"]')) {
    const current = input.name === 'format' ? state.exportOpts.format : String(state.exportOpts.size);
    input.checked = input.value === current;
    input.addEventListener('change', () => {
      if (input.name === 'format') state.exportOpts.format = input.value;
      else state.exportOpts.size = Number(input.value);
      scheduleSave();
    });
  }
}

const supportsPopover = Object.prototype.hasOwnProperty.call(HTMLElement.prototype, 'popover');
function placeMenu() {
  const r = ui.menuBtn.getBoundingClientRect();
  ui.menu.style.top = `${Math.round(r.bottom + 6)}px`;
  ui.menu.style.right = `${Math.round(Math.max(8, window.innerWidth - r.right))}px`;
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
function toast(message, tone = 'info', action = null) {
  clearTimeout(toastTimer);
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
  ui.toast.replaceChildren(el('div', { class: `toast__card toast__card--${tone}` }, children));
  ui.toast.classList.add('is-open');
  toastTimer = setTimeout(hideToast, action ? 7000 : 4200);
}
function hideToast() {
  ui.toast.classList.remove('is-open');
}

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
selectTemplate(state.templateId);
selectTab('type');
queueAllThumbs(0);
