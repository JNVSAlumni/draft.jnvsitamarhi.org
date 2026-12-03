// Reads a photo chosen on the device into an in-memory canvas. Nothing is uploaded anywhere.

const MAX_EDGE = 1600; // largest photo the post ever needs, even at 2160 px export

export class PhotoError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

function decode(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new PhotoError('decode'));
    img.src = url;
  });
}

// Decodes an image file chosen on this device into a canvas no larger than maxEdge.
export async function readImage(file, maxEdge) {
  if (!file) throw new PhotoError('none');
  if (file.type && !file.type.startsWith('image/')) throw new PhotoError('type');
  const url = URL.createObjectURL(file);
  try {
    const img = await decode(url);
    // SVGs without a width and height report 0; give them a square canvas to draw into.
    const w = img.naturalWidth || maxEdge;
    const h = img.naturalHeight || maxEdge;
    const s = Math.min(1, maxEdge / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * s));
    canvas.height = Math.max(1, Math.round(h * s));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function loadPhoto(file) {
  const canvas = await readImage(file, MAX_EDGE);
  return {
    image: canvas,
    gray: null,
    name: file.name || 'Photo',
    portrait: canvas.height > canvas.width * 1.1,
    thumb: canvas.toDataURL('image/jpeg', 0.8),
  };
}

export function grayscale(photo) {
  if (photo.gray) return photo.gray;
  const src = photo.image;
  const canvas = document.createElement('canvas');
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const y = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
    px[i] = y;
    px[i + 1] = y;
    px[i + 2] = y;
  }
  ctx.putImageData(data, 0, 0);
  photo.gray = canvas;
  return canvas;
}
