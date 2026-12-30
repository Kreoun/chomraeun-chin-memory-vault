// Pure client-side binary encoders for .ICO (multi-resolution PNG-in-ICO), .BMP (24-bit), and .SVG

export interface IconEntry {
  size: number;
  pngBytes: Uint8Array;
}

/**
 * Encodes one or more square PNG byte buffers into a valid Windows/Browser multi-resolution .ICO binary.
 * Spec: 6-byte ICONDIR header + 16-byte ICONDIRENTRY per frame + raw PNG payloads.
 */
export function encodeIcoFromPngBuffers(entries: IconEntry[]): Blob {
  if (!entries.length) {
    throw new Error('At least one icon size is required to generate an ICO file.');
  }

  const sorted = [...entries].sort((a, b) => a.size - b.size);
  const headerSize = 6 + sorted.length * 16;
  const totalBytes = headerSize + sorted.reduce((sum, entry) => sum + entry.pngBytes.byteLength, 0);

  const buffer = new ArrayBuffer(totalBytes);
  const view = new DataView(buffer);
  const output = new Uint8Array(buffer);

  // ICONDIR header (6 bytes)
  view.setUint16(0, 0, true); // Reserved, must be 0
  view.setUint16(2, 1, true); // Type: 1 = icon (.ico)
  view.setUint16(4, sorted.length, true); // Number of images

  let dataOffset = headerSize;

  sorted.forEach((entry, index) => {
    const dirOffset = 6 + index * 16;
    const dimByte = entry.size >= 256 ? 0 : entry.size; // 0 means 256px in ICO spec

    view.setUint8(dirOffset + 0, dimByte); // Width
    view.setUint8(dirOffset + 1, dimByte); // Height
    view.setUint8(dirOffset + 2, 0); // Color palette count (0 = no palette)
    view.setUint8(dirOffset + 3, 0); // Reserved
    view.setUint16(dirOffset + 4, 1, true); // Color planes
    view.setUint16(dirOffset + 6, 32, true); // Bits per pixel (32-bit RGBA)
    view.setUint32(dirOffset + 8, entry.pngBytes.byteLength, true); // Payload byte size
    view.setUint32(dirOffset + 12, dataOffset, true); // Offset from start of file

    output.set(entry.pngBytes, dataOffset);
    dataOffset += entry.pngBytes.byteLength;
  });

  return new Blob([buffer], { type: 'image/x-icon' });
}

/**
 * Converts an HTMLCanvasElement to a PNG Uint8Array.
 */
export async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Failed to encode canvas as PNG.'));
      },
      'image/png',
      1
    );
  });
  const arrayBuffer = await blob.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

/**
 * Encodes an HTMLCanvasElement as a valid uncompressed 24-bit Windows Bitmap (.bmp) Blob.
 * Alpha pixels are flattened against `matteHex`.
 */
export function canvasToBmpBlob(canvas: HTMLCanvasElement, matteHex = '#ffffff'): Blob {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const imageData = ctx.getImageData(0, 0, width, height);
  const src = imageData.data;

  // Parse matte RGB
  const cleanHex = matteHex.replace('#', '');
  const matteR = parseInt(cleanHex.slice(0, 2) || 'ff', 16) || 255;
  const matteG = parseInt(cleanHex.slice(2, 4) || 'ff', 16) || 255;
  const matteB = parseInt(cleanHex.slice(4, 6) || 'ff', 16) || 255;

  const rowStride = Math.floor((24 * width + 31) / 32) * 4;
  const pixelArraySize = rowStride * height;
  const fileSize = 54 + pixelArraySize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // BITMAPFILEHEADER (14 bytes)
  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint32(6, 0, true); // Reserved
  view.setUint32(10, 54, true); // Pixel data offset

  // BITMAPINFOHEADER (40 bytes)
  view.setUint32(14, 40, true); // Header size
  view.setInt32(18, width, true);
  view.setInt32(22, height, true); // Positive = bottom-up rows
  view.setUint16(26, 1, true); // Planes
  view.setUint16(28, 24, true); // 24-bit BGR
  view.setUint32(30, 0, true); // Compression: BI_RGB
  view.setUint32(34, pixelArraySize, true);
  view.setInt32(38, 2835, true); // ~72 DPI X
  view.setInt32(42, 2835, true); // ~72 DPI Y
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);

  // Pixel data (bottom-to-top, BGR order)
  for (let y = 0; y < height; y++) {
    const srcY = height - 1 - y;
    const dstRowOffset = 54 + y * rowStride;
    for (let x = 0; x < width; x++) {
      const si = (srcY * width + x) * 4;
      const a = src[si + 3] / 255;
      const r = Math.round(src[si] * a + matteR * (1 - a));
      const g = Math.round(src[si + 1] * a + matteG * (1 - a));
      const b = Math.round(src[si + 2] * a + matteB * (1 - a));

      const di = dstRowOffset + x * 3;
      bytes[di] = b;
      bytes[di + 1] = g;
      bytes[di + 2] = r;
    }
  }

  return new Blob([buffer], { type: 'image/bmp' });
}

