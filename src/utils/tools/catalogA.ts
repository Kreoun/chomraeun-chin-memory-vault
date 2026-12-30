import { ToolDefinition } from './types';

function capExact(items: ToolDefinition[], count: number): ToolDefinition[] {
  return items.slice(0, count);
}

// ============================================================
// 1. UNIT & MEASUREMENT CONVERTERS (500 EXACT TOOLS)
// ============================================================
interface UnitDef {
  code: string;
  name: string;
  group: string;
  toBase: number;
  offset?: number;
  kind?: 'linear' | 'temp' | 'fuel';
}

const UNIT_GROUPS: { group: string; accent: string; secondary: string; units: UnitDef[] }[] = [
  {
    group: 'Length',
    accent: '#0ea5e9',
    secondary: '#6366f1',
    units: [
      { code: 'mm', name: 'Millimeters', group: 'Length', toBase: 0.001 },
      { code: 'cm', name: 'Centimeters', group: 'Length', toBase: 0.01 },
      { code: 'm', name: 'Meters', group: 'Length', toBase: 1 },
      { code: 'km', name: 'Kilometers', group: 'Length', toBase: 1000 },
      { code: 'in', name: 'Inches', group: 'Length', toBase: 0.0254 },
      { code: 'ft', name: 'Feet', group: 'Length', toBase: 0.3048 },
      { code: 'yd', name: 'Yards', group: 'Length', toBase: 0.9144 },
      { code: 'mi', name: 'Miles', group: 'Length', toBase: 1609.344 },
      { code: 'nmi', name: 'Nautical Miles', group: 'Length', toBase: 1852 },
      { code: 'um', name: 'Micrometers', group: 'Length', toBase: 1e-6 },
    ],
  },
  {
    group: 'Mass',
    accent: '#14b8a6',
    secondary: '#06b6d4',
    units: [
      { code: 'mg', name: 'Milligrams', group: 'Mass', toBase: 0.000001 },
      { code: 'g', name: 'Grams', group: 'Mass', toBase: 0.001 },
      { code: 'kg', name: 'Kilograms', group: 'Mass', toBase: 1 },
      { code: 't', name: 'Metric Tons', group: 'Mass', toBase: 1000 },
      { code: 'oz', name: 'Ounces', group: 'Mass', toBase: 0.028349523125 },
      { code: 'lb', name: 'Pounds', group: 'Mass', toBase: 0.45359237 },
      { code: 'st', name: 'Stones', group: 'Mass', toBase: 6.35029318 },
      { code: 'ct', name: 'Carats', group: 'Mass', toBase: 0.0002 },
    ],
  },
  {
    group: 'Volume',
    accent: '#3b82f6',
    secondary: '#8b5cf6',
    units: [
      { code: 'ml', name: 'Milliliters', group: 'Volume', toBase: 0.001 },
      { code: 'L', name: 'Liters', group: 'Volume', toBase: 1 },
      { code: 'm3', name: 'Cubic Meters', group: 'Volume', toBase: 1000 },
      { code: 'tsp', name: 'Teaspoons', group: 'Volume', toBase: 0.00492892 },
      { code: 'tbsp', name: 'Tablespoons', group: 'Volume', toBase: 0.0147868 },
      { code: 'fl oz', name: 'Fluid Ounces', group: 'Volume', toBase: 0.0295735 },
      { code: 'cup', name: 'US Cups', group: 'Volume', toBase: 0.236588 },
      { code: 'pt', name: 'US Pints', group: 'Volume', toBase: 0.473176 },
      { code: 'qt', name: 'US Quarts', group: 'Volume', toBase: 0.946353 },
      { code: 'gal', name: 'US Gallons', group: 'Volume', toBase: 3.78541 },
    ],
  },
  {
    group: 'Area',
    accent: '#10b981',
    secondary: '#22c55e',
    units: [
      { code: 'cm2', name: 'Square cm', group: 'Area', toBase: 0.0001 },
      { code: 'm2', name: 'Square Meters', group: 'Area', toBase: 1 },
      { code: 'km2', name: 'Square km', group: 'Area', toBase: 1e6 },
      { code: 'in2', name: 'Square Inches', group: 'Area', toBase: 0.00064516 },
      { code: 'ft2', name: 'Square Feet', group: 'Area', toBase: 0.09290304 },
      { code: 'yd2', name: 'Square Yards', group: 'Area', toBase: 0.83612736 },
      { code: 'ha', name: 'Hectares', group: 'Area', toBase: 10000 },
      { code: 'ac', name: 'Acres', group: 'Area', toBase: 4046.8564224 },
    ],
  },
  {
    group: 'Speed',
    accent: '#f97316',
    secondary: '#ef4444',
    units: [
      { code: 'm/s', name: 'Meters/sec', group: 'Speed', toBase: 1 },
      { code: 'km/h', name: 'km/hour', group: 'Speed', toBase: 1 / 3.6 },
      { code: 'mph', name: 'Miles/hour', group: 'Speed', toBase: 0.44704 },
      { code: 'kn', name: 'Knots', group: 'Speed', toBase: 0.514444 },
      { code: 'ft/s', name: 'Feet/sec', group: 'Speed', toBase: 0.3048 },
      { code: 'Mach', name: 'Mach (Sea)', group: 'Speed', toBase: 340.29 },
    ],
  },
  {
    group: 'Data',
    accent: '#8b5cf6',
    secondary: '#d946ef',
    units: [
      { code: 'b', name: 'Bits', group: 'Data', toBase: 0.125 },
      { code: 'B', name: 'Bytes', group: 'Data', toBase: 1 },
      { code: 'KB', name: 'Kilobytes', group: 'Data', toBase: 1024 },
      { code: 'MB', name: 'Megabytes', group: 'Data', toBase: 1024 ** 2 },
      { code: 'GB', name: 'Gigabytes', group: 'Data', toBase: 1024 ** 3 },
      { code: 'TB', name: 'Terabytes', group: 'Data', toBase: 1024 ** 4 },
      { code: 'PB', name: 'Petabytes', group: 'Data', toBase: 1024 ** 5 },
      { code: 'Mb', name: 'Megabits', group: 'Data', toBase: 125000 },
    ],
  },
  {
    group: 'Time',
    accent: '#06b6d4',
    secondary: '#0ea5e9',
    units: [
      { code: 'ms', name: 'Milliseconds', group: 'Time', toBase: 0.001 },
      { code: 's', name: 'Seconds', group: 'Time', toBase: 1 },
      { code: 'min', name: 'Minutes', group: 'Time', toBase: 60 },
      { code: 'hr', name: 'Hours', group: 'Time', toBase: 3600 },
      { code: 'd', name: 'Days', group: 'Time', toBase: 86400 },
      { code: 'wk', name: 'Weeks', group: 'Time', toBase: 604800 },
      { code: 'mo', name: 'Months (avg)', group: 'Time', toBase: 2629746 },
      { code: 'yr', name: 'Years', group: 'Time', toBase: 31556952 },
    ],
  },
  {
    group: 'Pressure',
    accent: '#ec4899',
    secondary: '#f43f5e',
    units: [
      { code: 'Pa', name: 'Pascals', group: 'Pressure', toBase: 1 },
      { code: 'kPa', name: 'Kilopascals', group: 'Pressure', toBase: 1000 },
      { code: 'MPa', name: 'Megapascals', group: 'Pressure', toBase: 1e6 },
      { code: 'bar', name: 'Bars', group: 'Pressure', toBase: 100000 },
      { code: 'psi', name: 'PSI', group: 'Pressure', toBase: 6894.757 },
      { code: 'atm', name: 'Atmospheres', group: 'Pressure', toBase: 101325 },
      { code: 'mmHg', name: 'mmHg (Torr)', group: 'Pressure', toBase: 133.322 },
    ],
  },
  {
    group: 'Energy',
    accent: '#f59e0b',
    secondary: '#f97316',
    units: [
      { code: 'J', name: 'Joules', group: 'Energy', toBase: 1 },
      { code: 'kJ', name: 'Kilojoules', group: 'Energy', toBase: 1000 },
      { code: 'cal', name: 'Calories', group: 'Energy', toBase: 4.184 },
      { code: 'kcal', name: 'Kilocalories', group: 'Energy', toBase: 4184 },
      { code: 'Wh', name: 'Watt-hours', group: 'Energy', toBase: 3600 },
      { code: 'kWh', name: 'Kilowatt-hours', group: 'Energy', toBase: 3600000 },
      { code: 'BTU', name: 'BTU', group: 'Energy', toBase: 1055.056 },
    ],
  },
  {
    group: 'Power',
    accent: '#e11d48',
    secondary: '#fb7185',
    units: [
      { code: 'W', name: 'Watts', group: 'Power', toBase: 1 },
      { code: 'kW', name: 'Kilowatts', group: 'Power', toBase: 1000 },
      { code: 'MW', name: 'Megawatts', group: 'Power', toBase: 1e6 },
      { code: 'hp', name: 'Horsepower', group: 'Power', toBase: 745.69987 },
      { code: 'BTU/h', name: 'BTU/hour', group: 'Power', toBase: 0.293071 },
    ],
  },
  {
    group: 'Angle',
    accent: '#6366f1',
    secondary: '#06b6d4',
    units: [
      { code: 'deg', name: 'Degrees', group: 'Angle', toBase: 1 },
      { code: 'rad', name: 'Radians', group: 'Angle', toBase: 180 / Math.PI },
      { code: 'grad', name: 'Gradians', group: 'Angle', toBase: 0.9 },
      { code: 'turn', name: 'Turns', group: 'Angle', toBase: 360 },
      { code: 'arcmin', name: 'Arcminutes', group: 'Angle', toBase: 1 / 60 },
    ],
  },
  {
    group: 'Frequency',
    accent: '#0ea5e9',
    secondary: '#22c55e',
    units: [
      { code: 'Hz', name: 'Hertz', group: 'Frequency', toBase: 1 },
      { code: 'kHz', name: 'Kilohertz', group: 'Frequency', toBase: 1000 },
      { code: 'MHz', name: 'Megahertz', group: 'Frequency', toBase: 1e6 },
      { code: 'GHz', name: 'Gigahertz', group: 'Frequency', toBase: 1e9 },
      { code: 'rpm', name: 'RPM', group: 'Frequency', toBase: 1 / 60 },
    ],
  },
];

