import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Brush,
  Check,
  Code2,
  Copy,
  Crop,
  Download,
  Droplet,
  Eraser,
  Eye,
  FileImage,
  FlipHorizontal,
  FlipVertical,
  FolderPlus,
  Grid3x3,
  Heart,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Lock,
  Maximize2,
  Palette,
  Pipette,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  Scissors,
  Sliders,
  Sparkles,
  Square,
  Type,
  Undo2,
  Unlock,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { Photo } from '../../types';
import { Language } from '../../utils/translations';
import { triggerConfettiBurst } from '../../utils/confetti';
import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_EDIT_STATE,
  DEFAULT_EFFECTS,
  DEFAULT_TRANSFORM,
  DUOTONE_PRESETS,
  DominantColor,
  DrawStroke,
  EffectMode,
  FILTER_PRESETS,
  FrameStyle,
  OutputFormat,
  PhotoAdjustments,
  PhotoEditState,
  WatermarkPosition,
  exportCanvasToBlob,
  exportCanvasToPdf,
  extractDominantPalette,
  formatBytes,
  getExtensionForFormat,
  loadImageElement,
  renderEditedCanvas,
  triggerBlobDownload,
} from '../../utils/photoEngine';
import {
  IconShape,
  buildFaviconHtmlSnippet,
  buildWebManifestSnippet,
  canvasToPngBytes,
  encodeIcoFromPngBuffers,
  renderIconCanvas,
} from '../../utils/iconEncoder';
import {
  CutoutMaskResult,
  CutoutMode,
  CutoutRenderOptions,
  DEFAULT_CUTOUT_OPTIONS,
  MaskRefineStroke,
  renderCutoutComposite,
  runPortraitSegmentation,
} from '../../utils/portraitCutout';
import { BatchProcessorPanel } from './BatchProcessorPanel';
import { AiCutoutPanel } from './AiCutoutPanel';

interface PhotoStudioViewProps {
  photos: Photo[];
  language: Language;
  onBackToGallery: () => void;
  onAddPhoto?: (photo: Photo) => void;
  siteLogoUrl?: string;
}

type StudioTab =
  | 'edit'
  | 'cutout'
  | 'transform'
  | 'resize'
  | 'convert'
  | 'icon'
  | 'watermark'
  | 'effects'
  | 'batch';

const STUDIO_TABS: {
  id: StudioTab;
  label: string;
  labelKm: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'edit', label: 'Adjust & Filter', labelKm: 'កែពណ៌ & តម្រង', icon: Sliders },
  { id: 'cutout', label: 'AI Cutout', labelKm: 'កាត់ផ្ទៃខាងក្រោយ', icon: Scissors },
  { id: 'transform', label: 'Crop & Frame', labelKm: 'កាត់ & ស៊ុម', icon: Crop },
  { id: 'resize', label: 'Resize & Compress', labelKm: 'ទំហំ & បង្រួម', icon: Maximize2 },
  { id: 'convert', label: 'Convert', labelKm: 'បំប្លែងទម្រង់', icon: FileImage },
  { id: 'icon', label: 'Image to Icon', labelKm: 'បំប្លែងជា Icon', icon: Grid3x3 },
  { id: 'watermark', label: 'Watermark & Draw', labelKm: 'សញ្ញាទឹក & គូរ', icon: Type },
  { id: 'effects', label: 'Color & Effects', labelKm: 'ពណ៌ & បែបផែន', icon: Wand2 },
  { id: 'batch', label: 'Batch Process', labelKm: 'ដំណើរការច្រើន', icon: Layers },
];

const CROP_RATIOS: { id: string; label: string; ratio: number | null }[] = [
  { id: 'free', label: 'Full', ratio: null },
  { id: '1:1', label: '1:1 Square', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '3:2', label: '3:2', ratio: 3 / 2 },
  { id: '16:9', label: '16:9 Wide', ratio: 16 / 9 },
  { id: '9:16', label: '9:16 Story', ratio: 9 / 16 },
  { id: '4:5', label: '4:5 IG', ratio: 4 / 5 },
  { id: '2:3', label: '2:3 Portrait', ratio: 2 / 3 },
];

const RESIZE_PRESETS: { label: string; w: number; h: number }[] = [
  { label: 'Instagram Post', w: 1080, h: 1080 },
  { label: 'IG Story / Reel', w: 1080, h: 1920 },
  { label: 'YouTube Thumb', w: 1280, h: 720 },
  { label: 'Full HD', w: 1920, h: 1080 },
  { label: 'FB Cover', w: 820, h: 312 },
  { label: 'Passport 2×2"', w: 600, h: 600 },
  { label: '4K UHD', w: 3840, h: 2160 },
  { label: 'A4 Print (300dpi)', w: 2480, h: 3508 },
];

const ICON_SIZES = [16, 32, 48, 64, 128, 256];
const PNG_EXTRA_SIZES = [16, 32, 48, 64, 128, 180, 192, 512];

const WATERMARK_POSITIONS: { id: WatermarkPosition; label: string }[] = [
  { id: 'top-left', label: '↖' },
  { id: 'top-center', label: '↑' },
  { id: 'top-right', label: '↗' },
  { id: 'middle-left', label: '←' },
  { id: 'center', label: '●' },
  { id: 'middle-right', label: '→' },
  { id: 'bottom-left', label: '↙' },
  { id: 'bottom-center', label: '↓' },
  { id: 'bottom-right', label: '↘' },
];

function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  defaultVal,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  defaultVal?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] font-semibold">
        <button
          type="button"
          onClick={() => defaultVal !== undefined && onChange(defaultVal)}
          className="text-slate-600 dark:text-slate-300 hover:text-rose-500 transition-colors cursor-pointer"
          title={defaultVal !== undefined ? 'Click to reset' : undefined}
        >
          {label}
        </button>
        <span className="tabular-nums font-bold text-slate-900 dark:text-white">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 accent-rose-500 cursor-pointer"
      />
    </div>
  );
}

