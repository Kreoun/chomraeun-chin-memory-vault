import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';

export type CutoutMode = 'portrait-ai' | 'auto-backdrop' | 'saliency';
export type CutoutBackdropType = 'transparent' | 'solid' | 'gradient' | 'bokeh';
export type CutoutEngineUsed = 'mediapipe-ai' | 'local-backdrop' | 'local-saliency';

export interface MaskRefineStroke {
  points: { x: number; y: number }[]; // normalized 0..1
  size: number; // normalized % of min dimension
  action: 'keep' | 'erase';
}

export interface CutoutRenderOptions {
  threshold: number; // 0.05..0.95 (default 0.48)
  softness: number; // 0.02..0.45 (default 0.16)
  expand: number; // -4..4 px mask choke/expand
  invert: boolean;
  despill: number; // 0..100 edge halo cleanup
  backdropType: CutoutBackdropType;
  backdropColor: string;
  backdropColor2: string;
  bokehBlur: number; // 4..32 px
  stickerOutline: boolean;
  stickerWidth: number; // 2..28 px
  stickerColor: string;
  refineStrokes: MaskRefineStroke[];
}

export const DEFAULT_CUTOUT_OPTIONS: CutoutRenderOptions = {
  threshold: 0.48,
  softness: 0.16,
  expand: 0,
  invert: false,
  despill: 30,
  backdropType: 'transparent',
  backdropColor: '#fff1f2',
  backdropColor2: '#fde68a',
  bokehBlur: 14,
  stickerOutline: false,
  stickerWidth: 10,
  stickerColor: '#ffffff',
  refineStrokes: [],
};

export interface CutoutMaskResult {
  mask: Float32Array; // 0 = background, 1 = foreground (person/subject)
  width: number;
  height: number;
  engineUsed: CutoutEngineUsed;
  foregroundPct: number;
  note?: string;
}

const MEDIAPIPE_WASM_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const SELFIE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite';

let cachedSegmenter: ImageSegmenter | null = null;
let segmenterInitPromise: Promise<ImageSegmenter> | null = null;

async function getOrCreateSegmenter(
  onProgress?: (msg: string) => void
): Promise<ImageSegmenter> {
  if (cachedSegmenter) return cachedSegmenter;
  if (segmenterInitPromise) return segmenterInitPromise;

  segmenterInitPromise = (async () => {
    onProgress?.('Loading AI portrait model...');
    const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
    try {
      const gpuSeg = await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: SELFIE_MODEL_URL,
          delegate: 'GPU',
        },
        outputConfidenceMasks: true,
        outputCategoryMask: false,
        runningMode: 'IMAGE',
      });
      cachedSegmenter = gpuSeg;
      return gpuSeg;
    } catch {
      onProgress?.('Switching to CPU portrait engine...');
      const cpuSeg = await ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: SELFIE_MODEL_URL,
          delegate: 'CPU',
        },
        outputConfidenceMasks: true,
        outputCategoryMask: false,
        runningMode: 'IMAGE',
      });
      cachedSegmenter = cpuSeg;
      return cpuSeg;
    }
  })();

  try {
    return await segmenterInitPromise;
  } catch (err) {
    segmenterInitPromise = null;
    throw err;
  }
}

function calcForegroundPct(mask: Float32Array): number {
  if (!mask.length) return 0;
  let fg = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] >= 0.5) fg++;
  }
  return Math.round((fg / mask.length) * 100);
}

/**
 * Computes a smooth smart border-flood backdrop removal mask locally in the browser
 * (samples outer perimeter colors, floods inward along similar hues, keeps central subject).
 */
