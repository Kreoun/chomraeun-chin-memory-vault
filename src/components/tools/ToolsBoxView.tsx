import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Calculator,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Dices,
  HeartPulse,
  Palette,
  Ruler,
  Search,
  Shuffle,
  Sparkles,
  Star,
  Type,
  Wallet,
  X,
} from 'lucide-react';
import { Photo } from '../../types';
import { ToolCategory, ToolCategoryId, ToolDefinition } from '../../utils/tools/types';
import { getAllTools, TOOL_CATEGORIES, TOOL_CATEGORY_MAP } from '../../utils/tools/registry';
import { Language, TRANSLATIONS } from '../../utils/translations';
import { ToolWorkbench } from './ToolWorkbench';

interface ToolsBoxViewProps {
  photos: Photo[];
  language: Language;
  onBackToGallery: () => void;
}

const PAGE_SIZE = 48;
const FAV_STORAGE_KEY = 'memory_vault_fav_tools_v1';
const RECENT_STORAGE_KEY = 'memory_vault_recent_tools_v1';

const CategoryIcon: React.FC<{ name: ToolCategory['iconName']; className?: string }> = ({
  name,
  className = 'w-4 h-4',
}) => {
  switch (name) {
    case 'Ruler': return <Ruler className={className} />;
    case 'Palette': return <Palette className={className} />;
    case 'Type': return <Type className={className} />;
    case 'Calculator': return <Calculator className={className} />;
    case 'Wallet': return <Wallet className={className} />;
    case 'Clock': return <Clock className={className} />;
    case 'Code2': return <Code2 className={className} />;
    case 'Camera': return <Camera className={className} />;
    case 'HeartPulse': return <HeartPulse className={className} />;
    case 'Dices': return <Dices className={className} />;
  }
};

