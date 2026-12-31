// Canvas renderer for square posts. Everything is laid out in a 1080 × 1080 coordinate space and
// scaled at draw time, so the live preview, the thumbnails and the exported file are one picture.

export const POST_SIZE = 1080;
export const FONT_STACK = '"Segoe UI Variable Display", "Segoe UI", Selawik, "Nirmala UI", system-ui, sans-serif';
export const ZOOM_RANGE = { min: 1, max: 4 };

const TAU = Math.PI * 2;
const MARGIN = 64;
const HEADER = { x: 64, y: 48, d: 128 };
const CONTENT_TOP = 208;
const CONTENT_BOTTOM = 1020;
const INK = '#1B1A19';
const INK_2 = '#3B3A39';
const MUTED = '#5C5A58';
const RING = 1.2; // glass ring radius relative to the photo disc, as in the approved banner

const BLOBS = {
  person: [{ x: 870, y: 250, r: 540 }, { x: 1010, y: 990, r: 540 }, { x: 90, y: 930, r: 470 }, { x: 170, y: 330, r: 420 }],
  text: [{ x: 860, y: 260, r: 580 }, { x: 1060, y: 880, r: 540 }, { x: 600, y: 1080, r: 440 }, { x: 1090, y: 40, r: 420 }],
  greeting: [{ x: 300, y: 360, r: 500 }, { x: 830, y: 300, r: 520 }, { x: 160, y: 980, r: 470 }, { x: 960, y: 950, r: 500 }],
};

// Sticker positions around the photo seal, in units of the glass-ring radius.
const SLOTS = {
  orbit: [
    { dx: -0.8, dy: -0.6, s: 0.5, rot: -14 },
    { dx: 0.84, dy: -0.52, s: 0.42, rot: 10 },
    { dx: 0.8, dy: 0.64, s: 0.36, rot: 12 },
  ],
  base: [
    { dx: 0, dy: 0.96, s: 0.4, rot: 0 },
    { dx: -0.8, dy: -0.6, s: 0.4, rot: -10 },
    { dx: 0.84, dy: -0.52, s: 0.34, rot: 10 },
  ],
};

const hasLetterSpacing = typeof CanvasRenderingContext2D !== 'undefined'
  && 'letterSpacing' in CanvasRenderingContext2D.prototype;
const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : null;

let unit = 1; // canvas shadow sizes ignore the transform, so they are scaled by hand

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;
const hexRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const graphemes = (s) => (segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : Array.from(s));

export function fontSpec(weight, size) {
  return `${weight} ${size}px ${FONT_STACK}`;
}

function setFont(ctx, weight, size, tracking = 0) {
  ctx.font = fontSpec(weight, size);
  if (hasLetterSpacing) ctx.letterSpacing = `${(tracking * size).toFixed(2)}px`;
}

function shadow(ctx, color, blur, offsetY) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur * unit;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = offsetY * unit;
}

function circle(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.closePath();
}

const imageSize = (img) => ({
  w: img.naturalWidth || img.width || 512,
  h: img.naturalHeight || img.height || 512,
});

// Shrinking a large image in one canvas step looks rough (the 1024 px logo drawn at 112 px),
// so each source keeps a cached chain of high-quality halvings and draws from the closest one.
const levelCache = new WeakMap();
function mipLevels(img) {
  let chain = levelCache.get(img);
  if (chain) return chain;
  let { w, h } = imageSize(img);
  let src = img;
  chain = [{ src, w, h }];
  while (w > 48 && h > 48) {
    const nw = Math.max(1, Math.round(w / 2));
    const nh = Math.max(1, Math.round(h / 2));
    const canvas = document.createElement('canvas');
    canvas.width = nw;
    canvas.height = nh;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(src, 0, 0, nw, nh);
    chain.push({ src: canvas, w: nw, h: nh });
    src = canvas;
    w = nw;
    h = nh;
  }
  levelCache.set(img, chain);
  return chain;
}