/**
 * Wraps a canvas image into a crisp, self-contained SVG document Blob.
 */
export function canvasToSvgBlob(canvas: HTMLCanvasElement): Blob {
  const pngUrl = canvas.toDataURL('image/png', 1);
  const w = canvas.width;
  const h = canvas.height;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <image href="${pngUrl}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" />
</svg>`;
  return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
}

export type IconShape = 'square' | 'rounded' | 'circle' | 'macos' | 'heart';

/**
 * Renders a source image onto a square icon canvas with shape mask, background, and safe-zone padding.
 */
export function renderIconCanvas(
  sourceCanvas: HTMLCanvasElement,
  size: number,
  options: {
    shape: IconShape;
    paddingPct: number;
    bgType: 'transparent' | 'solid' | 'gradient';
    bgColor: string;
    bgColor2: string;
    fit: 'contain' | 'cover';
  }
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const applyMaskPath = () => {
    ctx.beginPath();
    if (options.shape === 'circle') {
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    } else if (options.shape === 'rounded') {
      const r = size * 0.2;
      ctx.roundRect(0, 0, size, size, r);
    } else if (options.shape === 'macos') {
      const r = size * 0.2237;
      ctx.roundRect(0, 0, size, size, r);
    } else if (options.shape === 'heart') {
      const s = size;
      ctx.moveTo(s * 0.5, s * 0.88);
      ctx.bezierCurveTo(s * 0.14, s * 0.64, s * 0.04, s * 0.36, s * 0.24, s * 0.19);
      ctx.bezierCurveTo(s * 0.38, s * 0.08, s * 0.48, s * 0.19, s * 0.5, s * 0.29);
      ctx.bezierCurveTo(s * 0.52, s * 0.19, s * 0.62, s * 0.08, s * 0.76, s * 0.19);
      ctx.bezierCurveTo(s * 0.96, s * 0.36, s * 0.86, s * 0.64, s * 0.5, s * 0.88);
    } else {
      ctx.rect(0, 0, size, size);
    }
    ctx.closePath();
  };

  ctx.save();
  applyMaskPath();
  ctx.clip();

  if (options.bgType === 'solid') {
    ctx.fillStyle = options.bgColor;
    ctx.fillRect(0, 0, size, size);
  } else if (options.bgType === 'gradient') {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, options.bgColor);
    grad.addColorStop(1, options.bgColor2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const pad = (size * Math.max(0, Math.min(35, options.paddingPct))) / 100;
  const inner = Math.max(1, size - pad * 2);

  const sw = sourceCanvas.width;
  const sh = sourceCanvas.height;
  const srcRatio = sw / sh;

  if (options.fit === 'cover') {
    let sx = 0;
    let sy = 0;
    let sWidth = sw;
    let sHeight = sh;
    if (srcRatio > 1) {
      sWidth = sh;
      sx = (sw - sWidth) / 2;
    } else {
      sHeight = sw;
      sy = (sh - sHeight) / 2;
    }
    ctx.drawImage(sourceCanvas, sx, sy, sWidth, sHeight, pad, pad, inner, inner);
  } else {
    let dw = inner;
    let dh = inner;
    if (srcRatio > 1) {
      dh = inner / srcRatio;
    } else {
      dw = inner * srcRatio;
    }
    const dx = pad + (inner - dw) / 2;
    const dy = pad + (inner - dh) / 2;
    ctx.drawImage(sourceCanvas, 0, 0, sw, sh, dx, dy, dw, dh);
  }

  ctx.restore();
  return canvas;
}

export function buildFaviconHtmlSnippet(appName = 'My App', themeColor = '#f43f5e'): string {
  return `<!-- Favicon & App Icons -->
<link rel="icon" type="image/x-icon" href="/favicon.ico" />
<link rel="icon" type="image/png" sizes="32x32" href="/icon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/icon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<meta name="theme-color" content="${themeColor}" />
<meta name="apple-mobile-web-app-title" content="${appName}" />`;
}

export function buildWebManifestSnippet(appName = 'My App', themeColor = '#f43f5e'): string {
  return JSON.stringify(
    {
      name: appName,
      short_name: appName.slice(0, 12),
      theme_color: themeColor,
      background_color: '#ffffff',
      display: 'standalone',
      icons: [
        { src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    null,
    2
  );
}
