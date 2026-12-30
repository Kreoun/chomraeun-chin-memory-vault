import React from 'react';
import {
  Brush,
  Download,
  Eraser,
  Grid3x3,
  Loader2,
  RotateCcw,
  Save,
  Scissors,
  Sparkles,
  UserCheck,
  Wand2,
} from 'lucide-react';
import {
  CutoutBackdropType,
  CutoutMaskResult,
  CutoutMode,
  CutoutRenderOptions,
  DEFAULT_CUTOUT_OPTIONS,
} from '../../utils/portraitCutout';
import { Language } from '../../utils/translations';

interface AiCutoutPanelProps {
  language: Language;
  mode: CutoutMode;
  onModeChange: (mode: CutoutMode) => void;
  options: CutoutRenderOptions;
  onOptionsChange: (patch: Partial<CutoutRenderOptions>) => void;
  onResetOptions: () => void;
  maskResult: CutoutMaskResult | null;
  isProcessing: boolean;
  progressText: string;
  onRunCutout: () => void;
  onClearCutout: () => void;
  refineBrushActive: boolean;
  refineAction: 'keep' | 'erase';
  refineBrushSize: number;
  onToggleRefineBrush: (active: boolean) => void;
  onRefineActionChange: (action: 'keep' | 'erase') => void;
  onRefineBrushSizeChange: (size: number) => void;
  onClearRefineStrokes: () => void;
  onDownloadCutoutPng: () => void;
  onSaveCutoutToVault?: () => void;
  onUseAsIcon: () => void;
}

const BACKDROP_PRESETS: { label: string; color1: string; color2?: string; type: CutoutBackdropType }[] = [
  { label: 'Studio White', color1: '#ffffff', type: 'solid' },
  { label: 'Soft Cream', color1: '#fdf8f3', type: 'solid' },
  { label: 'Blush Pink', color1: '#ffe4e6', type: 'solid' },
  { label: 'Deep Slate', color1: '#0f172a', type: 'solid' },
  { label: 'Sunset Rose', color1: '#fb7185', color2: '#fde68a', type: 'gradient' },
  { label: 'Sky Morning', color1: '#bae6fd', color2: '#e0e7ff', type: 'gradient' },
  { label: 'Emerald Mist', color1: '#a7f3d0', color2: '#fef3c7', type: 'gradient' },
  { label: 'Velvet Dusk', color1: '#312e81', color2: '#be185d', type: 'gradient' },
];