export const UNIT_FACTORS: Record<string, { factor: number; name: string; group: string }> = {};
UNIT_GROUPS.forEach((g) => {
  g.units.forEach((u) => {
    UNIT_FACTORS[u.code] = { factor: u.toBase, name: u.name, group: g.group };
  });
});

export function buildUnitTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  let i = 1;

  // Temperature exact pairs (12)
  const temps = [
    { code: 'C', name: 'Celsius' },
    { code: 'F', name: 'Fahrenheit' },
    { code: 'K', name: 'Kelvin' },
    { code: 'R', name: 'Rankine' },
  ];
  for (const a of temps) {
    for (const b of temps) {
      if (a.code === b.code) continue;
      list.push({
        id: `unit-temp-${a.code}-${b.code}`,
        index: i++,
        name: `${a.name} to ${b.name}`,
        description: `Convert temperature instantly from °${a.code} to °${b.code} with reference scale.`,
        categoryId: 'units',
        engine: 'unit_convert',
        params: { from: a.code, to: b.code, kind: 'temp', defaultValue: a.code === 'C' ? 25 : a.code === 'F' ? 77 : 300 },
        keywords: `temperature convert ${a.name} ${b.name} ${a.code} ${b.code} weather heat`,
        accentHex: '#f43f5e',
        secondaryHex: '#f59e0b',
      });
    }
  }

  // All ordered linear pairs
  for (const g of UNIT_GROUPS) {
    for (const a of g.units) {
      for (const b of g.units) {
        if (a.code === b.code) continue;
        list.push({
          id: `unit-${g.group.toLowerCase()}-${a.code}-${b.code}`.replace(/[^a-z0-9-]/gi, ''),
          index: i++,
          name: `${a.name} to ${b.name}`,
          description: `Convert ${g.group.toLowerCase()} measurements from ${a.code} to ${b.code} with live scale table.`,
          categoryId: 'units',
          engine: 'unit_convert',
          params: { from: a.code, to: b.code, kind: 'linear', group: g.group, defaultValue: 10 },
          keywords: `${g.group} convert ${a.name} ${b.name} ${a.code} ${b.code} unit measurement`,
          accentHex: g.accent,
          secondaryHex: g.secondary,
        });
      }
    }
  }

  // Ensure exact 500 by adding precision/scale variants of high-use units if needed
  const topPairs = [
    ['km', 'mi'], ['mi', 'km'], ['m', 'ft'], ['ft', 'm'], ['cm', 'in'], ['in', 'cm'],
    ['kg', 'lb'], ['lb', 'kg'], ['g', 'oz'], ['oz', 'g'], ['L', 'gal'], ['gal', 'L'],
    ['GB', 'MB'], ['TB', 'GB'], ['m2', 'ft2'], ['ha', 'ac'], ['km/h', 'mph'], ['C', 'F'],
  ];
  const scales = [
    { label: 'Quick 100x Batch', mult: 100 },
    { label: 'Half Step (0.5x)', mult: 0.5 },
    { label: 'Double Check (2x)', mult: 2 },
    { label: 'Engineering Precision', mult: 1, precision: 6 },
    { label: 'Rounded Travel', mult: 1, precision: 1 },
  ];
  let extraIdx = 0;
  while (list.length < 500) {
    const pair = topPairs[extraIdx % topPairs.length];
    const sc = scales[Math.floor(extraIdx / topPairs.length) % scales.length];
    const fromName = UNIT_FACTORS[pair[0]]?.name || pair[0];
    const toName = UNIT_FACTORS[pair[1]]?.name || pair[1];
    const kind = pair[0] === 'C' || pair[0] === 'F' ? 'temp' : 'linear';
    list.push({
      id: `unit-pro-${extraIdx}-${pair[0]}-${pair[1]}`,
      index: i++,
      name: `${fromName} to ${toName} (${sc.label})`,
      description: `Specialized ${fromName} → ${toName} converter preset for ${sc.label.toLowerCase()} workflows.`,
      categoryId: 'units',
      engine: 'unit_convert',
      params: {
        from: pair[0],
        to: pair[1],
        kind,
        multiplier: sc.mult,
        precision: sc.precision ?? 4,
        defaultValue: 12,
      },
      keywords: `unit convert ${fromName} ${toName} ${sc.label} precision batch`,
      accentHex: '#0ea5e9',
      secondaryHex: '#14b8a6',
    });
    extraIdx++;
  }

  return capExact(list, 500);
}