function runLocalBackdropMask(sourceCanvas: HTMLCanvasElement): CutoutMaskResult {
  const maxWork = 320;
  const scale = Math.min(1, maxWork / Math.max(sourceCanvas.width, sourceCanvas.height));
  const w = Math.max(16, Math.round(sourceCanvas.width * scale));
  const h = Math.max(16, Math.round(sourceCanvas.height * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d');
  if (!ctx) {
    return {
      mask: new Float32Array(w * h).fill(1),
      width: w,
      height: h,
      engineUsed: 'local-backdrop',
      foregroundPct: 100,
    };
  }

  ctx.drawImage(sourceCanvas, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  // Sample edge border pixels into quantized color clusters for background palette
  const samples: [number, number, number][] = [];
  const step = Math.max(1, Math.floor(Math.min(w, h) / 28));
  for (let x = 0; x < w; x += step) {
    const topIdx = x * 4;
    const botIdx = ((h - 1) * w + x) * 4;
    samples.push([data[topIdx], data[topIdx + 1], data[topIdx + 2]]);
    samples.push([data[botIdx], data[botIdx + 1], data[botIdx + 2]]);
  }
  for (let y = 0; y < h; y += step) {
    const lIdx = y * w * 4;
    const rIdx = (y * w + (w - 1)) * 4;
    samples.push([data[lIdx], data[lIdx + 1], data[lIdx + 2]]);
    samples.push([data[rIdx], data[rIdx + 1], data[rIdx + 2]]);
  }

  const distToBg = (r: number, g: number, b: number): number => {
    let minD = 9999;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      // Weighted perceptual RGB distance
      const dr = r - s[0];
      const dg = g - s[1];
      const db = b - s[2];
      const d = Math.sqrt(dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11);
      if (d < minD) minD = d;
    }
    return minD;
  };

  // BFS flood-fill from image border through background-like pixels
  const visited = new Uint8Array(w * h);
  const bgProb = new Float32Array(w * h);
  const queue: number[] = [];

  const push = (idx: number) => {
    if (!visited[idx]) {
      visited[idx] = 1;
      queue.push(idx);
    }
  };

  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + (w - 1));
  }

  const thresholdHard = 24;
  const thresholdSoft = 42;
  let head = 0;

  while (head < queue.length) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    const di = idx * 4;
    const r = data[di];
    const g = data[di + 1];
    const b = data[di + 2];

    const d = distToBg(r, g, b);
    if (d <= thresholdSoft) {
      const norm = d <= thresholdHard ? 1 : 1 - (d - thresholdHard) / (thresholdSoft - thresholdHard);
      // Slight protection near vertical center for portraits
      bgProb[idx] = norm;

      if (d <= thresholdHard + 6) {
        const neighbors = [
          x > 0 ? idx - 1 : -1,
          x < w - 1 ? idx + 1 : -1,
          y > 0 ? idx - w : -1,
          y < h - 1 ? idx + w : -1,
        ];
        for (let n = 0; n < 4; n++) {
          const ni = neighbors[n];
          if (ni >= 0 && !visited[ni]) {
            const ndi = ni * 4;
            const localJump = Math.hypot(
              data[ndi] - r,
              data[ndi + 1] - g,
              data[ndi + 2] - b
            );
            if (localJump < 28) {
              visited[ni] = 1;
              queue.push(ni);
            }
          }
        }
      }
    }
  }

  const mask = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    mask[i] = Math.max(0, Math.min(1, 1 - bgProb[i]));
  }

  // Smooth mask edges with one box blur pass
  const smoothed = blurFloatMask(mask, w, h, 1);

  return {
    mask: smoothed,
    width: w,
    height: h,
    engineUsed: 'local-backdrop',
    foregroundPct: calcForegroundPct(smoothed),
  };
}

/**
 * Center-weighted foreground saliency mask using contrast from border mean color
 * plus soft elliptical portrait prior (useful for busy outdoor family photos offline).
 */
