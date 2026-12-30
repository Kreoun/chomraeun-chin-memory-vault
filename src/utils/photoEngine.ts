import { jsPDF } from 'jspdf';
import { canvasToBmpBlob, canvasToSvgBlob } from './iconEncoder';

export type OutputFormat = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/bmp' | 'image/svg+xml';
export type FrameStyle = 'none' | 'solid' | 'polaroid' | 'circle' | 'rounded' | 'heart';
export type EffectMode = 'none' | 'duotone' | 'pixelate' | 'posterize' | 'emboss' | 'edge' | 'sketch';
export type WatermarkPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'tiled';

export interface CropRect {
  x: number; // normalized 0..1
  y: number;
  w: number;
  h: number;
}

export interface PhotoAdjustments {
  brightness: number; // 0..200 (default 100)
  contrast: number; // 0..200 (default 100)
  saturation: number; // 0..200 (default 100)
  hue: number; // -180..180 (default 0)
  temperature: number; // -50..50 (default 0)
  sepia: number; // 0..100 (default 0)
  grayscale: number; // 0..100 (default 0)
  invert: number; // 0..100 (default 0)
  blur: number; // 0..20 (default 0)
  vignette: number; // 0..100 (default 0)
  grain: number; // 0..80 (default 0)
  sharpen: number; // 0..100 (default 0)
}

export interface PhotoTransform {
  rotate90: number; // 0, 90, 180, 270
  straighten: number; // -45..45
  flipH: boolean;
  flipV: boolean;
  crop: CropRect | null;
  frameStyle: FrameStyle;
  frameColor: string;
  frameWidth: number; // px relative to output width %
  cornerRadius: number; // 0..50%
  polaroidCaption: string;
  polaroidDate: string;
}

export interface WatermarkSettings {
  enabled: boolean;
  text: string;
  fontSize: number; // % of min dimension (1..18)
  fontFamily: 'sans-serif' | 'Georgia, serif' | 'monospace' | 'cursive';
  color: string;
  opacity: number; // 0..100
  bold: boolean;
  shadow: boolean;
  rotation: number; // -45..45
  position: WatermarkPosition;
  logoUrl: string | null;
  logoScale: number; // 5..45%
  logoOpacity: number; // 0..100
  logoPosition: WatermarkPosition;
}

export interface ColorEffectSettings {
  mode: EffectMode;
  duotoneDark: string;
  duotoneLight: string;
  pixelSize: number; // 4..36
  posterLevels: number; // 2..10
  chromaEnabled: boolean;
  chromaColor: string;
  chromaTolerance: number; // 0..150
  chromaFeather: number; // 0..40
}

export interface DrawStroke {
  points: { x: number; y: number }[]; // normalized 0..1
  color: string;
  size: number; // normalized % of min dim
  opacity: number;
  mode: 'brush' | 'pixelate';
}

export interface PhotoEditState {
  adjustments: PhotoAdjustments;
  transform: PhotoTransform;
  watermark: WatermarkSettings;
  effects: ColorEffectSettings;
  strokes: DrawStroke[];
}

export const DEFAULT_ADJUSTMENTS: PhotoAdjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  hue: 0,
  temperature: 0,
  sepia: 0,
  grayscale: 0,
  invert: 0,
  blur: 0,
  vignette: 0,
  grain: 0,
  sharpen: 0,
};

export const DEFAULT_TRANSFORM: PhotoTransform = {
  rotate90: 0,
  straighten: 0,
  flipH: false,
  flipV: false,
  crop: null,
  frameStyle: 'none',
  frameColor: '#ffffff',
  frameWidth: 4,
  cornerRadius: 0,
  polaroidCaption: '',
  polaroidDate: '',
};

export const DEFAULT_WATERMARK: WatermarkSettings = {
  enabled: false,
  text: '© CHOMRAEUN & CHIN',
  fontSize: 4,
  fontFamily: 'sans-serif',
  color: '#ffffff',
  opacity: 68,
  bold: true,
  shadow: true,
  rotation: -18,
  position: 'bottom-right',
  logoUrl: null,
  logoScale: 16,
  logoOpacity: 85,
  logoPosition: 'bottom-left',
};

