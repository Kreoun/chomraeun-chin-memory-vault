import { AccentColor } from '../types';

export interface ThemeDefinition {
  id: AccentColor;
  label: string;
  mode: 'light' | 'dark';
  swatch: string;
  swatchGradient: string;
  canvasBg: string;
  accentHex: string;
  accentHoverHex: string;
  accentSoftHex: string;
  accentBgClass: string;
  accentTextClass: string;
  heroGlowClass: string;
  particleClass: string;
  confettiColors: string[];
}

export const THEMES: ThemeDefinition[] = [
  // Light Themes
  {
    id: 'rose',
    label: 'Vibrant Rose',
    mode: 'light',
    swatch: 'bg-rose-500',
    swatchGradient: 'from-rose-400 via-pink-500 to-amber-400',
    canvasBg: '#fff8f9',
    accentHex: '#e11d48',
    accentHoverHex: '#be123c',
    accentSoftHex: '#ffe4e6',
    accentBgClass: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-500/20',
    accentTextClass: 'text-rose-600 dark:text-rose-400',
    heroGlowClass: 'from-rose-500/25 via-pink-500/10 to-amber-500/20 border-rose-500/30',
    particleClass: 'text-rose-400/45',
    confettiColors: ['#f43f5e', '#fb7185', '#f9a8d4', '#fbbf24', '#ffffff'],
  },
  {
    id: 'sunset',
    label: 'Romantic Pink',
    mode: 'light',
    swatch: 'bg-pink-500',
    swatchGradient: 'from-pink-400 via-rose-400 to-orange-400',
    canvasBg: '#fff7fb',
    accentHex: '#db2777',
    accentHoverHex: '#be185d',
    accentSoftHex: '#fce7f3',
    accentBgClass: 'bg-pink-600 hover:bg-pink-700 text-white shadow-pink-500/20',
    accentTextClass: 'text-pink-600 dark:text-pink-400',
    heroGlowClass: 'from-pink-500/25 via-rose-500/10 to-orange-500/20 border-pink-500/30',
    particleClass: 'text-pink-400/45',
    confettiColors: ['#ec4899', '#fb7185', '#fb923c', '#fde047', '#ffffff'],
  },
  {
    id: 'amber',
    label: 'Golden Hour',
    mode: 'light',
    swatch: 'bg-amber-500',
    swatchGradient: 'from-amber-400 via-yellow-400 to-orange-500',
    canvasBg: '#fffbf2',
    accentHex: '#d97706',
    accentHoverHex: '#b45309',
    accentSoftHex: '#fef3c7',
    accentBgClass: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-500/20',
    accentTextClass: 'text-amber-600 dark:text-amber-400',
    heroGlowClass: 'from-amber-500/25 via-yellow-500/10 to-orange-500/20 border-amber-500/30',
    particleClass: 'text-amber-400/45',
    confettiColors: ['#f59e0b', '#fbbf24', '#f97316', '#fde68a', '#ffffff'],
  },
  {
    id: 'emerald',
    label: 'Emerald Garden',
    mode: 'light',
    swatch: 'bg-emerald-500',
    swatchGradient: 'from-emerald-400 via-teal-400 to-cyan-500',
    canvasBg: '#f4fbf8',
    accentHex: '#059669',
    accentHoverHex: '#047857',
    accentSoftHex: '#d1fae5',
    accentBgClass: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20',
    accentTextClass: 'text-emerald-600 dark:text-emerald-400',
    heroGlowClass: 'from-emerald-500/25 via-teal-500/10 to-cyan-500/20 border-emerald-500/30',
    particleClass: 'text-emerald-400/45',
    confettiColors: ['#10b981', '#34d399', '#2dd4bf', '#fbbf24', '#ffffff'],
  },
  {
    id: 'indigo',
    label: 'Ocean Indigo',
    mode: 'light',
    swatch: 'bg-indigo-500',
    swatchGradient: 'from-indigo-400 via-blue-500 to-violet-500',
    canvasBg: '#f5f7ff',
    accentHex: '#4f46e5',
    accentHoverHex: '#4338ca',
    accentSoftHex: '#e0e7ff',
    accentBgClass: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/20',
    accentTextClass: 'text-indigo-600 dark:text-indigo-400',
    heroGlowClass: 'from-indigo-500/25 via-violet-500/10 to-blue-500/20 border-indigo-500/30',
    particleClass: 'text-indigo-400/45',
    confettiColors: ['#6366f1', '#818cf8', '#38bdf8', '#c4b5fd', '#ffffff'],
  },
  {
    id: 'sky',
    label: 'Coastal Breeze',
    mode: 'light',
    swatch: 'bg-sky-500',
    swatchGradient: 'from-sky-400 via-cyan-400 to-blue-500',
    canvasBg: '#f3fafe',
    accentHex: '#0284c7',
    accentHoverHex: '#0369a1',
    accentSoftHex: '#e0f2fe',
    accentBgClass: 'bg-sky-600 hover:bg-sky-700 text-white shadow-sky-500/20',
    accentTextClass: 'text-sky-600 dark:text-sky-400',
    heroGlowClass: 'from-sky-500/25 via-cyan-500/10 to-blue-500/20 border-sky-500/30',
    particleClass: 'text-sky-400/45',
    confettiColors: ['#0ea5e9', '#38bdf8', '#22d3ee', '#fde047', '#ffffff'],
  },
  {
    id: 'violet',
    label: 'Soft Lavender',
    mode: 'light',
    swatch: 'bg-violet-500',
    swatchGradient: 'from-violet-400 via-purple-400 to-pink-400',
    canvasBg: '#f9f6ff',
    accentHex: '#7c3aed',
    accentHoverHex: '#6d28d9',
    accentSoftHex: '#ede9fe',
    accentBgClass: 'bg-violet-600 hover:bg-violet-700 text-white shadow-violet-500/20',
    accentTextClass: 'text-violet-600 dark:text-violet-400',
    heroGlowClass: 'from-violet-500/25 via-purple-500/10 to-pink-500/20 border-violet-500/30',
    particleClass: 'text-violet-400/45',
    confettiColors: ['#8b5cf6', '#c084fc', '#f472b6', '#fde047', '#ffffff'],
  },

  // Dark Themes
  {
    id: 'midnight',
    label: 'Midnight Vault',
    mode: 'dark',
    swatch: 'bg-slate-800',
    swatchGradient: 'from-slate-900 via-indigo-900 to-rose-700',
    canvasBg: '#090d16',
    accentHex: '#f43f5e',
    accentHoverHex: '#e11d48',
    accentSoftHex: '#3b1020',
    accentBgClass: 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-500/30',
    accentTextClass: 'text-rose-400',
    heroGlowClass: 'from-rose-500/25 via-indigo-500/15 to-slate-900/40 border-rose-400/30',
    particleClass: 'text-rose-400/25',
    confettiColors: ['#fb7185', '#f43f5e', '#818cf8', '#fbbf24', '#ffffff'],
  },
  {
    id: 'obsidian',
    label: 'Obsidian Gold',
    mode: 'dark',
    swatch: 'bg-yellow-600',
    swatchGradient: 'from-zinc-900 via-amber-700 to-yellow-400',
    canvasBg: '#0d0c0a',
    accentHex: '#eab308',
    accentHoverHex: '#ca8a04',
    accentSoftHex: '#2e2409',
    accentBgClass: 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/30',
    accentTextClass: 'text-amber-400',
    heroGlowClass: 'from-amber-400/25 via-yellow-500/10 to-stone-900/40 border-amber-400/30',
    particleClass: 'text-amber-300/25',
    confettiColors: ['#facc15', '#f59e0b', '#fef08a', '#fb7185', '#ffffff'],
  },
  {
    id: 'aurora',
    label: 'Aurora Violet',
    mode: 'dark',
    swatch: 'bg-fuchsia-600',
    swatchGradient: 'from-indigo-950 via-violet-700 to-fuchsia-500',
    canvasBg: '#0e091b',
    accentHex: '#c026d3',
    accentHoverHex: '#a21caf',
    accentSoftHex: '#2d1239',
    accentBgClass: 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white shadow-fuchsia-500/30',
    accentTextClass: 'text-fuchsia-400',
    heroGlowClass: 'from-fuchsia-500/25 via-violet-500/15 to-indigo-500/20 border-fuchsia-400/30',
    particleClass: 'text-fuchsia-400/25',
    confettiColors: ['#e879f9', '#a78bfa', '#38bdf8', '#fde047', '#ffffff'],
  },
  {
    id: 'forest',
    label: 'Evergreen Night',
    mode: 'dark',
    swatch: 'bg-teal-600',
    swatchGradient: 'from-emerald-950 via-teal-700 to-emerald-400',
    canvasBg: '#071311',
    accentHex: '#14b8a6',
    accentHoverHex: '#0d9488',
    accentSoftHex: '#0d2b27',
    accentBgClass: 'bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-teal-500/30',
    accentTextClass: 'text-teal-300',
    heroGlowClass: 'from-teal-500/25 via-emerald-500/15 to-cyan-500/15 border-teal-400/30',
    particleClass: 'text-teal-300/25',
    confettiColors: ['#2dd4bf', '#34d399', '#6ee7b7', '#fbbf24', '#ffffff'],
  },
  {
    id: 'sapphire',
    label: 'Deep Sapphire',
    mode: 'dark',
    swatch: 'bg-blue-600',
    swatchGradient: 'from-slate-950 via-blue-800 to-cyan-400',
    canvasBg: '#070f1e',
    accentHex: '#3b82f6',
    accentHoverHex: '#2563eb',
    accentSoftHex: '#102140',
    accentBgClass: 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/30',
    accentTextClass: 'text-sky-400',
    heroGlowClass: 'from-blue-500/25 via-sky-500/15 to-indigo-500/20 border-sky-400/30',
    particleClass: 'text-sky-300/25',
    confettiColors: ['#60a5fa', '#38bdf8', '#22d3ee', '#fde047', '#ffffff'],
  },
  {
    id: 'crimson',
    label: 'Velvet Crimson',
    mode: 'dark',
    swatch: 'bg-red-600',
    swatchGradient: 'from-stone-950 via-red-900 to-rose-500',
    canvasBg: '#15080b',
    accentHex: '#ef4444',
    accentHoverHex: '#dc2626',
    accentSoftHex: '#381016',
    accentBgClass: 'bg-red-600 hover:bg-red-500 text-white shadow-red-500/30',
    accentTextClass: 'text-rose-400',
    heroGlowClass: 'from-red-500/25 via-rose-600/15 to-amber-500/15 border-red-400/30',
    particleClass: 'text-rose-400/25',
    confettiColors: ['#f87171', '#fb7185', '#fbbf24', '#fecdd3', '#ffffff'],
  },
  {
    id: 'mocha',
    label: 'Warm Espresso',
    mode: 'dark',
    swatch: 'bg-orange-700',
    swatchGradient: 'from-stone-950 via-amber-900 to-orange-400',
    canvasBg: '#14100d',
    accentHex: '#ea580c',
    accentHoverHex: '#c2410c',
    accentSoftHex: '#311d11',
    accentBgClass: 'bg-orange-500 hover:bg-orange-400 text-slate-950 shadow-orange-500/30',
    accentTextClass: 'text-orange-300',
    heroGlowClass: 'from-orange-500/25 via-amber-600/15 to-stone-900/30 border-orange-400/30',
    particleClass: 'text-orange-300/25',
    confettiColors: ['#fb923c', '#fbbf24', '#fdba74', '#fecdd3', '#ffffff'],
  },
];

export const THEME_MAP: Record<AccentColor, ThemeDefinition> = THEMES.reduce(
  (acc, theme) => {
    acc[theme.id] = theme;
    return acc;
  },
  {} as Record<AccentColor, ThemeDefinition>
);

export function getTheme(id?: string): ThemeDefinition {
  if (id && id in THEME_MAP) {
    return THEME_MAP[id as AccentColor];
  }
  return THEME_MAP.rose;
}

export function applyThemeToDocument(themeId?: string): ThemeDefinition {
  const theme = getTheme(themeId);
  const root = document.documentElement;
  if (theme.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-theme', theme.id);
  root.style.setProperty('--theme-canvas', theme.canvasBg);
  root.style.setProperty('--theme-accent', theme.accentHex);
  root.style.setProperty('--theme-accent-hover', theme.accentHoverHex);
  root.style.setProperty('--theme-accent-soft', theme.accentSoftHex);
  return theme;
}
