import React, { useState } from 'react';
import { 
  Heart, 
  Image as ImageIcon, 
  Calendar, 
  FolderHeart, 
  Upload, 
  Settings, 
  Search, 
  Volume2, 
  VolumeX, 
  Sparkles,
  Layers,
  X,
  Camera,
  Globe,
  Wrench,
  FileText,
  BookOpen,
  GitFork,
  Feather,
  Sliders
} from 'lucide-react';
import { AccentColor, FilterState, PhotoCategory, SiteCustomization, ViewMode } from '../types';
import { Language, TRANSLATIONS } from '../utils/translations';
import { getTheme } from '../utils/themes';
import { ThemeSwitcher } from './ThemeSwitcher';

interface HeaderProps {
  customization: SiteCustomization;
  filter: FilterState;
  setFilter: React.Dispatch<React.SetStateAction<FilterState>>;
  onOpenUpload: () => void;
  onOpenCustomize: () => void;
  onToggleAudio: () => void;
  isAudioPlaying: boolean;
  totalPhotosCount: number;
  language: Language;
  onToggleLanguage: () => void;
  onSelectTheme?: (themeId: AccentColor) => void;
  onOpenKeepsakeBook?: () => void;
  onOpenStoryWriter?: () => void;
}

const CATEGORIES: { id: PhotoCategory | 'all'; icon: string }[] = [
  { id: 'all', icon: '✨' },
  { id: 'wedding', icon: '💍' },
  { id: 'wife', icon: '💖' },
  { id: 'son', icon: '🧸' },
  { id: 'family', icon: '🏡' },
  { id: 'vacation', icon: '🏖️' },
  { id: 'milestones', icon: '🌟' },
];