export const DEFAULT_EFFECTS: ColorEffectSettings = {
  mode: 'none',
  duotoneDark: '#1e1b4b',
  duotoneLight: '#fb7185',
  pixelSize: 12,
  posterLevels: 4,
  chromaEnabled: false,
  chromaColor: '#ffffff',
  chromaTolerance: 36,
  chromaFeather: 16,
};

export const DEFAULT_EDIT_STATE: PhotoEditState = {
  adjustments: { ...DEFAULT_ADJUSTMENTS },
  transform: { ...DEFAULT_TRANSFORM },
  watermark: { ...DEFAULT_WATERMARK },
  effects: { ...DEFAULT_EFFECTS },
  strokes: [],
};

export interface FilterPreset {
  id: string;
  label: string;
  swatch: string;
  values: Partial<PhotoAdjustments>;
}

export const FILTER_PRESETS: FilterPreset[] = [
  { id: 'original', label: 'Original', swatch: 'linear-gradient(135deg,#e2e8f0,#94a3b8)', values: {} },
  {
    id: 'golden',
    label: 'Golden Hour',
    swatch: 'linear-gradient(135deg,#fbbf24,#f97316)',
    values: { brightness: 108, contrast: 108, saturation: 128, temperature: 24, sepia: 12 },
  },
  {
    id: 'rose',
    label: 'Rose Romance',
    swatch: 'linear-gradient(135deg,#fb7185,#e879f9)',
    values: { brightness: 105, contrast: 104, saturation: 112, hue: -8, temperature: 10, vignette: 20 },
  },
  {
    id: 'vintage',
    label: 'Vintage Film',
    swatch: 'linear-gradient(135deg,#d6b588,#7c5c38)',
    values: { brightness: 98, contrast: 92, saturation: 78, sepia: 36, grain: 22, vignette: 32 },
  },
  {
    id: 'noir',
    label: 'Noir B&W',
    swatch: 'linear-gradient(135deg,#0f172a,#64748b)',
    values: { grayscale: 100, contrast: 132, brightness: 102, vignette: 35 },
  },
  {
    id: 'crisp',
    label: 'Crisp Studio',
    swatch: 'linear-gradient(135deg,#38bdf8,#2563eb)',
    values: { brightness: 104, contrast: 120, saturation: 114, sharpen: 45 },
  },
  {
    id: 'pastel',
    label: 'Soft Pastel',
    swatch: 'linear-gradient(135deg,#fbcfe8,#bae6fd)',
    values: { brightness: 112, contrast: 88, saturation: 85, hue: 4, temperature: 6 },
  },
  {
    id: 'coastal',
    label: 'Coastal Cool',
    swatch: 'linear-gradient(135deg,#06b6d4,#0284c7)',
    values: { brightness: 103, contrast: 110, saturation: 122, temperature: -24 },
  },
  {
    id: 'sepia',
    label: 'Warm Sepia',
    swatch: 'linear-gradient(135deg,#b45309,#451a03)',
    values: { sepia: 82, contrast: 108, brightness: 102, vignette: 24 },
  },
  {
    id: 'cyber',
    label: 'Neon Night',
    swatch: 'linear-gradient(135deg,#a855f7,#06b6d4)',
    values: { contrast: 128, saturation: 155, hue: 18, temperature: -18, vignette: 28 },
  },
  {
    id: 'matte',
    label: 'Fade Matte',
    swatch: 'linear-gradient(135deg,#94a3b8,#cbd5e1)',
    values: { brightness: 108, contrast: 82, saturation: 80, sepia: 10 },
  },
  {
    id: 'highkey',
    label: 'High Key',
    swatch: 'linear-gradient(135deg,#ffffff,#fde68a)',
    values: { brightness: 124, contrast: 112, saturation: 92 },
  },
];

export const DUOTONE_PRESETS: { id: string; label: string; dark: string; light: string }[] = [
  { id: 'sunset', label: 'Sunset', dark: '#3b0764', light: '#fb923c' },
  { id: 'rosegold', label: 'Rose Gold', dark: '#4c0519', light: '#fda4af' },
  { id: 'emerald', label: 'Emerald', dark: '#022c22', light: '#6ee7b7' },
  { id: 'midnight', label: 'Midnight', dark: '#0f172a', light: '#38bdf8' },
  { id: 'amber', label: 'Amber', dark: '#271300', light: '#fde047' },
];

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').padEnd(6, '0');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return [r, g, b];
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

