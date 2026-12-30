import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Palette, Sun, Moon, Check } from 'lucide-react';
import { AccentColor } from '../types';
import { THEMES, getTheme } from '../utils/themes';
import { Language, TRANSLATIONS } from '../utils/translations';

interface ThemeSwitcherProps {
  currentThemeId: AccentColor;
  onSelectTheme: (themeId: AccentColor) => void;
  language: Language;
}

export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = ({
  currentThemeId,
  onSelectTheme,
  language,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[language];
  const currentTheme = getTheme(currentThemeId);

  const lightThemes = THEMES.filter((theme) => theme.mode === 'light');
  const darkThemes = THEMES.filter((theme) => theme.mode === 'dark');

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        id="quick-theme-switcher-btn"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        title={t.nav.switchTheme}
        className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span
          className={`w-3.5 h-3.5 rounded-full bg-gradient-to-br ${currentTheme.swatchGradient} ring-1 ring-black/15 dark:ring-white/25 shrink-0`}
        />
        <Palette className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300 hidden sm:block" />
        <span className="hidden xl:inline">{currentTheme.label}</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="theme-switcher-menu"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2 w-[310px] sm:w-[340px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-3.5 z-50 space-y-3.5"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <Palette className="w-4 h-4 text-rose-500" />
                <span>{t.nav.themesTitle}</span>
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {THEMES.length}
              </span>
            </div>

            {/* Light Themes */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>{t.nav.lightThemes}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {lightThemes.map((theme) => {
                  const isActive = currentThemeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      id={`theme-option-${theme.id}`}
                      onClick={() => onSelectTheme(theme.id)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs font-semibold border transition-colors cursor-pointer ${
                        isActive
                          ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                          : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-full bg-gradient-to-br ${theme.swatchGradient} ring-1 ring-black/10 shrink-0`}
                        />
                        <span className="truncate">{theme.label}</span>
                      </span>
                      {isActive && <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dark Themes */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1">
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
                <span>{t.nav.darkThemes}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {darkThemes.map((theme) => {
                  const isActive = currentThemeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      id={`theme-option-${theme.id}`}
                      onClick={() => onSelectTheme(theme.id)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs font-semibold border transition-colors cursor-pointer ${
                        isActive
                          ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                          : 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-full bg-gradient-to-br ${theme.swatchGradient} ring-1 ring-white/20 shrink-0`}
                        />
                        <span className="truncate">{theme.label}</span>
                      </span>
                      {isActive && <Check className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