export const Header: React.FC<HeaderProps> = ({
  customization,
  filter,
  setFilter,
  onOpenUpload,
  onOpenCustomize,
  onToggleAudio,
  isAudioPlaying,
  totalPhotosCount,
  language,
  onToggleLanguage,
  onSelectTheme,
  onOpenKeepsakeBook,
  onOpenStoryWriter,
}) => {
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const t = TRANSLATIONS[language];
  const activeTheme = getTheme(customization.accentColor);
  const isUtilityWorkspace =
    filter.viewMode === 'tools' ||
    filter.viewMode === 'pdf' ||
    filter.viewMode === 'photo-studio' ||
    filter.viewMode === 'family-tree';

  const getAccentBgClass = () => activeTheme.accentBgClass;
  const getAccentTextClass = () => activeTheme.accentTextClass;

  return (
    <header id="main-header" className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Top Navbar Row */}
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* Logo & Site Title */}
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setFilter(prev => ({ ...prev, category: 'all', viewMode: 'masonry', search: '' }))}>
            {customization.logoUrl ? (
              <div className="relative w-12 h-12 rounded-xl overflow-hidden shadow-md ring-2 ring-slate-200 dark:ring-slate-700 group-hover:scale-105 transition-transform">
                <img 
                  src={customization.logoUrl} 
                  alt="Site Logo" 
                  className="w-full h-full object-cover" 
                />
              </div>
            ) : (
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xl shadow-md ${getAccentBgClass()}`}>
                <Camera className="w-6 h-6" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-xl sm:text-2xl text-slate-900 dark:text-white tracking-tight leading-none group-hover:opacity-90">
                  {customization.siteTitle}
                </h1>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 ${getAccentTextClass()}`}>
                  {totalPhotosCount} {t.nav.photosCount}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block line-clamp-1 mt-0.5 font-medium">
                {customization.siteSubtitle}
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-md hidden md:block">
            <div className={`relative flex items-center rounded-2xl transition-all ${
              searchFocused 
                ? 'ring-2 ring-slate-400 dark:ring-slate-500 bg-white dark:bg-slate-800 shadow-lg' 
                : 'bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-800'
            }`}>
              <Search className="w-4 h-4 ml-3.5 text-slate-400" />
              <input
                id="search-photos-input"
                type="text"
                value={filter.search}
                onChange={(e) => setFilter(prev => ({ ...prev, search: e.target.value }))}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder={t.nav.searchPlaceholder}
                className="w-full py-2.5 pl-3 pr-8 text-sm bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
              {filter.search && (
                <button
                  id="clear-search-btn"
                  onClick={() => setFilter(prev => ({ ...prev, search: '' }))}
                  className="absolute right-3 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Mobile Search Toggle */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              className={`md:hidden p-2 rounded-xl border transition-all cursor-pointer shrink-0 ${
                mobileSearchOpen || filter.search
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
              title={t.nav.searchPlaceholder}
              aria-label="Search memories"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Quick Theme Switcher */}
            {onSelectTheme && (
              <ThemeSwitcher
                currentThemeId={customization.accentColor}
                onSelectTheme={onSelectTheme}
                language={language}
              />
            )}

            {/* Language Switcher Button */}
            <button
              id="language-switcher-btn"
              onClick={onToggleLanguage}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all shadow-sm cursor-pointer whitespace-nowrap shrink-0"
              title={language === 'en' ? 'Switch to Khmer (ភាសាខ្មែរ)' : 'Switch to English'}
            >
              <Globe className="w-4 h-4 text-rose-500 shrink-0" />
              <span className="hidden sm:inline">{t.nav.switchLang}</span>
              <span className="sm:hidden">{language === 'en' ? 'KM' : 'EN'}</span>
            </button>

            {/* Audio Toggle */}
            <button
              id="audio-toggle-btn"
              onClick={onToggleAudio}
              title={isAudioPlaying ? 'Mute ambient chimes' : 'Play ambient chimes'}
              className={`p-2 sm:p-2.5 rounded-xl border transition-all cursor-pointer shrink-0 ${
                isAudioPlaying 
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 text-rose-600 dark:border-rose-800' 
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {isAudioPlaying ? <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" /> : <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>

            {/* Customize Site Branding */}
            <button
              id="open-customize-btn"
              onClick={onOpenCustomize}
              className="flex items-center gap-2 px-2.5 sm:px-3.5 py-2 sm:py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-xl transition-all shadow-sm cursor-pointer whitespace-nowrap shrink-0"
              title="Customize profiles, logo, background, and backup"
            >
              <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
              <span className="hidden lg:inline">{t.nav.customize}</span>
            </button>

            {/* Upload Photos Button */}
            <button
              id="open-upload-btn"
              onClick={onOpenUpload}
              className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${getAccentBgClass()}`}
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{t.nav.uploadPhoto}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Mobile Search Input */}
        {mobileSearchOpen && (
          <div className="md:hidden pb-3">
            <div className="relative flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <Search className="w-4 h-4 ml-3 text-slate-400 shrink-0" />
              <input
                type="text"
                value={filter.search}
                onChange={(e) => setFilter((prev) => ({ ...prev, search: e.target.value }))}
                placeholder={t.nav.searchPlaceholder}
                autoFocus
                className="w-full py-2 pl-2.5 pr-9 text-sm bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
              {filter.search && (
                <button
                  type="button"
                  onClick={() => setFilter((prev) => ({ ...prev, search: '' }))}
                  className="absolute right-2.5 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* View Mode & Category Navigation Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between py-2.5 gap-2.5 border-t border-slate-100 dark:border-slate-800/80">
          
          {/* Category Tabs (Memory Vault views only) */}
          {!isUtilityWorkspace ? (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
              {CATEGORIES.map((cat) => {
                const isSelected = filter.category === cat.id;
                const catLabel = t.categories[cat.id] || cat.id;
                return (
                  <button
                    key={cat.id}
                    id={`cat-tab-${cat.id}`}
                    onClick={() => setFilter(prev => ({ ...prev, category: cat.id, tag: 'all' }))}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{catLabel}</span>
                  </button>
                );
              })}

              {onOpenKeepsakeBook && (
                <button
                  type="button"
                  onClick={onOpenKeepsakeBook}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                  title={language === 'km' ? 'សៀវភៅរូបថតអនុស្សាវរីយ៍ PDF' : 'Build printable Keepsake Photo Book PDF'}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{language === 'km' ? 'សៀវភៅ PDF' : 'Keepsake Book'}</span>
                </button>
              )}

              {onOpenStoryWriter && (
                <button
                  type="button"
                  onClick={onOpenStoryWriter}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border border-amber-200 dark:border-amber-900/60 text-amber-700 dark:text-amber-400 bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/60 transition-colors cursor-pointer"
                  title={language === 'km' ? 'សរសេររឿងអនុស្សាវរីយ៍ដោយ AI' : 'Open AI Memory Story Writer'}
                >
                  <Feather className="w-3.5 h-3.5" />
                  <span>{language === 'km' ? 'សរសេររឿង AI' : 'Story Writer'}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>
                {filter.viewMode === 'tools'
                  ? t.nav.tools
                  : filter.viewMode === 'pdf'
                  ? t.nav.pdfStudio
                  : filter.viewMode === 'photo-studio'
                  ? t.nav.photoStudio
                  : t.nav.familyTree}
              </span>
            </div>
          )}

          {/* View Mode Switcher */}
          <div className="flex items-center justify-start sm:justify-end gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl border border-slate-200/60 dark:border-slate-700/60 self-start sm:self-auto overflow-x-auto no-scrollbar max-w-full">
            
            <button
              id="view-mode-masonry"
              onClick={() => setFilter(prev => ({ ...prev, viewMode: 'masonry' }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filter.viewMode === 'masonry' || filter.viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{t.nav.gallery}</span>
            </button>

            <button
              id="view-mode-albums"
              onClick={() => setFilter(prev => ({ ...prev, viewMode: 'albums' }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filter.viewMode === 'albums'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FolderHeart className="w-3.5 h-3.5" />
              <span>{t.nav.albums}</span>
            </button>

            <button
              id="view-mode-timeline"
              onClick={() => setFilter(prev => ({ ...prev, viewMode: 'timeline' }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filter.viewMode === 'timeline'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{t.nav.timeline}</span>
            </button>

            <button
              id="view-mode-family-tree"
              onClick={() => setFilter(prev => ({ ...prev, viewMode: 'family-tree' }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                filter.viewMode === 'family-tree'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400'
              }`}
            >
              <GitFork className="w-3.5 h-3.5" />
              <span>{t.nav.familyTree}</span>
            </button>

            <button
              id="view-mode-favorites"
              onClick={() => setFilter(prev => ({ ...prev, viewMode: 'favorites' }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                filter.viewMode === 'favorites'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-slate-500 hover:text-rose-500 dark:hover:text-rose-400'
              }`}
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>{t.nav.favorites}</span>
            </button>

            <button
              id="view-mode-tools"
              onClick={() => setFilter(prev => ({ ...prev, viewMode: 'tools' }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                filter.viewMode === 'tools'
                  ? 'bg-gradient-to-r from-rose-500 via-violet-500 to-sky-500 text-white shadow-sm'
                  : 'text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-300'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>{t.nav.tools}</span>
            </button>

            <button
              id="view-mode-photo-studio"
              onClick={() => setFilter(prev => ({ ...prev, viewMode: 'photo-studio' }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                filter.viewMode === 'photo-studio'
                  ? 'bg-gradient-to-r from-rose-500 via-amber-500 to-indigo-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-rose-600 dark:hover:text-rose-400'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{t.nav.photoStudio}</span>
            </button>

            <button
              id="view-mode-pdf"
              onClick={() => setFilter(prev => ({ ...prev, viewMode: 'pdf' }))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                filter.viewMode === 'pdf'
                  ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-sm'
                  : 'text-slate-500 hover:text-rose-600 dark:hover:text-rose-400'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{t.nav.pdfStudio}</span>
            </button>
          </div>

        </div>

      </div>
    </header>
  );
};