/**
 * Loads an image safely into an HTMLImageElement.
 */
export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image. Remote servers may block editing.'));
    img.src = src;
  });
}

function applyConvolution(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  kernel: number[],
  divisor = 1,
  bias = 0,
  strength = 1
) {
  const copy = new Uint8ClampedArray(data);
  const side = 3;
  const half = 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let ky = 0; ky < side; ky++) {
        for (let kx = 0; kx < side; kx++) {
          const sy = Math.min(h - 1, Math.max(0, y + ky - half));
          const sx = Math.min(w - 1, Math.max(0, x + kx - half));
          const si = (sy * w + sx) * 4;
          const wt = kernel[ky * side + kx];
          r += copy[si] * wt;
          g += copy[si + 1] * wt;
          b += copy[si + 2] * wt;
        }
      }
      const di = (y * w + x) * 4;
      const nr = r / divisor + bias;
      const ng = g / divisor + bias;
      const nb = b / divisor + bias;
      data[di] = clampByte(copy[di] * (1 - strength) + nr * strength);
      data[di + 1] = clampByte(copy[di + 1] * (1 - strength) + ng * strength);
      data[di + 2] = clampByte(copy[di + 2] * (1 - strength) + nb * strength);
    }
  }
}

function computeAnchorCoords(
  position: WatermarkPosition,
  canvasW: number,
  canvasH: number,
  objW: number,
  objH: number,
  margin: number
): [number, number] {
  let x = canvasW / 2;
  let y = canvasH / 2;

  if (position.includes('left')) x = margin + objW / 2;
  else if (position.includes('right')) x = canvasW - margin - objW / 2;

  if (position.includes('top')) y = margin + objH / 2;
  else if (position.includes('bottom')) y = canvasH - margin - objH / 2;

  return [x, y];
}

/**
 * Full rendering pipeline: Crop → Rotate/Flip/Straighten → Filter & Adjustments →
 * Pixel Effects & Chroma Key → Draw Strokes → Frames/Masks → Watermark Text & Logo.
 */