// ============================================================
// 2. COLOR, PALETTE & GRADIENT STUDIO (500 EXACT TOOLS)
// ============================================================
const SEED_COLORS: { name: string; hex: string; pair: string }[] = [
  { name: 'Rose Blush', hex: '#f43f5e', pair: '#fb7185' },
  { name: 'Coral Sunset', hex: '#fb7185', pair: '#f97316' },
  { name: 'Amber Gold', hex: '#f59e0b', pair: '#eab308' },
  { name: 'Honey Peach', hex: '#f97316', pair: '#fbbf24' },
  { name: 'Emerald Leaf', hex: '#10b981', pair: '#34d399' },
  { name: 'Jade Mint', hex: '#14b8a6', pair: '#2dd4bf' },
  { name: 'Cyan Breeze', hex: '#06b6d4', pair: '#38bdf8' },
  { name: 'Sky Horizon', hex: '#0ea5e9', pair: '#60a5fa' },
  { name: 'Cobalt Wave', hex: '#2563eb', pair: '#4f46e5' },
  { name: 'Royal Indigo', hex: '#6366f1', pair: '#818cf8' },
  { name: 'Iris Violet', hex: '#8b5cf6', pair: '#a78bfa' },
  { name: 'Orchid Glow', hex: '#a855f7', pair: '#d946ef' },
  { name: 'Magenta Bloom', hex: '#d946ef', pair: '#ec4899' },
  { name: 'Sakura Pink', hex: '#ec4899', pair: '#f472b6' },
  { name: 'Ruby Velvet', hex: '#be123c', pair: '#e11d48' },
  { name: 'Crimson Flame', hex: '#dc2626', pair: '#f97316' },
  { name: 'Forest Pine', hex: '#059669', pair: '#0f766e' },
  { name: 'Deep Lagoon', hex: '#0284c7', pair: '#0f766e' },
  { name: 'Midnight Navy', hex: '#1e3a8a', pair: '#4338ca' },
  { name: 'Espresso Mocha', hex: '#78350f', pair: '#d97706' },
  { name: 'Warm Sand', hex: '#d6a271', pair: '#f5d0a9' },
  { name: 'Slate Mist', hex: '#475569', pair: '#94a3b8' },
  { name: 'Lime Spark', hex: '#84cc16', pair: '#22c55e' },
  { name: 'Teal Aurora', hex: '#0d9488', pair: '#38bdf8' },
  { name: 'Lavender Cloud', hex: '#9333ea', pair: '#f472b6' },
];