function runLocalSaliencyMask(sourceCanvas: HTMLCanvasElement): CutoutMaskResult {
  const maxWork = 260;
  const scale = Math.min(1, maxWork / Math.max(sourceCanvas.width, sourceCanvas.height));
  const w = Math.max(16, Math.round(sourceCanvas.width * scale));
  const h = Math.max(16, Math.round(sourceCanvas.height * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d');
  if (!ctx) {
    return {
      mask: new Float32Array(w * h).fill(1),
      width: w,
      height: h,
      engineUsed: 'local-saliency',
      foregroundPct: 100,
    };
  }

  ctx.drawImage(sourceCanvas, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  // Border average RGB
  let br = 0, bg = 0, bb = 0, bCount = 0;
  for (let x = 0; x < w; x += 2) {
    const t = x * 4;
    const b = ((h - 1) * w + x) * 4;
    br += data[t] + data[b];
    bg += data[t + 1] + data[b + 1];
    bb += data[t + 2] + data[b + 2];
    bCount += 2;
  }
  for (let y = 0; y < h; y += 2) {
    const l = y * w * 4;
    const r = (y * w + (w - 1)) * 4;
    br += data[l] + data[r];
    bg += data[l + 1] + data[r + 1];
    bb += data[l + 2] + data[r + 2];
    bCount += 2;
  }
  br /= Math.max(1, bCount);
  bg /= Math.max(1, bCount);
  bb /= Math.max(1, bCount);

  const mask = new Float32Array(w * h);
  const cx = w * 0.5;
  const cy = h * 0.54;
  const rx = w * 0.42;
  const ry = h * 0.48;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const di = idx * 4;
      const r = data[di];
      const g = data[di + 1];
      const b = data[di + 2];

      const colorDiff = Math.hypot(r - br, g - bg, b - bb) / 220;
      const ex = (x - cx) / rx;
      const ey = (y - cy) / ry;
      const radial = Math.sqrt(ex * ex + ey * ey);
      const spatialPrior = Math.max(0, Math.min(1, 1.35 - radial * 0.92));

      // Gentle skin-tone boost for portrait preservation
      const isSkin =
        r > 85 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 12 && r - b > 18;
      const skinBoost = isSkin && radial < 1.1 ? 0.22 : 0;

      const score = spatialPrior * 0.68 + Math.min(1, colorDiff) * 0.42 + skinBoost;
      mask[idx] = Math.max(0, Math.min(1, (score - 0.36) * 2.2));
    }
  }

  const smoothed = blurFloatMask(mask, w, h, 2);
  return {
    mask: smoothed,
    width: w,
    height: h,
    engineUsed: 'local-saliency',
    foregroundPct: calcForegroundPct(smoothed),
  };
}

function blurFloatMask(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  if (radius <= 0) return src;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);

  // Horizontal pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let count = 0;
      const start = Math.max(0, x - radius);
      const end = Math.min(w - 1, x + radius);
      for (let kx = start; kx <= end; kx++) {
        sum += src[y * w + kx];
        count++;
      }
      tmp[y * w + x] = sum / count;
    }
  }

  // Vertical pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let count = 0;
      const start = Math.max(0, y - radius);
      const end = Math.min(h - 1, y + radius);
      for (let ky = start; ky <= end; ky++) {
        sum += tmp[ky * w + x];
        count++;
      }
      out[y * w + x] = sum / count;
    }
  }

  return out;
}

function morphFloatMask(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  const r = Math.round(radius);
  if (r === 0) return src;
  const absR = Math.min(4, Math.abs(r));
  const dilate = r > 0;
  const out = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let best = dilate ? 0 : 1;
      for (let ky = -absR; ky <= absR; ky++) {
        const ny = y + ky;
        if (ny < 0 || ny >= h) continue;
        for (let kx = -absR; kx <= absR; kx++) {
          const nx = x + kx;
          if (nx < 0 || nx >= w) continue;
          const v = src[ny * w + nx];
          if (dilate ? v > best : v < best) best = v;
        }
      }
      out[y * w + x] = best;
    }
  }
  return out;
}

/**
 * Runs one-click portrait isolation / background removal.
 * Uses MediaPipe AI Selfie/Person Segmenter when available, and gracefully falls back
 * to smart local edge/backdrop segmentation if the browser cannot load the model.
 */
