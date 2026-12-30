import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Copy,
  Play,
  RotateCcw,
  Star,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { Photo } from '../../types';
import { ToolDefinition } from '../../utils/tools/types';
import { executeTool, getToolInputFields, TOOL_CATEGORY_MAP } from '../../utils/tools/registry';
import { triggerConfettiBurst } from '../../utils/confetti';
import { Language, TRANSLATIONS } from '../../utils/translations';
import { ToolEffectBurst } from './ToolEffectBurst';

interface ToolWorkbenchProps {
  tool: ToolDefinition;
  photos: Photo[];
  language: Language;
  fxEnabled: boolean;
  isFavorite: boolean;
  onToggleFavorite: (toolId: string) => void;
  onClose?: () => void;
  onPrevTool?: () => void;
  onNextTool?: () => void;
  onRandomTool: () => void;
}

export const ToolWorkbench: React.FC<ToolWorkbenchProps> = ({
  tool,
  photos,
  language,
  fxEnabled,
  isFavorite,
  onToggleFavorite,
  onClose,
  onPrevTool,
  onNextTool,
  onRandomTool,
}) => {
  const t = TRANSLATIONS[language];
  const category = TOOL_CATEGORY_MAP[tool.categoryId];
  const fields = useMemo(() => getToolInputFields(tool), [tool]);

  const [inputs, setInputs] = useState<Record<string, string | number>>({});
  const [runSeed, setRunSeed] = useState(1);
  const [burstKey, setBurstKey] = useState(0);
  const [copied, setCopied] = useState(false);

  // Initialize input defaults whenever the selected tool changes
  useEffect(() => {
    const initial: Record<string, string | number> = {};
    fields.forEach((f) => {
      initial[f.key] = f.defaultValue;
    });
    setInputs(initial);
    setRunSeed(1);
    setCopied(false);
    if (fxEnabled) {
      setBurstKey((k) => k + 1);
    }
  }, [tool.id, fields, fxEnabled]);

  const result = useMemo(
    () => executeTool(tool, inputs, photos, runSeed),
    [tool, inputs, photos, runSeed]
  );

  const handleRun = () => {
    setRunSeed((s) => s + 1);
    if (fxEnabled) {
      setBurstKey((k) => k + 1);
      if (result.celebrate) {
        triggerConfettiBurst({ variant: 'like' });
      }
    }
  };

  const handleReset = () => {
    const initial: Record<string, string | number> = {};
    fields.forEach((f) => {
      initial[f.key] = f.defaultValue;
    });
    setInputs(initial);
    setRunSeed((s) => s + 1);
    if (fxEnabled) setBurstKey((k) => k + 1);
  };

  const handleCopy = async (override?: string) => {
    const text = override ?? result.copyText;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (fxEnabled) setBurstKey((k) => k + 1);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const samplePhotoUrl = photos[0]?.url || '';
  const burstPalette = [tool.accentHex, tool.secondaryHex, ...category.burstColors];

  return (
    <motion.section
      key={tool.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg"
    >
      {/* Colorful animated accent header bar */}
      <div
        className="h-1.5 w-full"
        style={{
          background: `linear-gradient(90deg, ${tool.accentHex}, ${tool.secondaryHex}, ${category.accentHex})`,
        }}
      />

      <div className="relative p-5 sm:p-6 space-y-6">
        <ToolEffectBurst triggerKey={burstKey} colors={burstPalette} enabled={fxEnabled} />

        {/* Header Row */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold" style={{ color: tool.accentHex }}>
                {language === 'km' ? category.nameKm : category.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono">#{String(tool.index).padStart(4, '0')}</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {tool.name}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {tool.description}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onToggleFavorite(tool.id)}
              title={isFavorite ? t.tools.favoriteRemove : t.tools.favoriteAdd}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isFavorite
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-500'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:text-amber-500'
              }`}
            >
              <Star className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            {onPrevTool && (
              <button
                type="button"
                onClick={onPrevTool}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                title={t.tools.prevPage}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {onNextTool && (
              <button
                type="button"
                onClick={onNextTool}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                title={t.tools.nextPage}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onRandomTool}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              title={t.tools.randomTool}
            >
              <Shuffle className="w-4 h-4" />
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                title={t.lightbox.close}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Split: Inputs & Live Result */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Dynamic Inputs */}
          <div className="lg:col-span-5 space-y-4">
            {fields.length > 0 ? (
              <div className="space-y-3">
                {fields.map((field) => {
                  const val = inputs[field.key] ?? field.defaultValue;
                  return (
                    <div key={field.key} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor={`tool-in-${field.key}`}
                          className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                        >
                          {field.label}
                        </label>
                        {field.type === 'range' && (
                          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {val}
                          </span>
                        )}
                      </div>

                      {field.type === 'textarea' ? (
                        <textarea
                          id={`tool-in-${field.key}`}
                          rows={4}
                          value={String(val)}
                          onChange={(e) => setInputs((prev) => ({ ...prev, [field.key]: e.target.value }))}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-slate-400 dark:focus:ring-slate-500 font-mono"
                        />
                      ) : field.type === 'color' ? (
                        <div className="flex items-center gap-3">
                          <input
                            id={`tool-in-${field.key}`}
                            type="color"
                            value={String(val)}
                            onChange={(e) => setInputs((prev) => ({ ...prev, [field.key]: e.target.value }))}
                            className="w-12 h-10 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                          />
                          <input
                            type="text"
                            value={String(val)}
                            onChange={(e) => setInputs((prev) => ({ ...prev, [field.key]: e.target.value }))}
                            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2 text-sm font-mono uppercase text-slate-900 dark:text-white"
                          />
                        </div>
                      ) : field.type === 'range' ? (
                        <input
                          id={`tool-in-${field.key}`}
                          type="range"
                          min={field.min}
                          max={field.max}
                          step={field.step}
                          value={Number(val)}
                          onChange={(e) => setInputs((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))}
                          className="w-full cursor-pointer accent-slate-900 dark:accent-white"
                        />
                      ) : field.type === 'select' ? (
                        <select
                          id={`tool-in-${field.key}`}
                          value={String(val)}
                          onChange={(e) => setInputs((prev) => ({ ...prev, [field.key]: e.target.value }))}
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                        >
                          {field.options?.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={`tool-in-${field.key}`}
                          type={field.type}
                          min={field.min}
                          max={field.max}
                          step={field.step}
                          value={String(val)}
                          onChange={(e) =>
                            setInputs((prev) => ({
                              ...prev,
                              [field.key]: field.type === 'number' ? Number(e.target.value) : e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-400 dark:focus:ring-slate-500"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
                This tool runs live with one click — press Run Tool below to refresh results with animated color feedback.
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                id="run-selected-tool-btn"
                onClick={handleRun}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-md hover:opacity-95 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${tool.accentHex}, ${tool.secondaryHex})`,
                }}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{t.tools.runAction}</span>
              </button>

              {result.copyText && (
                <button
                  type="button"
                  onClick={() => handleCopy()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? t.tools.copied : t.tools.copyResult}</span>
                </button>
              )}

              {fields.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.tools.resetInputs}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Live Result & Visual Preview */}
          <div className="lg:col-span-7 space-y-4">
            <motion.div
              key={`res-${runSeed}-${tool.id}`}
              initial={fxEnabled ? { scale: 0.985, opacity: 0.8 } : false}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-5 border border-slate-200/80 dark:border-slate-700/80 space-y-4"
            >
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {result.primaryLabel}
                </div>
                <div className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white break-words tabular-nums">
                  {result.primaryValue}
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {result.summary}
                </p>
              </div>

              {/* Metrics strip */}
              {result.metrics.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
                  {result.metrics.map((m, idx) => (
                    <div key={`${m.label}-${idx}`} className="min-w-0">
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {m.label}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums truncate">
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Rich Visual Previews */}
              {result.visual.type === 'swatches' && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2">
                  {result.visual.colors.map((sw, idx) => (
                    <button
                      key={`${sw.hex}-${idx}`}
                      type="button"
                      onClick={() => handleCopy(sw.hex)}
                      title={`Copy ${sw.hex}`}
                      className="group text-left cursor-pointer"
                    >
                      <div
                        className="h-16 rounded-xl ring-1 ring-black/10 dark:ring-white/10 transition-transform group-hover:scale-105"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <div className="mt-1 text-xs font-mono uppercase text-slate-700 dark:text-slate-200 tabular-nums">
                        {sw.hex}
                      </div>
                      {sw.label && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {sw.label}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {result.visual.type === 'gradient' && (
                <div className="space-y-1.5 pt-1">
                  <div
                    className="h-28 w-full rounded-2xl ring-1 ring-black/10 dark:ring-white/10 shadow-inner transition-all duration-300"
                    style={{ background: result.visual.css }}
                  />
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {result.visual.label}
                  </div>
                </div>
              )}

              {result.visual.type === 'contrast' && (
                <div
                  className="rounded-2xl p-5 border border-black/10 space-y-1"
                  style={{ backgroundColor: result.visual.bg, color: result.visual.fg }}
                >
                  <div className="text-lg font-bold">
                    Cherished Family Moments — Sample Heading
                  </div>
                  <div className="text-sm">
                    Readable body text preview at {result.visual.ratio.toFixed(2)}:1 contrast ratio.
                  </div>
                </div>
              )}

              {result.visual.type === 'bars' && (
                <div className="space-y-2.5 pt-1">
                  {result.visual.items.map((item, idx) => (
                    <div key={`${item.label}-${idx}`} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          {item.label}
                        </span>
                        <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                          {item.display}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <motion.div
                          initial={fxEnabled ? { scaleX: 0 } : false}
                          animate={{ scaleX: Math.min(1, Math.max(0.04, item.value / 100)) }}
                          transition={{ duration: 0.45, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full w-full origin-left rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {result.visual.type === 'gauge' && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                    <span>{result.visual.label}</span>
                    <span className="font-mono tabular-nums font-semibold">{result.visual.valueText}</span>
                  </div>
                  <div className="h-3.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <motion.div
                      initial={fxEnabled ? { scaleX: 0 } : false}
                      animate={{ scaleX: Math.min(1, Math.max(0.05, result.visual.percent / 100)) }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full w-full origin-left rounded-full"
                      style={{
                        background: `linear-gradient(90deg, ${result.visual.color}, ${tool.secondaryHex})`,
                      }}
                    />
                  </div>
                </div>
              )}

              {result.visual.type === 'photo_filter' && (
                <div className="pt-1">
                  {samplePhotoUrl ? (
                    <div
                      className="w-full max-w-md mx-auto overflow-hidden rounded-2xl bg-slate-200 dark:bg-slate-700 ring-1 ring-black/10"
                      style={{ aspectRatio: result.visual.aspectRatio || '16/10' }}
                    >
                      <img
                        src={samplePhotoUrl}
                        alt={result.visual.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-all duration-200"
                        style={{ filter: result.visual.cssFilter }}
                      />
                    </div>
                  ) : (
                    <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      Upload a photo to preview this filter directly on your memory.
                    </div>
                  )}
                </div>
              )}

              {result.visual.type === 'css_box' && (
                <div className="flex items-center justify-center py-6 bg-white/60 dark:bg-slate-900/50 rounded-2xl">
                  <div
                    className="w-40 h-24 flex items-center justify-center text-xs font-semibold text-white transition-all duration-300"
                    style={result.visual.style}
                  >
                    {result.visual.label}
                  </div>
                </div>
              )}

              {result.visual.type === 'svg' && (
                <div className="flex items-center justify-center p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80">
                  <img
                    src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(result.visual.markup)}`}
                    alt={result.visual.label}
                    className="w-full max-w-md h-auto"
                  />
                </div>
              )}

              {result.visual.type === 'breath' && (
                <div className="flex flex-col items-center justify-center py-6 gap-3">
                  <motion.div
                    animate={
                      fxEnabled
                        ? { scale: [0.85, 1.35, 1.35, 0.85], opacity: [0.7, 1, 1, 0.7] }
                        : { scale: 1 }
                    }
                    transition={{
                      duration: Math.max(4, result.visual.pattern.reduce((a, b) => a + b, 0)),
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="w-24 h-24 rounded-full flex items-center justify-center text-xs font-semibold text-white shadow-xl"
                    style={{
                      background: `radial-gradient(circle, ${tool.accentHex}, ${tool.secondaryHex})`,
                    }}
                  >
                    Breathe
                  </motion.div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {result.visual.label} · {result.visual.pattern.join('s – ')}s
                  </span>
                </div>
              )}

              {/* Breakdown / Details List */}
              {result.details && result.details.length > 0 && (
                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    {t.tools.breakdown}
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1 font-mono text-xs text-slate-700 dark:text-slate-200 tabular-nums whitespace-pre-wrap break-all">
                    {result.details.map((line, i) => (
                      <div key={i} className="py-0.5">
                        {line}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
