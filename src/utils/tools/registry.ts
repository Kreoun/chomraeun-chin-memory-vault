import {
  buildColorTools,
  buildFinanceTools,
  buildMathTools,
  buildTextTools,
  buildUnitTools,
} from './catalogA';
import {
  buildDateTimeTools,
  buildDeveloperTools,
  buildGeneratorTools,
  buildHealthTools,
  buildPhotoTools,
} from './catalogB';
import { ToolCategory, ToolCategoryId, ToolDefinition } from './types';

export const TOOL_CATEGORIES: ToolCategory[] = [
  {
    id: 'units',
    name: 'Unit Converters',
    nameKm: 'បំប្លែងខ្នាត',
    description: 'Length, mass, temp, volume, area, speed, data, pressure & energy',
    gradient: 'from-sky-500 via-cyan-500 to-indigo-500',
    accentHex: '#0ea5e9',
    softBgClass: 'bg-sky-50 dark:bg-sky-950/40',
    textAccentClass: 'text-sky-600 dark:text-sky-400',
    burstColors: ['#0ea5e9', '#06b6d4', '#6366f1', '#38bdf8', '#22d3ee'],
    iconName: 'Ruler',
  },
  {
    id: 'colors',
    name: 'Color & Gradients',
    nameKm: 'ពណ៌ & ក្រាដ្យង់',
    description: 'Harmonies, gradients, WCAG contrast, mixers & vision sims',
    gradient: 'from-rose-500 via-fuchsia-500 to-amber-500',
    accentHex: '#f43f5e',
    softBgClass: 'bg-rose-50 dark:bg-rose-950/40',
    textAccentClass: 'text-rose-600 dark:text-rose-400',
    burstColors: ['#f43f5e', '#ec4899', '#d946ef', '#f59e0b', '#fb7185'],
    iconName: 'Palette',
  },
  {
    id: 'text',
    name: 'Text & Bilingual',
    nameKm: 'អត្ថបទ & ពីរភាសា',
    description: 'Case transforms, ciphers, Khmer numerals, stats & templates',
    gradient: 'from-violet-500 via-purple-500 to-pink-500',
    accentHex: '#8b5cf6',
    softBgClass: 'bg-violet-50 dark:bg-violet-950/40',
    textAccentClass: 'text-violet-600 dark:text-violet-400',
    burstColors: ['#8b5cf6', '#a855f7', '#ec4899', '#6366f1', '#d946ef'],
    iconName: 'Type',
  },
  {
    id: 'math',
    name: 'Math & Geometry',
    nameKm: 'គណិត & ធរណីមាត្រ',
    description: 'Percentages, 2D/3D shapes, bases, trig, primes & statistics',
    gradient: 'from-blue-600 via-indigo-500 to-cyan-500',
    accentHex: '#2563eb',
    softBgClass: 'bg-blue-50 dark:bg-blue-950/40',
    textAccentClass: 'text-blue-600 dark:text-blue-400',
    burstColors: ['#2563eb', '#6366f1', '#06b6d4', '#10b981', '#3b82f6'],
    iconName: 'Calculator',
  },
  {
    id: 'finance',
    name: 'Finance & Currency',
    nameKm: 'ហិរញ្ញវត្ថុ & រូបិយប័ណ្ណ',
    description: 'USD/KHR/global FX, loans, savings growth, tax & budgets',
    gradient: 'from-emerald-500 via-teal-500 to-cyan-500',
    accentHex: '#10b981',
    softBgClass: 'bg-emerald-50 dark:bg-emerald-950/40',
    textAccentClass: 'text-emerald-600 dark:text-emerald-400',
    burstColors: ['#10b981', '#14b8a6', '#22c55e', '#f59e0b', '#06b6d4'],
    iconName: 'Wallet',
  },
  {
    id: 'datetime',
    name: 'Date & Milestones',
    nameKm: 'កាលបរិច្ឆេទ & ខួប',
    description: 'World clocks, wedding anniversaries, diffs, ages & Unix',
    gradient: 'from-indigo-500 via-sky-500 to-rose-500',
    accentHex: '#6366f1',
    softBgClass: 'bg-indigo-50 dark:bg-indigo-950/40',
    textAccentClass: 'text-indigo-600 dark:text-indigo-400',
    burstColors: ['#6366f1', '#0ea5e9', '#f43f5e', '#a855f7', '#fb7185'],
    iconName: 'Clock',
  },
  {
    id: 'developer',
    name: 'Code & Design CSS',
    nameKm: 'កូដ & រចនា CSS',
    description: 'JSON, Base64, UUIDs, hashes, CSS boxes, RegEx & SVG waves',
    gradient: 'from-slate-700 via-indigo-600 to-fuchsia-600',
    accentHex: '#4f46e5',
    softBgClass: 'bg-indigo-50 dark:bg-indigo-950/40',
    textAccentClass: 'text-indigo-600 dark:text-indigo-300',
    burstColors: ['#4f46e5', '#0ea5e9', '#10b981', '#d946ef', '#f59e0b'],
    iconName: 'Code2',
  },
  {
    id: 'photo',
    name: 'Photo & Vault Studio',
    nameKm: 'រូបថត & បណ្ណាល័យ',
    description: 'Live filters on your photos, crop ratios, DPI, EV & analytics',
    gradient: 'from-rose-500 via-orange-500 to-amber-500',
    accentHex: '#e11d48',
    softBgClass: 'bg-rose-50 dark:bg-rose-950/40',
    textAccentClass: 'text-rose-600 dark:text-rose-400',
    burstColors: ['#e11d48', '#f97316', '#f59e0b', '#ec4899', '#fbbf24'],
    iconName: 'Camera',
  },
  {
    id: 'health',
    name: 'Health & Wellness',
    nameKm: 'សុខភាព & សុខុមាលភាព',
    description: 'BMI, calories, macros, pace, HR zones, sleep & breathing orb',
    gradient: 'from-teal-500 via-emerald-500 to-sky-500',
    accentHex: '#14b8a6',
    softBgClass: 'bg-teal-50 dark:bg-teal-950/40',
    textAccentClass: 'text-teal-600 dark:text-teal-400',
    burstColors: ['#14b8a6', '#10b981', '#0ea5e9', '#22c55e', '#06b6d4'],
    iconName: 'HeartPulse',
  },
  {
    id: 'generators',
    name: 'Generators & Fun',
    nameKm: 'បង្កើត & កម្សាន្ត',
    description: 'Dice, passwords, pickers, prompts, barcodes, palettes & frames',
    gradient: 'from-amber-500 via-pink-500 to-violet-500',
    accentHex: '#f59e0b',
    softBgClass: 'bg-amber-50 dark:bg-amber-950/40',
    textAccentClass: 'text-amber-600 dark:text-amber-400',
    burstColors: ['#f59e0b', '#ec4899', '#8b5cf6', '#f43f5e', '#06b6d4'],
    iconName: 'Dices',
  },
];

export const TOOL_CATEGORY_MAP: Record<ToolCategoryId, ToolCategory> = TOOL_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<ToolCategoryId, ToolCategory>
);

let cachedTools: ToolDefinition[] | null = null;

export function getAllTools(): ToolDefinition[] {
  if (cachedTools) return cachedTools;
  const combined = [
    ...buildUnitTools(),
    ...buildColorTools(),
    ...buildTextTools(),
    ...buildMathTools(),
    ...buildFinanceTools(),
    ...buildDateTimeTools(),
    ...buildDeveloperTools(),
    ...buildPhotoTools(),
    ...buildHealthTools(),
    ...buildGeneratorTools(),
  ];
  // Re-index sequentially 1..5000
  cachedTools = combined.map((t, idx) => ({ ...t, index: idx + 1 }));
  return cachedTools;
}

export const TOTAL_TOOLS_COUNT = 5000;
export { executeTool, getToolInputFields } from './engine';