export const ToolsBoxView: React.FC<ToolsBoxViewProps> = ({
  photos,
  language,
  onBackToGallery,
}) => {
  const t = TRANSLATIONS[language];
  const allTools = useMemo(() => getAllTools(), []);

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [selectedCategory, setSelectedCategory] = useState<ToolCategoryId | 'all' | 'favorites' | 'recent'>('all');
  const [page, setPage] = useState(1);
  const [fxEnabled, setFxEnabled] = useState(true);
  const [activeToolId, setActiveToolId] = useState<string>(allTools[0]?.id || '');

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAV_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // ignore storage errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentIds));
    } catch {
      // ignore storage errors
    }
  }, [recentIds]);

  const handleSelectTool = (tool: ToolDefinition) => {
    setActiveToolId(tool.id);
    setRecentIds((prev) => [tool.id, ...prev.filter((id) => id !== tool.id)].slice(0, 30));
  };

  const handleToggleFavorite = (toolId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [toolId, ...prev]
    );
  };

  const favSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const filteredTools = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    let list = allTools;
    if (selectedCategory === 'favorites') {
      list = list.filter((item) => favSet.has(item.id));
    } else if (selectedCategory === 'recent') {
      const map = new Map(allTools.map((item) => [item.id, item]));
      list = recentIds.map((id) => map.get(id)).filter((x): x is ToolDefinition => Boolean(x));
    } else if (selectedCategory !== 'all') {
      list = list.filter((item) => item.categoryId === selectedCategory);
    }

    if (q) {
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      );
    }
    return list;
  }, [allTools, deferredQuery, selectedCategory, favSet, recentIds]);

  // Reset pagination on filter/search changes
  useEffect(() => {
    setPage(1);
  }, [deferredQuery, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredTools.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const visibleTools = filteredTools.slice(startIdx, startIdx + PAGE_SIZE);

  const activeTool = useMemo(
    () => allTools.find((item) => item.id === activeToolId) || filteredTools[0] || allTools[0],
    [allTools, activeToolId, filteredTools]
  );

  const activeFilteredIdx = useMemo(
    () => filteredTools.findIndex((item) => item.id === activeTool?.id),
    [filteredTools, activeTool]
  );

  const handleRandomTool = () => {
    const pool = filteredTools.length > 0 ? filteredTools : allTools;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) handleSelectTool(pick);
  };

  const handlePrevTool = () => {
    if (filteredTools.length === 0) return;
    const idx = activeFilteredIdx <= 0 ? filteredTools.length - 1 : activeFilteredIdx - 1;
    handleSelectTool(filteredTools[idx]);
  };

  const handleNextTool = () => {
    if (filteredTools.length === 0) return;
    const idx = activeFilteredIdx >= filteredTools.length - 1 ? 0 : activeFilteredIdx + 1;
    handleSelectTool(filteredTools[idx]);
  };

  return (
    <div id="tools-box-view" className="space-y-6 pt-2">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
        <div
          className="absolute inset-0 pointer-events-none opacity-15 dark:opacity-20"
          style={{
            background:
              'radial-gradient(circle at 12% 20%, #f43f5e, transparent 42%), radial-gradient(circle at 86% 18%, #0ea5e9, transparent 40%), radial-gradient(circle at 50% 95%, #10b981, transparent 45%)',
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-semibold tabular-nums">
                {allTools.length.toLocaleString()} tools
              </span>
              <span aria-hidden="true">·</span>
              <span>{TOOL_CATEGORIES.length} categories</span>
              <span aria-hidden="true">·</span>
              <span>100% browser-side</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {t.tools.title}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.tools.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              id="tools-fx-toggle-btn"
              onClick={() => setFxEnabled((v) => !v)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                fxEnabled
                  ? 'bg-gradient-to-r from-rose-500 via-violet-500 to-sky-500 text-white border-transparent shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>{t.tools.fxLabel}: {fxEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              id="tools-random-btn"
              onClick={handleRandomTool}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-4 h-4" />
              <span>{t.tools.randomTool}</span>
            </button>

            <button
              type="button"
              onClick={onBackToGallery}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.tools.backToGallery}
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative z-10 mt-6 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="tools-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.tools.searchPlaceholder}
              className="w-full pl-11 pr-10 py-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 dark:focus:ring-slate-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter Rail */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
            selectedCategory === 'all'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-transparent shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          {t.tools.allCategories} ({allTools.length.toLocaleString()})
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('favorites')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
            selectedCategory === 'favorites'
              ? 'bg-amber-500 text-white border-transparent shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Star className="w-3.5 h-3.5" />
          <span>{t.tools.favoritesTab} ({favoriteIds.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedCategory('recent')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
            selectedCategory === 'recent'
              ? 'bg-indigo-600 text-white border-transparent shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{t.tools.recentTab} ({recentIds.length})</span>
        </button>

        {TOOL_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                isSelected
                  ? `bg-gradient-to-r ${cat.gradient} text-white border-transparent shadow-sm`
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <CategoryIcon name={cat.iconName} className="w-3.5 h-3.5" />
              <span>{language === 'km' ? cat.nameKm : cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Active Interactive Workbench */}
      {activeTool && (
        <ToolWorkbench
          tool={activeTool}
          photos={photos}
          language={language}
          fxEnabled={fxEnabled}
          isFavorite={favSet.has(activeTool.id)}
          onToggleFavorite={handleToggleFavorite}
          onPrevTool={handlePrevTool}
          onNextTool={handleNextTool}
          onRandomTool={handleRandomTool}
        />
      )}

      {/* Results Count & Pagination Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
          {filteredTools.length === 0
            ? t.tools.noResultsTitle
            : t.tools.showingRange
                .replace('{start}', String(startIdx + 1))
                .replace('{end}', String(Math.min(startIdx + PAGE_SIZE, filteredTools.length)))
                .replace('{total}', filteredTools.length.toLocaleString())}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>{t.tools.prevPage}</span>
            </button>
            <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <span>{t.tools.nextPage}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Tool Grid */}
      {visibleTools.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t.tools.noResultsTitle}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t.tools.noResultsHint}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('all');
            }}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold cursor-pointer"
          >
            {t.tools.clearFilters}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {visibleTools.map((tool) => {
            const cat = TOOL_CATEGORY_MAP[tool.categoryId];
            const isActive = activeTool?.id === tool.id;
            const isFav = favSet.has(tool.id);
            return (
              <motion.button
                key={tool.id}
                type="button"
                onClick={() => handleSelectTool(tool)}
                whileHover={fxEnabled ? { y: -3 } : undefined}
                whileTap={fxEnabled ? { scale: 0.985 } : undefined}
                transition={{ duration: 0.16 }}
                className={`group relative text-left p-4 rounded-2xl border transition-all overflow-hidden cursor-pointer flex flex-col justify-between gap-2.5 ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 border-slate-900 dark:border-white shadow-md'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {/* Subtle colorful top stripe on hover or active */}
                <div
                  className={`absolute top-0 inset-x-0 h-1 transition-opacity duration-200 ${
                    isActive ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'
                  }`}
                  style={{
                    background: `linear-gradient(90deg, ${tool.accentHex}, ${tool.secondaryHex})`,
                  }}
                />

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate font-medium" style={{ color: tool.accentHex }}>
                      {language === 'km' ? cat.nameKm : cat.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isFav && <Star className="w-3 h-3 text-amber-500 fill-current" />}
                      <span className="font-mono tabular-nums">#{String(tool.index).padStart(4, '0')}</span>
                    </div>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-1">
                    {tool.name}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {tool.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
};