export function buildColorTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  let i = 1;

  // 150 Harmony generators (25 seeds × 6 schemes)
  const harmonies = [
    { key: 'complementary', label: 'Complementary Palette' },
    { key: 'analogous', label: 'Analogous Palette' },
    { key: 'triadic', label: 'Triadic Palette' },
    { key: 'split', label: 'Split-Complementary' },
    { key: 'tetradic', label: 'Tetradic Palette' },
    { key: 'monochrome', label: 'Monochromatic Scale' },
  ];
  for (const s of SEED_COLORS) {
    for (const h of harmonies) {
      list.push({
        id: `color-harm-${h.key}-${s.name.toLowerCase().replace(/\s+/g, '-')}`,
        index: i++,
        name: `${s.name} ${h.label}`,
        description: `Generate a ${h.label.toLowerCase()} starting from ${s.hex} with copyable CSS variables.`,
        categoryId: 'colors',
        engine: 'color_harmony',
        params: { hex: s.hex, scheme: h.key },
        keywords: `color palette harmony ${s.name} ${h.label} ${s.hex} design css`,
        accentHex: s.hex,
        secondaryHex: s.pair,
      });
    }
  }

  // 125 Gradient generators (25 seeds × 5 styles/angles)
  const gradModes = [
    { key: 'linear-135', label: '135° Linear Gradient', type: 'linear', angle: 135 },
    { key: 'linear-90', label: 'Horizontal Flow Gradient', type: 'linear', angle: 90 },
    { key: 'linear-180', label: 'Vertical Sunset Gradient', type: 'linear', angle: 180 },
    { key: 'radial', label: 'Radial Glow Gradient', type: 'radial', angle: 0 },
    { key: 'conic', label: 'Conic Prism Gradient', type: 'conic', angle: 0 },
  ];
  for (const s of SEED_COLORS) {
    for (const g of gradModes) {
      list.push({
        id: `color-grad-${g.key}-${s.name.toLowerCase().replace(/\s+/g, '-')}`,
        index: i++,
        name: `${s.name} ${g.label}`,
        description: `Live animated ${g.label.toLowerCase()} pairing ${s.hex} and ${s.pair} with ready CSS.`,
        categoryId: 'colors',
        engine: 'color_gradient',
        params: { colorA: s.hex, colorB: s.pair, gradType: g.type, angle: g.angle },
        keywords: `gradient css background ${s.name} ${g.label} ${s.hex} ${s.pair}`,
        accentHex: s.hex,
        secondaryHex: s.pair,
      });
    }
  }

  // 75 Color format converters (25 seeds × 3 target formats)
  const formats = [
    { key: 'rgb', label: 'HEX to RGB & HSL' },
    { key: 'cmyk', label: 'HEX to CMYK Print' },
    { key: 'hsv', label: 'HEX to HSV & Luminance' },
  ];
  for (const s of SEED_COLORS) {
    for (const f of formats) {
      list.push({
        id: `color-conv-${f.key}-${s.name.toLowerCase().replace(/\s+/g, '-')}`,
        index: i++,
        name: `${s.name} ${f.label}`,
        description: `Convert ${s.name} (${s.hex}) or any custom color into RGB, HSL, CMYK, and HSV values.`,
        categoryId: 'colors',
        engine: 'color_convert',
        params: { hex: s.hex, target: f.key },
        keywords: `color convert hex rgb hsl cmyk hsv ${s.name} ${s.hex}`,
        accentHex: s.hex,
        secondaryHex: s.pair,
      });
    }
  }

  // 50 WCAG Contrast checkers (25 seeds × 2 backgrounds)
  const bgs = [
    { bg: '#ffffff', label: 'on Light Canvas' },
    { bg: '#0f172a', label: 'on Dark Canvas' },
  ];
  for (const s of SEED_COLORS) {
    for (const b of bgs) {
      list.push({
        id: `color-contrast-${s.name.toLowerCase().replace(/\s+/g, '-')}-${b.bg.slice(1)}`,
        index: i++,
        name: `${s.name} Contrast ${b.label}`,
        description: `Check WCAG AA/AAA text readability ratio for ${s.hex} ${b.label.toLowerCase()}.`,
        categoryId: 'colors',
        engine: 'color_contrast',
        params: { fg: s.hex, bg: b.bg },
        keywords: `contrast wcag accessibility aa aaa readability ${s.name} ${b.label}`,
        accentHex: s.hex,
        secondaryHex: s.pair,
      });
    }
  }

  // 50 Color Mix & Blend labs (25 pairs × 2 ratios)
  for (let idx = 0; idx < 25; idx++) {
    const a = SEED_COLORS[idx];
    const b = SEED_COLORS[(idx + 5) % SEED_COLORS.length];
    for (const ratio of [50, 75]) {
      list.push({
        id: `color-mix-${idx}-${ratio}`,
        index: i++,
        name: `Mix ${a.name} & ${b.name} (${ratio}%)`,
        description: `Blend two colors smoothly and inspect intermediate ramp swatches and HEX codes.`,
        categoryId: 'colors',
        engine: 'color_mix',
        params: { colorA: a.hex, colorB: b.hex, ratio },
        keywords: `color mix blend interpolate ramp ${a.name} ${b.name}`,
        accentHex: a.hex,
        secondaryHex: b.hex,
      });
    }
  }

  // 50 Colorblindness simulators (25 seeds × 2 modes)
  const cbModes = [
    { key: 'protanopia', label: 'Protanopia Preview' },
    { key: 'deuteranopia', label: 'Deuteranopia Preview' },
  ];
  for (const s of SEED_COLORS) {
    for (const m of cbModes) {
      list.push({
        id: `color-cb-${m.key}-${s.name.toLowerCase().replace(/\s+/g, '-')}`,
        index: i++,
        name: `${s.name} ${m.label}`,
        description: `Preview how ${s.name} (${s.hex}) appears under ${m.label.toLowerCase()} color vision.`,
        categoryId: 'colors',
        engine: 'color_blind',
        params: { hex: s.hex, mode: m.key },
        keywords: `colorblind accessibility vision ${m.key} ${s.name}`,
        accentHex: s.hex,
        secondaryHex: s.pair,
      });
    }
  }

  return capExact(list, 500);
}