export async function runPortraitSegmentation(
  sourceCanvas: HTMLCanvasElement,
  mode: CutoutMode,
  onProgress?: (msg: string) => void
): Promise<CutoutMaskResult> {
  if (mode === 'auto-backdrop') {
    onProgress?.('Analyzing backdrop edges...');
    return runLocalBackdropMask(sourceCanvas);
  }
  if (mode === 'saliency') {
    onProgress?.('Estimating portrait foreground...');
    return runLocalSaliencyMask(sourceCanvas);
  }

  try {
    const segmenter = await getOrCreateSegmenter(onProgress);
    onProgress?.('Isolating family portrait...');
    const result = segmenter.segment(sourceCanvas);
    const masks = result.confidenceMasks;
    if (masks && masks.length > 0) {
      // Selfie segmenter outputs background mask [0] or person mask depending on model version.
      // For single-output selfie_segmenter, index 0 is person confidence; for 2-output, index 1 is person.
      const personMaskObj = masks.length >= 2 ? masks[1] : masks[0];
      const raw = personMaskObj.getAsFloat32Array();
      const copy = new Float32Array(raw);
      const mw = personMaskObj.width;
      const mh = personMaskObj.height;

      // Clean up WASM mask handles
      masks.forEach((m) => m.close());
      result.close();

      // Check orientation sanity: if corners average higher than center on 1-mask models, invert it
      const centerVal = copy[Math.floor(mh / 2) * mw + Math.floor(mw / 2)];
      const cornerAvg =
        (copy[0] + copy[mw - 1] + copy[(mh - 1) * mw] + copy[mh * mw - 1]) / 4;
      if (masks.length === 1 && cornerAvg > centerVal + 0.35) {
        for (let i = 0; i < copy.length; i++) copy[i] = 1 - copy[i];
      }

      return {
        mask: copy,
        width: mw,
        height: mh,
        engineUsed: 'mediapipe-ai',
        foregroundPct: calcForegroundPct(copy),
      };
    }
    throw new Error('No confidence mask returned.');
  } catch {
    onProgress?.('Using fast local smart cutout engine...');
    const fallback = runLocalBackdropMask(sourceCanvas);
    return {
      ...fallback,
      note: 'AI model could not be loaded in this network, so Smart Local Cutout ran instead. You can fine-tune edges with the sliders or Keep/Erase brush.',
    };
  }
}

/**
 * Composites the isolated foreground cutout onto transparent, solid, gradient, or Portrait Bokeh backdrop,
 * applying threshold, feathering, expand/choke, despill, Keep/Erase strokes, and optional sticker outline.
 */