export const PhotoStudioView: React.FC<PhotoStudioViewProps> = ({
  photos,
  language,
  onBackToGallery,
  onAddPhoto,
  siteLogoUrl,
}) => {
  const activeLang: Language = language === 'km' ? 'km' : 'en';
  const [activeTab, setActiveTab] = useState<StudioTab>('edit');

  // Active source image
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceName, setSourceName] = useState('photo');
  const [sourceFileSize, setSourceFileSize] = useState(0);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showVaultPicker, setShowVaultPicker] = useState(false);

  // Edit state + Undo/Redo history
  const [editState, setEditState] = useState<PhotoEditState>(DEFAULT_EDIT_STATE);
  const [past, setPast] = useState<PhotoEditState[]>([]);
  const [future, setFuture] = useState<PhotoEditState[]>([]);

  // Resize & Convert settings
  const [targetW, setTargetW] = useState(1200);
  const [targetH, setTargetH] = useState(900);
  const [lockAspect, setLockAspect] = useState(true);
  const [resizeFit, setResizeFit] = useState<'stretch' | 'contain' | 'cover'>('cover');
  const [resizeBgColor, setResizeBgColor] = useState('#ffffff');
  const [useCustomResize, setUseCustomResize] = useState(false);

  const [outputFormat, setOutputFormat] = useState<OutputFormat>('image/png');
  const [outputQuality, setOutputQuality] = useState(92);
  const [matteColor, setMatteColor] = useState('#ffffff');
  const [estimatedBytes, setEstimatedBytes] = useState<number>(0);

  // Icon Studio state
  const [iconSelectedSizes, setIconSelectedSizes] = useState<number[]>([16, 32, 48, 64, 128, 256]);
  const [iconShape, setIconShape] = useState<IconShape>('rounded');
  const [iconPadding, setIconPadding] = useState(6);
  const [iconBgType, setIconBgType] = useState<'transparent' | 'solid' | 'gradient'>('transparent');
  const [iconBgColor, setIconBgColor] = useState('#ffffff');
  const [iconBgColor2, setIconBgColor2] = useState('#f43f5e');
  const [iconFit, setIconFit] = useState<'contain' | 'cover'>('cover');
  const [iconAppName, setIconAppName] = useState('Chomraeun & Chin');
  const [iconPreviewDataUrl, setIconPreviewDataUrl] = useState<string | null>(null);
  const [isExportingIcon, setIsExportingIcon] = useState(false);

  // Watermark logo element
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);

  // Draw brush state
  const [isDrawActive, setIsDrawActive] = useState(false);
  const [brushMode, setBrushMode] = useState<'brush' | 'pixelate'>('brush');
  const [brushColor, setBrushColor] = useState('#f43f5e');
  const [brushSize, setBrushSize] = useState(3.5);
  const [brushOpacity, setBrushOpacity] = useState(1);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isEyedropperActive, setIsEyedropperActive] = useState(false);

  // AI Cutout & Portrait Isolation state
  const [cutoutMode, setCutoutMode] = useState<CutoutMode>('portrait-ai');
  const [cutoutMask, setCutoutMask] = useState<CutoutMaskResult | null>(null);
  const [cutoutOptions, setCutoutOptions] = useState<CutoutRenderOptions>(DEFAULT_CUTOUT_OPTIONS);
  const [isRunningCutout, setIsRunningCutout] = useState(false);
  const [cutoutProgress, setCutoutProgress] = useState('');
  const [refineBrushActive, setRefineBrushActive] = useState(false);
  const [refineAction, setRefineAction] = useState<'keep' | 'erase'>('erase');
  const [refineBrushSize, setRefineBrushSize] = useState(6);
  const [isRefining, setIsRefining] = useState(false);

  // Preview UI state
  const [compareMode, setCompareMode] = useState(false);
  const [comparePct, setComparePct] = useState(50);
  const [palette, setPalette] = useState<DominantColor[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [activeCropRatio, setActiveCropRatio] = useState('free');

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const pushHistory = useCallback((next: PhotoEditState) => {
    setPast((prev) => [...prev.slice(-24), editState]);
    setFuture([]);
    setEditState(next);
  }, [editState]);

  const updateAdjustments = (patch: Partial<PhotoAdjustments>, recordHistory = false) => {
    const next = { ...editState, adjustments: { ...editState.adjustments, ...patch } };
    if (recordHistory) pushHistory(next);
    else setEditState(next);
  };

  const updateTransform = (patch: Partial<PhotoEditState['transform']>, recordHistory = true) => {
    const next = { ...editState, transform: { ...editState.transform, ...patch } };
    if (recordHistory) pushHistory(next);
    else setEditState(next);
  };

  const updateWatermark = (patch: Partial<PhotoEditState['watermark']>) => {
    setEditState((prev) => ({ ...prev, watermark: { ...prev.watermark, ...patch } }));
  };

  const updateEffects = (patch: Partial<PhotoEditState['effects']>) => {
    setEditState((prev) => ({ ...prev, effects: { ...prev.effects, ...patch } }));
  };

  const handleUndo = () => {
    if (!past.length) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [editState, ...f]);
    setEditState(prev);
  };

  const handleRedo = () => {
    if (!future.length) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, editState]);
    setEditState(next);
  };

  const handleResetAll = () => {
    pushHistory(DEFAULT_EDIT_STATE);
    setActiveCropRatio('free');
    setUseCustomResize(false);
    setCutoutMask(null);
    setCutoutOptions(DEFAULT_CUTOUT_OPTIONS);
    setRefineBrushActive(false);
    setStatusMsg({ type: 'ok', text: 'All edits reset to original.' });
  };

  // Load new image
  const loadPhotoFromSource = useCallback(async (url: string, name: string, size = 0) => {
    setLoadError(null);
    setStatusMsg(null);
    try {
      const img = await loadImageElement(url);
      setSourceUrl(url);
      setSourceName(name.replace(/\.[^.]+$/, '') || 'photo');
      setSourceFileSize(size);
      setSourceImg(img);
      setTargetW(img.naturalWidth);
      setTargetH(img.naturalHeight);
      setEditState(DEFAULT_EDIT_STATE);
      setPast([]);
      setFuture([]);
      setActiveCropRatio('free');
      setUseCustomResize(false);
      setCutoutMask(null);
      setCutoutOptions(DEFAULT_CUTOUT_OPTIONS);
      setRefineBrushActive(false);
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load image.');
    }
  }, []);

  const handleRunCutout = async () => {
    if (!sourceImg) return;
    setIsRunningCutout(true);
    setCutoutProgress('Preparing photo...');
    setStatusMsg(null);
    try {
      const baseForMask = renderEditedCanvas(sourceImg, editState, {
        maxSide: 1024,
        skipWatermark: true,
      });
      const result = await runPortraitSegmentation(baseForMask, cutoutMode, (msg) =>
        setCutoutProgress(msg)
      );
      setCutoutMask(result);
      setOutputFormat('image/png');
      setStatusMsg({
        type: 'ok',
        text:
          result.engineUsed === 'mediapipe-ai'
            ? `Isolated portrait with AI (${result.foregroundPct}% kept). Fine-tune edges or pick a backdrop!`
            : `Cutout ready (${result.foregroundPct}% kept). Fine-tune edges or use Keep/Erase brush!`,
      });
      triggerConfettiBurst({ variant: 'upload' });
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Background removal failed.' });
    } finally {
      setIsRunningCutout(false);
      setCutoutProgress('');
    }
  };

  // Load watermark logo image when changed
  useEffect(() => {
    if (!editState.watermark.logoUrl) {
      setLogoImg(null);
      return;
    }
    loadImageElement(editState.watermark.logoUrl)
      .then(setLogoImg)
      .catch(() => setLogoImg(null));
  }, [editState.watermark.logoUrl]);

  // Paste image directly from clipboard (Ctrl+V / Cmd+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const url = URL.createObjectURL(file);
            loadPhotoFromSource(url, `pasted-${Date.now()}`, file.size);
            setStatusMsg({ type: 'ok', text: 'Image pasted from clipboard!' });
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [loadPhotoFromSource]);

  // Keyboard Undo/Redo shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Render live preview canvas whenever edits change
  useEffect(() => {
    if (!sourceImg || !previewCanvasRef.current) return;
    const baseRendered = renderEditedCanvas(sourceImg, editState, {
      maxSide: 1200,
      logoImg,
      overrideWidth: useCustomResize ? Math.min(1200, targetW) : undefined,
      overrideHeight: useCustomResize
        ? Math.round((Math.min(1200, targetW) * targetH) / Math.max(1, targetW))
        : undefined,
      resizeFit,
      resizeBgColor,
    });

    const rendered = cutoutMask
      ? renderCutoutComposite(baseRendered, cutoutMask, cutoutOptions)
      : baseRendered;

    const dest = previewCanvasRef.current;
    dest.width = rendered.width;
    dest.height = rendered.height;
    const ctx = dest.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, dest.width, dest.height);
      ctx.drawImage(rendered, 0, 0);
    }

    // Extract dominant colors when on effects tab or initially loaded
    if (activeTab === 'effects' || palette.length === 0) {
      setPalette(extractDominantPalette(rendered, 8));
    }

    // Generate live icon preview thumbnail
    if (activeTab === 'icon') {
      const iconCanvas = renderIconCanvas(rendered, 256, {
        shape: iconShape,
        paddingPct: iconPadding,
        bgType: iconBgType,
        bgColor: iconBgColor,
        bgColor2: iconBgColor2,
        fit: iconFit,
      });
      setIconPreviewDataUrl(iconCanvas.toDataURL('image/png'));
    }
  }, [
    sourceImg,
    editState,
    logoImg,
    activeTab,
    useCustomResize,
    targetW,
    targetH,
    resizeFit,
    resizeBgColor,
    iconShape,
    iconPadding,
    iconBgType,
    iconBgColor,
    iconBgColor2,
    iconFit,
    cutoutMask,
    cutoutOptions,
  ]);

  // Debounced output file size estimation
  useEffect(() => {
    if (!sourceImg || (activeTab !== 'resize' && activeTab !== 'convert')) return;
    const timer = window.setTimeout(async () => {
      try {
        const full = renderEditedCanvas(sourceImg, editState, {
          logoImg,
          overrideWidth: useCustomResize ? targetW : undefined,
          overrideHeight: useCustomResize ? targetH : undefined,
          resizeFit,
          resizeBgColor,
        });
        const blob = await exportCanvasToBlob(full, outputFormat, outputQuality / 100, matteColor);
        setEstimatedBytes(blob.size);
      } catch {
        setEstimatedBytes(0);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [
    sourceImg,
    editState,
    logoImg,
    activeTab,
    useCustomResize,
    targetW,
    targetH,
    resizeFit,
    resizeBgColor,
    outputFormat,
    outputQuality,
    matteColor,
  ]);

  const handleFileInput = (files: FileList | null) => {
    if (!files || !files[0]) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setLoadError('Please select a valid image file (PNG, JPG, WebP, GIF, BMP, SVG, AVIF).');
      return;
    }
    const url = URL.createObjectURL(file);
    loadPhotoFromSource(url, file.name, file.size);
  };

  // Apply crop aspect ratio centered
  const applyCropPreset = (presetId: string, ratio: number | null) => {
    setActiveCropRatio(presetId);
    if (!sourceImg || ratio === null) {
      updateTransform({ crop: null }, true);
      return;
    }
    const imgRatio = sourceImg.naturalWidth / sourceImg.naturalHeight;
    let w = 1;
    let h = 1;
    if (imgRatio > ratio) {
      w = ratio / imgRatio;
    } else {
      h = imgRatio / ratio;
    }
    updateTransform({ crop: { x: (1 - w) / 2, y: (1 - h) / 2, w, h } }, true);
  };

  const handleResizeWidthChange = (w: number) => {
    const cleanW = Math.max(1, Math.min(8000, w || 1));
    setTargetW(cleanW);
    setUseCustomResize(true);
    if (lockAspect && sourceImg) {
      const crop = editState.transform.crop || { x: 0, y: 0, w: 1, h: 1 };
      const rotMod = ((editState.transform.rotate90 % 360) + 360) % 360;
      const effW = sourceImg.naturalWidth * crop.w;
      const effH = sourceImg.naturalHeight * crop.h;
      const ratio = rotMod === 90 || rotMod === 270 ? effH / effW : effW / effH;
      setTargetH(Math.max(1, Math.round(cleanW / ratio)));
    }
  };

  const handleResizeHeightChange = (h: number) => {
    const cleanH = Math.max(1, Math.min(8000, h || 1));
    setTargetH(cleanH);
    setUseCustomResize(true);
    if (lockAspect && sourceImg) {
      const crop = editState.transform.crop || { x: 0, y: 0, w: 1, h: 1 };
      const rotMod = ((editState.transform.rotate90 % 360) + 360) % 360;
      const effW = sourceImg.naturalWidth * crop.w;
      const effH = sourceImg.naturalHeight * crop.h;
      const ratio = rotMod === 90 || rotMod === 270 ? effH / effW : effW / effH;
      setTargetW(Math.max(1, Math.round(cleanH * ratio)));
    }
  };

  const handleScalePercent = (pct: number) => {
    if (!sourceImg) return;
    setUseCustomResize(true);
    setTargetW(Math.max(1, Math.round((sourceImg.naturalWidth * pct) / 100)));
    setTargetH(Math.max(1, Math.round((sourceImg.naturalHeight * pct) / 100)));
  };

  // Canvas pointer events for Freehand Draw / Privacy Pixelate & Eyedropper
  const getNormalizedPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleCanvasPointerDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getNormalizedPoint(e);
    if (!pt || !previewCanvasRef.current) return;

    if (isEyedropperActive) {
      const c = previewCanvasRef.current;
      const ctx = c.getContext('2d');
      if (ctx) {
        try {
          const px = ctx.getImageData(
            Math.floor(pt.x * (c.width - 1)),
            Math.floor(pt.y * (c.height - 1)),
            1,
            1
          ).data;
          const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
          updateEffects({ chromaEnabled: true, chromaColor: hex });
          setStatusMsg({ type: 'ok', text: `Picked background color ${hex} to make transparent!` });
        } catch {
          setStatusMsg({ type: 'err', text: 'Cannot sample pixels from a protected remote image.' });
        }
      }
      setIsEyedropperActive(false);
      return;
    }

    if (refineBrushActive && cutoutMask) {
      setIsRefining(true);
      const newStroke: MaskRefineStroke = {
        points: [pt],
        size: refineBrushSize,
        action: refineAction,
      };
      setCutoutOptions((prev) => ({
        ...prev,
        refineStrokes: [...prev.refineStrokes, newStroke],
      }));
      return;
    }

    if (!isDrawActive) return;
    setIsDrawing(true);
    const newStroke: DrawStroke = {
      points: [pt],
      color: brushColor,
      size: brushSize,
      opacity: brushOpacity,
      mode: brushMode,
    };
    setPast((p) => [...p.slice(-24), editState]);
    setFuture([]);
    setEditState((prev) => ({ ...prev, strokes: [...prev.strokes, newStroke] }));
  };

  const handleCanvasPointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    if (isRefining && refineBrushActive && cutoutMask) {
      setCutoutOptions((prev) => {
        if (!prev.refineStrokes.length) return prev;
        const copy = [...prev.refineStrokes];
        const last = copy[copy.length - 1];
        copy[copy.length - 1] = { ...last, points: [...last.points, pt] };
        return { ...prev, refineStrokes: copy };
      });
      return;
    }

    if (!isDrawing || !isDrawActive) return;
    setEditState((prev) => {
      if (!prev.strokes.length) return prev;
      const copy = [...prev.strokes];
      const last = copy[copy.length - 1];
      copy[copy.length - 1] = { ...last, points: [...last.points, pt] };
      return { ...prev, strokes: copy };
    });
  };

  const handleCanvasPointerUp = () => {
    if (isDrawing) setIsDrawing(false);
    if (isRefining) setIsRefining(false);
  };

  // Exports
  const buildFullOutputCanvas = () => {
    if (!sourceImg) throw new Error('No image loaded.');
    const base = renderEditedCanvas(sourceImg, editState, {
      logoImg,
      overrideWidth: useCustomResize ? targetW : undefined,
      overrideHeight: useCustomResize ? targetH : undefined,
      resizeFit,
      resizeBgColor,
    });
    return cutoutMask ? renderCutoutComposite(base, cutoutMask, cutoutOptions) : base;
  };

  const handleDownloadOutput = async (fmtOverride?: OutputFormat) => {
    if (!sourceImg) return;
    setIsExporting(true);
    setStatusMsg(null);
    try {
      const fmt = fmtOverride || outputFormat;
      const full = buildFullOutputCanvas();
      const blob = await exportCanvasToBlob(full, fmt, outputQuality / 100, matteColor);
      const ext = getExtensionForFormat(fmt);
      triggerBlobDownload(blob, `${sourceName}_edited.${ext}`);
      setStatusMsg({
        type: 'ok',
        text: `Downloaded ${ext.toUpperCase()} (${full.width}×${full.height}, ${formatBytes(blob.size)})!`,
      });
      triggerConfettiBurst({ variant: 'upload' });
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Export failed.' });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!sourceImg) return;
    try {
      const full = buildFullOutputCanvas();
      exportCanvasToPdf(full, `${sourceName}_edited.pdf`);
      setStatusMsg({ type: 'ok', text: 'Exported printable A4 PDF!' });
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'PDF export failed.' });
    }
  };

  const handleCopyText = async (text: string, key: string, msg?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (msg) setStatusMsg({ type: 'ok', text: msg });
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      setStatusMsg({ type: 'err', text: 'Clipboard access blocked.' });
    }
  };

  const handleCopyBase64 = async (prefix?: 'raw' | 'img' | 'css') => {
    if (!sourceImg) return;
    try {
      const full = buildFullOutputCanvas();
      const fmt = outputFormat === 'image/jpeg' || outputFormat === 'image/webp' ? outputFormat : 'image/png';
      const dataUrl = full.toDataURL(fmt, outputQuality / 100);
      const payload =
        prefix === 'img'
          ? `<img src="${dataUrl}" alt="${sourceName}" width="${full.width}" height="${full.height}" />`
          : prefix === 'css'
          ? `background-image: url('${dataUrl}');`
          : dataUrl;
      await handleCopyText(payload, `b64-${prefix || 'raw'}`, `Copied Base64 (${formatBytes(dataUrl.length)})!`);
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Could not generate Base64.' });
    }
  };

  const handleSaveToVault = async () => {
    if (!sourceImg || !onAddPhoto) return;
    setIsExporting(true);
    try {
      const full = buildFullOutputCanvas();
      const usePng = Boolean(cutoutMask && cutoutOptions.backdropType === 'transparent');
      const dataUrl = usePng ? full.toDataURL('image/png', 1) : full.toDataURL('image/jpeg', 0.9);
      onAddPhoto({
        id: `photo-user-studio-${Date.now()}`,
        url: dataUrl,
        title: `${sourceName} (${cutoutMask ? 'Cutout' : 'Edited'})`,
        description: cutoutMask
          ? 'Isolated portrait cutout created in Photo Studio'
          : 'Enhanced in Photo Studio',
        category: 'family',
        albumId: 'album-family',
        date: new Date().toISOString().slice(0, 10),
        tags: cutoutMask ? ['photo-studio', 'cutout'] : ['photo-studio', 'edited'],
        likes: 0,
        isFavorite: false,
        aspectRatio:
          full.width === full.height ? 'square' : full.width > full.height ? 'landscape' : 'portrait',
        uploadedAt: new Date().toISOString(),
      });
      setStatusMsg({ type: 'ok', text: 'Saved edited copy to your Memory Vault gallery!' });
      triggerConfettiBurst({ variant: 'upload' });
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Unable to save photo to vault.' });
    } finally {
      setIsExporting(false);
    }
  };

  // Multi-resolution .ICO export
  const handleDownloadIco = async () => {
    if (!sourceImg || !iconSelectedSizes.length) return;
    setIsExportingIcon(true);
    setStatusMsg(null);
    try {
      const base = buildFullOutputCanvas();
      const entries = [];
      for (const sz of iconSelectedSizes) {
        const ic = renderIconCanvas(base, sz, {
          shape: iconShape,
          paddingPct: iconPadding,
          bgType: iconBgType,
          bgColor: iconBgColor,
          bgColor2: iconBgColor2,
          fit: iconFit,
        });
        const pngBytes = await canvasToPngBytes(ic);
        entries.push({ size: sz, pngBytes });
      }
      const icoBlob = encodeIcoFromPngBuffers(entries);
      triggerBlobDownload(icoBlob, `${sourceName}.ico`);
      setStatusMsg({
        type: 'ok',
        text: `Generated multi-size .ICO (${iconSelectedSizes.join(', ')}px · ${formatBytes(icoBlob.size)})!`,
      });
      triggerConfettiBurst({ variant: 'upload' });
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'Could not encode .ICO file.' });
    } finally {
      setIsExportingIcon(false);
    }
  };

  const handleDownloadSingleIconPng = async (size: number, customName?: string) => {
    if (!sourceImg) return;
    try {
      const base = buildFullOutputCanvas();
      const ic = renderIconCanvas(base, size, {
        shape: iconShape,
        paddingPct: iconPadding,
        bgType: iconBgType,
        bgColor: iconBgColor,
        bgColor2: iconBgColor2,
        fit: iconFit,
      });
      const blob = await exportCanvasToBlob(ic, 'image/png', 1);
      triggerBlobDownload(blob, customName || `${sourceName}-${size}x${size}.png`);
      setStatusMsg({ type: 'ok', text: `Downloaded ${size}×${size} PNG icon!` });
    } catch (err: any) {
      setStatusMsg({ type: 'err', text: err?.message || 'PNG icon export failed.' });
    }
  };

  const handleDownloadIconPack = async () => {
    if (!sourceImg) return;
    setIsExportingIcon(true);
    try {
      await handleDownloadIco();
      const targets = [32, 180, 192, 512];
      for (let i = 0; i < targets.length; i++) {
        const sz = targets[i];
        setTimeout(() => {
          const name = sz === 180 ? 'apple-touch-icon.png' : `icon-${sz}x${sz}.png`;
          handleDownloadSingleIconPng(sz, name);
        }, (i + 1) * 240);
      }
      setStatusMsg({ type: 'ok', text: 'Downloading full favicon & app icon pack!' });
    } finally {
      setIsExportingIcon(false);
    }
  };

  const sizeSavedPct = useMemo(() => {
    if (!sourceFileSize || !estimatedBytes) return null;
    return Math.round(((sourceFileSize - estimatedBytes) / sourceFileSize) * 100);
  }, [sourceFileSize, estimatedBytes]);

  return (
    <section id="photo-studio-section" className="py-6 space-y-6">
      {/* Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-sm"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-20 bg-gradient-to-br from-rose-500 via-amber-400 to-cyan-500"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onBackToGallery}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-rose-500 transition-colors cursor-pointer mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{activeLang === 'km' ? 'ត្រឡប់ទៅបណ្ណាល័យ' : 'Back to Gallery'}</span>
            </button>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 via-amber-500 to-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                <Sparkles className="w-5 h-5" />
              </span>
              <span>
                {activeLang === 'km' ? 'ស្ទូឌីយោកែច្នៃរូបថតគ្រប់មុខងារ' : 'All-in-One Photo Studio'}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              {activeLang === 'km'
                ? 'កែពណ៌ កាត់ ប្តូរទំហំ បង្រួម បំប្លែងទម្រង់ (PNG/JPG/WebP/BMP/SVG/PDF) បំប្លែងជា Icon (.ICO) ដាក់សញ្ញាទឹក លុបផ្ទៃខាងក្រោយ និងដំណើរការច្រើនសន្លឹក។'
                : 'Edit, filter, crop, frame, resize, compress, convert (PNG/JPG/WebP/BMP/SVG/PDF/Base64), build multi-size .ICO icons, watermark, remove backgrounds, draw, and batch process privately in your browser.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 shadow-sm cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{sourceImg ? 'Replace Image' : 'Upload Photo'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowVaultPicker(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5 text-rose-500" />
              <span>Pick from Vault</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                handleFileInput(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>
        </div>

        {/* Tool Mode Strip */}
        <div className="relative mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {STUDIO_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id !== 'watermark') setIsDrawActive(false);
                  if (tab.id !== 'effects') setIsEyedropperActive(false);
                  if (tab.id !== 'cutout') setRefineBrushActive(false);
                }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                  active
                    ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white border-transparent shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{activeLang === 'km' ? tab.labelKm : tab.label}</span>
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Status Banner */}
      {statusMsg && (
        <div
          className={`rounded-2xl px-4 py-2.5 text-xs font-semibold border flex items-center justify-between gap-2 ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
          }`}
        >
          <span>{statusMsg.text}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Batch Processor Full Panel */}
      {activeTab === 'batch' ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <BatchProcessorPanel
            vaultPhotos={photos}
            language={activeLang}
            onAddPhoto={onAddPhoto}
          />
        </div>
      ) : !sourceImg ? (
        /* Empty Dropzone State */
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFileInput(e.dataTransfer.files);
          }}
          className="rounded-3xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 sm:p-16 text-center space-y-5 shadow-sm hover:border-rose-400 transition-colors"
        >
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-rose-500 via-amber-500 to-indigo-600 text-white flex items-center justify-center mx-auto shadow-lg">
            <Upload className="w-9 h-9" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h3 className="text-xl font-black text-slate-900 dark:text-white">
              Drop any photo, paste (Ctrl+V), or pick from your Vault
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Supports PNG, JPG, WebP, GIF, BMP, SVG, and AVIF. 100% private — your images stay on your device.
            </p>
            {loadError && <p className="text-xs font-bold text-rose-500 pt-1">{loadError}</p>}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm hover:opacity-90 shadow-md cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Choose Image File</span>
            </button>
            <button
              type="button"
              onClick={() => setShowVaultPicker(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300 font-bold text-sm hover:bg-rose-100 cursor-pointer"
            >
              <ImageIcon className="w-4 h-4" />
              <span>Choose from Memory Vault</span>
            </button>
          </div>
          {/* Quick starter thumbnails from vault */}
          {photos.length > 0 && (
            <div className="pt-4 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Or start instantly with a recent memory
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {photos.slice(0, 6).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => loadPhotoFromSource(p.url, p.title)}
                    className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-transparent hover:border-rose-500 hover:scale-105 transition-all shadow-sm cursor-pointer"
                    title={`Open "${p.title}"`}
                  >
                    <img src={p.url} alt={p.title} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Main Editing Split Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Canvas Preview & Action Bar */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-3">
            {/* Top Canvas Action Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 shadow-sm">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!past.length}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                  title="Undo (Ctrl+Z)"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!future.length}
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 disabled:opacity-35 cursor-pointer"
                  title="Redo (Ctrl+Shift+Z)"
                >
                  <Redo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCompareMode((p) => !p)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    compareMode
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-transparent'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Before/After</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:text-rose-500 cursor-pointer"
                  title="Reset all edits"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {onAddPhoto && (
                  <button
                    type="button"
                    onClick={handleSaveToVault}
                    disabled={isExporting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Save to Vault</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDownloadOutput()}
                  disabled={isExporting}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer disabled:opacity-50"
                >
                  {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  <span>Download {getExtensionForFormat(outputFormat).toUpperCase()}</span>
                </button>
              </div>
            </div>

            {/* Interactive Canvas Stage (with checkerboard transparency grid) */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFileInput(e.dataTransfer.files);
              }}
              className="relative rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm min-h-[360px] max-h-[68vh] flex items-center justify-center p-4"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, rgba(148,163,184,0.18) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.18) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.18) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.18) 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0',
              }}
            >
              <div className="relative inline-block max-w-full max-h-[60vh]">
                <canvas
                  ref={previewCanvasRef}
                  onMouseDown={handleCanvasPointerDown}
                  onMouseMove={handleCanvasPointerMove}
                  onMouseUp={handleCanvasPointerUp}
                  onMouseLeave={handleCanvasPointerUp}
                  className={`block max-w-full max-h-[60vh] w-auto h-auto rounded-xl shadow-lg ${
                    isEyedropperActive
                      ? 'cursor-crosshair ring-2 ring-rose-500'
                      : refineBrushActive && cutoutMask
                      ? `cursor-crosshair ring-2 ${refineAction === 'keep' ? 'ring-emerald-500' : 'ring-rose-500'}`
                      : isDrawActive
                      ? 'cursor-crosshair ring-2 ring-amber-500'
                      : ''
                  }`}
                />

                {/* Before / After Overlay */}
                {compareMode && sourceUrl && (
                  <div
                    className="absolute inset-0 overflow-hidden rounded-xl pointer-events-none"
                    style={{ clipPath: `inset(0 ${100 - comparePct}% 0 0)` }}
                  >
                    <img
                      src={sourceUrl}
                      alt="Original"
                      className="w-full h-full object-contain bg-slate-900/10"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-slate-950/75 text-white text-[10px] font-bold">
                      BEFORE
                    </span>
                  </div>
                )}
                {compareMode && (
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow pointer-events-none"
                    style={{ left: `${comparePct}%` }}
                  />
                )}
              </div>

              {isEyedropperActive && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-lg flex items-center gap-1.5">
                  <Pipette className="w-3.5 h-3.5" />
                  <span>Click any background color on the photo to remove it</span>
                </div>
              )}
              {refineBrushActive && cutoutMask && !isEyedropperActive && (
                <div
                  className={`absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl text-white text-xs font-bold shadow-lg flex items-center gap-1.5 ${
                    refineAction === 'keep' ? 'bg-emerald-600' : 'bg-rose-600'
                  }`}
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>
                    {refineAction === 'keep'
                      ? 'Drag to restore/keep portrait areas'
                      : 'Drag to erase unwanted background areas'}
                  </span>
                </div>
              )}
              {isDrawActive && !isEyedropperActive && !refineBrushActive && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-lg flex items-center gap-1.5">
                  <Brush className="w-3.5 h-3.5" />
                  <span>{brushMode === 'pixelate' ? 'Drag to blur/pixelate private areas' : 'Drag directly on image to draw'}</span>
                </div>
              )}
            </div>

            {compareMode && (
              <div className="flex items-center gap-3 px-4 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-bold text-slate-500">Before</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={comparePct}
                  onChange={(e) => setComparePct(Number(e.target.value))}
                  className="flex-1 accent-rose-500"
                />
                <span className="text-[11px] font-bold text-slate-500">After</span>
              </div>
            )}

            {/* Metadata / Dimensions Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-bold text-slate-900 dark:text-white truncate max-w-[180px]">
                  {sourceName}
                </span>
                <span>
                  Original: {sourceImg.naturalWidth}×{sourceImg.naturalHeight}
                </span>
                {useCustomResize && (
                  <span className="text-rose-600 dark:text-rose-400 font-bold">
                    → Output: {targetW}×{targetH}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {sourceFileSize > 0 && <span>{formatBytes(sourceFileSize)}</span>}
                {estimatedBytes > 0 && (
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    Est: {formatBytes(estimatedBytes)}
                    {sizeSavedPct !== null && sizeSavedPct > 0 ? ` (−${sizeSavedPct}%)` : ''}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Tool Inspector Panel */}
          <div className="lg:col-span-5 xl:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 space-y-5 max-h-[82vh] overflow-y-auto">
            {/* TAB: AI BACKGROUND REMOVAL & PORTRAIT ISOLATION */}
            {activeTab === 'cutout' && (
              <AiCutoutPanel
                language={activeLang}
                mode={cutoutMode}
                onModeChange={setCutoutMode}
                options={cutoutOptions}
                onOptionsChange={(patch) => setCutoutOptions((prev) => ({ ...prev, ...patch }))}
                onResetOptions={() => setCutoutOptions(DEFAULT_CUTOUT_OPTIONS)}
                maskResult={cutoutMask}
                isProcessing={isRunningCutout}
                progressText={cutoutProgress}
                onRunCutout={handleRunCutout}
                onClearCutout={() => {
                  setCutoutMask(null);
                  setCutoutOptions(DEFAULT_CUTOUT_OPTIONS);
                  setRefineBrushActive(false);
                }}
                refineBrushActive={refineBrushActive}
                refineAction={refineAction}
                refineBrushSize={refineBrushSize}
                onToggleRefineBrush={setRefineBrushActive}
                onRefineActionChange={setRefineAction}
                onRefineBrushSizeChange={setRefineBrushSize}
                onClearRefineStrokes={() =>
                  setCutoutOptions((prev) => ({ ...prev, refineStrokes: [] }))
                }
                onDownloadCutoutPng={() => handleDownloadOutput('image/png')}
                onSaveCutoutToVault={onAddPhoto ? handleSaveToVault : undefined}
                onUseAsIcon={() => {
                  setRefineBrushActive(false);
                  setActiveTab('icon');
                }}
              />
            )}

            {/* TAB 1: ADJUST & FILTER */}
            {activeTab === 'edit' && (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    One-Click Filter Presets
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {FILTER_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          pushHistory({
                            ...editState,
                            adjustments: { ...DEFAULT_ADJUSTMENTS, ...preset.values },
                          })
                        }
                        className="group p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-400 transition-all text-center cursor-pointer space-y-1"
                      >
                        <div
                          className="h-7 rounded-lg shadow-inner"
                          style={{ background: preset.swatch }}
                        />
                        <div className="text-[10px] font-bold text-slate-700 dark:text-slate-200 truncate">
                          {preset.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Fine Adjustments
                    </span>
                    <button
                      type="button"
                      onClick={() => pushHistory({ ...editState, adjustments: { ...DEFAULT_ADJUSTMENTS } })}
                      className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>

                  <SliderRow label="Brightness" value={editState.adjustments.brightness} min={20} max={200} unit="%" defaultVal={100} onChange={(v) => updateAdjustments({ brightness: v })} />
                  <SliderRow label="Contrast" value={editState.adjustments.contrast} min={20} max={200} unit="%" defaultVal={100} onChange={(v) => updateAdjustments({ contrast: v })} />
                  <SliderRow label="Saturation" value={editState.adjustments.saturation} min={0} max={220} unit="%" defaultVal={100} onChange={(v) => updateAdjustments({ saturation: v })} />
                  <SliderRow label="Temperature (Cool / Warm)" value={editState.adjustments.temperature} min={-50} max={50} defaultVal={0} onChange={(v) => updateAdjustments({ temperature: v })} />
                  <SliderRow label="Hue Rotate" value={editState.adjustments.hue} min={-180} max={180} unit="°" defaultVal={0} onChange={(v) => updateAdjustments({ hue: v })} />
                  <SliderRow label="Sharpen" value={editState.adjustments.sharpen} min={0} max={100} unit="%" defaultVal={0} onChange={(v) => updateAdjustments({ sharpen: v })} />
                  <SliderRow label="Vignette" value={editState.adjustments.vignette} min={0} max={100} unit="%" defaultVal={0} onChange={(v) => updateAdjustments({ vignette: v })} />
                  <SliderRow label="Film Grain" value={editState.adjustments.grain} min={0} max={80} defaultVal={0} onChange={(v) => updateAdjustments({ grain: v })} />
                  <SliderRow label="Sepia" value={editState.adjustments.sepia} min={0} max={100} unit="%" defaultVal={0} onChange={(v) => updateAdjustments({ sepia: v })} />
                  <SliderRow label="Black & White" value={editState.adjustments.grayscale} min={0} max={100} unit="%" defaultVal={0} onChange={(v) => updateAdjustments({ grayscale: v })} />
                  <SliderRow label="Blur" value={editState.adjustments.blur} min={0} max={20} step={0.5} unit="px" defaultVal={0} onChange={(v) => updateAdjustments({ blur: v })} />
                  <SliderRow label="Invert" value={editState.adjustments.invert} min={0} max={100} unit="%" defaultVal={0} onChange={(v) => updateAdjustments({ invert: v })} />
                </div>
              </div>
            )}

            {/* TAB 2: CROP, ROTATE & FRAME */}
            {activeTab === 'transform' && (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Rotate & Flip
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => updateTransform({ rotate90: (editState.transform.rotate90 - 90 + 360) % 360 })}
                      className="flex flex-col items-center gap-1 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>-90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTransform({ rotate90: (editState.transform.rotate90 + 90) % 360 })}
                      className="flex flex-col items-center gap-1 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold cursor-pointer"
                    >
                      <RotateCw className="w-4 h-4" />
                      <span>+90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTransform({ flipH: !editState.transform.flipH })}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-xl text-xs font-bold cursor-pointer border ${
                        editState.transform.flipH
                          ? 'bg-rose-500 text-white border-rose-500'
                          : 'bg-slate-100 dark:bg-slate-800 border-transparent'
                      }`}
                    >
                      <FlipHorizontal className="w-4 h-4" />
                      <span>Flip H</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTransform({ flipV: !editState.transform.flipV })}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-xl text-xs font-bold cursor-pointer border ${
                        editState.transform.flipV
                          ? 'bg-rose-500 text-white border-rose-500'
                          : 'bg-slate-100 dark:bg-slate-800 border-transparent'
                      }`}
                    >
                      <FlipVertical className="w-4 h-4" />
                      <span>Flip V</span>
                    </button>
                  </div>
                  <SliderRow
                    label="Straighten Angle"
                    value={editState.transform.straighten}
                    min={-45}
                    max={45}
                    unit="°"
                    defaultVal={0}
                    onChange={(v) => updateTransform({ straighten: v }, false)}
                  />
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Crop Aspect Ratio
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CROP_RATIOS.map((cr) => (
                      <button
                        key={cr.id}
                        type="button"
                        onClick={() => applyCropPreset(cr.id, cr.ratio)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          activeCropRatio === cr.id
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {cr.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Frames & Shape Masks
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'None' },
                        { id: 'solid', label: 'Border' },
                        { id: 'polaroid', label: 'Polaroid' },
                        { id: 'rounded', label: 'Rounded' },
                        { id: 'circle', label: 'Circle' },
                        { id: 'heart', label: 'Heart' },
                      ] as { id: FrameStyle; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateTransform({ frameStyle: f.id })}
                        className={`px-2 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          editState.transform.frameStyle === f.id
                            ? 'bg-rose-500 text-white border-rose-500'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {(editState.transform.frameStyle === 'solid' || editState.transform.frameStyle === 'polaroid') && (
                    <div className="space-y-2.5 pt-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>Frame Color</span>
                        <input
                          type="color"
                          value={editState.transform.frameColor}
                          onChange={(e) => updateTransform({ frameColor: e.target.value }, false)}
                          className="w-8 h-7 rounded cursor-pointer border-0 bg-transparent"
                        />
                      </div>
                      {editState.transform.frameStyle === 'solid' && (
                        <SliderRow
                          label="Border Width"
                          value={editState.transform.frameWidth}
                          min={1}
                          max={20}
                          unit="%"
                          onChange={(v) => updateTransform({ frameWidth: v }, false)}
                        />
                      )}
                      {editState.transform.frameStyle === 'polaroid' && (
                        <>
                          <input
                            type="text"
                            value={editState.transform.polaroidCaption}
                            onChange={(e) => updateTransform({ polaroidCaption: e.target.value }, false)}
                            placeholder="Polaroid caption (e.g. Paris Sunset)"
                            className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                          />
                          <input
                            type="text"
                            value={editState.transform.polaroidDate}
                            onChange={(e) => updateTransform({ polaroidDate: e.target.value }, false)}
                            placeholder="Date label (e.g. June 12, 2021)"
                            className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                          />
                        </>
                      )}
                    </div>
                  )}

                  {editState.transform.frameStyle === 'rounded' && (
                    <SliderRow
                      label="Corner Radius"
                      value={editState.transform.cornerRadius || 12}
                      min={2}
                      max={45}
                      unit="%"
                      onChange={(v) => updateTransform({ cornerRadius: v }, false)}
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => updateTransform({ ...DEFAULT_TRANSFORM })}
                    className="w-full py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Reset Transform & Frame
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: RESIZE & COMPRESS */}
            {activeTab === 'resize' && (
              <div className="space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Exact Dimensions (px)
                    </span>
                    <button
                      type="button"
                      onClick={() => setLockAspect((p) => !p)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                        lockAspect
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {lockAspect ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      {lockAspect ? 'Locked' : 'Free'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500">Width (px)</label>
                      <input
                        type="number"
                        min={1}
                        max={8000}
                        value={targetW}
                        onChange={(e) => handleResizeWidthChange(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl text-sm font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500">Height (px)</label>
                      <input
                        type="number"
                        min={1}
                        max={8000}
                        value={targetH}
                        onChange={(e) => handleResizeHeightChange(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl text-sm font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Quick % Scale */}
                  <div className="flex flex-wrap gap-1.5">
                    {[25, 50, 75, 100, 150, 200].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleScalePercent(pct)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-500 hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>

                  {/* Fit Mode */}
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-500">Fit Mode</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['cover', 'contain', 'stretch'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setResizeFit(mode)}
                          className={`py-1.5 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                            resizeFit === mode
                              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                    {resizeFit === 'contain' && (
                      <div className="flex items-center justify-between pt-1 text-xs font-semibold">
                        <span>Padding Color</span>
                        <input
                          type="color"
                          value={resizeBgColor}
                          onChange={(e) => setResizeBgColor(e.target.value)}
                          className="w-8 h-6 rounded cursor-pointer border-0 bg-transparent"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Social & Print Presets */}
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Social & Print Presets
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {RESIZE_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setLockAspect(false);
                          setUseCustomResize(true);
                          setTargetW(p.w);
                          setTargetH(p.h);
                        }}
                        className="text-left p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-rose-400 cursor-pointer"
                      >
                        <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                          {p.label}
                        </div>
                        <div className="text-[10px] text-slate-500 tabular-nums">
                          {p.w} × {p.h}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Compression Quality */}
                <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Compression Quality
                  </div>
                  <SliderRow
                    label="Output Quality"
                    value={outputQuality}
                    min={10}
                    max={100}
                    unit="%"
                    defaultVal={90}
                    onChange={setOutputQuality}
                  />
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3 flex items-center justify-between text-xs font-bold tabular-nums">
                    <span className="text-slate-500">Estimated Size</span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {estimatedBytes ? formatBytes(estimatedBytes) : '—'}
                      {sizeSavedPct !== null && sizeSavedPct > 0 ? ` (−${sizeSavedPct}%)` : ''}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: CONVERT FORMAT */}
            {activeTab === 'convert' && (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Choose Output Format
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        { id: 'image/png', name: 'PNG (.png)', desc: 'Lossless quality with full transparency' },
                        { id: 'image/jpeg', name: 'JPEG (.jpg)', desc: 'Universal compatibility for photos & print' },
                        { id: 'image/webp', name: 'WebP (.webp)', desc: 'Smallest modern web format with alpha' },
                        { id: 'image/bmp', name: 'BMP (.bmp)', desc: 'Uncompressed 24-bit Windows bitmap' },
                        { id: 'image/svg+xml', name: 'SVG (.svg)', desc: 'Scalable XML vector wrapper document' },
                      ] as { id: OutputFormat; name: string; desc: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setOutputFormat(f.id)}
                        className={`text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                          outputFormat === f.id
                            ? 'bg-rose-500/10 border-rose-500 text-rose-700 dark:text-rose-300'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-black">{f.name}</div>
                          <div className="text-[11px] opacity-75">{f.desc}</div>
                        </div>
                        {outputFormat === f.id && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>

                {(outputFormat === 'image/jpeg' || outputFormat === 'image/webp') && (
                  <SliderRow
                    label="Compression Quality"
                    value={outputQuality}
                    min={10}
                    max={100}
                    unit="%"
                    defaultVal={92}
                    onChange={setOutputQuality}
                  />
                )}

                {(outputFormat === 'image/jpeg' || outputFormat === 'image/bmp') && (
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Transparency Background Fill</span>
                    <input
                      type="color"
                      value={matteColor}
                      onChange={(e) => setMatteColor(e.target.value)}
                      className="w-9 h-7 rounded cursor-pointer border-0 bg-transparent"
                    />
                  </div>
                )}

                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleDownloadOutput()}
                    disabled={isExporting}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 text-white text-xs font-bold shadow-sm hover:opacity-95 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      Convert & Download .{getExtensionForFormat(outputFormat).toUpperCase()}
                      {estimatedBytes ? ` (${formatBytes(estimatedBytes)})` : ''}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="w-full py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <FileImage className="w-4 h-4" />
                    <span>Convert to Printable A4 PDF</span>
                  </button>
                </div>

                {/* Developer / Web Export Snippets */}
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Data URL / Code Export
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyBase64('raw')}
                      className="py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Link2 className="w-3 h-3" /> Base64
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyBase64('img')}
                      className="py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Code2 className="w-3 h-3" /> &lt;img&gt;
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyBase64('css')}
                      className="py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> CSS
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: IMAGE TO ICON STUDIO */}
            {activeTab === 'icon' && (
              <div className="space-y-5">
                {/* Live Icon Mockup Preview */}
                <div className="rounded-2xl bg-slate-100 dark:bg-slate-800/80 p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {iconPreviewDataUrl && (
                      <img
                        src={iconPreviewDataUrl}
                        alt="Icon preview"
                        className="w-16 h-16 drop-shadow-md"
                      />
                    )}
                    <div className="space-y-1">
                      <div className="text-xs font-black text-slate-900 dark:text-white">
                        Live Icon Preview
                      </div>
                      <div className="flex items-center gap-2">
                        {iconPreviewDataUrl && (
                          <>
                            <img src={iconPreviewDataUrl} alt="" className="w-8 h-8" />
                            <img src={iconPreviewDataUrl} alt="" className="w-6 h-6" />
                            <img src={iconPreviewDataUrl} alt="" className="w-4 h-4" />
                          </>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500">64 · 32 · 24 · 16 px</div>
                    </div>
                  </div>
                </div>

                {/* Browser Tab Mockup */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 flex items-center gap-2 text-xs">
                  {iconPreviewDataUrl && <img src={iconPreviewDataUrl} alt="" className="w-4 h-4 shrink-0" />}
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {iconAppName || 'My Website'}
                  </span>
                  <X className="w-3 h-3 text-slate-400 ml-auto shrink-0" />
                </div>

                {/* Shape & Fit */}
                <div className="space-y-2">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Icon Shape Mask
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      [
                        { id: 'square', label: 'Square' },
                        { id: 'rounded', label: 'Round' },
                        { id: 'macos', label: 'macOS' },
                        { id: 'circle', label: 'Circle' },
                        { id: 'heart', label: 'Heart' },
                      ] as { id: IconShape; label: string }[]
                    ).map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => setIconShape(sh.id)}
                        className={`py-2 rounded-xl text-[10px] font-bold border cursor-pointer ${
                          iconShape === sh.id
                            ? 'bg-rose-500 text-white border-rose-500'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Background & Padding */}
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['transparent', 'solid', 'gradient'] as const).map((bg) => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => setIconBgType(bg)}
                        className={`py-1.5 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                          iconBgType === bg
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {bg}
                      </button>
                    ))}
                  </div>

                  {iconBgType !== 'transparent' && (
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs font-semibold">
                        Color 1
                        <input
                          type="color"
                          value={iconBgColor}
                          onChange={(e) => setIconBgColor(e.target.value)}
                          className="w-8 h-6 rounded border-0 bg-transparent cursor-pointer"
                        />
                      </label>
                      {iconBgType === 'gradient' && (
                        <label className="flex items-center gap-1.5 text-xs font-semibold">
                          Color 2
                          <input
                            type="color"
                            value={iconBgColor2}
                            onChange={(e) => setIconBgColor2(e.target.value)}
                            className="w-8 h-6 rounded border-0 bg-transparent cursor-pointer"
                          />
                        </label>
                      )}
                    </div>
                  )}

                  <SliderRow label="Safe-Zone Padding" value={iconPadding} min={0} max={32} unit="%" onChange={setIconPadding} />

                  <div className="grid grid-cols-2 gap-1.5">
                    {(['cover', 'contain'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setIconFit(f)}
                        className={`py-1.5 rounded-xl text-xs font-bold capitalize border cursor-pointer ${
                          iconFit === f
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        Fit: {f}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Multi-size ICO Checkboxes */}
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Bundle Inside .ICO File
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ICON_SIZES.map((sz) => {
                      const on = iconSelectedSizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setIconSelectedSizes((prev) =>
                              on ? prev.filter((x) => x !== sz) : [...prev, sz].sort((a, b) => a - b)
                            )
                          }
                          className={`py-1.5 rounded-xl text-xs font-bold border tabular-nums cursor-pointer ${
                            on
                              ? 'bg-rose-500 text-white border-rose-500'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {sz}×{sz}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary ICO Download Buttons */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleDownloadIco}
                    disabled={isExportingIcon || !iconSelectedSizes.length}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 text-white text-xs font-bold shadow-sm hover:opacity-95 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {isExportingIcon ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    <span>Download Multi-Size .ICO</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadIconPack}
                    disabled={isExportingIcon}
                    className="w-full py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Download Full Favicon Pack (.ico + PNGs)</span>
                  </button>
                </div>

                {/* Individual PNG Icon Sizes */}
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Individual PNG App Icons
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {PNG_EXTRA_SIZES.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleDownloadSingleIconPng(sz)}
                        className="py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-500 hover:text-white text-[11px] font-bold tabular-nums transition-colors cursor-pointer"
                      >
                        {sz}px
                      </button>
                    ))}
                  </div>
                </div>

                {/* Code Snippets */}
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <input
                    type="text"
                    value={iconAppName}
                    onChange={(e) => setIconAppName(e.target.value)}
                    placeholder="App / Website Name"
                    className="w-full px-3 py-1.5 rounded-xl text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          buildFaviconHtmlSnippet(iconAppName, iconBgColor),
                          'ico-html',
                          'Copied HTML <link> tags!'
                        )
                      }
                      className="py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'ico-html' ? <Check className="w-3 h-3 text-emerald-500" /> : <Code2 className="w-3 h-3" />}
                      Copy HTML
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          buildWebManifestSnippet(iconAppName, iconBgColor),
                          'ico-manifest',
                          'Copied manifest.json!'
                        )
                      }
                      className="py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'ico-manifest' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      Manifest JSON
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: WATERMARK, TEXT & DRAW */}
            {activeTab === 'watermark' && (
              <div className="space-y-5">
                {/* Text Watermark */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Text Watermark
                    </span>
                    <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editState.watermark.enabled}
                        onChange={(e) => updateWatermark({ enabled: e.target.checked })}
                        className="accent-rose-500"
                      />
                      Enable
                    </label>
                  </div>

                  <input
                    type="text"
                    value={editState.watermark.text}
                    onChange={(e) => updateWatermark({ text: e.target.value, enabled: true })}
                    placeholder="© Your Name / Brand"
                    className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={editState.watermark.fontFamily}
                      onChange={(e) =>
                        updateWatermark({
                          fontFamily: e.target.value as PhotoEditState['watermark']['fontFamily'],
                          enabled: true,
                        })
                      }
                      className="px-2.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    >
                      <option value="sans-serif">Sans-Serif</option>
                      <option value="Georgia, serif">Classic Serif</option>
                      <option value="monospace">Monospace</option>
                      <option value="cursive">Script / Cursive</option>
                    </select>
                    <div className="flex items-center gap-2 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <input
                        type="color"
                        value={editState.watermark.color}
                        onChange={(e) => updateWatermark({ color: e.target.value, enabled: true })}
                        className="w-6 h-6 border-0 bg-transparent cursor-pointer"
                      />
                      <span className="text-[11px] font-bold uppercase tabular-nums">
                        {editState.watermark.color}
                      </span>
                    </div>
                  </div>

                  <SliderRow label="Font Size" value={editState.watermark.fontSize} min={1} max={18} unit="%" onChange={(v) => updateWatermark({ fontSize: v, enabled: true })} />
                  <SliderRow label="Opacity" value={editState.watermark.opacity} min={10} max={100} unit="%" onChange={(v) => updateWatermark({ opacity: v, enabled: true })} />
                  <SliderRow label="Angle" value={editState.watermark.rotation} min={-45} max={45} unit="°" onChange={(v) => updateWatermark({ rotation: v, enabled: true })} />

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-500">Position</span>
                    <div className="grid grid-cols-3 gap-1">
                      {WATERMARK_POSITIONS.map((pos) => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() => updateWatermark({ position: pos.id, enabled: true })}
                          className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                            editState.watermark.position === pos.id
                              ? 'bg-rose-500 text-white border-rose-500'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {pos.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => updateWatermark({ position: 'tiled', enabled: true })}
                      className={`w-full py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        editState.watermark.position === 'tiled'
                          ? 'bg-rose-500 text-white border-rose-500'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      Tiled Repeating Watermark
                    </button>
                  </div>

                  {/* Logo Overlay */}
                  <div className="pt-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-500">Logo Overlay</span>
                      <div className="flex gap-1.5">
                        {siteLogoUrl && (
                          <button
                            type="button"
                            onClick={() => updateWatermark({ logoUrl: siteLogoUrl, enabled: true })}
                            className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
                          >
                            Use Vault Logo
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          className="text-[10px] font-bold text-indigo-500 hover:underline cursor-pointer"
                        >
                          Upload
                        </button>
                        {editState.watermark.logoUrl && (
                          <button
                            type="button"
                            onClick={() => updateWatermark({ logoUrl: null })}
                            className="text-[10px] font-bold text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) updateWatermark({ logoUrl: URL.createObjectURL(f), enabled: true });
                        }}
                      />
                    </div>
                    {editState.watermark.logoUrl && (
                      <>
                        <SliderRow label="Logo Size" value={editState.watermark.logoScale} min={5} max={45} unit="%" onChange={(v) => updateWatermark({ logoScale: v })} />
                        <SliderRow label="Logo Opacity" value={editState.watermark.logoOpacity} min={10} max={100} unit="%" onChange={(v) => updateWatermark({ logoOpacity: v })} />
                      </>
                    )}
                  </div>
                </div>

                {/* Freehand Draw & Privacy Redact Brush */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Draw & Privacy Blur Brush
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsDrawActive((p) => !p)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        isDrawActive
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isDrawActive ? 'Active' : 'Enable Brush'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setBrushMode('brush');
                        setIsDrawActive(true);
                      }}
                      className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                        brushMode === 'brush'
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Brush className="w-3.5 h-3.5" /> Color Pen
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBrushMode('pixelate');
                        setIsDrawActive(true);
                      }}
                      className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                        brushMode === 'pixelate'
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Droplet className="w-3.5 h-3.5" /> Privacy Blur
                    </button>
                  </div>

                  {brushMode === 'brush' && (
                    <div className="flex items-center gap-2">
                      {['#f43f5e', '#f59e0b', '#10b981', '#0ea5e9', '#ffffff', '#0f172a'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setBrushColor(c)}
                          className={`w-6 h-6 rounded-full border cursor-pointer ${
                            brushColor === c ? 'ring-2 ring-rose-500 scale-110' : 'border-slate-300'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                      <input
                        type="color"
                        value={brushColor}
                        onChange={(e) => setBrushColor(e.target.value)}
                        className="w-7 h-7 border-0 bg-transparent cursor-pointer ml-auto"
                      />
                    </div>
                  )}

                  <SliderRow label="Brush Size" value={brushSize} min={1} max={14} step={0.5} unit="%" onChange={setBrushSize} />

                  {editState.strokes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => pushHistory({ ...editState, strokes: [] })}
                      className="w-full py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" /> Clear {editState.strokes.length} Strokes
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* TAB 7: COLOR, BACKGROUND REMOVER & EFFECTS */}
            {activeTab === 'effects' && (
              <div className="space-y-5">
                {/* Magic Background / Color Key Remover */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Background / Color Remover
                    </span>
                    <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editState.effects.chromaEnabled}
                        onChange={(e) => updateEffects({ chromaEnabled: e.target.checked })}
                        className="accent-rose-500"
                      />
                      Enable
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEyedropperActive((p) => !p)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border cursor-pointer ${
                        isEyedropperActive
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Pipette className="w-3.5 h-3.5" />
                      {isEyedropperActive ? 'Click Photo...' : 'Pick Color on Image'}
                    </button>
                    <input
                      type="color"
                      value={editState.effects.chromaColor}
                      onChange={(e) => updateEffects({ chromaColor: e.target.value, chromaEnabled: true })}
                      className="w-9 h-9 rounded-xl border-0 bg-transparent cursor-pointer"
                    />
                  </div>

                  <SliderRow label="Color Tolerance" value={editState.effects.chromaTolerance} min={0} max={150} onChange={(v) => updateEffects({ chromaTolerance: v, chromaEnabled: true })} />
                  <SliderRow label="Soft Edge Feather" value={editState.effects.chromaFeather} min={0} max={45} onChange={(v) => updateEffects({ chromaFeather: v, chromaEnabled: true })} />
                </div>

                {/* Artistic Pixel Effects */}
                <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Artistic Pixel Effects
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'None' },
                        { id: 'duotone', label: 'Duotone' },
                        { id: 'pixelate', label: 'Pixel Art' },
                        { id: 'posterize', label: 'Posterize' },
                        { id: 'sketch', label: 'Sketch' },
                        { id: 'emboss', label: 'Emboss' },
                        { id: 'edge', label: 'Edges' },
                      ] as { id: EffectMode; label: string }[]
                    ).map((fx) => (
                      <button
                        key={fx.id}
                        type="button"
                        onClick={() => updateEffects({ mode: fx.id })}
                        className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          editState.effects.mode === fx.id
                            ? 'bg-rose-500 text-white border-rose-500'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {fx.label}
                      </button>
                    ))}
                  </div>

                  {editState.effects.mode === 'duotone' && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-1.5">
                        {DUOTONE_PRESETS.map((dp) => (
                          <button
                            key={dp.id}
                            type="button"
                            onClick={() =>
                              updateEffects({ duotoneDark: dp.dark, duotoneLight: dp.light, mode: 'duotone' })
                            }
                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white shadow-sm cursor-pointer"
                            style={{ background: `linear-gradient(135deg, ${dp.dark}, ${dp.light})` }}
                          >
                            {dp.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-4 text-xs font-semibold">
                        <label className="flex items-center gap-1.5">
                          Shadows
                          <input
                            type="color"
                            value={editState.effects.duotoneDark}
                            onChange={(e) => updateEffects({ duotoneDark: e.target.value })}
                            className="w-7 h-6 border-0 bg-transparent cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center gap-1.5">
                          Highlights
                          <input
                            type="color"
                            value={editState.effects.duotoneLight}
                            onChange={(e) => updateEffects({ duotoneLight: e.target.value })}
                            className="w-7 h-6 border-0 bg-transparent cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {editState.effects.mode === 'pixelate' && (
                    <SliderRow label="Block Size" value={editState.effects.pixelSize} min={4} max={40} onChange={(v) => updateEffects({ pixelSize: v })} />
                  )}
                  {editState.effects.mode === 'posterize' && (
                    <SliderRow label="Color Levels" value={editState.effects.posterLevels} min={2} max={10} onChange={(v) => updateEffects({ posterLevels: v })} />
                  )}

                  <button
                    type="button"
                    onClick={() => updateEffects({ ...DEFAULT_EFFECTS })}
                    className="w-full py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                  >
                    Reset Effects
                  </button>
                </div>

                {/* Dominant Color Palette Extractor */}
                {palette.length > 0 && (
                  <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Palette className="w-3.5 h-3.5 text-rose-500" /> Dominant Palette
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const cssVars = `:root {\n${palette.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n')}\n}`;
                          handleCopyText(cssVars, 'palette-css', 'Copied CSS palette variables!');
                        }}
                        className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
                      >
                        Copy CSS
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {palette.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => handleCopyText(c.hex, c.hex, `Copied ${c.hex}`)}
                          className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 text-center hover:scale-105 transition-transform cursor-pointer"
                        >
                          <div className="h-9" style={{ backgroundColor: c.hex }} />
                          <div className="py-1 text-[9px] font-bold uppercase tabular-nums bg-white dark:bg-slate-800">
                            {copiedKey === c.hex ? 'Copied!' : c.hex}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Vault Photo Picker Modal */}
      {showVaultPicker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setShowVaultPicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[82vh] flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-rose-500" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Pick a Photo from Your Memory Vault
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowVaultPicker(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {photos.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    loadPhotoFromSource(p.url, p.title);
                    setShowVaultPicker(false);
                  }}
                  className="group relative aspect-square rounded-2xl overflow-hidden border-2 border-transparent hover:border-rose-500 transition-all cursor-pointer"
                >
                  <img src={p.url} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 to-transparent p-2 text-left">
                    <div className="text-[11px] font-bold text-white truncate">{p.title}</div>
                    <div className="text-[9px] text-slate-300 tabular-nums">{p.date}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