export function renderEditedCanvas(
  img: HTMLImageElement,
  state: PhotoEditState,
  options?: {
    maxSide?: number;
    logoImg?: HTMLImageElement | null;
    overrideWidth?: number;
    overrideHeight?: number;
    resizeFit?: 'stretch' | 'contain' | 'cover';
    resizeBgColor?: string;
    skipWatermark?: boolean;
  }
): HTMLCanvasElement {
  const { adjustments, transform, watermark, effects, strokes } = state;

  // 1. Source crop rectangle
  const crop = transform.crop || { x: 0, y: 0, w: 1, h: 1 };
  const sx = Math.max(0, Math.round(crop.x * img.naturalWidth));
  const sy = Math.max(0, Math.round(crop.y * img.naturalHeight));
  const sw = Math.max(1, Math.min(img.naturalWidth - sx, Math.round(crop.w * img.naturalWidth)));
  const sh = Math.max(1, Math.min(img.naturalHeight - sy, Math.round(crop.h * img.naturalHeight)));

  // 2. Rotation dimensions
  const rotMod = ((transform.rotate90 % 360) + 360) % 360;
  const swapAxes = rotMod === 90 || rotMod === 270;
  let baseW = swapAxes ? sh : sw;
  let baseH = swapAxes ? sw : sh;

  if (options?.maxSide && Math.max(baseW, baseH) > options.maxSide) {
    const scale = options.maxSide / Math.max(baseW, baseH);
    baseW = Math.max(1, Math.round(baseW * scale));
    baseH = Math.max(1, Math.round(baseH * scale));
  }

  // Draw base transformed image with CSS filters onto working canvas
  const work = document.createElement('canvas');
  work.width = baseW;
  work.height = baseH;
  const wctx = work.getContext('2d');
  if (!wctx) return work;

  wctx.imageSmoothingEnabled = true;
  wctx.imageSmoothingQuality = 'high';

  const filterParts = [
    `brightness(${adjustments.brightness}%)`,
    `contrast(${adjustments.contrast}%)`,
    `saturate(${adjustments.saturation}%)`,
    adjustments.hue !== 0 ? `hue-rotate(${adjustments.hue}deg)` : '',
    adjustments.sepia > 0 ? `sepia(${adjustments.sepia}%)` : '',
    adjustments.grayscale > 0 ? `grayscale(${adjustments.grayscale}%)` : '',
    adjustments.invert > 0 ? `invert(${adjustments.invert}%)` : '',
    adjustments.blur > 0 ? `blur(${(adjustments.blur * Math.max(baseW, baseH)) / 1000}px)` : '',
  ].filter(Boolean);

  wctx.save();
  wctx.filter = filterParts.join(' ') || 'none';
  wctx.translate(baseW / 2, baseH / 2);

  const totalRad = ((transform.rotate90 + transform.straighten) * Math.PI) / 180;
  wctx.rotate(totalRad);
  if (transform.straighten !== 0) {
    // Gentle zoom to avoid empty corners while straightening
    const absRad = (Math.abs(transform.straighten) * Math.PI) / 180;
    const zoom = 1 + Math.sin(absRad) * 0.48;
    wctx.scale(zoom, zoom);
  }
  wctx.scale(transform.flipH ? -1 : 1, transform.flipV ? -1 : 1);

  const drawW = swapAxes ? baseH : baseW;
  const drawH = swapAxes ? baseW : baseH;
  wctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
  wctx.restore();

  // 3. Pixel-level adjustments (Temperature, Grain, Sharpen, Effects, Chroma Key)
  const needsPixels =
    adjustments.temperature !== 0 ||
    adjustments.grain > 0 ||
    adjustments.sharpen > 0 ||
    effects.mode !== 'none' ||
    effects.chromaEnabled;

  if (needsPixels) {
    try {
      const imgData = wctx.getImageData(0, 0, baseW, baseH);
      const data = imgData.data;

      // Pixelate effect runs by block-averaging onto itself
      if (effects.mode === 'pixelate') {
        const block = Math.max(2, Math.round((effects.pixelSize / 1000) * Math.max(baseW, baseH)) || effects.pixelSize);
        for (let y = 0; y < baseH; y += block) {
          for (let x = 0; x < baseW; x += block) {
            let r = 0, g = 0, b = 0, a = 0, count = 0;
            const maxY = Math.min(baseH, y + block);
            const maxX = Math.min(baseW, x + block);
            for (let py = y; py < maxY; py++) {
              for (let px = x; px < maxX; px++) {
                const idx = (py * baseW + px) * 4;
                r += data[idx];
                g += data[idx + 1];
                b += data[idx + 2];
                a += data[idx + 3];
                count++;
              }
            }
            const ar = r / count, ag = g / count, ab = b / count, aa = a / count;
            for (let py = y; py < maxY; py++) {
              for (let px = x; px < maxX; px++) {
                const idx = (py * baseW + px) * 4;
                data[idx] = ar;
                data[idx + 1] = ag;
                data[idx + 2] = ab;
                data[idx + 3] = aa;
              }
            }
          }
        }
      }

      const [duoDarkR, duoDarkG, duoDarkB] = hexToRgb(effects.duotoneDark);
      const [duoLightR, duoLightG, duoLightB] = hexToRgb(effects.duotoneLight);
      const [keyR, keyG, keyB] = hexToRgb(effects.chromaColor);
      const tempShift = adjustments.temperature * 1.4;
      const grainAmp = adjustments.grain * 1.1;
      const levels = Math.max(2, effects.posterLevels);
      const step = 255 / (levels - 1);

      for (let i = 0; i < data.length; i += 4) {
        let r = data[i];
        let g = data[i + 1];
        let b = data[i + 2];
        let a = data[i + 3];

        // Chroma key background removal
        if (effects.chromaEnabled) {
          const dist = Math.hypot(r - keyR, g - keyG, b - keyB);
          if (dist <= effects.chromaTolerance) {
            a = 0;
          } else if (effects.chromaFeather > 0 && dist <= effects.chromaTolerance + effects.chromaFeather) {
            const factor = (dist - effects.chromaTolerance) / effects.chromaFeather;
            a = Math.round(a * factor);
          }
        }

        // Warm / Cool temperature shift
        if (tempShift !== 0) {
          r += tempShift;
          g += tempShift * 0.16;
          b -= tempShift;
        }

        if (effects.mode === 'duotone') {
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          r = duoDarkR + (duoLightR - duoDarkR) * lum;
          g = duoDarkG + (duoLightG - duoDarkG) * lum;
          b = duoDarkB + (duoLightB - duoDarkB) * lum;
        } else if (effects.mode === 'posterize') {
          r = Math.round(r / step) * step;
          g = Math.round(g / step) * step;
          b = Math.round(b / step) * step;
        }

        if (grainAmp > 0) {
          const n = (Math.random() - 0.5) * grainAmp;
          r += n;
          g += n;
          b += n;
        }

        data[i] = clampByte(r);
        data[i + 1] = clampByte(g);
        data[i + 2] = clampByte(b);
        data[i + 3] = clampByte(a);
      }

      if (adjustments.sharpen > 0) {
        applyConvolution(
          data,
          baseW,
          baseH,
          [0, -1, 0, -1, 5, -1, 0, -1, 0],
          1,
          0,
          adjustments.sharpen / 100
        );
      }

      if (effects.mode === 'emboss') {
        applyConvolution(data, baseW, baseH, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, 128, 0.9);
      } else if (effects.mode === 'edge' || effects.mode === 'sketch') {
        applyConvolution(data, baseW, baseH, [-1, -1, -1, -1, 8, -1, -1, -1, -1], 1, 0, 1);
        if (effects.mode === 'sketch') {
          for (let i = 0; i < data.length; i += 4) {
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            const inv = clampByte(255 - lum * 1.4);
            data[i] = inv;
            data[i + 1] = inv;
            data[i + 2] = inv;
          }
        }
      }

      wctx.putImageData(imgData, 0, 0);
    } catch {
      // SecurityError if remote canvas is tainted; ignore pixel ops gracefully
    }
  }

  // 4. Vignette
  if (adjustments.vignette > 0) {
    const outerR = Math.hypot(baseW, baseH) / 2;
    const innerR = outerR * 0.35;
    const grad = wctx.createRadialGradient(baseW / 2, baseH / 2, innerR, baseW / 2, baseH / 2, outerR);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${(adjustments.vignette / 100) * 0.78})`);
    wctx.fillStyle = grad;
    wctx.fillRect(0, 0, baseW, baseH);
  }

  // 5. Freehand Draw / Privacy Pixelate Strokes
  if (strokes.length > 0) {
    const minDim = Math.min(baseW, baseH);
    strokes.forEach((stroke) => {
      if (stroke.points.length === 0) return;
      const pxSize = Math.max(2, (stroke.size / 100) * minDim);
      if (stroke.mode === 'pixelate') {
        stroke.points.forEach((pt) => {
          const cx = pt.x * baseW;
          const cy = pt.y * baseH;
          const r = pxSize * 0.65;
          const bx = Math.max(0, Math.floor(cx - r));
          const by = Math.max(0, Math.floor(cy - r));
          const bw = Math.min(baseW - bx, Math.ceil(r * 2));
          const bh = Math.min(baseH - by, Math.ceil(r * 2));
          if (bw <= 0 || bh <= 0) return;
          try {
            const tile = wctx.getImageData(bx, by, bw, bh);
            let sr = 0, sg = 0, sb = 0, cnt = 0;
            for (let i = 0; i < tile.data.length; i += 4) {
              sr += tile.data[i];
              sg += tile.data[i + 1];
              sb += tile.data[i + 2];
              cnt++;
            }
            if (cnt > 0) {
              wctx.fillStyle = `rgb(${Math.round(sr / cnt)},${Math.round(sg / cnt)},${Math.round(sb / cnt)})`;
              wctx.fillRect(bx, by, bw, bh);
            }
          } catch {
            // fallback privacy block
            wctx.fillStyle = 'rgba(15,23,42,0.85)';
            wctx.fillRect(bx, by, bw, bh);
          }
        });
      } else {
        wctx.save();
        wctx.strokeStyle = stroke.color;
        wctx.globalAlpha = stroke.opacity;
        wctx.lineWidth = pxSize;
        wctx.lineCap = 'round';
        wctx.lineJoin = 'round';
        wctx.beginPath();
        stroke.points.forEach((pt, idx) => {
          if (idx === 0) wctx.moveTo(pt.x * baseW, pt.y * baseH);
          else wctx.lineTo(pt.x * baseW, pt.y * baseH);
        });
        wctx.stroke();
        wctx.restore();
      }
    });
  }

  // 6. Optional target resize dimensions
  let contentCanvas = work;
  if (options?.overrideWidth && options?.overrideHeight) {
    const tw = Math.max(1, Math.round(options.overrideWidth));
    const th = Math.max(1, Math.round(options.overrideHeight));
    const fit = options.resizeFit || 'cover';
    const resized = document.createElement('canvas');
    resized.width = tw;
    resized.height = th;
    const rctx = resized.getContext('2d');
    if (rctx) {
      rctx.imageSmoothingEnabled = true;
      rctx.imageSmoothingQuality = 'high';
      if (fit === 'contain' && options.resizeBgColor && options.resizeBgColor !== 'transparent') {
        rctx.fillStyle = options.resizeBgColor;
        rctx.fillRect(0, 0, tw, th);
      }
      if (fit === 'stretch') {
        rctx.drawImage(work, 0, 0, tw, th);
      } else {
        const sRatio = work.width / work.height;
        const dRatio = tw / th;
        if (fit === 'cover') {
          let csx = 0, csy = 0, csw = work.width, csh = work.height;
          if (sRatio > dRatio) {
            csw = work.height * dRatio;
            csx = (work.width - csw) / 2;
          } else {
            csh = work.width / dRatio;
            csy = (work.height - csh) / 2;
          }
          rctx.drawImage(work, csx, csy, csw, csh, 0, 0, tw, th);
        } else {
          let dw = tw, dh = th;
          if (sRatio > dRatio) dh = tw / sRatio;
          else dw = th * sRatio;
          rctx.drawImage(work, 0, 0, work.width, work.height, (tw - dw) / 2, (th - dh) / 2, dw, dh);
        }
      }
      contentCanvas = resized;
    }
  }

  // 7. Apply Frame / Shape Mask
  const cw = contentCanvas.width;
  const ch = contentCanvas.height;
  let finalCanvas = contentCanvas;

  if (transform.frameStyle === 'polaroid') {
    const border = Math.round(cw * 0.06);
    const bottom = Math.round(Math.max(ch * 0.19, cw * 0.16));
    const framed = document.createElement('canvas');
    framed.width = cw + border * 2;
    framed.height = ch + border + bottom;
    const fctx = framed.getContext('2d');
    if (fctx) {
      fctx.fillStyle = transform.frameColor || '#fffdf8';
      fctx.fillRect(0, 0, framed.width, framed.height);
      fctx.drawImage(contentCanvas, border, border);
      if (transform.polaroidCaption || transform.polaroidDate) {
        fctx.textAlign = 'center';
        fctx.fillStyle = '#1e293b';
        if (transform.polaroidCaption) {
          const capSize = Math.max(14, Math.round(framed.width * 0.042));
          fctx.font = `italic 600 ${capSize}px Georgia, serif`;
          fctx.fillText(transform.polaroidCaption, framed.width / 2, ch + border + bottom * 0.48);
        }
        if (transform.polaroidDate) {
          const dtSize = Math.max(10, Math.round(framed.width * 0.025));
          fctx.fillStyle = '#64748b';
          fctx.font = `600 ${dtSize}px sans-serif`;
          fctx.fillText(transform.polaroidDate, framed.width / 2, ch + border + bottom * 0.78);
        }
      }
      finalCanvas = framed;
    }
  } else if (transform.frameStyle === 'solid') {
    const border = Math.round((Math.min(cw, ch) * transform.frameWidth) / 100);
    const framed = document.createElement('canvas');
    framed.width = cw + border * 2;
    framed.height = ch + border * 2;
    const fctx = framed.getContext('2d');
    if (fctx) {
      fctx.fillStyle = transform.frameColor || '#ffffff';
      fctx.fillRect(0, 0, framed.width, framed.height);
      fctx.drawImage(contentCanvas, border, border);
      finalCanvas = framed;
    }
  } else if (transform.frameStyle === 'circle' || transform.frameStyle === 'heart' || transform.frameStyle === 'rounded' || transform.cornerRadius > 0) {
    const masked = document.createElement('canvas');
    masked.width = cw;
    masked.height = ch;
    const mctx = masked.getContext('2d');
    if (mctx) {
      mctx.beginPath();
      if (transform.frameStyle === 'circle') {
        mctx.ellipse(cw / 2, ch / 2, Math.min(cw, ch) / 2, Math.min(cw, ch) / 2, 0, 0, Math.PI * 2);
      } else if (transform.frameStyle === 'heart') {
        const s = Math.min(cw, ch);
        const ox = (cw - s) / 2;
        const oy = (ch - s) / 2;
        mctx.moveTo(ox + s * 0.5, oy + s * 0.88);
        mctx.bezierCurveTo(ox + s * 0.14, oy + s * 0.64, ox + s * 0.04, oy + s * 0.36, ox + s * 0.24, oy + s * 0.19);
        mctx.bezierCurveTo(ox + s * 0.38, oy + s * 0.08, ox + s * 0.48, oy + s * 0.19, ox + s * 0.5, oy + s * 0.29);
        mctx.bezierCurveTo(ox + s * 0.52, oy + s * 0.19, ox + s * 0.62, oy + s * 0.08, ox + s * 0.76, oy + s * 0.19);
        mctx.bezierCurveTo(ox + s * 0.96, oy + s * 0.36, ox + s * 0.86, oy + s * 0.64, ox + s * 0.5, oy + s * 0.88);
      } else {
        const pct = transform.frameStyle === 'rounded' ? Math.max(12, transform.cornerRadius) : transform.cornerRadius;
        const r = (Math.min(cw, ch) * pct) / 100;
        mctx.roundRect(0, 0, cw, ch, r);
      }
      mctx.closePath();
      mctx.clip();
      mctx.drawImage(contentCanvas, 0, 0);
      finalCanvas = masked;
    }
  }

  // 8. Watermark text & logo overlay
  if (!options?.skipWatermark && watermark.enabled) {
    const outCtx = finalCanvas.getContext('2d');
    if (outCtx) {
      const fw = finalCanvas.width;
      const fh = finalCanvas.height;
      const minDim = Math.min(fw, fh);
      const margin = Math.round(minDim * 0.045);

      if (watermark.text.trim()) {
        outCtx.save();
        const fontPx = Math.max(12, Math.round((watermark.fontSize / 100) * minDim));
        outCtx.font = `${watermark.bold ? 'bold' : 'normal'} ${fontPx}px ${watermark.fontFamily}`;
        outCtx.fillStyle = watermark.color;
        outCtx.globalAlpha = watermark.opacity / 100;
        outCtx.textAlign = 'center';
        outCtx.textBaseline = 'middle';
        if (watermark.shadow) {
          outCtx.shadowColor = 'rgba(0,0,0,0.45)';
          outCtx.shadowBlur = Math.max(3, fontPx * 0.22);
          outCtx.shadowOffsetY = 2;
        }
        const metrics = outCtx.measureText(watermark.text);
        if (watermark.position === 'tiled') {
          const stepX = Math.max(metrics.width + fontPx * 2.2, fw * 0.28);
          const stepY = Math.max(fontPx * 4.2, fh * 0.2);
          const rad = (watermark.rotation * Math.PI) / 180;
          for (let y = -fh * 0.2; y < fh * 1.2; y += stepY) {
            for (let x = -fw * 0.2; x < fw * 1.2; x += stepX) {
              outCtx.save();
              outCtx.translate(x, y);
              outCtx.rotate(rad);
              outCtx.fillText(watermark.text, 0, 0);
              outCtx.restore();
            }
          }
        } else {
          const [tx, ty] = computeAnchorCoords(
            watermark.position,
            fw,
            fh,
            metrics.width,
            fontPx,
            margin
          );
          outCtx.translate(tx, ty);
          if (watermark.position === 'center') {
            outCtx.rotate((watermark.rotation * Math.PI) / 180);
          }
          outCtx.fillText(watermark.text, 0, 0);
        }
        outCtx.restore();
      }

      if (options?.logoImg) {
        const lImg = options.logoImg;
        const lw = Math.round((watermark.logoScale / 100) * minDim);
        const lh = Math.round(lw * (lImg.naturalHeight / Math.max(1, lImg.naturalWidth)));
        const [lx, ly] = computeAnchorCoords(watermark.logoPosition, fw, fh, lw, lh, margin);
        outCtx.save();
        outCtx.globalAlpha = watermark.logoOpacity / 100;
        outCtx.drawImage(lImg, lx - lw / 2, ly - lh / 2, lw, lh);
        outCtx.restore();
      }
    }
  }

  return finalCanvas;
}

/**
 * Exports a canvas to the selected output format Blob (PNG, JPEG, WebP, BMP, or SVG).
 */
export async function exportCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: OutputFormat,
  quality = 0.9,
  matteColor = '#ffffff'
): Promise<Blob> {
  if (format === 'image/bmp') {
    return canvasToBmpBlob(canvas, matteColor);
  }
  if (format === 'image/svg+xml') {
    return canvasToSvgBlob(canvas);
  }

  let targetCanvas = canvas;
  if (format === 'image/jpeg') {
    // Flatten transparency onto matte background for JPEG
    const flat = document.createElement('canvas');
    flat.width = canvas.width;
    flat.height = canvas.height;
    const fctx = flat.getContext('2d');
    if (fctx) {
      fctx.fillStyle = matteColor;
      fctx.fillRect(0, 0, flat.width, flat.height);
      fctx.drawImage(canvas, 0, 0);
      targetCanvas = flat;
    }
  }

  return new Promise<Blob>((resolve, reject) => {
    targetCanvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error(`Unable to export image as ${format}.`));
      },
      format,
      quality
    );
  });
}

/**
 * Exports a canvas into a crisp single-page PDF file.
 */
export function exportCanvasToPdf(canvas: HTMLCanvasElement, filename: string) {
  const isLandscape = canvas.width > canvas.height;
  const pdf = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const pw = pdf.internal.pageSize.getWidth();
  const ph = pdf.internal.pageSize.getHeight();
  const margin = 10;
  const maxW = pw - margin * 2;
  const maxH = ph - margin * 2;

  const ratio = canvas.width / canvas.height;
  let w = maxW;
  let h = w / ratio;
  if (h > maxH) {
    h = maxH;
    w = h * ratio;
  }

  const x = (pw - w) / 2;
  const y = (ph - h) / 2;
  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  pdf.addImage(dataUrl, 'JPEG', x, y, w, h);
  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

export interface DominantColor {
  hex: string;
  rgb: string;
  pct: number;
}

/**
 * Extracts the dominant color palette from an HTMLCanvasElement via bucket quantization.
 */
export function extractDominantPalette(canvas: HTMLCanvasElement, count = 8): DominantColor[] {
  const sample = document.createElement('canvas');
  sample.width = 64;
  sample.height = 64;
  const sctx = sample.getContext('2d');
  if (!sctx) return [];
  sctx.drawImage(canvas, 0, 0, 64, 64);

  try {
    const data = sctx.getImageData(0, 0, 64, 64).data;
    const buckets = new Map<string, { r: number; g: number; b: number; n: number }>();
    let total = 0;

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const qr = Math.round(data[i] / 24) * 24;
      const qg = Math.round(data[i + 1] / 24) * 24;
      const qb = Math.round(data[i + 2] / 24) * 24;
      const key = `${qr},${qg},${qb}`;
      const existing = buckets.get(key);
      if (existing) {
        existing.r += data[i];
        existing.g += data[i + 1];
        existing.b += data[i + 2];
        existing.n += 1;
      } else {
        buckets.set(key, { r: data[i], g: data[i + 1], b: data[i + 2], n: 1 });
      }
      total++;
    }

    if (total === 0) return [];
    return Array.from(buckets.values())
      .sort((a, b) => b.n - a.n)
      .slice(0, count)
      .map((b) => {
        const r = clampByte(b.r / b.n);
        const g = clampByte(b.g / b.n);
        const bl = clampByte(b.b / b.n);
        const hex = `#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
        return {
          hex,
          rgb: `rgb(${r}, ${g}, ${bl})`,
          pct: Math.max(1, Math.round((b.n / total) * 100)),
        };
      });
  } catch {
    return [];
  }
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function getExtensionForFormat(format: OutputFormat): string {
  switch (format) {
    case 'image/png':
      return 'png';
    case 'image/jpeg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
    case 'image/bmp':
      return 'bmp';
    case 'image/svg+xml':
      return 'svg';
    default:
      return 'png';
  }
}