export function renderCutoutComposite(
  sourceCanvas: HTMLCanvasElement,
  maskResult: CutoutMaskResult,
  options: CutoutRenderOptions
): HTMLCanvasElement {
  const outW = sourceCanvas.width;
  const outH = sourceCanvas.height;

  // 1. Build processed mask at mask resolution
  let procMask = new Float32Array(maskResult.mask);
  const mw = maskResult.width;
  const mh = maskResult.height;

  if (options.expand !== 0) {
    procMask = morphFloatMask(procMask, mw, mh, options.expand);
  }

  const softBlur = Math.max(0, Math.round(options.softness * 6));
  if (softBlur > 0) {
    procMask = blurFloatMask(procMask, mw, mh, Math.min(3, softBlur));
  }

  const low = Math.max(0, options.threshold - options.softness * 0.65);
  const high = Math.min(1, options.threshold + options.softness * 0.65);
  const span = Math.max(0.01, high - low);

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = mw;
  maskCanvas.height = mh;
  const mkCtx = maskCanvas.getContext('2d');
  if (mkCtx) {
    const mkData = mkCtx.createImageData(mw, mh);
    for (let i = 0; i < mw * mh; i++) {
      let a = (procMask[i] - low) / span;
      if (a < 0) a = 0;
      if (a > 1) a = 1;
      // Smoothstep curve for natural edges
      a = a * a * (3 - 2 * a);
      if (options.invert) a = 1 - a;
      const idx = i * 4;
      mkData.data[idx] = 255;
      mkData.data[idx + 1] = 255;
      mkData.data[idx + 2] = 255;
      mkData.data[idx + 3] = Math.round(a * 255);
    }
    mkCtx.putImageData(mkData, 0, 0);
  }

  // 2. Upscale mask onto full output resolution and apply user Keep/Erase brush strokes
  const fullMask = document.createElement('canvas');
  fullMask.width = outW;
  fullMask.height = outH;
  const fmCtx = fullMask.getContext('2d');
  if (fmCtx) {
    fmCtx.imageSmoothingEnabled = true;
    fmCtx.imageSmoothingQuality = 'high';
    fmCtx.drawImage(maskCanvas, 0, 0, outW, outH);

    if (options.refineStrokes.length > 0) {
      const minDim = Math.min(outW, outH);
      options.refineStrokes.forEach((stroke) => {
        if (!stroke.points.length) return;
        fmCtx.save();
        fmCtx.globalCompositeOperation =
          stroke.action === 'erase' ? 'destination-out' : 'source-over';
        fmCtx.strokeStyle = 'rgba(255,255,255,1)';
        fmCtx.lineWidth = Math.max(4, (stroke.size / 100) * minDim);
        fmCtx.lineCap = 'round';
        fmCtx.lineJoin = 'round';
        fmCtx.beginPath();
        stroke.points.forEach((pt, idx) => {
          if (idx === 0) fmCtx.moveTo(pt.x * outW, pt.y * outH);
          else fmCtx.lineTo(pt.x * outW, pt.y * outH);
        });
        fmCtx.stroke();
        fmCtx.restore();
      });
    }
  }

  // 3. Apply mask onto foreground cutout canvas
  const fgCanvas = document.createElement('canvas');
  fgCanvas.width = outW;
  fgCanvas.height = outH;
  const fgCtx = fgCanvas.getContext('2d');
  if (fgCtx) {
    fgCtx.drawImage(sourceCanvas, 0, 0);
    fgCtx.globalCompositeOperation = 'destination-in';
    fgCtx.drawImage(fullMask, 0, 0);
    fgCtx.globalCompositeOperation = 'source-over';

    // Edge halo despill: gently reduces luminance & saturation drift on semi-transparent hair fringe
    if (options.despill > 0) {
      try {
        const imgData = fgCtx.getImageData(0, 0, outW, outH);
        const d = imgData.data;
        const factor = (options.despill / 100) * 0.45;
        for (let i = 0; i < d.length; i += 4) {
          const a = d[i + 3];
          if (a > 12 && a < 215) {
            // Pull bright fringe slightly darker/neutralized
            const avg = (d[i] + d[i + 1] + d[i + 2]) / 3;
            d[i] = Math.round(d[i] * (1 - factor) + avg * factor * 0.72);
            d[i + 1] = Math.round(d[i + 1] * (1 - factor) + avg * factor * 0.72);
            d[i + 2] = Math.round(d[i + 2] * (1 - factor) + avg * factor * 0.72);
          }
        }
        fgCtx.putImageData(imgData, 0, 0);
      } catch {
        // Ignore if tainted
      }
    }
  }

  // 4. Composite final output with selected backdrop & optional sticker outline
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d');
  if (!octx) return fgCanvas;

  if (options.backdropType === 'solid') {
    octx.fillStyle = options.backdropColor;
    octx.fillRect(0, 0, outW, outH);
  } else if (options.backdropType === 'gradient') {
    const grad = octx.createLinearGradient(0, 0, outW, outH);
    grad.addColorStop(0, options.backdropColor);
    grad.addColorStop(1, options.backdropColor2);
    octx.fillStyle = grad;
    octx.fillRect(0, 0, outW, outH);
  } else if (options.backdropType === 'bokeh') {
    octx.save();
    octx.filter = `blur(${options.bokehBlur}px) saturate(112%) brightness(96%)`;
    // Slightly scale up to prevent transparent blur fringes along edges
    octx.drawImage(sourceCanvas, -options.bokehBlur, -options.bokehBlur, outW + options.bokehBlur * 2, outH + options.bokehBlur * 2);
    octx.restore();
  }

  // Optional sticker outline using radial silhouette stamps
  if (options.stickerOutline && options.stickerWidth > 0) {
    const outlineMask = document.createElement('canvas');
    outlineMask.width = outW;
    outlineMask.height = outH;
    const omCtx = outlineMask.getContext('2d');
    if (omCtx) {
      omCtx.drawImage(fgCanvas, 0, 0);
      omCtx.globalCompositeOperation = 'source-in';
      omCtx.fillStyle = options.stickerColor || '#ffffff';
      omCtx.fillRect(0, 0, outW, outH);

      const radius = Math.max(2, Math.round((options.stickerWidth / 1000) * Math.max(outW, outH)) || options.stickerWidth);
      const steps = 16;
      for (let i = 0; i < steps; i++) {
        const angle = (i / steps) * Math.PI * 2;
        octx.drawImage(
          outlineMask,
          Math.cos(angle) * radius,
          Math.sin(angle) * radius
        );
      }
      octx.drawImage(outlineMask, 0, 0);
    }
  }

  octx.drawImage(fgCanvas, 0, 0);
  return out;
}
