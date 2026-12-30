import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FolderPlus,
  Images,
  Loader2,
  Play,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Photo } from '../../types';
import { Language } from '../../utils/translations';
import {
  DEFAULT_EDIT_STATE,
  FILTER_PRESETS,
  OutputFormat,
  exportCanvasToBlob,
  formatBytes,
  getExtensionForFormat,
  loadImageElement,
  renderEditedCanvas,
  triggerBlobDownload,
} from '../../utils/photoEngine';
import {
  canvasToPngBytes,
  encodeIcoFromPngBuffers,
  renderIconCanvas,
} from '../../utils/iconEncoder';

interface BatchItem {
  id: string;
  name: string;
  src: string;
  originalSize: number;
  width?: number;
  height?: number;
  status: 'ready' | 'processing' | 'done' | 'error';
  outputBlob?: Blob;
  outputName?: string;
  outputSize?: number;
  errorMsg?: string;
}

interface BatchProcessorPanelProps {
  vaultPhotos: Photo[];
  language: Language;
  onAddPhoto?: (photo: Photo) => void;
}

type BatchOutputMode = OutputFormat | 'image/x-icon';

export const BatchProcessorPanel: React.FC<BatchProcessorPanelProps> = ({
  vaultPhotos,
  language,
  onAddPhoto,
}) => {
  const [items, setItems] = useState<BatchItem[]>([]);
  const [outputMode, setOutputMode] = useState<BatchOutputMode>('image/webp');
  const [quality, setQuality] = useState(85);
  const [maxWidth, setMaxWidth] = useState(1920);
  const [enableResize, setEnableResize] = useState(true);
  const [presetId, setPresetId] = useState('original');
  const [prefix, setPrefix] = useState('edited_');
  const [isRunning, setIsRunning] = useState(false);
  const [showVaultPicker, setShowVaultPicker] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (!arr.length) return;
    const next: BatchItem[] = arr.map((file, idx) => ({
      id: `batch-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      src: URL.createObjectURL(file),
      originalSize: file.size,
      status: 'ready',
    }));
    setItems((prev) => [...prev, ...next]);
  };

  const addVaultPhoto = (photo: Photo) => {
    setItems((prev) => {
      if (prev.some((i) => i.src === photo.url)) return prev;
      return [
        ...prev,
        {
          id: `vault-${photo.id}-${Date.now()}`,
          name: `${photo.title.replace(/[^a-zA-Z0-9_-]/g, '_') || 'memory'}.jpg`,
          src: photo.url,
          originalSize: 0,
          status: 'ready',
        },
      ];
    });
  };

  const handleRunBatch = async () => {
    if (!items.length || isRunning) return;
    setIsRunning(true);
    const preset = FILTER_PRESETS.find((p) => p.id === presetId);
    const editState = {
      ...DEFAULT_EDIT_STATE,
      adjustments: {
        ...DEFAULT_EDIT_STATE.adjustments,
        ...(preset?.values || {}),
      },
    };

    for (const item of items) {
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, status: 'processing', errorMsg: undefined } : it))
      );

      try {
        const img = await loadImageElement(item.src);
        const canvas = renderEditedCanvas(img, editState, {
          maxSide: enableResize && maxWidth > 0 ? maxWidth : undefined,
        });

        let blob: Blob;
        let ext: string;

        if (outputMode === 'image/x-icon') {
          const sizes = [16, 32, 48, 256];
          const entries = [];
          for (const sz of sizes) {
            const ic = renderIconCanvas(canvas, sz, {
              shape: 'rounded',
              paddingPct: 0,
              bgType: 'transparent',
              bgColor: '#ffffff',
              bgColor2: '#f43f5e',
              fit: 'cover',
            });
            const bytes = await canvasToPngBytes(ic);
            entries.push({ size: sz, pngBytes: bytes });
          }
          blob = encodeIcoFromPngBuffers(entries);
          ext = 'ico';
        } else {
          blob = await exportCanvasToBlob(canvas, outputMode, quality / 100);
          ext = getExtensionForFormat(outputMode);
        }

        const baseName = item.name.replace(/\.[^.]+$/, '');
        const outName = `${prefix}${baseName}.${ext}`;

        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id
              ? {
                  ...it,
                  status: 'done',
                  width: canvas.width,
                  height: canvas.height,
                  outputBlob: blob,
                  outputName: outName,
                  outputSize: blob.size,
                }
              : it
          )
        );
      } catch (err: any) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === item.id
              ? { ...it, status: 'error', errorMsg: err?.message || 'Processing failed' }
              : it
          )
        );
      }
    }

    setIsRunning(false);
  };

  const handleDownloadAll = () => {
    const ready = items.filter((i) => i.status === 'done' && i.outputBlob && i.outputName);
    ready.forEach((item, idx) => {
      setTimeout(() => {
        if (item.outputBlob && item.outputName) {
          triggerBlobDownload(item.outputBlob, item.outputName);
        }
      }, idx * 180);
    });
  };

  const handleSaveAllToVault = () => {
    if (!onAddPhoto) return;
    const ready = items.filter(
      (i) => i.status === 'done' && i.outputBlob && i.outputBlob.type.startsWith('image/') && i.outputBlob.type !== 'image/x-icon'
    );
    ready.forEach((item) => {
      if (!item.outputBlob) return;
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        const w = item.width || 1000;
        const h = item.height || 1000;
        onAddPhoto({
          id: `photo-user-batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: dataUrl,
          title: item.outputName?.replace(/\.[^.]+$/, '') || 'Edited Photo',
          description: 'Processed with Photo Studio Batch Processor',
          category: 'family',
          albumId: 'album-family',
          date: new Date().toISOString().slice(0, 10),
          tags: ['photo-studio', 'edited'],
          likes: 0,
          isFavorite: false,
          aspectRatio: w === h ? 'square' : w > h ? 'landscape' : 'portrait',
          uploadedAt: new Date().toISOString(),
        });
      };
      reader.readAsDataURL(item.outputBlob);
    });
  };

  const doneCount = items.filter((i) => i.status === 'done').length;
  const totalOutBytes = items.reduce((sum, i) => sum + (i.outputSize || 0), 0);

  return (
    <div className="space-y-5">
      {/* Drop & Vault Controls */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          addFiles(e.dataTransfer.files);
        }}
        className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-6 text-center space-y-3 hover:border-rose-400 transition-colors"
      >
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 text-white flex items-center justify-center mx-auto shadow-sm">
          <Images className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-sm font-black text-slate-900 dark:text-white">
            {language === 'km'
              ? 'ទម្លាក់រូបថតច្រើនសន្លឹកនៅទីនេះ'
              : 'Drop multiple photos here for batch processing'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'km'
              ? 'បំប្លែង បង្រួមទំហំ បង្កើត .ICO និងអនុវត្តតម្រងក្នុងពេលតែមួយ'
              : 'Convert, resize, compress, filter, or turn images into .ICO icons in one pass.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{language === 'km' ? 'ជ្រើសឯកសារ' : 'Browse Images'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowVaultPicker(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5 text-rose-500" />
            <span>{language === 'km' ? 'ជ្រើសពីបណ្ណាល័យ' : 'Add from Memory Vault'}</span>
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
      </div>

      {/* Batch Recipe Settings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
        <div className="space-y-1">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Output Format
          </label>
          <select
            value={outputMode}
            onChange={(e) => setOutputMode(e.target.value as BatchOutputMode)}
            className="w-full px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
          >
            <option value="image/webp">WebP (Smallest)</option>
            <option value="image/jpeg">JPEG (.jpg)</option>
            <option value="image/png">PNG (Lossless)</option>
            <option value="image/bmp">BMP (24-bit)</option>
            <option value="image/svg+xml">SVG (Wrapped)</option>
            <option value="image/x-icon">ICO (Multi-size Icon)</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Filter Preset
          </label>
          <select
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
          >
            {FILTER_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Max Side (px)
            </label>
            <label className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 cursor-pointer">
              <input
                type="checkbox"
                checked={enableResize}
                onChange={(e) => setEnableResize(e.target.checked)}
              />
              Enable
            </label>
          </div>
          <input
            type="number"
            min={64}
            max={6000}
            value={maxWidth}
            disabled={!enableResize}
            onChange={(e) => setMaxWidth(Number(e.target.value) || 1920)}
            className="w-full px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 disabled:opacity-40"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Filename Prefix
          </label>
          <input
            type="text"
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
            placeholder="edited_"
            className="w-full px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700"
          />
        </div>

        {(outputMode === 'image/jpeg' || outputMode === 'image/webp') && (
          <div className="sm:col-span-2 lg:col-span-4 pt-1 flex items-center gap-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
              Quality: {quality}%
            </span>
            <input
              type="range"
              min={15}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="flex-1 accent-rose-500"
            />
          </div>
        )}
      </div>

      {/* Action Row */}
      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
            {items.length} queued · {doneCount} processed
            {totalOutBytes > 0 ? ` · ${formatBytes(totalOutBytes)} total` : ''}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setItems([])}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={handleRunBatch}
              disabled={isRunning}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 text-white text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isRunning ? 'Processing...' : 'Process All'}</span>
            </button>
            {doneCount > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadAll}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download All ({doneCount})</span>
                </button>
                {onAddPhoto && outputMode !== 'image/x-icon' && (
                  <button
                    type="button"
                    onClick={handleSaveAllToVault}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>Save to Vault</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Queue List */}
      {items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            >
              <img
                src={item.src}
                alt={item.name}
                className="w-14 h-14 rounded-xl object-cover shrink-0 bg-slate-100 dark:bg-slate-800"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {item.outputName || item.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.originalSize > 0 ? formatBytes(item.originalSize) : 'Vault image'}
                  {item.outputSize ? ` → ${formatBytes(item.outputSize)}` : ''}
                  {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                </div>
                {item.errorMsg && (
                  <div className="text-[10px] font-semibold text-rose-500 truncate">{item.errorMsg}</div>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {item.status === 'processing' && <Loader2 className="w-4 h-4 animate-spin text-amber-500" />}
                {item.status === 'done' && item.outputBlob && item.outputName && (
                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(item.outputBlob!, item.outputName!)}
                    className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 cursor-pointer"
                    title="Download"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                )}
                {item.status === 'done' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((it) => it.id !== item.id))}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-500 cursor-pointer"
                  aria-label="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Vault Picker Modal */}
      {showVaultPicker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setShowVaultPicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[80vh] flex flex-col"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                Add Photos from Memory Vault
              </h4>
              <button
                type="button"
                onClick={() => setShowVaultPicker(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 gap-3">
              {vaultPhotos.map((p) => {
                const already = items.some((i) => i.src === p.url);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addVaultPhoto(p)}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      already ? 'border-emerald-500' : 'border-transparent hover:border-rose-400'
                    }`}
                  >
                    <img src={p.url} alt={p.title} className="w-full h-full object-cover" />
                    {already && (
                      <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-1.5">
                      <div className="text-[10px] font-bold text-white truncate">{p.title}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