export function drawImageSmooth(ctx, img, x, y, w, h, scale = unit) {
  const need = Math.max(w, h) * scale;
  const chain = mipLevels(img);
  let pick = chain[0];
  for (const level of chain) {
    if (Math.max(level.w, level.h) < need) break;
    pick = level;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(pick.src, x, y, w, h);
}

// Fits the whole logo inside a square box centred on (cx, cy), keeping its proportions.
export function drawLogo(ctx, img, cx, cy, box, scale = unit) {
  const { w, h } = imageSize(img);
  const s = box / Math.max(w, h);
  drawImageSmooth(ctx, img, cx - (w * s) / 2, cy - (h * s) / 2, w * s, h * s, scale);
}

export function cleanText(text) {
  return String(text ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function wrap(ctx, text, maxWidth) {
  const lines = [];
  for (const para of text.split('\n')) {
    const words = para.split(' ').filter(Boolean);
    if (!words.length) {
      lines.push('');
      continue;
    }
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      if (ctx.measureText(word).width <= maxWidth) {
        line = word;
        continue;
      }
      let chunk = '';
      for (const g of graphemes(word)) {
        if (chunk && ctx.measureText(chunk + g).width > maxWidth) {
          lines.push(chunk);
          chunk = g;
        } else {
          chunk += g;
        }
      }
      line = chunk;
    }
    lines.push(line);
  }
  return lines;
}

// Like CSS text-wrap: balance — the narrowest width that keeps the same number of lines.
function wrapBalanced(ctx, text, maxWidth) {
  const greedy = wrap(ctx, text, maxWidth);
  if (greedy.length < 2) return greedy;
  let lo = maxWidth * 0.35;
  let hi = maxWidth;
  for (let i = 0; i < 12; i += 1) {
    const mid = (lo + hi) / 2;
    if (wrap(ctx, text, mid).length > greedy.length) lo = mid;
    else hi = mid;
  }
  return wrap(ctx, text, hi);
}

function ellipsize(ctx, line, width) {
  let parts = graphemes(line);
  while (parts.length && ctx.measureText(`${parts.join('')}…`).width > width) parts = parts.slice(0, -1);
  return `${parts.join('').replace(/[\s,.;:–—-]+$/u, '')}…`;
}

// Picks the largest size in [min, max × k] that fits within maxLines; truncates at min.
// k only lowers the ceiling, so text never drops below its legible minimum.
// spec.prefer: give up to 20% of the size to keep a short line on that many lines (e.g. one).
function fit(ctx, text, spec, k = 1) {
  const value = cleanText(text);
  if (!value) return null;
  const min = spec.min;
  const max = Math.max(min, spec.max * k);
  const track = spec.track || 0;
  const layout = (size) => {
    setFont(ctx, spec.weight, size, track);
    return spec.balance ? wrapBalanced(ctx, value, spec.width) : wrap(ctx, value, spec.width);
  };
  const smaller = (size) => Math.max(min, size - Math.max(0.5, size * 0.04));
  let size = max;
  let lines = layout(size);
  if (spec.prefer && lines.length > spec.prefer) {
    for (let s = smaller(max); s >= Math.max(min, max * 0.8); s = smaller(s)) {
      if (layout(s).length <= spec.prefer) {
        size = s;
        break;
      }
      if (s <= min) break;
    }
  }
  lines = layout(size);
  while (lines.length > spec.lines && size > min) {
    size = smaller(size);
    lines = layout(size);
  }
  let truncated = false;
  if (lines.length > spec.lines) {
    truncated = true;
    lines = lines.slice(0, spec.lines);
    lines[lines.length - 1] = ellipsize(ctx, lines[lines.length - 1], spec.width);
  }
  const widths = lines.map((l) => ctx.measureText(l).width);
  const lineH = size * spec.lh;
  return { weight: spec.weight, track, size, lines, widths, lineH, height: lines.length * lineH, truncated };
}

function fill(ctx, paint, left, width) {
  if (typeof paint === 'string') return paint;
  const g = ctx.createLinearGradient(left, 0, left + Math.max(width, 1), 0);
  paint.forEach((c, i) => g.addColorStop(i / (paint.length - 1), c));
  return g;
}

function drawBlock(ctx, block, x, top, align, paint) {
  setFont(ctx, block.weight, block.size, block.track);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  block.lines.forEach((line, i) => {
    const w = block.widths[i];
    const left = align === 'center' ? x - w / 2 : x;
    const baseline = top + i * block.lineH + block.lineH / 2 + block.size * 0.34;
    ctx.fillStyle = fill(ctx, paint, left, w);
    ctx.fillText(line, left, baseline);
  });
  if (hasLetterSpacing) ctx.letterSpacing = '0px';
}

function softBlob(ctx, x, y, r, hex, a) {
  const c = hexRgb(hex);
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(c, a));
  g.addColorStop(0.35, rgba(c, a * 0.95));
  g.addColorStop(0.6, rgba(c, a * 0.6));
  g.addColorStop(0.8, rgba(c, a * 0.22));
  g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawBackground(ctx, theme, layout) {
  ctx.fillStyle = theme.base;
  ctx.fillRect(0, 0, POST_SIZE, POST_SIZE);
  BLOBS[layout].forEach((b, i) => softBlob(ctx, b.x, b.y, b.r, theme.blobs[i], theme.blobAlpha[i]));
}

function fitLine(ctx, text, weight, max, min, width, track = 0) {
  return fit(ctx, text, { weight, max, min, lines: 1, lh: 1.2, width, track });
}

function drawHeader(ctx, m, theme, right, overflow) {
  const { x, y, d } = HEADER;
  const cx = x + d / 2;
  const cy = y + d / 2;
  // With the logo turned off, the two lines move to the margin and stay centred on the same band.
  const showLogo = m.brand.showLogo !== false;
  if (showLogo) {
    ctx.save();
    shadow(ctx, rgba(theme.shadow, 0.16), 26, 8);
    circle(ctx, cx, cy, d / 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();
    if (m.logo) {
      ctx.save();
      circle(ctx, cx, cy, d / 2 - 1.5);
      ctx.clip();
      drawLogo(ctx, m.logo, cx, cy, d * 0.96);
      ctx.restore();
    }
    circle(ctx, cx, cy, d / 2 - 0.75);
    ctx.strokeStyle = 'rgba(0,0,0,0.07)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const tx = showLogo ? x + d + 24 : x;
  const width = right - tx;
  const name = fitLine(ctx, m.brand.name, 600, 42, 26, width, -0.005);
  const tag = fitLine(ctx, m.brand.tagline, 400, 33, 21, width);
  if (name?.truncated) overflow.add('brandName');
  if (tag?.truncated) overflow.add('brandTagline');
  const gap = name && tag ? 4 : 0;
  const total = (name ? name.height : 0) + gap + (tag ? tag.height : 0);
  let top = cy - total / 2;
  if (name) {
    drawBlock(ctx, name, tx, top, 'left', INK);
    top += name.height + gap;
  }
  if (tag) drawBlock(ctx, tag, tx, top, 'left', MUTED);
}

function drawSticker(ctx, img, cx, cy, size, rot, theme) {
  if (!img) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rot * Math.PI) / 180);
  shadow(ctx, rgba(theme.shadow, 0.22), size * 0.16, size * 0.11);
  drawImageSmooth(ctx, img, -size / 2, -size / 2, size, size);
  ctx.restore();
}

// Places the photo so it always covers the circle; px/py (−1…1) pan within the overflow.
function photoRect(image, cx, cy, r, tx) {
  const d = r * 2;
  const s = Math.max(d / image.width, d / image.height) * clamp(tx.zoom, ZOOM_RANGE.min, ZOOM_RANGE.max);
  const w = image.width * s;
  const h = image.height * s;
  const maxX = (w - d) / 2;
  const maxY = (h - d) / 2;
  return { x: cx - w / 2 + clamp(tx.px, -1, 1) * maxX, y: cy - h / 2 + clamp(tx.py, -1, 1) * maxY, w, h, maxX, maxY };
}

function drawSeal(ctx, m, theme, cx, cy, R, inner) {
  circle(ctx, cx, cy, R);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const r = R / RING;
  ctx.save();
  shadow(ctx, rgba(theme.shadow, 0.22), r * 0.3, r * 0.12);
  circle(ctx, cx, cy, r);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();

  const ri = r - Math.max(6, r * 0.045);
  ctx.save();
  circle(ctx, cx, cy, ri);
  ctx.clip();
  let geometry = null;
  if (m.photo) {
    const rect = photoRect(m.photo.image, cx, cy, ri, m.photo.tx);
    drawImageSmooth(ctx, m.photo.image, rect.x, rect.y, rect.w, rect.h);
    geometry = { cx, cy, r: ri, maxX: rect.maxX, maxY: rect.maxY };
  } else {
    const tint = hexRgb(theme.blobs[0]);
    const g = ctx.createRadialGradient(cx, cy - ri * 0.3, ri * 0.1, cx, cy, ri);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(1, rgba(tint, 0.42));
    ctx.fillStyle = g;
    ctx.fillRect(cx - ri, cy - ri, ri * 2, ri * 2);
    if (inner) {
      drawSticker(ctx, inner, cx, cy + ri * 0.04, ri * 1.18, 0, theme);
    } else if (m.logo && m.brand.showLogo !== false) {
      drawLogo(ctx, m.logo, cx, cy, ri * 2);
    }
    geometry = { cx, cy, r: ri, maxX: 0, maxY: 0, empty: true };
  }
  ctx.restore();
  return geometry;
}

function stackHeight(items) {
  return items.reduce((sum, it, i) => sum + it.h + (i ? it.gap : 0), 0);
}

function fitBlocks(ctx, m, specs, k) {
  const blocks = specs.map(([id, spec, gap]) => [id, fit(ctx, m.values[id], spec, k), gap * k]).filter(([, b]) => b);
  return { blocks, height: blocks.reduce((sum, [, b, gap], j) => sum + b.height + (j ? gap : 0), 0) };
}

function drawBlocks(ctx, blocks, y, paints, overflow) {
  blocks.forEach(([id, b, gap], i) => {
    if (i) y += gap;
    drawBlock(ctx, b, POST_SIZE / 2, y, 'center', paints[id]);
    if (b.truncated) overflow.add(id);
    y += b.height;
  });
}

// Without a photo, a post whose photo is optional (festival greetings) has no seal at all: the first
// sticker is the illustration and the others flank it, so the centre never holds a placeholder.
// Positions and sizes are in units of the lead sticker's size.
const FREE_SLOTS = [
  { dx: -0.8, dy: -0.26, s: 0.44, rot: -12 },
  { dx: 0.82, dy: -0.18, s: 0.4, rot: 10 },
];
const LEAD = { max: 320, min: 200, gap: 44 };

function layoutFree(ctx, m, theme, overflow, specs, paints) {
  const [lead, ...rest] = m.stickers;
  const slots = lead ? FREE_SLOTS.slice(0, rest.length) : [];
  const H = CONTENT_BOTTOM - CONTENT_TOP;
  const up = Math.max(0.5, ...slots.map((s) => s.s / 2 - s.dy));
  const down = Math.max(0.5, ...slots.map((s) => s.dy + s.s / 2));

  let k = 1;
  let text = fitBlocks(ctx, m, specs, k);
  let S = 0;
  if (lead) {
    for (let i = 0; i < 8; i += 1) {
      S = Math.min(LEAD.max, (H - LEAD.gap - text.height) / (up + down));
      if (S >= LEAD.min || k < 0.66) break;
      k *= 0.93;
      text = fitBlocks(ctx, m, specs, k);
    }
    S = Math.max(S, 150);
  }
  const art = lead ? S * (up + down) : 0;
  const gap = lead && text.blocks.length ? LEAD.gap : 0;
  const start = CONTENT_TOP + Math.max(0, (H - art - gap - text.height) / 2);

  if (lead) {
    // Centre the whole group, so a single companion doesn't push it off to one side.
    const left = Math.max(0.5, ...slots.map((s) => s.s / 2 - s.dx));
    const right = Math.max(0.5, ...slots.map((s) => s.dx + s.s / 2));
    const cx = POST_SIZE / 2 + ((left - right) / 2) * S;
    const cy = start + up * S;
    slots.forEach((s, i) => drawSticker(ctx, rest[i], cx + s.dx * S, cy + s.dy * S, s.s * S, s.rot, theme));
    drawSticker(ctx, lead, cx, cy, S, 0, theme);
  }
  drawBlocks(ctx, text.blocks, start + art + gap, paints, overflow);
  return null;
}

// Centred composition shared by person posts and festival greetings: a glass seal holding the photo
// (or, without one, the first sticker), the other stickers orbiting it, and centred text below.
function layoutSealed(ctx, m, theme, overflow, specs, paints) {
  if (m.template.photoOptional && !m.photo) return layoutFree(ctx, m, theme, overflow, specs, paints);
  const inner = m.photo ? null : m.stickers[0] || null;
  const orbiting = m.photo ? m.stickers : m.stickers.slice(1);
  const slots = SLOTS[m.template.slots || 'orbit'].slice(0, orbiting.length);
  const below = Math.max(0, ...slots.map((s) => s.dy + s.s / 2 - 1));
  const H = CONTENT_BOTTOM - CONTENT_TOP;
  const sealGap = 40;

  let k = 1;
  let text;
  let R;
  for (let i = 0; i < 8; i += 1) {
    text = fitBlocks(ctx, m, specs, k);
    R = (H - sealGap - text.height) / (2 + below);
    if (R >= 190 || k < 0.66) break;
    k *= 0.93;
  }
  R = clamp(R, 120, 268);
  const total = R * (2 + below) + (text.blocks.length ? sealGap + text.height : 0);
  const start = CONTENT_TOP + Math.max(0, (H - total) / 2);
  const cx = POST_SIZE / 2;
  const cy = start + R;

  const geometry = drawSeal(ctx, m, theme, cx, cy, R, inner);
  slots.forEach((s, i) => drawSticker(ctx, orbiting[i], cx + s.dx * R, cy + s.dy * R, s.s * R, s.rot, theme));
  drawBlocks(ctx, text.blocks, cy + R * (1 + below) + sealGap, paints, overflow);
  return geometry;
}

function layoutPerson(ctx, m, theme, overflow) {
  // Condolence posts (and colourless themes) stay black and white in type: no gradient, black name.
  const solemn = Boolean(m.template.solemn || theme.monochrome || !theme.gradient);
  return layoutSealed(ctx, m, theme, overflow, [
    ['headline', { weight: solemn ? 600 : 700, max: solemn ? 76 : 92, min: 50, lines: 2, lh: 1.06, track: -0.02, width: 920, balance: true, prefer: 1 }, 0],
    ['name', { weight: 700, max: 70, min: 40, lines: 2, lh: 1.1, track: -0.015, width: 920, balance: true }, 14],
    ['subtitle', { weight: 600, max: 37, min: 25, lines: 2, lh: 1.25, width: 900, balance: true }, 10],
    ['message', { weight: 400, max: 38, min: 25, lines: 4, lh: 1.34, width: 860, balance: true }, 22],
  ], {
    headline: solemn ? INK_2 : theme.gradient,
    // The name gets its own hue, distinct from the headline; the batch line steps back to grey.
    name: solemn ? INK : theme.nameColor,
    subtitle: MUTED,
    message: INK_2,
  });
}

function layoutGreeting(ctx, m, theme, overflow) {
  return layoutSealed(ctx, m, theme, overflow, [
    // A long opening line shrinks a little to stay on one line rather than wrapping.
    ['leadin', { weight: 600, max: 54, min: 32, lines: 2, lh: 1.25, track: -0.005, width: 900, balance: true, prefer: 1 }, 0],
    ['headline', { weight: 700, max: 104, min: 58, lines: 2, lh: 1.04, track: -0.03, width: 940, balance: true, prefer: 1 }, 6],
    ['body', { weight: 400, max: 38, min: 25, lines: 4, lh: 1.36, width: 860, balance: true }, 20],
  ], {
    leadin: theme.accent,
    headline: theme.gradient || INK_2,
    body: INK_2,
  });
}

// Notices follow the approved banner: a left-aligned text column and a glass medallion on the right.
const SIDE_SEAL_R = 168;
const SIDE_COLUMN = 600;
const FACT_ROWS = ['date', 'time', 'venue'];

function layoutText(ctx, m, theme, overflow) {
  const v = m.values;
  const facts = m.template.facts || {};
  const hasSeal = m.stickers.length > 0 || Boolean(m.photo);
  const W = hasSeal ? SIDE_COLUMN : POST_SIZE - MARGIN * 2;
  const H = CONTENT_BOTTOM - CONTENT_TOP;

  const build = (k, tight = false) => {
    const items = [];
    const push = (id, h, gap, draw, truncated) => items.push({ id, h, gap, draw, truncated });
    const rowSpec = (max, lines) => ({ weight: 600, max, min: 28, lines, lh: 1.22, track: -0.005, width: W - 90 * k });
    const row = (id, gap, max = 42) => {
      const block = fit(ctx, v[id], rowSpec(max, tight ? 1 : 2), k);
      if (!block) return;
      const size = 64 * k;
      const h = Math.max(size, block.height);
      push(id, h, gap, (y) => {
        const textTop = y + (h - block.height) / 2;
        const iconCy = Math.max(y + size / 2, textTop + block.lineH / 2);
        drawSticker(ctx, m.factIcons?.[id], MARGIN + size / 2, iconCy, size, 0, theme);
        drawBlock(ctx, block, MARGIN + size + 24 * k, textTop, 'left', INK);
      }, block.truncated);
    };

    const lead = fit(ctx, v.leadin, { weight: 600, max: 44, min: 30, lines: tight ? 1 : 2, lh: 1.25, track: -0.005, width: W }, k);
    if (lead) push('leadin', lead.height, 0, (y) => drawBlock(ctx, lead, MARGIN, y, 'left', theme.accent), lead.truncated);
    const head = fit(ctx, v.headline, { weight: 700, max: 104, min: 56, lines: tight ? 2 : 3, lh: 1.04, track: -0.025, width: W, balance: true, prefer: 1 }, k);
    if (head) push('headline', head.height, 8 * k, (y) => drawBlock(ctx, head, MARGIN, y, 'left', INK), head.truncated);
    const hl = fit(ctx, v.highlight, { weight: 700, max: head ? head.size / k : 104, min: 56, lines: tight ? 1 : 2, lh: 1.04, track: -0.025, width: W, balance: true, prefer: 1 }, k);
    if (hl) push('highlight', hl.height, head ? 0 : 8 * k, (y) => drawBlock(ctx, hl, MARGIN, y, 'left', theme.gradient || theme.accent), hl.truncated);

    // Date, time and venue share one size: up to 42 while each stays on one line, but not below 38,
    // where a longer fact wraps to a second line instead.
    const factIds = FACT_ROWS.filter((id) => id in facts);
    const oneLine = factIds.map((id) => fit(ctx, v[id], { ...rowSpec(42, 1), min: 38 * k }, k)?.size).filter(Boolean);
    const shared = Math.min(42 * k, ...oneLine) / k;
    factIds.forEach((id, i) => row(id, i ? 12 * k : 34 * k, shared));
    const body = fit(ctx, v.body, { weight: 400, max: 38, min: 24, lines: tight ? 2 : 5, lh: 1.38, width: W }, k);
    if (body) push('body', body.height, 28 * k, (y) => drawBlock(ctx, body, MARGIN, y, 'left', INK_2), body.truncated);
    // A link or contact line reads as information, never as a button: an image can't be clicked.
    if ('cta' in facts) row('cta', 30 * k);
    return items;
  };

  let k = 1;
  let items = build(k);
  for (let i = 0; i < 8 && stackHeight(items) > H && k > 0.62; i += 1) {
    k *= 0.93;
    items = build(k);
  }
  // Still too tall at the smallest sizes: allow fewer lines per field and flag what got shortened.
  if (stackHeight(items) > H) items = build(k, true);

  let geometry = null;
  if (hasSeal) {
    const R = SIDE_SEAL_R;
    const cx = POST_SIZE - 52 - R;
    const cy = (CONTENT_TOP + CONTENT_BOTTOM) / 2 + 12;
    // An optional photo (Event) fills the medallion and every sticker moves around it.
    const orbiting = m.photo ? m.stickers : m.stickers.slice(1);
    geometry = drawSeal(ctx, m, theme, cx, cy, R, m.photo ? null : m.stickers[0]);
    SLOTS.orbit.slice(0, orbiting.length).forEach((s, i) => drawSticker(ctx, orbiting[i], cx + s.dx * R, cy + s.dy * R, s.s * R, s.rot, theme));
  }

  let y = CONTENT_TOP + Math.max(0, (H - stackHeight(items)) / 2);
  items.forEach((it, i) => {
    if (i) y += it.gap;
    it.draw(y);
    if (it.truncated) overflow.add(it.id);
    y += it.h;
  });
  return geometry;
}

const LAYOUTS = { person: layoutPerson, text: layoutText, greeting: layoutGreeting };

/**
 * Draws one post.
 * model: { template, values, theme, stickers: Image[], photo: { image, tx } | null,
 *          brand: { name, tagline, showLogo }, logo: Image | null, factIcons: { [field id]: Image } }
 * Returns { photo: seal geometry in post units (layouts with a photo seal), overflow: field ids that were shortened }.
 */
export function renderPost(ctx, scale, model) {
  unit = scale;
  const overflow = new Set();
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  const { template, theme } = model;
  drawBackground(ctx, theme, template.layout);
  drawHeader(ctx, model, theme, POST_SIZE - MARGIN, overflow);
  const photo = LAYOUTS[template.layout](ctx, model, theme, overflow);
  ctx.restore();
  return { photo, overflow };
}