export const AiCutoutPanel: React.FC<AiCutoutPanelProps> = ({
  language,
  mode,
  onModeChange,
  options,
  onOptionsChange,
  onResetOptions,
  maskResult,
  isProcessing,
  progressText,
  onRunCutout,
  onClearCutout,
  refineBrushActive,
  refineAction,
  refineBrushSize,
  onToggleRefineBrush,
  onRefineActionChange,
  onRefineBrushSizeChange,
  onClearRefineStrokes,
  onDownloadCutoutPng,
  onSaveCutoutToVault,
  onUseAsIcon,
}) => {
  const isKm = language === 'km';

  return (
    <div className="space-y-5">
      {/* Mode Picker & One-Click Action */}
      <div className="space-y-2.5">
        <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {isKm ? 'ម៉ូដកាត់ផ្ទៃខាងក្រោយ AI' : 'Portrait Isolation Mode'}
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {(
            [
              {
                id: 'portrait-ai' as CutoutMode,
                title: isKm ? 'Portrait AI (មនុស្ស & គ្រួសារ)' : 'AI Portrait Isolate',
                desc: isKm
                  ? 'MediaPipe AI ញែកមនុស្សចេញពីផ្ទៃខាងក្រោយ'
                  : 'On-device AI model isolates people, hair & shoulders',
                icon: UserCheck,
              },
              {
                id: 'auto-backdrop' as CutoutMode,
                title: isKm ? 'Smart Backdrop' : 'Smart Backdrop Cutout',
                desc: isKm
                  ? 'លុបផ្ទៃជញ្ជាំង ឬមេឃស្មើៗបានលឿន'
                  : 'Instant offline flood-removal for walls, skies & studios',
                icon: Wand2,
              },
              {
                id: 'saliency' as CutoutMode,
                title: isKm ? 'Portrait Saliency' : 'Soft Portrait Focus',
                desc: isKm
                  ? 'ផ្តោតលើសមាជិកគ្រួសារកណ្តាលរូប'
                  : 'Center-weighted cutout great for Bokeh portrait blur',
                icon: Sparkles,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const selected = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onModeChange(item.id)}
                className={`flex items-start gap-2.5 text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  selected
                    ? 'bg-rose-500/10 border-rose-500 text-slate-900 dark:text-white'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    selected
                      ? 'bg-rose-500 text-white'
                      : 'bg-white dark:bg-slate-900 text-slate-500'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-snug">{item.title}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                    {item.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onRunCutout}
            disabled={isProcessing}
            className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 hover:opacity-95 text-white text-xs font-black shadow-md flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{progressText || (isKm ? 'កំពុងដំណើរការ...' : 'Isolating...')}</span>
              </>
            ) : (
              <>
                <Scissors className="w-4 h-4" />
                <span>
                  {maskResult
                    ? isKm
                      ? 'កាត់ម្តងទៀត'
                      : 'Re-Run AI Cutout'
                    : isKm
                    ? 'លុបផ្ទៃខាងក្រោយ ១ ចុច'
                    : 'Remove Background (1-Click)'}
                </span>
              </>
            )}
          </button>
          {maskResult && (
            <button
              type="button"
              onClick={onClearCutout}
              className="px-3 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Remove cutout mask"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        {maskResult && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 space-y-0.5">
            <div className="flex items-center justify-between gap-2">
              <span>
                {maskResult.engineUsed === 'mediapipe-ai'
                  ? 'MediaPipe AI Portrait Model'
                  : maskResult.engineUsed === 'local-backdrop'
                  ? 'Smart Local Backdrop Engine'
                  : 'Portrait Saliency Engine'}
              </span>
              <span className="tabular-nums font-bold">{maskResult.foregroundPct}% kept</span>
            </div>
            {maskResult.note && (
              <p className="text-[10px] font-normal opacity-90 leading-snug">{maskResult.note}</p>
            )}
          </div>
        )}
      </div>

      {/* Controls shown once a cutout exists */}
      {maskResult && (
        <>
          {/* Edge Refinement Sliders */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isKm ? 'កែគែមរូបថត' : 'Edge Refinement'}
              </span>
              <button
                type="button"
                onClick={onResetOptions}
                className="text-[10px] font-bold text-rose-500 hover:underline cursor-pointer"
              >
                Reset
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold">
                <span className="text-slate-600 dark:text-slate-300">Mask Threshold</span>
                <span className="tabular-nums font-bold">{Math.round(options.threshold * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.01}
                value={options.threshold}
                onChange={(e) => onOptionsChange({ threshold: Number(e.target.value) })}
                className="w-full h-1.5 accent-rose-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold">
                <span className="text-slate-600 dark:text-slate-300">Edge Feather / Softness</span>
                <span className="tabular-nums font-bold">{Math.round(options.softness * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.02}
                max={0.45}
                step={0.01}
                value={options.softness}
                onChange={(e) => onOptionsChange({ softness: Number(e.target.value) })}
                className="w-full h-1.5 accent-rose-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold">
                <span className="text-slate-600 dark:text-slate-300">Shrink / Expand Edge</span>
                <span className="tabular-nums font-bold">
                  {options.expand > 0 ? `+${options.expand}` : options.expand} px
                </span>
              </div>
              <input
                type="range"
                min={-4}
                max={4}
                step={1}
                value={options.expand}
                onChange={(e) => onOptionsChange({ expand: Number(e.target.value) })}
                className="w-full h-1.5 accent-rose-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold">
                <span className="text-slate-600 dark:text-slate-300">Hair Halo Cleanup</span>
                <span className="tabular-nums font-bold">{options.despill}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={options.despill}
                onChange={(e) => onOptionsChange({ despill: Number(e.target.value) })}
                className="w-full h-1.5 accent-rose-500 cursor-pointer"
              />
            </div>

            <label className="flex items-center justify-between text-xs font-semibold pt-1 cursor-pointer">
              <span>Invert Cutout (Keep Background)</span>
              <input
                type="checkbox"
                checked={options.invert}
                onChange={(e) => onOptionsChange({ invert: e.target.checked })}
                className="accent-rose-500"
              />
            </label>
          </div>

          {/* Interactive Keep / Erase Brush */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isKm ? 'ជក់កែសម្រួល' : 'Manual Touch-Up Brush'}
              </span>
              <button
                type="button"
                onClick={() => onToggleRefineBrush(!refineBrushActive)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                  refineBrushActive
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                {refineBrushActive ? 'Brush Active' : 'Enable Brush'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onRefineActionChange('keep');
                  onToggleRefineBrush(true);
                }}
                className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                  refineBrushActive && refineAction === 'keep'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Brush className="w-3.5 h-3.5" /> Restore / Keep
              </button>
              <button
                type="button"
                onClick={() => {
                  onRefineActionChange('erase');
                  onToggleRefineBrush(true);
                }}
                className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                  refineBrushActive && refineAction === 'erase'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" /> Erase Area
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold">
                <span className="text-slate-600 dark:text-slate-300">Brush Size</span>
                <span className="tabular-nums font-bold">{refineBrushSize}%</span>
              </div>
              <input
                type="range"
                min={2}
                max={20}
                step={0.5}
                value={refineBrushSize}
                onChange={(e) => onRefineBrushSizeChange(Number(e.target.value))}
                className="w-full h-1.5 accent-emerald-500 cursor-pointer"
              />
            </div>

            {options.refineStrokes.length > 0 && (
              <button
                type="button"
                onClick={onClearRefineStrokes}
                className="w-full py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-500 hover:text-rose-500 cursor-pointer"
              >
                Clear {options.refineStrokes.length} Touch-Up Strokes
              </button>
            )}
          </div>

          {/* Backdrop Replacement */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isKm ? 'ផ្ទៃខាងក្រោយថ្មី' : 'New Backdrop'}
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'transparent', label: 'PNG Clear' },
                  { id: 'solid', label: 'Solid' },
                  { id: 'gradient', label: 'Gradient' },
                  { id: 'bokeh', label: 'Bokeh' },
                ] as { id: CutoutBackdropType; label: string }[]
              ).map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => onOptionsChange({ backdropType: bg.id })}
                  className={`py-1.5 rounded-xl text-[10px] font-bold border cursor-pointer ${
                    options.backdropType === bg.id
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>

            {options.backdropType === 'bokeh' && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span>Portrait Blur Strength</span>
                  <span className="tabular-nums font-bold">{options.bokehBlur}px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={32}
                  value={options.bokehBlur}
                  onChange={(e) => onOptionsChange({ bokehBlur: Number(e.target.value) })}
                  className="w-full h-1.5 accent-rose-500 cursor-pointer"
                />
              </div>
            )}

            {(options.backdropType === 'solid' || options.backdropType === 'gradient') && (
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs font-semibold">
                  Color 1
                  <input
                    type="color"
                    value={options.backdropColor}
                    onChange={(e) => onOptionsChange({ backdropColor: e.target.value })}
                    className="w-7 h-6 border-0 bg-transparent cursor-pointer"
                  />
                </label>
                {options.backdropType === 'gradient' && (
                  <label className="flex items-center gap-1.5 text-xs font-semibold">
                    Color 2
                    <input
                      type="color"
                      value={options.backdropColor2}
                      onChange={(e) => onOptionsChange({ backdropColor2: e.target.value })}
                      className="w-7 h-6 border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                )}
              </div>
            )}

            {/* Quick Backdrop Swatches */}
            <div className="grid grid-cols-4 gap-1.5">
              {BACKDROP_PRESETS.map((bp) => (
                <button
                  key={bp.label}
                  type="button"
                  onClick={() =>
                    onOptionsChange({
                      backdropType: bp.type,
                      backdropColor: bp.color1,
                      backdropColor2: bp.color2 || DEFAULT_CUTOUT_OPTIONS.backdropColor2,
                    })
                  }
                  className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 hover:scale-105 transition-transform cursor-pointer"
                  style={{
                    background:
                      bp.type === 'gradient' && bp.color2
                        ? `linear-gradient(135deg, ${bp.color1}, ${bp.color2})`
                        : bp.color1,
                  }}
                  title={bp.label}
                />
              ))}
            </div>
          </div>

          {/* Family Sticker Outline */}
          <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <label className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer">
              <span>{isKm ? 'គែមស្ទីកគ័រគ្រួសារ' : 'Sticker Outline'}</span>
              <input
                type="checkbox"
                checked={options.stickerOutline}
                onChange={(e) => onOptionsChange({ stickerOutline: e.target.checked })}
                className="accent-rose-500"
              />
            </label>
            {options.stickerOutline && (
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={2}
                  max={28}
                  value={options.stickerWidth}
                  onChange={(e) => onOptionsChange({ stickerWidth: Number(e.target.value) })}
                  className="flex-1 h-1.5 accent-rose-500 cursor-pointer"
                />
                <input
                  type="color"
                  value={options.stickerColor}
                  onChange={(e) => onOptionsChange({ stickerColor: e.target.value })}
                  className="w-8 h-7 border-0 bg-transparent cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Quick Export Actions */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onDownloadCutoutPng}
              className="w-full py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {options.backdropType === 'transparent'
                  ? 'Download Transparent PNG Cutout'
                  : 'Download Portrait Cutout PNG'}
              </span>
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onUseAsIcon}
                className="py-2 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[11px] font-bold flex items-center justify-center gap-1 hover:bg-amber-500/25 cursor-pointer"
              >
                <Grid3x3 className="w-3.5 h-3.5" /> Make Icon
              </button>
              {onSaveCutoutToVault && (
                <button
                  type="button"
                  onClick={onSaveCutoutToVault}
                  className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" /> Save to Vault
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