// ============================================================
// 3. TEXT, WRITING & BILINGUAL UTILITIES (500 EXACT TOOLS)
// ============================================================
export function buildTextTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  let i = 1;

  const transforms: { key: string; name: string; desc: string }[] = [
    { key: 'upper', name: 'UPPERCASE Converter', desc: 'Convert any text to uppercase letters instantly.' },
    { key: 'lower', name: 'lowercase Converter', desc: 'Convert text cleanly to lowercase letters.' },
    { key: 'title', name: 'Title Case Formatter', desc: 'Capitalize the first letter of every word cleanly.' },
    { key: 'sentence', name: 'Sentence Case Formatter', desc: 'Format paragraphs with proper sentence capitalization.' },
    { key: 'camel', name: 'camelCase Generator', desc: 'Turn phrases into camelCase identifiers.' },
    { key: 'pascal', name: 'PascalCase Generator', desc: 'Turn phrases into PascalCase class or title names.' },
    { key: 'snake', name: 'snake_case Converter', desc: 'Format text with underscores in lowercase.' },
    { key: 'kebab', name: 'kebab-case Converter', desc: 'Format text with hyphens for clean URLs.' },
    { key: 'constant', name: 'CONSTANT_CASE Converter', desc: 'Format text as uppercase underscore constants.' },
    { key: 'dot', name: 'dot.case Formatter', desc: 'Join words with dots in lowercase.' },
    { key: 'slug', name: 'SEO URL Slugifier', desc: 'Strip accents and punctuation to build clean URL slugs.' },
    { key: 'alternating', name: 'AlTeRnAtInG Case', desc: 'Playful alternating uppercase and lowercase letters.' },
    { key: 'inverse', name: 'Swap Letter Case', desc: 'Flip uppercase letters to lowercase and vice versa.' },
    { key: 'reverse_chars', name: 'Reverse Characters', desc: 'Mirror text character by character.' },
    { key: 'reverse_words', name: 'Reverse Word Order', desc: 'Reverse the order of words in every line.' },
    { key: 'sort_asc', name: 'Sort Lines A → Z', desc: 'Sort multiline lists alphabetically ascending.' },
    { key: 'sort_desc', name: 'Sort Lines Z → A', desc: 'Sort multiline lists alphabetically descending.' },
    { key: 'sort_len', name: 'Sort Lines by Length', desc: 'Arrange lines from shortest to longest.' },
    { key: 'dedupe', name: 'Remove Duplicate Lines', desc: 'Keep only unique lines while preserving order.' },
    { key: 'trim_lines', name: 'Clean Extra Spaces', desc: 'Collapse repeated spaces and trim empty margins.' },
    { key: 'remove_blank', name: 'Remove Blank Lines', desc: 'Strip all empty lines from text.' },
    { key: 'number_lines', name: 'Add Line Numbers', desc: 'Prefix every line with sequential numbering.' },
    { key: 'bullet_lines', name: 'Add Bullet Points', desc: 'Turn lines into clean bulleted lists.' },
    { key: 'comma_to_lines', name: 'CSV to Line List', desc: 'Split comma-separated items onto separate lines.' },
    { key: 'lines_to_comma', name: 'Lines to CSV List', desc: 'Join multiple lines into a comma-separated string.' },
    { key: 'lines_to_json', name: 'Lines to JSON Array', desc: 'Convert a list of items into a formatted JSON array.' },
    { key: 'strip_digits', name: 'Remove All Numbers', desc: 'Keep text while removing numeric digits.' },
    { key: 'extract_digits', name: 'Extract Numbers Only', desc: 'Pull out every number found in the text.' },
    { key: 'extract_emails', name: 'Extract Email Addresses', desc: 'Find and list all valid email addresses in text.' },
    { key: 'extract_urls', name: 'Extract Web Links', desc: 'Detect and list every URL inside your text.' },
    { key: 'extract_hashtags', name: 'Extract Hashtags', desc: 'List all #hashtags from social captions.' },
    { key: 'quote_lines', name: 'Quote Every Line', desc: 'Wrap every line in clean quotation marks.' },
    { key: 'wrap_parens', name: 'Wrap in Parentheses', desc: 'Enclose each line neatly inside parentheses.' },
    { key: 'double_space', name: 'Double Line Spacing', desc: 'Add breathing room between every line.' },
    { key: 'single_line', name: 'Join into Single Line', desc: 'Flatten paragraphs into one clean continuous line.' },
    { key: 'strip_html', name: 'Strip HTML Tags', desc: 'Remove HTML markup leaving readable plain text.' },
    { key: 'markdown_bold', name: 'Markdown Bold Lines', desc: 'Wrap each line in Markdown **bold** markers.' },
    { key: 'markdown_check', name: 'Markdown Checklist', desc: 'Convert lines into `- [ ]` task checkboxes.' },
    { key: 'initials', name: 'Extract Initials', desc: 'Build clean uppercase monogram initials from names.' },
    { key: 'acronym', name: 'Acronym Builder', desc: 'Generate a short acronym from phrase words.' },
    { key: 'leet', name: 'Stylized Text (1337)', desc: 'Convert letters into fun stylized characters.' },
    { key: 'shuffle_lines', name: 'Shuffle Lines Randomly', desc: 'Randomize the order of items in any list.' },
    { key: 'shuffle_words', name: 'Shuffle Words', desc: 'Mix up words for creative writing prompts.' },
    { key: 'palindrome_check', name: 'Palindrome Checker', desc: 'Test whether text reads identically forwards and backwards.' },
    { key: 'word_freq', name: 'Word Frequency Counter', desc: 'Rank the most repeated words in your text.' },
    { key: 'vowels_count', name: 'Vowel & Consonant Counter', desc: 'Count vowels, consonants, digits, and symbols.' },
    { key: 'add_emoji_hearts', name: 'Decorate with Hearts', desc: 'Frame family notes with warm heart accents.' },
    { key: 'first_word', name: 'First Word Per Line', desc: 'Extract the leading word of each line.' },
    { key: 'last_word', name: 'Last Word Per Line', desc: 'Extract the trailing word of each line.' },
    { key: 'flip_kv', name: 'Swap Key:Value Pairs', desc: 'Reverse `a: b` pairs into `b: a` lines.' },
  ];

  // 50 core transforms × 2 = wait, keep all unique names!
  for (const t of transforms) {
    list.push({
      id: `text-tx-${t.key}`,
      index: i++,
      name: t.name,
      description: t.desc,
      categoryId: 'text',
      engine: 'text_transform',
      params: { mode: t.key },
      keywords: `text transform format writing ${t.name} ${t.key}`,
      accentHex: '#8b5cf6',
      secondaryHex: '#ec4899',
    });
  }

  // 25 Caesar/ROT Ciphers (ROT-1 to ROT-25)
  for (let shift = 1; shift <= 25; shift++) {
    list.push({
      id: `text-rot-${shift}`,
      index: i++,
      name: `ROT-${shift} Caesar Cipher`,
      description: `Shift every letter forward by ${shift} positions in the alphabet for playful encoded notes.`,
      categoryId: 'text',
      engine: 'text_cipher',
      params: { mode: 'caesar', shift },
      keywords: `cipher rot${shift} caesar encode decode secret letter`,
      accentHex: '#a855f7',
      secondaryHex: '#6366f1',
    });
  }

  // 25 Khmer & bilingual utilities
  const khmerModes = [
    { key: 'arabic_to_khmer', name: 'Arabic to Khmer Numerals (០–៩)' },
    { key: 'khmer_to_arabic', name: 'Khmer to Arabic Numerals (0–9)' },
    { key: 'khmer_date_label', name: 'Khmer Friendly Date Formatter' },
    { key: 'bilingual_divider', name: 'EN / KM Side-by-Side Caption' },
    { key: 'khmer_greeting_am', name: 'Morning Greeting (EN/KM)' },
  ];
  for (let k = 0; k < 25; k++) {
    const base = khmerModes[k % khmerModes.length];
    const variant = k < 5 ? '' : ` Style ${Math.floor(k / 5)}`;
    list.push({
      id: `text-km-${k}`,
      index: i++,
      name: `${base.name}${variant}`,
      description: `Bilingual English & Khmer (ភាសាខ្មែរ) text utility for family albums and daily notes.`,
      categoryId: 'text',
      engine: 'text_khmer',
      params: { mode: base.key, variant: Math.floor(k / 5) },
      keywords: `khmer cambodia bilingual translate numerals ខ្មែរ ${base.name}`,
      accentHex: '#e11d48',
      secondaryHex: '#f59e0b',
    });
  }

  // 50 Text & Reading Stats presets (reading WPM 100..590)
  for (let idx = 0; idx < 50; idx++) {
    const wpm = 120 + idx * 10;
    list.push({
      id: `text-stat-wpm-${wpm}`,
      index: i++,
      name: `Word & Read-Time Counter (${wpm} WPM)`,
      description: `Count words, characters, sentences, and speaking/reading time at ${wpm} words per minute.`,
      categoryId: 'text',
      engine: 'text_stats',
      params: { wpm },
      keywords: `word count character reading time speaking ${wpm} wpm stats`,
      accentHex: '#06b6d4',
      secondaryHex: '#3b82f6',
    });
  }

  // 50 Text Codecs (Morse, NATO, Binary, Hex, ASCII, Atbash, Base64, URL, etc.)
  const codecDefs = [
    { key: 'morse_enc', name: 'Text to Morse Code' },
    { key: 'morse_dec', name: 'Morse Code to Text' },
    { key: 'nato', name: 'NATO Phonetic Alphabet' },
    { key: 'binary_enc', name: 'Text to Binary (0101)' },
    { key: 'binary_dec', name: 'Binary to Text' },
    { key: 'hex_enc', name: 'Text to Hex Bytes' },
    { key: 'hex_dec', name: 'Hex Bytes to Text' },
    { key: 'ascii_codes', name: 'Text to ASCII Codes' },
    { key: 'atbash', name: 'Atbash Mirror Cipher' },
    { key: 'zalgo_lite', name: 'Sparkle Framed Text' },
  ];
  for (let idx = 0; idx < 50; idx++) {
    const cd = codecDefs[idx % codecDefs.length];
    const batch = Math.floor(idx / codecDefs.length);
    const sepLabels = ['Space Separated', 'Dash Separated', 'Pipe Separated', 'Line-by-Line', 'Compact'];
    const seps = [' ', ' - ', ' | ', '\n', ''];
    list.push({
      id: `text-codec-${cd.key}-${batch}`,
      index: i++,
      name: `${cd.name} (${sepLabels[batch]})`,
      description: `Encode or decode text using ${cd.name.toLowerCase()} with ${sepLabels[batch].toLowerCase()} output.`,
      categoryId: 'text',
      engine: 'text_codec',
      params: { mode: cd.key, sep: seps[batch] },
      keywords: `encode decode ${cd.name} morse binary hex ascii nato cipher`,
      accentHex: '#6366f1',
      secondaryHex: '#a855f7',
    });
  }

  // 100 Truncate / Wrap / Repeat / Pad formatters
  const wrapWidths = [20, 28, 32, 40, 48, 56, 60, 64, 72, 80, 90, 100, 120, 140, 160, 200, 240, 280, 320, 500];
  for (let idx = 0; idx < 20; idx++) {
    const w = wrapWidths[idx];
    list.push({
      id: `text-wrap-${w}`,
      index: i++,
      name: `Line Wrapper (${w} chars)`,
      description: `Reflow long paragraphs neatly so no line exceeds ${w} characters.`,
      categoryId: 'text',
      engine: 'text_transform',
      params: { mode: 'wrap', width: w },
      keywords: `wrap line width ${w} paragraph format`,
      accentHex: '#0ea5e9',
      secondaryHex: '#6366f1',
    });
    list.push({
      id: `text-trunc-${w}`,
      index: i++,
      name: `Smart Truncate (${w} chars)`,
      description: `Trim captions cleanly to ${w} characters without cutting words in half.`,
      categoryId: 'text',
      engine: 'text_transform',
      params: { mode: 'truncate', width: w },
      keywords: `truncate trim shorten caption ${w} chars social`,
      accentHex: '#f43f5e',
      secondaryHex: '#ec4899',
    });
    list.push({
      id: `text-pad-center-${w}`,
      index: i++,
      name: `Center Title Banner (${w} cols)`,
      description: `Center headings symmetrically inside a ${w}-column text banner.`,
      categoryId: 'text',
      engine: 'text_transform',
      params: { mode: 'center_pad', width: w },
      keywords: `center banner align heading ${w}`,
      accentHex: '#10b981',
      secondaryHex: '#06b6d4',
    });
    list.push({
      id: `text-pad-right-${w}`,
      index: i++,
      name: `Fixed-Width Pad (${w} chars)`,
      description: `Pad text cleanly to an exact ${w}-character column width.`,
      categoryId: 'text',
      engine: 'text_transform',
      params: { mode: 'pad_end', width: w },
      keywords: `pad width column align ${w}`,
      accentHex: '#f59e0b',
      secondaryHex: '#f97316',
    });
    list.push({
      id: `text-repeat-${idx + 2}`,
      index: i++,
      name: `Repeat Text ${idx + 2}×`,
      description: `Repeat any phrase, divider, or checklist item ${idx + 2} times cleanly.`,
      categoryId: 'text',
      engine: 'text_transform',
      params: { mode: 'repeat', count: idx + 2 },
      keywords: `repeat duplicate multiply text ${idx + 2}`,
      accentHex: '#d946ef',
      secondaryHex: '#8b5cf6',
    });
  }

  // 200 Writing & Family Caption Templates
  const themes = [
    'Wedding Vow', 'Anniversary Note', 'Wife Appreciation', 'Son Milestone', 'Family Portrait',
    'Beach Vacation', 'Birthday Wish', 'Morning Gratitude', 'Weekend Trip', 'Holiday Greeting',
    'Baby First Step', 'New Year Blessing', 'Graduation Pride', 'Date Night Invite', 'Thank You Card',
    'Album Intro', 'Photo Back-Print', 'Social Caption', 'Love Letter', 'Home Memory',
  ];
  const tones = [
    'Warm & Heartfelt', 'Short & Poetic', 'Playful & Joyful', 'Classic & Timeless', 'Modern Minimal',
    'Bilingual EN/KM', 'Storytelling', 'Celebratory', 'Gentle & Calm', 'Proud & Inspiring',
  ];
  for (const th of themes) {
    for (const tn of tones) {
      list.push({
        id: `text-tpl-${th.toLowerCase().replace(/\s+/g, '-')}-${tn.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        index: i++,
        name: `${th} — ${tn}`,
        description: `Generate a personalized ${tn.toLowerCase()} ${th.toLowerCase()} ready to copy for your album.`,
        categoryId: 'text',
        engine: 'text_template',
        params: { theme: th, tone: tn },
        keywords: `template writing caption ${th} ${tn} wedding family love note`,
        accentHex: '#ec4899',
        secondaryHex: '#f59e0b',
      });
    }
  }

  return capExact(list, 500);
}

// ============================================================
// 4. MATH, GEOMETRY & NUMBER LAB (500 EXACT TOOLS)
// ============================================================
export function buildMathTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  let i = 1;

  // 100 Percentage presets & modes
  const pctOps = [
    { key: 'of', name: 'X% of Y Calculator' },
    { key: 'add', name: 'Increase by X%' },
    { key: 'sub', name: 'Decrease by X%' },
    { key: 'change', name: 'Percent Change (A → B)' },
    { key: 'ratio', name: 'What % is A of B?' },
  ];
  const pctPresets = [5, 7, 8, 10, 12, 15, 18, 20, 25, 30, 33.33, 35, 40, 45, 50, 60, 66.67, 75, 80, 90];
  for (const op of pctOps) {
    for (const p of pctPresets) {
      list.push({
        id: `math-pct-${op.key}-${String(p).replace('.', '_')}`,
        index: i++,
        name: `${op.name} (${p}%)`,
        description: `Instant ${op.name.toLowerCase()} pre-loaded with ${p}% and visual ratio bar.`,
        categoryId: 'math',
        engine: 'math_percent',
        params: { mode: op.key, defaultPct: p, defaultVal: 200 },
        keywords: `percent percentage math ${op.name} ${p}% ratio`,
        accentHex: '#2563eb',
        secondaryHex: '#06b6d4',
      });
    }
  }

  // 100 Geometry calculators (20 shapes × 5 views)
  const shapes = [
    'Circle', 'Square', 'Rectangle', 'Triangle', 'Right Triangle', 'Parallelogram', 'Trapezoid',
    'Rhombus', 'Ellipse', 'Hexagon', 'Pentagon', 'Octagon', 'Cube', 'Rectangular Box',
    'Sphere', 'Cylinder', 'Cone', 'Square Pyramid', 'Torus', 'Hemisphere',
  ];
  const geoViews = [
    { key: 'primary', label: 'Area / Volume' },
    { key: 'perimeter', label: 'Perimeter / Surface' },
    { key: 'scale2', label: '2× Scaled Model' },
    { key: 'half', label: 'Half-Scale Check' },
    { key: 'blueprint', label: 'Room & Print Fit' },
  ];
  for (const sh of shapes) {
    for (const gv of geoViews) {
      list.push({
        id: `math-geo-${sh.toLowerCase().replace(/\s+/g, '-')}-${gv.key}`,
        index: i++,
        name: `${sh} ${gv.label}`,
        description: `Calculate ${sh.toLowerCase()} ${gv.label.toLowerCase()} accurately with step-by-step formulas.`,
        categoryId: 'math',
        engine: 'math_geometry',
        params: { shape: sh, mode: gv.key },
        keywords: `geometry shape ${sh} ${gv.label} area volume perimeter`,
        accentHex: '#10b981',
        secondaryHex: '#0ea5e9',
      });
    }
  }

  // 100 Number Base converters (common bases 2,3,4,5,6,7,8,9,10,12,16,32,36)
  const bases = [2, 3, 4, 5, 8, 10, 12, 16, 24, 32, 36];
  for (const fromB of bases) {
    for (const toB of bases) {
      if (fromB === toB) continue;
      if (list.length >= 300) break;
      list.push({
        id: `math-base-${fromB}-to-${toB}`,
        index: i++,
        name: `Base-${fromB} to Base-${toB}`,
        description: `Convert numbers directly from radix ${fromB} to radix ${toB} with binary/decimal/hex views.`,
        categoryId: 'math',
        engine: 'math_base',
        params: { fromBase: fromB, toBase: toB },
        keywords: `base radix convert binary decimal octal hex ${fromB} ${toB}`,
        accentHex: '#6366f1',
        secondaryHex: '#8b5cf6',
      });
    }
  }

  // 100 Trigonometry & Angle Functions
  const trigFns = ['sin', 'cos', 'tan', 'csc', 'sec', 'cot', 'sinh', 'cosh', 'tanh', 'asin'];
  const degSteps = [0, 15, 30, 45, 60, 75, 90, 120, 135, 150];
  for (const fn of trigFns) {
    for (const d of degSteps) {
      list.push({
        id: `math-trig-${fn}-${d}`,
        index: i++,
        name: `${fn.toUpperCase()}(${d}°) Calculator`,
        description: `Evaluate ${fn} function in degrees & radians with exact unit-circle readout.`,
        categoryId: 'math',
        engine: 'math_trig',
        params: { fn, defaultDeg: d },
        keywords: `trigonometry ${fn} angle degree radian math ${d}`,
        accentHex: '#f59e0b',
        secondaryHex: '#ec4899',
      });
    }
  }

  // 50 Number Theory tools
  const ntModes = [
    'Prime Check & Factors', 'GCD & LCM', 'Fibonacci Sequence', 'Factorial (n!)', 'Permutations nPr',
    'Combinations nCr', 'Square & Cube Roots', 'Logarithm Explorer', 'Pythagorean Triples', 'Divisors List',
  ];
  for (let idx = 0; idx < 50; idx++) {
    const mode = ntModes[idx % ntModes.length];
    const presetN = [12, 24, 36, 48, 60][Math.floor(idx / ntModes.length)];
    list.push({
      id: `math-nt-${idx}`,
      index: i++,
      name: `${mode} (Preset ${presetN})`,
      description: `Compute ${mode.toLowerCase()} cleanly with visual factor breakdown and copyable list.`,
      categoryId: 'math',
      engine: 'math_number',
      params: { mode, defaultN: presetN },
      keywords: `number theory math ${mode} prime factorial fibonacci gcd lcm`,
      accentHex: '#14b8a6',
      secondaryHex: '#2563eb',
    });
  }

  // 50 Statistics analyzers
  const statModes = [
    'Mean & Median', 'Standard Deviation', 'Variance & Range', 'Quartiles (Q1–Q3)', 'Sum & Product',
    'Geometric Mean', 'Harmonic Mean', 'Min/Max Spread', 'Frequency Table', 'Z-Score Summary',
  ];
  for (let idx = 0; idx < 50; idx++) {
    const mode = statModes[idx % statModes.length];
    const groupIdx = Math.floor(idx / statModes.length);
    const sampleLabels = ['Sample A', 'Quiz Scores', 'Monthly Spend', 'Heights (cm)', 'Ratings 1–10'];
    const samples = ['10, 14, 18, 22, 26', '78, 84, 92, 88, 95', '120, 150, 90, 200, 140', '160, 165, 170, 172, 180', '8, 9, 10, 7, 9, 10'];
    list.push({
      id: `math-stat-${idx}`,
      index: i++,
      name: `${mode} — ${sampleLabels[groupIdx]}`,
      description: `Analyze datasets instantly for ${mode.toLowerCase()} with distribution bars.`,
      categoryId: 'math',
      engine: 'math_stats',
      params: { mode, sample: samples[groupIdx] },
      keywords: `statistics data mean median std variance ${mode}`,
      accentHex: '#8b5cf6',
      secondaryHex: '#f43f5e',
    });
  }

  return capExact(list, 500);
}

// ============================================================
// 5. FINANCE, BUDGET & FAMILY SAVINGS (500 EXACT TOOLS)
// ============================================================
export const CURRENCY_RATES_USD: Record<string, { name: string; rate: number; symbol: string }> = {
  USD: { name: 'US Dollar', rate: 1, symbol: '$' },
  KHR: { name: 'Cambodian Riel', rate: 4050, symbol: '៛' },
  EUR: { name: 'Euro', rate: 0.92, symbol: '€' },
  GBP: { name: 'British Pound', rate: 0.79, symbol: '£' },
  JPY: { name: 'Japanese Yen', rate: 152, symbol: '¥' },
  THB: { name: 'Thai Baht', rate: 34.5, symbol: '฿' },
  VND: { name: 'Vietnamese Dong', rate: 25100, symbol: '₫' },
  SGD: { name: 'Singapore Dollar', rate: 1.34, symbol: 'S$' },
  AUD: { name: 'Australian Dollar', rate: 1.53, symbol: 'A$' },
  CAD: { name: 'Canadian Dollar', rate: 1.39, symbol: 'C$' },
  CNY: { name: 'Chinese Yuan', rate: 7.22, symbol: '¥' },
  KRW: { name: 'South Korean Won', rate: 1380, symbol: '₩' },
  MYR: { name: 'Malaysian Ringgit', rate: 4.42, symbol: 'RM' },
  PHP: { name: 'Philippine Peso', rate: 57.5, symbol: '₱' },
  INR: { name: 'Indian Rupee', rate: 84.3, symbol: '₹' },
  CHF: { name: 'Swiss Franc', rate: 0.88, symbol: 'Fr' },
};

export function buildFinanceTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  let i = 1;

  // 240 Currency conversion ordered pairs (16 × 15)
  const codes = Object.keys(CURRENCY_RATES_USD);
  for (const from of codes) {
    for (const to of codes) {
      if (from === to) continue;
      list.push({
        id: `fin-fx-${from}-${to}`,
        index: i++,
        name: `${from} to ${to} Converter`,
        description: `Convert ${CURRENCY_RATES_USD[from].name} to ${CURRENCY_RATES_USD[to].name} with reference amounts (reference rate).`,
        categoryId: 'finance',
        engine: 'finance_currency',
        params: { from, to, defaultAmount: from === 'KHR' ? 40500 : from === 'VND' ? 250000 : 100 },
        keywords: `currency money exchange ${from} ${to} ${CURRENCY_RATES_USD[from].name} ${CURRENCY_RATES_USD[to].name}`,
        accentHex: '#10b981',
        secondaryHex: '#059669',
      });
    }
  }

  // 60 Compound Interest & Savings planners
  const rates = [3, 4, 5, 6, 7, 8, 9, 10, 12, 15];
  const years = [1, 3, 5, 10, 15, 20];
  for (const r of rates) {
    for (const y of years) {
      list.push({
        id: `fin-comp-${r}p-${y}y`,
        index: i++,
        name: `Savings Growth (${r}% · ${y}y)`,
        description: `Project compound growth at ${r}% APY over ${y} years with monthly deposits.`,
        categoryId: 'finance',
        engine: 'finance_compound',
        params: { rate: r, years: y, principal: 1000, monthly: 150 },
        keywords: `savings compound interest growth ${r}% ${y} years invest family`,
        accentHex: '#0ea5e9',
        secondaryHex: '#10b981',
      });
    }
  }

  // 60 Loan & Mortgage calculators
  const loanTerms = [1, 2, 3, 5, 7, 10, 15, 20, 25, 30];
  const loanRates = [4, 5.5, 6.5, 7.5, 9, 12];
  for (const y of loanTerms) {
    for (const r of loanRates) {
      list.push({
        id: `fin-loan-${y}y-${String(r).replace('.', '_')}`,
        index: i++,
        name: `Loan Payment (${y}y @ ${r}%)`,
        description: `Calculate monthly payment, total interest, and principal split for a ${y}-year loan.`,
        categoryId: 'finance',
        engine: 'finance_loan',
        params: { years: y, rate: r, amount: y >= 15 ? 120000 : 15000 },
        keywords: `loan mortgage payment monthly interest ${y} year ${r}%`,
        accentHex: '#6366f1',
        secondaryHex: '#8b5cf6',
      });
    }
  }

  // 50 Retail Discount, Tax, Tip & Margin presets
  const retModes = [
    { key: 'discount', name: 'Sale Discount Calculator' },
    { key: 'tax', name: 'VAT / Sales Tax Adder' },
    { key: 'tip', name: 'Restaurant Tip Splitter' },
    { key: 'margin', name: 'Profit Margin Calculator' },
    { key: 'markup', name: 'Markup Price Calculator' },
  ];
  const retRates = [5, 8, 10, 12, 15, 18, 20, 25, 30, 50];
  for (const rm of retModes) {
    for (const rt of retRates) {
      list.push({
        id: `fin-ret-${rm.key}-${rt}`,
        index: i++,
        name: `${rm.name} (${rt}%)`,
        description: `Quick ${rm.name.toLowerCase()} preset at ${rt}% with instant savings breakdown.`,
        categoryId: 'finance',
        engine: 'finance_retail',
        params: { mode: rm.key, rate: rt, price: 120 },
        keywords: `discount tax vat tip margin markup shopping ${rm.name} ${rt}%`,
        accentHex: '#f59e0b',
        secondaryHex: '#f97316',
      });
    }
  }

  // 40 Salary & Hourly converters
  const hrsList = [20, 30, 35, 37.5, 40, 44, 45, 48];
  const weeksList = [48, 50, 52, 46, 44];
  for (const h of hrsList) {
    for (const w of weeksList) {
      list.push({
        id: `fin-sal-${h}h-${w}w`,
        index: i++,
        name: `Wage Converter (${h}h/wk · ${w}wk/yr)`,
        description: `Convert hourly pay to daily, weekly, monthly, and annual income accurately.`,
        categoryId: 'finance',
        engine: 'finance_salary',
        params: { hoursPerWeek: h, weeksPerYear: w, hourly: 25 },
        keywords: `salary wage hourly monthly annual income paycheck ${h}h`,
        accentHex: '#14b8a6',
        secondaryHex: '#06b6d4',
      });
    }
  }

  // 50 Family & Event Budget splitters
  const budgetGoals = [
    '50/30/20 Monthly Budget', 'Wedding Budget Plan', 'Family Vacation Fund', 'Son Education Fund',
    'Home Down Payment', 'Emergency Reserve', 'Baby Nursery Budget', 'Anniversary Dinner Fund',
    'Car Ownership Budget', 'Monthly Groceries Split',
  ];
  const tiers = [1000, 2500, 5000, 10000, 25000];
  for (const bg of budgetGoals) {
    for (const amt of tiers) {
      list.push({
        id: `fin-bgt-${bg.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${amt}`,
        index: i++,
        name: `${bg} ($${amt.toLocaleString()})`,
        description: `Visual allocation chart breaking $${amt.toLocaleString()} into clear practical buckets.`,
        categoryId: 'finance',
        engine: 'finance_budget',
        params: { plan: bg, total: amt },
        keywords: `budget family wedding savings plan split ${bg} ${amt}`,
        accentHex: '#ec4899',
        secondaryHex: '#f59e0b',
      });
    }
  }

  return capExact(list, 500);
}
