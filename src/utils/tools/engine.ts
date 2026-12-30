import { Photo } from '../../types';
import { CURRENCY_RATES_USD, UNIT_FACTORS } from './catalogA';
import { ToolDefinition, ToolInputField, ToolRunResult } from './types';

// ---------- Number & Format Helpers ----------
function fmtNum(n: number, decimals = 4): string {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) >= 1e9 || (Math.abs(n) > 0 && Math.abs(n) < 1e-5)) {
    return n.toExponential(4);
  }
  return n.toLocaleString(undefined, { maximumFractionDigits: decimals });
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

// ---------- Color Helpers ----------
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [244, 63, 94];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (x: number) => clamp(Math.round(x), 0, 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6; break;
      case gn: h = ((bn - rn) / d + 2) / 6; break;
      default: h = ((rn - gn) / d + 4) / 6;
    }
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = clamp(s, 0, 100) / 100;
  const ll = clamp(l, 0, 100) / 100;
  const k = (n: number) => (n + hh / 30) % 12;
  const a = ss * Math.min(ll, 1 - ll);
  const f = (n: number) => ll - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(255 * f(0), 255 * f(8), 255 * f(4));
}

function relLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relLuminance(fg);
  const l2 = relLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

// ---------- Code 39 Real SVG Barcode ----------
const CODE39: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn',
  F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn',
  K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn',
  P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn',
  U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '*': 'nwnnwnwnn',
};

function buildCode39Svg(raw: string): string {
  const safe = raw.toUpperCase().replace(/[^A-Z0-9\-. ]/g, '').slice(0, 18) || 'VAULT';
  const full = `*${safe}*`;
  let x = 10;
  const rects: string[] = [];
  for (const ch of full) {
    const pat = CODE39[ch] || CODE39[' '];
    for (let j = 0; j < 9; j++) {
      const w = pat[j] === 'w' ? 4 : 1.8;
      if (j % 2 === 0) {
        rects.push(`<rect x="${x.toFixed(1)}" y="8" width="${w}" height="52" fill="#0f172a"/>`);
      }
      x += w;
    }
    x += 2;
  }
  const width = Math.ceil(x + 10);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 78" class="w-full max-w-md h-auto bg-white rounded-xl p-2"><rect width="${width}" height="78" fill="#ffffff"/>${rects.join('')}<text x="${width / 2}" y="73" text-anchor="middle" font-family="monospace" font-size="10" fill="#334155">${safe}</text></svg>`;
}

// ---------- Text Dictionaries ----------
const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
  '6': '-....', '7': '--...', '8': '---..', '9': '----.', ' ': '/',
};
const MORSE_REV: Record<string, string> = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
const NATO: Record<string, string> = {
  A: 'Alpha', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel',
  I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa',
  Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray',
  Y: 'Yankee', Z: 'Zulu',
};
const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

function convertTemp(value: number, from: string, to: string): number {
  let c = value;
  if (from === 'F') c = (value - 32) * (5 / 9);
  else if (from === 'K') c = value - 273.15;
  else if (from === 'R') c = (value - 491.67) * (5 / 9);
  if (to === 'C') return c;
  if (to === 'F') return c * (9 / 5) + 32;
  if (to === 'K') return c + 273.15;
  return (c + 273.15) * (9 / 5);
}

// ---------- Input Schema Builder ----------
export function getToolInputFields(tool: ToolDefinition): ToolInputField[] {
  const p = tool.params;
  switch (tool.engine) {
    case 'unit_convert':
      return [
        { key: 'value', label: `Input value (${p.from})`, type: 'number', defaultValue: Number(p.defaultValue ?? 10), step: 0.1 },
      ];
    case 'color_convert':
    case 'color_harmony':
    case 'color_blind':
      return [{ key: 'hex', label: 'Base color', type: 'color', defaultValue: String(p.hex || '#f43f5e') }];
    case 'color_gradient':
      return [
        { key: 'colorA', label: 'Start color', type: 'color', defaultValue: String(p.colorA || '#f43f5e') },
        { key: 'colorB', label: 'End color', type: 'color', defaultValue: String(p.colorB || '#f59e0b') },
        { key: 'angle', label: 'Angle (degrees)', type: 'range', defaultValue: Number(p.angle ?? 135), min: 0, max: 360, step: 5 },
      ];
    case 'color_contrast':
      return [
        { key: 'fg', label: 'Text color', type: 'color', defaultValue: String(p.fg || '#f43f5e') },
        { key: 'bg', label: 'Background color', type: 'color', defaultValue: String(p.bg || '#ffffff') },
      ];
    case 'color_mix':
      return [
        { key: 'colorA', label: 'Color A', type: 'color', defaultValue: String(p.colorA || '#f43f5e') },
        { key: 'colorB', label: 'Color B', type: 'color', defaultValue: String(p.colorB || '#6366f1') },
        { key: 'ratio', label: 'Mix ratio (%)', type: 'range', defaultValue: Number(p.ratio ?? 50), min: 0, max: 100, step: 1 },
      ];
    case 'text_transform':
    case 'text_stats':
    case 'text_cipher':
    case 'text_codec':
      return [
        {
          key: 'text',
          label: 'Your text',
          type: 'textarea',
          defaultValue: p.mode === 'morse_dec'
            ? '... --- ... / .-.. --- ...- .'
            : p.mode === 'binary_dec'
            ? '01001100 01101111 01110110 01100101'
            : p.mode === 'hex_dec'
            ? '4C 6F 76 65'
            : 'CHOMRAEUN-CHIN Memory Vault\nCherishing every wedding, family, and milestone moment.',
        },
      ];
    case 'text_khmer':
      return [
        {
          key: 'text',
          label: 'Text / Numbers (EN or KM)',
          type: 'textarea',
          defaultValue: p.mode === 'khmer_to_arabic' ? '២០២៦-១២-២៧ មានរូបថត ៥០០០' : '2026-12-27 Memory Vault 5000 Tools',
        },
      ];
    case 'text_template':
      return [
        { key: 'who', label: 'Who is this for?', type: 'text', defaultValue: 'My dear family' },
        { key: 'highlight', label: 'Special detail', type: 'text', defaultValue: 'golden sunset laughter' },
      ];
    case 'math_percent':
      return [
        { key: 'a', label: p.mode === 'change' || p.mode === 'ratio' ? 'First value (A)' : 'Percentage (%)', type: 'number', defaultValue: Number(p.defaultPct ?? 20) },
        { key: 'b', label: p.mode === 'change' || p.mode === 'ratio' ? 'Second value (B)' : 'Base value (Y)', type: 'number', defaultValue: Number(p.defaultVal ?? 200) },
      ];
    case 'math_geometry':
      return [
        { key: 'a', label: 'Dimension A (radius / side / length)', type: 'number', defaultValue: 10, min: 0.01 },
        { key: 'b', label: 'Dimension B (height / width)', type: 'number', defaultValue: 6, min: 0.01 },
      ];
    case 'math_base':
      return [
        {
          key: 'value',
          label: `Value in Base-${p.fromBase}`,
          type: 'text',
          defaultValue: Number(p.fromBase) === 2 ? '101101' : Number(p.fromBase) === 16 ? 'FF' : '42',
        },
      ];
    case 'math_trig':
      return [
        { key: 'deg', label: 'Angle (degrees)', type: 'number', defaultValue: Number(p.defaultDeg ?? 45) },
      ];
    case 'math_number':
      return [
        { key: 'n', label: 'Primary number (n)', type: 'number', defaultValue: Number(p.defaultN ?? 24), min: 0, max: 170 },
        { key: 'r', label: 'Secondary number (r / b)', type: 'number', defaultValue: 6, min: 0, max: 170 },
      ];
    case 'math_stats':
      return [
        { key: 'data', label: 'Numbers (comma-separated)', type: 'textarea', defaultValue: String(p.sample || '10, 14, 18, 22, 26') },
      ];
    case 'finance_currency':
      return [{ key: 'amount', label: `Amount (${p.from})`, type: 'number', defaultValue: Number(p.defaultAmount ?? 100), min: 0 }];
    case 'finance_compound':
      return [
        { key: 'principal', label: 'Starting amount ($)', type: 'number', defaultValue: Number(p.principal ?? 1000), min: 0 },
        { key: 'monthly', label: 'Monthly contribution ($)', type: 'number', defaultValue: Number(p.monthly ?? 150), min: 0 },
        { key: 'rate', label: 'Annual rate (%)', type: 'number', defaultValue: Number(p.rate ?? 7), min: 0, step: 0.25 },
        { key: 'years', label: 'Years', type: 'number', defaultValue: Number(p.years ?? 10), min: 1, max: 60 },
      ];
    case 'finance_loan':
      return [
        { key: 'amount', label: 'Loan principal ($)', type: 'number', defaultValue: Number(p.amount ?? 15000), min: 100 },
        { key: 'rate', label: 'Annual interest (%)', type: 'number', defaultValue: Number(p.rate ?? 6.5), min: 0, step: 0.1 },
        { key: 'years', label: 'Term (years)', type: 'number', defaultValue: Number(p.years ?? 5), min: 1, max: 40 },
      ];
    case 'finance_retail':
      return [
        { key: 'price', label: 'Base price / bill ($)', type: 'number', defaultValue: Number(p.price ?? 120), min: 0 },
        { key: 'rate', label: 'Rate (%)', type: 'number', defaultValue: Number(p.rate ?? 15), min: 0, max: 99 },
        { key: 'people', label: 'Split between (people)', type: 'number', defaultValue: 2, min: 1, max: 50 },
      ];
    case 'finance_salary':
      return [
        { key: 'hourly', label: 'Hourly rate ($)', type: 'number', defaultValue: Number(p.hourly ?? 25), min: 0, step: 0.5 },
        { key: 'hoursPerWeek', label: 'Hours / week', type: 'number', defaultValue: Number(p.hoursPerWeek ?? 40), min: 1, max: 120 },
      ];
    case 'finance_budget':
      return [{ key: 'total', label: 'Total budget ($)', type: 'number', defaultValue: Number(p.total ?? 5000), min: 0 }];
    case 'datetime_timezone':
      return [
        { key: 'hour', label: `Hour in ${p.fromCity} (0–23)`, type: 'range', defaultValue: 19, min: 0, max: 23, step: 1 },
        { key: 'minute', label: 'Minute', type: 'range', defaultValue: 0, min: 0, max: 55, step: 5 },
      ];
    case 'datetime_anniversary':
      return [{ key: 'date', label: 'Wedding date', type: 'date', defaultValue: '2020-02-14' }];
    case 'datetime_add':
      return [
        { key: 'date', label: 'Start date', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
        { key: 'days', label: 'Days offset', type: 'number', defaultValue: Number(p.days ?? 30), min: 0 },
      ];
    case 'datetime_diff':
      return [
        { key: 'start', label: 'Start date', type: 'date', defaultValue: '2024-01-01' },
        { key: 'end', label: 'End date', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
      ];
    case 'datetime_age':
      return [{ key: 'dob', label: 'Birth date', type: 'date', defaultValue: '1991-06-15' }];
    case 'datetime_unix':
      return [
        p.mode === 'to_iso'
          ? { key: 'ts', label: 'Unix timestamp (seconds)', type: 'number', defaultValue: Math.floor(Date.now() / 1000) }
          : { key: 'date', label: 'Pick a date', type: 'date', defaultValue: `${p.defaultYear || 2026}-06-15` },
      ];
    case 'dev_json':
      return [{ key: 'json', label: 'JSON Input', type: 'textarea', defaultValue: '{\n  "vault": "CHOMRAEUN-CHIN",\n  "theme": "rose",\n  "tools": 5000,\n  "bilingual": true\n}' }];
    case 'dev_codec':
      return [
        {
          key: 'text',
          label: 'Input',
          type: 'textarea',
          defaultValue: p.mode === 'Base64 Decode'
            ? 'TWVtb3J5IFZhdWx0'
            : p.mode === 'JWT Payload Decode'
            ? 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjoiQ0hPTVJBRVVOLUNISU4iLCJ0b29scyI6NTAwMH0.sig'
            : p.mode === 'CSS px → rem'
            ? '24'
            : 'https://example.com/memory vault?lang=km&view=tools',
        },
      ];
    case 'dev_hash':
      return [{ key: 'text', label: 'Text to hash', type: 'textarea', defaultValue: 'CHOMRAEUN-CHIN Memory Vault' }];
    case 'dev_uuid':
      return [{ key: 'count', label: 'How many IDs?', type: 'range', defaultValue: clamp(Number(p.count ?? 5), 1, 50), min: 1, max: 50, step: 1 }];
    case 'dev_css':
      return [
        { key: 'color', label: 'Accent color', type: 'color', defaultValue: String(p.color || '#f43f5e') },
        { key: 'strength', label: 'Intensity (1–10)', type: 'range', defaultValue: Number(p.strength ?? 4), min: 1, max: 10, step: 1 },
      ];
    case 'dev_regex':
      return [
        { key: 'text', label: 'Sample text to test', type: 'textarea', defaultValue: 'Reach us at hello@family.org or visit https://vault.example.com on 2026-12-27 #wedding #family #FF4D6D 192.168.1.10' },
      ];
    case 'dev_svg':
      return [
        { key: 'color', label: 'Shape color', type: 'color', defaultValue: String(p.color || '#6366f1') },
        { key: 'seed', label: 'Wave / curve height', type: 'range', defaultValue: clamp(Number(p.seed ?? 6) * 2, 10, 60), min: 10, max: 60, step: 2 },
      ];
    case 'dev_lookup':
      return [{ key: 'query', label: 'Optional note / context', type: 'text', defaultValue: String(p.code || '') }];
    case 'photo_filter':
      return [
        { key: 'brightness', label: 'Brightness (%)', type: 'range', defaultValue: Number(p.brightness ?? 105), min: 50, max: 160, step: 1 },
        { key: 'contrast', label: 'Contrast (%)', type: 'range', defaultValue: Number(p.contrast ?? 105), min: 50, max: 170, step: 1 },
        { key: 'saturate', label: 'Saturation (%)', type: 'range', defaultValue: Number(p.saturate ?? 115), min: 0, max: 200, step: 1 },
      ];
    case 'photo_aspect':
      return [{ key: 'width', label: 'Target width (px)', type: 'number', defaultValue: Number(p.width ?? 1080), min: 100, max: 8000 }];
    case 'photo_print':
      return [{ key: 'dpi', label: 'Print DPI', type: 'number', defaultValue: Number(p.dpi ?? 300), min: 72, max: 1200 }];
    case 'photo_exposure':
      return [{ key: 'iso', label: 'ISO sensitivity', type: 'number', defaultValue: Number(p.iso ?? 400), min: 50, max: 25600 }];
    case 'photo_vault_stats':
      return [];
    case 'photo_caption':
      return [{ key: 'detail', label: 'Moment detail', type: 'text', defaultValue: 'sunlit laughter together' }];
    case 'health_bmi':
      return [
        { key: 'heightCm', label: 'Height (cm)', type: 'number', defaultValue: Number(p.heightCm ?? 170), min: 50, max: 240 },
        { key: 'weightKg', label: 'Weight (kg)', type: 'number', defaultValue: Number(p.weightKg ?? 65), min: 10, max: 250 },
      ];
    case 'health_bmr':
      return [
        { key: 'weightKg', label: 'Weight (kg)', type: 'number', defaultValue: 65, min: 20, max: 250 },
        { key: 'heightCm', label: 'Height (cm)', type: 'number', defaultValue: 170, min: 100, max: 230 },
        { key: 'age', label: 'Age (years)', type: 'number', defaultValue: Number(p.age ?? 30), min: 10, max: 100 },
        { key: 'sex', label: 'Sex', type: 'select', defaultValue: 'male', options: [{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }] },
      ];
    case 'health_macro':
      return [{ key: 'calories', label: 'Daily calories (kcal)', type: 'number', defaultValue: Number(p.calories ?? 2000), min: 800, max: 6000 }];
    case 'health_pace':
      return [
        { key: 'km', label: 'Distance (km)', type: 'number', defaultValue: Number(p.km ?? 5), min: 0.5, step: 0.5 },
        { key: 'pace', label: 'Pace (min/km)', type: 'number', defaultValue: Number(p.pace ?? 6), min: 2, max: 20, step: 0.25 },
      ];
    case 'health_hr':
      return [{ key: 'age', label: 'Age (years)', type: 'number', defaultValue: Number(p.age ?? 32), min: 10, max: 95 }];
    case 'health_sleep':
      return [{ key: 'hour', label: 'Reference hour (0–23)', type: 'range', defaultValue: Number(p.hour ?? 7), min: 0, max: 23, step: 1 }];
    case 'health_breath':
      return [];
    case 'health_water':
      return [{ key: 'weightKg', label: 'Body weight (kg)', type: 'number', defaultValue: Number(p.weightKg ?? 65), min: 15, max: 200 }];
    case 'gen_dice':
      return [
        { key: 'count', label: 'Dice count', type: 'range', defaultValue: Number(p.count ?? 2), min: 1, max: 20, step: 1 },
        { key: 'sides', label: 'Sides per die', type: 'number', defaultValue: Number(p.sides ?? 6), min: 2, max: 1000 },
      ];
    case 'gen_random_num':
      return [
        { key: 'min', label: 'Minimum', type: 'number', defaultValue: Number(p.min ?? 1) },
        { key: 'max', label: 'Maximum', type: 'number', defaultValue: Number(p.max ?? 100) },
        { key: 'count', label: 'Count', type: 'range', defaultValue: Number(p.count ?? 3), min: 1, max: 20, step: 1 },
      ];
    case 'gen_password':
      return [{ key: 'length', label: 'Length', type: 'range', defaultValue: clamp(Number(p.length ?? 16), 4, 64), min: 4, max: 64, step: 1 }];
    case 'gen_picker':
      return [{ key: 'items', label: 'Options (comma or newline separated)', type: 'textarea', defaultValue: 'Beach Sunset, Family Dinner, Movie Night, Park Picnic, Coffee Walk, Game Night' }];
    case 'gen_prompt':
      return [];
    case 'gen_barcode':
      return [{ key: 'code', label: 'Label code (A–Z, 0–9, -)', type: 'text', defaultValue: String(p.defaultText || 'MV-2026') }];
    case 'gen_palette':
      return [{ key: 'count', label: 'Number of colors', type: 'range', defaultValue: Number(p.count ?? 5), min: 3, max: 8, step: 1 }];
    case 'gen_border':
      return [{ key: 'text', label: 'Heading / message', type: 'text', defaultValue: 'Forever Cherished Memories' }];
    default:
      return [];
  }
}

// ---------- Main Execution Engine ----------
export function executeTool(
  tool: ToolDefinition,
  inputs: Record<string, string | number>,
  photos: Photo[] = [],
  runSeed = 1
): ToolRunResult {
  const p = tool.params;
  const num = (k: string, fb = 0) => {
    const v = Number(inputs[k]);
    return Number.isFinite(v) ? v : fb;
  };
  const str = (k: string, fb = '') => (inputs[k] !== undefined ? String(inputs[k]) : fb);

  // Seeded pseudo-random helper that refreshes whenever runSeed bumps
  let s = (runSeed * 2654435761 + tool.index * 97 + Date.now() % 1000) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  switch (tool.engine) {
    case 'unit_convert': {
      const from = String(p.from);
      const to = String(p.to);
      const val = num('value', Number(p.defaultValue ?? 10));
      const mult = Number(p.multiplier ?? 1);
      const prec = Number(p.precision ?? 4);
      const effectiveVal = val * mult;
      const result = p.kind === 'temp'
        ? convertTemp(effectiveVal, from, to)
        : (effectiveVal * (UNIT_FACTORS[from]?.factor || 1)) / (UNIT_FACTORS[to]?.factor || 1);
      const steps = [1, 5, 10, 25, 50, 100].map((m) => {
        const res = p.kind === 'temp'
          ? convertTemp(m, from, to)
          : (m * (UNIT_FACTORS[from]?.factor || 1)) / (UNIT_FACTORS[to]?.factor || 1);
        return `${m} ${from} = ${fmtNum(res, prec)} ${to}`;
      });
      return {
        primaryValue: `${fmtNum(result, prec)} ${to}`,
        primaryLabel: `${fmtNum(effectiveVal, 4)} ${from} equals`,
        copyText: `${fmtNum(effectiveVal, 4)} ${from} = ${fmtNum(result, prec)} ${to}`,
        summary: `Instant conversion from ${from} to ${to}${mult !== 1 ? ` (×${mult} preset)` : ''}.`,
        metrics: [
          { label: 'Input', value: `${fmtNum(effectiveVal, 4)} ${from}` },
          { label: 'Converted', value: `${fmtNum(result, prec)} ${to}` },
          { label: 'Inverse (1)', value: p.kind === 'temp' ? `${fmtNum(convertTemp(1, to, from), 2)} ${from}` : `${fmtNum((UNIT_FACTORS[to]?.factor || 1) / (UNIT_FACTORS[from]?.factor || 1), 4)} ${from}` },
        ],
        details: steps,
        visual: {
          type: 'bars',
          items: [
            { label: from, value: Math.min(100, Math.abs(effectiveVal) || 10), color: tool.accentHex, display: `${fmtNum(effectiveVal, 2)} ${from}` },
            { label: to, value: Math.min(100, Math.max(8, Math.abs(result) % 100 || 50)), color: tool.secondaryHex, display: `${fmtNum(result, 2)} ${to}` },
          ],
        },
      };
    }

    case 'color_convert': {
      const hex = str('hex', String(p.hex || '#f43f5e'));
      const [r, g, b] = hexToRgb(hex);
      const [h, sPct, lPct] = rgbToHsl(r, g, b);
      const k = 1 - Math.max(r, g, b) / 255;
      const c = k === 1 ? 0 : (1 - r / 255 - k) / (1 - k);
      const m = k === 1 ? 0 : (1 - g / 255 - k) / (1 - k);
      const y = k === 1 ? 0 : (1 - b / 255 - k) / (1 - k);
      const lum = relLuminance(hex);
      const primary = p.target === 'cmyk'
        ? `cmyk(${Math.round(c * 100)}%, ${Math.round(m * 100)}%, ${Math.round(y * 100)}%, ${Math.round(k * 100)}%)`
        : p.target === 'hsv'
        ? `hsl(${h}, ${sPct}%, ${lPct}%) · L ${Math.round(lum * 100)}%`
        : `rgb(${r}, ${g}, ${b})`;
      return {
        primaryValue: primary,
        primaryLabel: `Color ${hex.toUpperCase()}`,
        copyText: `${hex.toUpperCase()} | rgb(${r}, ${g}, ${b}) | hsl(${h}, ${sPct}%, ${lPct}%)`,
        summary: 'Converted across web and print color models with luminance check.',
        metrics: [
          { label: 'HEX', value: hex.toUpperCase() },
          { label: 'RGB', value: `${r}, ${g}, ${b}` },
          { label: 'HSL', value: `${h}°, ${sPct}%, ${lPct}%` },
          { label: 'Luminance', value: `${Math.round(lum * 100)}%` },
        ],
        visual: { type: 'swatches', colors: [{ hex, label: 'Selected' }, { hex: hslToHex(h, sPct, Math.min(92, lPct + 20)), label: 'Light' }, { hex: hslToHex(h, sPct, Math.max(12, lPct - 20)), label: 'Dark' }] },
      };
    }

    case 'color_harmony': {
      const hex = str('hex', String(p.hex || '#f43f5e'));
      const [h, sPct, lPct] = rgbToHsl(...hexToRgb(hex));
      const scheme = String(p.scheme || 'complementary');
      let swatches: { hex: string; label: string }[] = [];
      if (scheme === 'complementary') {
        swatches = [
          { hex: hslToHex(h, sPct, Math.max(18, lPct - 14)), label: 'Deep' },
          { hex, label: 'Base' },
          { hex: hslToHex(h, sPct, Math.min(88, lPct + 18)), label: 'Soft' },
          { hex: hslToHex(h + 180, sPct, lPct), label: 'Complement' },
          { hex: hslToHex(h + 180, Math.max(20, sPct - 20), Math.min(90, lPct + 20)), label: 'Tint' },
        ];
      } else if (scheme === 'analogous') {
        swatches = [-40, -20, 0, 20, 40].map((d) => ({ hex: hslToHex(h + d, sPct, lPct), label: `${d >= 0 ? '+' : ''}${d}°` }));
      } else if (scheme === 'triadic') {
        swatches = [0, 120, 240].map((d, idx) => ({ hex: hslToHex(h + d, sPct, lPct), label: `Triad ${idx + 1}` }));
        swatches.push({ hex: hslToHex(h, sPct, Math.min(90, lPct + 22)), label: 'Tint' });
        swatches.push({ hex: hslToHex(h + 120, sPct, Math.max(15, lPct - 18)), label: 'Shade' });
      } else if (scheme === 'split') {
        swatches = [0, 150, 210, 180].map((d, idx) => ({ hex: hslToHex(h + d, sPct, lPct), label: idx === 0 ? 'Base' : `+${d}°` }));
      } else if (scheme === 'tetradic') {
        swatches = [0, 90, 180, 270].map((d, idx) => ({ hex: hslToHex(h + d, sPct, lPct), label: idx === 0 ? 'Base' : `+${d}°` }));
      } else {
        swatches = [20, 35, 50, 68, 84].map((lv) => ({ hex: hslToHex(h, sPct, lv), label: `L ${lv}%` }));
      }
      const hexList = swatches.map((sw) => sw.hex).join(', ');
      return {
        primaryValue: `${swatches.length} Harmonized Colors`,
        primaryLabel: `${scheme} harmony`,
        copyText: hexList,
        summary: `CSS-ready ${scheme} palette built around ${hex.toUpperCase()}.`,
        metrics: swatches.map((sw) => ({ label: sw.label, value: sw.hex.toUpperCase() })),
        visual: { type: 'swatches', colors: swatches },
        celebrate: true,
      };
    }

    case 'color_gradient': {
      const a = str('colorA', String(p.colorA || '#f43f5e'));
      const b = str('colorB', String(p.colorB || '#f59e0b'));
      const angle = num('angle', Number(p.angle ?? 135));
      const gType = String(p.gradType || 'linear');
      const css = gType === 'radial'
        ? `radial-gradient(circle at center, ${a}, ${b})`
        : gType === 'conic'
        ? `conic-gradient(from ${angle}deg, ${a}, ${b}, ${a})`
        : `linear-gradient(${angle}deg, ${a}, ${b})`;
      return {
        primaryValue: `background: ${css};`,
        primaryLabel: 'Copyable CSS Gradient',
        copyText: `background: ${css};`,
        summary: `Smooth ${gType} gradient ready for cards, banners, and hero backdrops.`,
        metrics: [
          { label: 'Start', value: a.toUpperCase() },
          { label: 'End', value: b.toUpperCase() },
          { label: 'Angle', value: `${angle}°` },
        ],
        visual: { type: 'gradient', css, label: `${gType.toUpperCase()} preview` },
      };
    }

    case 'color_contrast': {
      const fg = str('fg', String(p.fg || '#f43f5e'));
      const bg = str('bg', String(p.bg || '#ffffff'));
      const ratio = contrastRatio(fg, bg);
      const passAA = ratio >= 4.5;
      const passAAA = ratio >= 7;
      return {
        primaryValue: `${ratio.toFixed(2)}:1`,
        primaryLabel: passAAA ? 'Passes WCAG AAA' : passAA ? 'Passes WCAG AA' : 'Below AA (adjust shade)',
        copyText: `Contrast ${fg} on ${bg}: ${ratio.toFixed(2)}:1 (${passAAA ? 'AAA' : passAA ? 'AA' : 'Fail AA'})`,
        summary: 'Legibility ratio calculated from relative sRGB luminance.',
        metrics: [
          { label: 'AA Normal (4.5:1)', value: passAA ? 'Pass' : 'Fail' },
          { label: 'AA Large (3.0:1)', value: ratio >= 3 ? 'Pass' : 'Fail' },
          { label: 'AAA (7.0:1)', value: passAAA ? 'Pass' : 'Fail' },
        ],
        visual: { type: 'contrast', fg, bg, ratio, passAA, passAAA },
      };
    }

    case 'color_mix': {
      const a = hexToRgb(str('colorA', String(p.colorA || '#f43f5e')));
      const b = hexToRgb(str('colorB', String(p.colorB || '#6366f1')));
      const ratio = clamp(num('ratio', Number(p.ratio ?? 50)), 0, 100) / 100;
      const mix = (t: number) => rgbToHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
      const result = mix(ratio);
      const ramp = [0, 0.25, 0.5, 0.75, 1].map((t) => ({ hex: mix(t), label: `${Math.round(t * 100)}%` }));
      return {
        primaryValue: result.toUpperCase(),
        primaryLabel: `${Math.round(ratio * 100)}% blended color`,
        copyText: result.toUpperCase(),
        summary: 'Interpolated 5-step color ramp between your two chosen shades.',
        metrics: ramp.map((sw) => ({ label: `Step ${sw.label}`, value: sw.hex.toUpperCase() })),
        visual: { type: 'swatches', colors: ramp },
      };
    }

    case 'color_blind': {
      const hex = str('hex', String(p.hex || '#f43f5e'));
      const [r, g, b] = hexToRgb(hex);
      const mode = String(p.mode || 'protanopia');
      const sim = mode === 'protanopia'
        ? rgbToHex(0.567 * r + 0.433 * g, 0.558 * r + 0.442 * g, 0.242 * g + 0.758 * b)
        : rgbToHex(0.625 * r + 0.375 * g, 0.7 * r + 0.3 * g, 0.3 * g + 0.7 * b);
      return {
        primaryValue: sim.toUpperCase(),
        primaryLabel: `Simulated ${mode}`,
        copyText: `${hex.toUpperCase()} → ${sim.toUpperCase()} (${mode})`,
        summary: 'Approximate color vision simulation to improve accessible palettes.',
        metrics: [
          { label: 'Original', value: hex.toUpperCase() },
          { label: 'Simulated', value: sim.toUpperCase() },
        ],
        visual: { type: 'swatches', colors: [{ hex, label: 'Original' }, { hex: sim, label: mode }] },
      };
    }

    case 'text_transform': {
      const input = str('text', '');
      const mode = String(p.mode);
      const words = input.trim().split(/\s+/).filter(Boolean);
      const lines = input.split('\n');
      let out = input;
      switch (mode) {
        case 'upper': out = input.toUpperCase(); break;
        case 'lower': out = input.toLowerCase(); break;
        case 'title': out = input.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase()); break;
        case 'sentence': out = input.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (m) => m.toUpperCase()); break;
        case 'camel': out = words.map((w, i) => i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()).join('').replace(/[^a-zA-Z0-9]/g, ''); break;
        case 'pascal': out = words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('').replace(/[^a-zA-Z0-9]/g, ''); break;
        case 'snake': out = words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean).join('_'); break;
        case 'kebab': out = words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean).join('-'); break;
        case 'constant': out = words.map((w) => w.toUpperCase().replace(/[^A-Z0-9]/g, '')).filter(Boolean).join('_'); break;
        case 'dot': out = words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean).join('.'); break;
        case 'slug': out = input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); break;
        case 'alternating': out = input.split('').map((c, i) => i % 2 === 0 ? c.toUpperCase() : c.toLowerCase()).join(''); break;
        case 'inverse': out = input.split('').map((c) => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join(''); break;
        case 'reverse_chars': out = input.split('').reverse().join(''); break;
        case 'reverse_words': out = lines.map((l) => l.split(/\s+/).reverse().join(' ')).join('\n'); break;
        case 'sort_asc': out = [...lines].sort((a, b) => a.localeCompare(b)).join('\n'); break;
        case 'sort_desc': out = [...lines].sort((a, b) => b.localeCompare(a)).join('\n'); break;
        case 'sort_len': out = [...lines].sort((a, b) => a.length - b.length).join('\n'); break;
        case 'dedupe': out = Array.from(new Set(lines.map((l) => l.trim()))).join('\n'); break;
        case 'trim_lines': out = lines.map((l) => l.trim().replace(/\s+/g, ' ')).join('\n'); break;
        case 'remove_blank': out = lines.filter((l) => l.trim().length > 0).join('\n'); break;
        case 'number_lines': out = lines.map((l, i) => `${i + 1}. ${l}`).join('\n'); break;
        case 'bullet_lines': out = lines.map((l) => `• ${l}`).join('\n'); break;
        case 'comma_to_lines': out = input.split(',').map((s) => s.trim()).filter(Boolean).join('\n'); break;
        case 'lines_to_comma': out = lines.map((s) => s.trim()).filter(Boolean).join(', '); break;
        case 'lines_to_json': out = JSON.stringify(lines.map((s) => s.trim()).filter(Boolean), null, 2); break;
        case 'strip_digits': out = input.replace(/\d+/g, ''); break;
        case 'extract_digits': out = (input.match(/\d+(\.\d+)?/g) || []).join(', ') || 'No numbers found'; break;
        case 'extract_emails': out = (input.match(/[\w.-]+@[\w.-]+\.\w{2,}/g) || []).join('\n') || 'No emails found'; break;
        case 'extract_urls': out = (input.match(/https?:\/\/\S+/g) || []).join('\n') || 'No URLs found'; break;
        case 'extract_hashtags': out = (input.match(/#[\w-]+/g) || []).join(' ') || 'No hashtags found'; break;
        case 'quote_lines': out = lines.map((l) => `"${l}"`).join('\n'); break;
        case 'wrap_parens': out = lines.map((l) => `(${l})`).join('\n'); break;
        case 'double_space': out = lines.join('\n\n'); break;
        case 'single_line': out = lines.map((l) => l.trim()).filter(Boolean).join(' '); break;
        case 'strip_html': out = input.replace(/<[^>]*>/g, ''); break;
        case 'markdown_bold': out = lines.map((l) => l.trim() ? `**${l.trim()}**` : '').join('\n'); break;
        case 'markdown_check': out = lines.map((l) => l.trim() ? `- [ ] ${l.trim()}` : '').join('\n'); break;
        case 'initials': out = words.map((w) => w[0]?.toUpperCase() || '').join('.'); break;
        case 'acronym': out = words.map((w) => w[0]?.toUpperCase() || '').join(''); break;
        case 'leet': out = input.replace(/[aAeEiIoOsStT]/g, (c) => ({ a: '4', e: '3', i: '1', o: '0', s: '5', t: '7' }[c.toLowerCase()] || c)); break;
        case 'shuffle_lines': out = [...lines].sort(() => rand() - 0.5).join('\n'); break;
        case 'shuffle_words': out = [...words].sort(() => rand() - 0.5).join(' '); break;
        case 'palindrome_check': {
          const clean = input.toLowerCase().replace(/[^a-z0-9]/g, '');
          out = clean && clean === clean.split('').reverse().join('') ? 'Yes — Palindrome!' : 'No — Not a palindrome';
          break;
        }
        case 'word_freq': {
          const counts: Record<string, number> = {};
          words.forEach((w) => { const k = w.toLowerCase().replace(/[^a-z0-9]/g, ''); if (k) counts[k] = (counts[k] || 0) + 1; });
          out = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k}: ${v}`).join('\n') || '—';
          break;
        }
        case 'vowels_count': {
          const vowels = (input.match(/[aeiou]/gi) || []).length;
          const cons = (input.match(/[bcdfghjklmnpqrstvwxyz]/gi) || []).length;
          const digits = (input.match(/\d/g) || []).length;
          out = `Vowels: ${vowels}\nConsonants: ${cons}\nDigits: ${digits}`;
          break;
        }
        case 'add_emoji_hearts': out = lines.map((l) => `♥ ${l} ♥`).join('\n'); break;
        case 'first_word': out = lines.map((l) => l.trim().split(/\s+/)[0] || '').join('\n'); break;
        case 'last_word': out = lines.map((l) => { const ws = l.trim().split(/\s+/); return ws[ws.length - 1] || ''; }).join('\n'); break;
        case 'flip_kv': out = lines.map((l) => { const parts = l.split(':'); return parts.length >= 2 ? `${parts[1].trim()}: ${parts[0].trim()}` : l; }).join('\n'); break;
        case 'wrap': {
          const width = Number(p.width || 60);
          const wrapped: string[] = [];
          let cur = '';
          words.forEach((w) => {
            if ((cur + ' ' + w).trim().length > width) { if (cur) wrapped.push(cur); cur = w; }
            else cur = (cur + ' ' + w).trim();
          });
          if (cur) wrapped.push(cur);
          out = wrapped.join('\n');
          break;
        }
        case 'truncate': {
          const width = Number(p.width || 80);
          out = input.length <= width ? input : input.slice(0, width).replace(/\s+\S*$/, '') + '…';
          break;
        }
        case 'center_pad': {
          const width = Number(p.width || 40);
          out = lines.map((l) => {
            const pad = Math.max(0, Math.floor((width - l.length) / 2));
            return `${' '.repeat(pad)}${l}`;
          }).join('\n');
          break;
        }
        case 'pad_end': {
          const width = Number(p.width || 40);
          out = lines.map((l) => l.padEnd(width, '.')).join('\n');
          break;
        }
        case 'repeat': {
          const count = Number(p.count || 3);
          out = Array.from({ length: count }, () => input).join('\n');
          break;
        }
      }
      return {
        primaryValue: out.slice(0, 140) + (out.length > 140 ? '…' : ''),
        primaryLabel: 'Transformed output',
        copyText: out,
        summary: `Input ${input.length} chars → Output ${out.length} chars.`,
        metrics: [
          { label: 'Characters', value: String(out.length) },
          { label: 'Words', value: String(out.trim().split(/\s+/).filter(Boolean).length) },
          { label: 'Lines', value: String(out.split('\n').length) },
        ],
        details: out.length > 140 ? [out] : undefined,
        visual: { type: 'none' },
      };
    }

    case 'text_cipher': {
      const shift = Number(p.shift || 13);
      const input = str('text', '');
      const out = input.replace(/[a-z]/gi, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + shift) % 26) + base);
      });
      return {
        primaryValue: out,
        primaryLabel: `ROT-${shift} encoded`,
        copyText: out,
        summary: `Letters shifted +${shift} positions around the 26-letter alphabet.`,
        metrics: [{ label: 'Shift', value: `+${shift}` }, { label: 'Decode Shift', value: `+${26 - shift}` }],
        visual: { type: 'none' },
      };
    }

    case 'text_khmer': {
      const input = str('text', '');
      const mode = String(p.mode);
      let out = input;
      if (mode === 'arabic_to_khmer') {
        out = input.replace(/\d/g, (d) => KHMER_DIGITS[Number(d)]);
      } else if (mode === 'khmer_to_arabic') {
        out = input.replace(/[០-៩]/g, (d) => String(KHMER_DIGITS.indexOf(d)));
      } else if (mode === 'khmer_date_label') {
        const now = new Date();
        const kmDigits = now.toISOString().slice(0, 10).replace(/\d/g, (d) => KHMER_DIGITS[Number(d)]);
        out = `ថ្ងៃទី ${kmDigits} · ${now.toDateString()}`;
      } else if (mode === 'bilingual_divider') {
        out = `${input.trim()}\n—\nចងចាំដ៏មានតម្លៃ · ${input.trim()}`;
      } else {
        out = 'Good morning with love! / អរុណសួស្តីដោយក្តីស្រឡាញ់!';
      }
      return {
        primaryValue: out,
        primaryLabel: 'Bilingual EN / KM Output',
        copyText: out,
        summary: 'Ready for CHOMRAEUN-CHIN bilingual album captions and family notes.',
        metrics: [{ label: 'Length', value: String(out.length) }],
        visual: { type: 'none' },
      };
    }

    case 'text_stats': {
      const input = str('text', '');
      const wpm = Number(p.wpm || 200);
      const words = input.trim().split(/\s+/).filter(Boolean).length;
      const chars = input.length;
      const sentences = input.split(/[.!?]+/).filter((s) => s.trim()).length || (words > 0 ? 1 : 0);
      const readSec = Math.ceil((words / wpm) * 60);
      return {
        primaryValue: `${words} words`,
        primaryLabel: `~${readSec < 60 ? `${readSec}s` : `${(readSec / 60).toFixed(1)} min`} read @ ${wpm} WPM`,
        copyText: `${words} words, ${chars} chars, ${sentences} sentences, ~${readSec}s read`,
        summary: 'Live readability & length stats calculated client-side.',
        metrics: [
          { label: 'Characters', value: String(chars) },
          { label: 'No spaces', value: String(input.replace(/\s/g, '').length) },
          { label: 'Sentences', value: String(sentences) },
          { label: 'Read time', value: `${readSec}s` },
        ],
        visual: {
          type: 'bars',
          items: [
            { label: 'Words', value: Math.min(100, words * 2), color: '#06b6d4', display: String(words) },
            { label: 'Chars', value: Math.min(100, chars / 4), color: '#6366f1', display: String(chars) },
          ],
        },
      };
    }

    case 'text_codec': {
      const input = str('text', '');
      const sep = String(p.sep ?? ' ');
      const mode = String(p.mode);
      let out = '';
      if (mode === 'morse_enc') out = input.toUpperCase().split('').map((c) => MORSE[c] || '').filter(Boolean).join(sep || ' ');
      else if (mode === 'morse_dec') out = input.trim().split(/\s+/).map((m) => MORSE_REV[m] || '').join('');
      else if (mode === 'nato') out = input.toUpperCase().split('').map((c) => NATO[c] || c).join(sep || ' ');
      else if (mode === 'binary_enc') out = input.split('').map((c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join(sep || ' ');
      else if (mode === 'binary_dec') out = input.trim().split(/[^01]+/).filter(Boolean).map((b) => String.fromCharCode(parseInt(b, 2))).join('');
      else if (mode === 'hex_enc') out = input.split('').map((c) => c.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(sep || ' ');
      else if (mode === 'hex_dec') out = input.trim().split(/[^0-9a-fA-F]+/).filter(Boolean).map((h) => String.fromCharCode(parseInt(h, 16))).join('');
      else if (mode === 'ascii_codes') out = input.split('').map((c) => String(c.charCodeAt(0))).join(sep || ' ');
      else if (mode === 'atbash') out = input.replace(/[a-z]/gi, (c) => { const base = c <= 'Z' ? 65 : 97; return String.fromCharCode(base + 25 - (c.charCodeAt(0) - base)); });
      else out = `✦ ${input.split('').join('·')} ✦`;
      return {
        primaryValue: out.slice(0, 140) + (out.length > 140 ? '…' : ''),
        primaryLabel: mode.replace('_', ' '),
        copyText: out,
        summary: 'Instant codec conversion completed.',
        metrics: [{ label: 'Output Length', value: String(out.length) }],
        details: out.length > 140 ? [out] : undefined,
        visual: { type: 'none' },
      };
    }

    case 'text_template': {
      const who = str('who', 'My dear family');
      const hl = str('highlight', 'golden sunset laughter');
      const theme = String(p.theme);
      const tone = String(p.tone);
      const out = `${who}, thinking of ${hl} always reminds me why every ${theme.toLowerCase()} is worth keeping forever. (${tone})`;
      return {
        primaryValue: out,
        primaryLabel: `${theme} · ${tone}`,
        copyText: out,
        summary: 'Ready to paste into your photo description, card, or keepsake album.',
        metrics: [{ label: 'Words', value: String(out.split(/\s+/).length) }],
        visual: { type: 'none' },
        celebrate: true,
      };
    }

    case 'math_percent': {
      const a = num('a', 20);
      const b = num('b', 200);
      const mode = String(p.mode);
      let res = 0;
      let label = '';
      if (mode === 'of') { res = (a / 100) * b; label = `${a}% of ${b}`; }
      else if (mode === 'add') { res = b * (1 + a / 100); label = `${b} + ${a}%`; }
      else if (mode === 'sub') { res = b * (1 - a / 100); label = `${b} − ${a}%`; }
      else if (mode === 'change') { res = a === 0 ? 0 : ((b - a) / a) * 100; label = `Change ${a} → ${b}`; }
      else { res = b === 0 ? 0 : (a / b) * 100; label = `${a} as % of ${b}`; }
      const suffix = mode === 'change' || mode === 'ratio' ? '%' : '';
      return {
        primaryValue: `${fmtNum(res, 2)}${suffix}`,
        primaryLabel: label,
        copyText: `${label} = ${fmtNum(res, 2)}${suffix}`,
        summary: 'Exact percentage computation with proportional visual gauge.',
        metrics: [
          { label: 'Input A', value: fmtNum(a, 2) },
          { label: 'Input B', value: fmtNum(b, 2) },
          { label: 'Result', value: `${fmtNum(res, 2)}${suffix}` },
        ],
        visual: { type: 'gauge', percent: clamp(Math.abs(mode === 'of' ? a : res), 0, 100), label: 'Proportion', color: tool.accentHex, valueText: `${fmtNum(res, 1)}${suffix}` },
      };
    }

    case 'math_geometry': {
      const a = Math.max(0.01, num('a', 10));
      const b = Math.max(0.01, num('b', 6));
      const shape = String(p.shape);
      const mode = String(p.mode);
      const scale = mode === 'scale2' ? 2 : mode === 'half' ? 0.5 : 1;
      const sa = a * scale, sb = b * scale;
      let area = sa * sb;
      let perim = 2 * (sa + sb);
      if (shape === 'Circle') { area = Math.PI * sa * sa; perim = 2 * Math.PI * sa; }
      else if (shape === 'Square') { area = sa * sa; perim = 4 * sa; }
      else if (shape.includes('Triangle')) { area = 0.5 * sa * sb; perim = sa + sb + Math.hypot(sa, sb); }
      else if (shape === 'Sphere') { area = (4 / 3) * Math.PI * sa ** 3; perim = 4 * Math.PI * sa ** 2; }
      else if (shape === 'Cube') { area = sa ** 3; perim = 6 * sa ** 2; }
      else if (shape === 'Cylinder') { area = Math.PI * sa ** 2 * sb; perim = 2 * Math.PI * sa * (sa + sb); }
      else if (shape === 'Cone') { area = (1 / 3) * Math.PI * sa ** 2 * sb; perim = Math.PI * sa * (sa + Math.hypot(sa, sb)); }
      else if (shape === 'Ellipse') { area = Math.PI * sa * sb; perim = Math.PI * (3 * (sa + sb) - Math.sqrt((3 * sa + sb) * (sa + 3 * sb))); }
      else if (shape === 'Hexagon') { area = ((3 * Math.sqrt(3)) / 2) * sa * sa; perim = 6 * sa; }
      else if (shape === 'Pentagon') { area = (1 / 4) * Math.sqrt(5 * (5 + 2 * Math.sqrt(5))) * sa * sa; perim = 5 * sa; }
      else if (shape === 'Octagon') { area = 2 * (1 + Math.sqrt(2)) * sa * sa; perim = 8 * sa; }
      const is3D = ['Sphere', 'Cube', 'Cylinder', 'Cone', 'Rectangular Box', 'Square Pyramid', 'Torus', 'Hemisphere'].includes(shape);
      const val = mode === 'perimeter' ? perim : area;
      return {
        primaryValue: fmtNum(val, 3),
        primaryLabel: `${shape} ${mode === 'perimeter' ? (is3D ? 'Surface Area' : 'Perimeter') : (is3D ? 'Volume' : 'Area')}`,
        copyText: `${shape} (a=${sa}, b=${sb}) → ${is3D ? 'Vol' : 'Area'}: ${fmtNum(area, 3)}, ${is3D ? 'Surface' : 'Perimeter'}: ${fmtNum(perim, 3)}`,
        summary: `Scaled at ${scale}× with exact geometric constants.`,
        metrics: [
          { label: is3D ? 'Volume' : 'Area', value: fmtNum(area, 3) },
          { label: is3D ? 'Surface' : 'Perimeter', value: fmtNum(perim, 3) },
        ],
        visual: { type: 'none' },
      };
    }

    case 'math_base': {
      const fromB = Number(p.fromBase || 10);
      const toB = Number(p.toBase || 16);
      const raw = str('value', '42').trim();
      const dec = parseInt(raw, fromB);
      if (Number.isNaN(dec)) {
        return {
          primaryValue: 'Invalid input',
          primaryLabel: `Enter valid Base-${fromB} digits`,
          copyText: '',
          summary: `Value "${raw}" is not valid in radix ${fromB}.`,
          metrics: [],
          visual: { type: 'none' },
        };
      }
      const out = dec.toString(toB).toUpperCase();
      return {
        primaryValue: out,
        primaryLabel: `Base-${fromB} → Base-${toB}`,
        copyText: out,
        summary: `Decimal value is ${dec.toLocaleString()}.`,
        metrics: [
          { label: 'Binary (2)', value: dec.toString(2) },
          { label: 'Octal (8)', value: dec.toString(8) },
          { label: 'Decimal (10)', value: String(dec) },
          { label: 'Hex (16)', value: dec.toString(16).toUpperCase() },
        ],
        visual: { type: 'none' },
      };
    }

    case 'math_trig': {
      const deg = num('deg', Number(p.defaultDeg ?? 45));
      const rad = (deg * Math.PI) / 180;
      const fn = String(p.fn || 'sin');
      const map: Record<string, number> = {
        sin: Math.sin(rad), cos: Math.cos(rad), tan: Math.tan(rad),
        csc: 1 / Math.sin(rad), sec: 1 / Math.cos(rad), cot: 1 / Math.tan(rad),
        sinh: Math.sinh(rad), cosh: Math.cosh(rad), tanh: Math.tanh(rad),
        asin: deg >= -1 && deg <= 1 ? (Math.asin(deg) * 180) / Math.PI : Math.sin(rad),
      };
      const val = map[fn] ?? Math.sin(rad);
      return {
        primaryValue: fmtNum(val, 6),
        primaryLabel: `${fn.toUpperCase()}(${deg}°)`,
        copyText: `${fn}(${deg}°) = ${fmtNum(val, 6)}`,
        summary: `Angle ${deg}° = ${fmtNum(rad, 5)} radians.`,
        metrics: [
          { label: 'sin', value: fmtNum(Math.sin(rad), 4) },
          { label: 'cos', value: fmtNum(Math.cos(rad), 4) },
          { label: 'tan', value: fmtNum(Math.tan(rad), 4) },
        ],
        visual: { type: 'none' },
      };
    }

    case 'math_number': {
      const n = Math.max(0, Math.floor(num('n', 24)));
      const r = Math.max(0, Math.floor(num('r', 6)));
      const mode = String(p.mode);
      const factors: number[] = [];
      let temp = n;
      for (let d = 2; d * d <= temp; d++) {
        while (temp % d === 0) { factors.push(d); temp /= d; }
      }
      if (temp > 1) factors.push(temp);
      const isPrime = n > 1 && factors.length === 1;
      const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
      const g = gcd(n, Math.max(1, r));
      const lcm = n && r ? (n * r) / g : 0;
      let primary = isPrime ? `${n} is Prime` : factors.join(' × ') || String(n);
      if (mode.includes('GCD')) primary = `GCD ${g} · LCM ${lcm}`;
      else if (mode.includes('Fibonacci')) {
        const seq = [0, 1];
        for (let k = 2; k < Math.min(20, Math.max(4, n)); k++) seq.push(seq[k - 1] + seq[k - 2]);
        primary = seq.slice(0, 12).join(', ');
      } else if (mode.includes('Factorial')) {
        let f = 1;
        for (let k = 2; k <= Math.min(20, n); k++) f *= k;
        primary = `${Math.min(20, n)}! = ${f.toLocaleString()}`;
      } else if (mode.includes('Roots')) {
        primary = `√${n} = ${fmtNum(Math.sqrt(n), 4)} · ∛${n} = ${fmtNum(Math.cbrt(n), 4)}`;
      }
      return {
        primaryValue: primary,
        primaryLabel: mode,
        copyText: primary,
        summary: `Prime factorization and number properties for ${n}.`,
        metrics: [
          { label: 'Prime?', value: isPrime ? 'Yes' : 'No' },
          { label: 'Square', value: (n * n).toLocaleString() },
          { label: 'Factors', value: factors.join(', ') || '—' },
        ],
        visual: { type: 'none' },
      };
    }

    case 'math_stats': {
      const nums = str('data', '10, 14, 18, 22, 26')
        .split(/[\s,;]+/)
        .map(Number)
        .filter((x) => Number.isFinite(x));
      if (nums.length === 0) {
        return { primaryValue: 'Enter numbers', primaryLabel: 'No data parsed', copyText: '', summary: 'Add comma-separated numbers.', metrics: [], visual: { type: 'none' } };
      }
      const sorted = [...nums].sort((a, b) => a - b);
      const sum = nums.reduce((acc, x) => acc + x, 0);
      const mean = sum / nums.length;
      const mid = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      const variance = nums.reduce((acc, x) => acc + (x - mean) ** 2, 0) / nums.length;
      const std = Math.sqrt(variance);
      return {
        primaryValue: `Mean ${fmtNum(mean, 2)}`,
        primaryLabel: `Median ${fmtNum(median, 2)} · SD ${fmtNum(std, 2)}`,
        copyText: `n=${nums.length}, mean=${fmtNum(mean, 3)}, median=${fmtNum(median, 3)}, sd=${fmtNum(std, 3)}`,
        summary: `Analyzed ${nums.length} numeric values.`,
        metrics: [
          { label: 'Count', value: String(nums.length) },
          { label: 'Sum', value: fmtNum(sum, 2) },
          { label: 'Min / Max', value: `${sorted[0]} / ${sorted[sorted.length - 1]}` },
          { label: 'Std Dev', value: fmtNum(std, 3) },
        ],
        visual: {
          type: 'bars',
          items: sorted.slice(0, 6).map((v, idx) => ({
            label: `#${idx + 1}`,
            value: Math.max(8, (v / Math.max(...sorted, 1)) * 100),
            color: idx % 2 === 0 ? tool.accentHex : tool.secondaryHex,
            display: fmtNum(v, 1),
          })),
        },
      };
    }

    case 'finance_currency': {
      const from = String(p.from);
      const to = String(p.to);
      const amt = Math.max(0, num('amount', Number(p.defaultAmount ?? 100)));
      const usd = amt / (CURRENCY_RATES_USD[from]?.rate || 1);
      const out = usd * (CURRENCY_RATES_USD[to]?.rate || 1);
      const rate = (CURRENCY_RATES_USD[to]?.rate || 1) / (CURRENCY_RATES_USD[from]?.rate || 1);
      return {
        primaryValue: `${CURRENCY_RATES_USD[to]?.symbol || ''}${fmtNum(out, out >= 1000 ? 0 : 2)} ${to}`,
        primaryLabel: `${fmtNum(amt, 2)} ${from} (reference rate)`,
        copyText: `${amt} ${from} = ${fmtNum(out, 2)} ${to} (1 ${from} ≈ ${fmtNum(rate, 4)} ${to})`,
        summary: `Reference conversion rate: 1 ${from} ≈ ${fmtNum(rate, 4)} ${to}.`,
        metrics: [
          { label: '10×', value: `${fmtNum(out * 10, 0)} ${to}` },
          { label: 'USD eq.', value: `$${fmtNum(usd, 2)}` },
          { label: 'Rate', value: fmtNum(rate, 4) },
        ],
        visual: { type: 'none' },
      };
    }

    case 'finance_compound': {
      const principal = Math.max(0, num('principal', 1000));
      const monthly = Math.max(0, num('monthly', 150));
      const rate = Math.max(0, num('rate', 7)) / 100 / 12;
      const years = clamp(num('years', 10), 1, 60);
      const months = years * 12;
      let balance = principal;
      for (let m = 0; m < months; m++) balance = balance * (1 + rate) + monthly;
      const contributed = principal + monthly * months;
      const earned = balance - contributed;
      return {
        primaryValue: `$${fmtNum(balance, 0)}`,
        primaryLabel: `Projected after ${years} years`,
        copyText: `Future value: $${fmtNum(balance, 2)} (Contributed $${fmtNum(contributed, 2)}, Interest $${fmtNum(earned, 2)})`,
        summary: `Monthly compounding with $${monthly}/mo contributions.`,
        metrics: [
          { label: 'Contributed', value: `$${fmtNum(contributed, 0)}` },
          { label: 'Interest Earned', value: `$${fmtNum(earned, 0)}` },
        ],
        visual: {
          type: 'bars',
          items: [
            { label: 'Deposits', value: Math.round((contributed / Math.max(balance, 1)) * 100), color: '#0ea5e9', display: `$${fmtNum(contributed, 0)}` },
            { label: 'Interest', value: Math.max(4, Math.round((earned / Math.max(balance, 1)) * 100)), color: '#10b981', display: `$${fmtNum(earned, 0)}` },
          ],
        },
      };
    }

    case 'finance_loan': {
      const P = Math.max(0, num('amount', 15000));
      const r = Math.max(0, num('rate', 6.5)) / 100 / 12;
      const n = Math.max(1, Math.round(num('years', 5) * 12));
      const payment = r === 0 ? P / n : (P * r) / (1 - (1 + r) ** -n);
      const total = payment * n;
      const interest = total - P;
      return {
        primaryValue: `$${fmtNum(payment, 2)} / mo`,
        primaryLabel: `${n} monthly payments`,
        copyText: `Monthly: $${fmtNum(payment, 2)} | Total: $${fmtNum(total, 2)} | Interest: $${fmtNum(interest, 2)}`,
        summary: 'Fixed-rate amortized monthly repayment estimate.',
        metrics: [
          { label: 'Principal', value: `$${fmtNum(P, 0)}` },
          { label: 'Total Interest', value: `$${fmtNum(interest, 0)}` },
          { label: 'Total Paid', value: `$${fmtNum(total, 0)}` },
        ],
        visual: {
          type: 'bars',
          items: [
            { label: 'Principal', value: Math.round((P / Math.max(total, 1)) * 100), color: '#6366f1', display: `$${fmtNum(P, 0)}` },
            { label: 'Interest', value: Math.max(4, Math.round((interest / Math.max(total, 1)) * 100)), color: '#f43f5e', display: `$${fmtNum(interest, 0)}` },
          ],
        },
      };
    }

    case 'finance_retail': {
      const price = Math.max(0, num('price', 120));
      const rate = Math.max(0, num('rate', 15));
      const people = Math.max(1, Math.round(num('people', 2)));
      const mode = String(p.mode);
      const delta = price * (rate / 100);
      const finalTotal = mode === 'discount' ? price - delta : mode === 'margin' ? price / (1 - Math.min(0.99, rate / 100)) : price + delta;
      return {
        primaryValue: `$${fmtNum(finalTotal, 2)}`,
        primaryLabel: `$${fmtNum(finalTotal / people, 2)} per person (${people})`,
        copyText: `Final: $${fmtNum(finalTotal, 2)} (${rate}% ${mode}, $${fmtNum(finalTotal / people, 2)} each)`,
        summary: `${mode === 'discount' ? 'Savings' : 'Difference'}: $${fmtNum(Math.abs(finalTotal - price), 2)}.`,
        metrics: [
          { label: 'Base', value: `$${fmtNum(price, 2)}` },
          { label: 'Diff', value: `$${fmtNum(Math.abs(finalTotal - price), 2)}` },
          { label: 'Each', value: `$${fmtNum(finalTotal / people, 2)}` },
        ],
        visual: { type: 'none' },
      };
    }

    case 'finance_salary': {
      const hourly = Math.max(0, num('hourly', 25));
      const hpw = Math.max(1, num('hoursPerWeek', Number(p.hoursPerWeek ?? 40)));
      const wpy = Number(p.weeksPerYear ?? 52);
      const annual = hourly * hpw * wpy;
      return {
        primaryValue: `$${fmtNum(annual, 0)} / yr`,
        primaryLabel: `$${fmtNum(annual / 12, 0)} / mo · $${fmtNum(hourly * hpw, 0)} / wk`,
        copyText: `Annual $${fmtNum(annual, 0)} | Monthly $${fmtNum(annual / 12, 0)} | Hourly $${fmtNum(hourly, 2)}`,
        summary: `Based on ${hpw} hours/week × ${wpy} weeks/year.`,
        metrics: [
          { label: 'Daily', value: `$${fmtNum((hourly * hpw) / 5, 2)}` },
          { label: 'Weekly', value: `$${fmtNum(hourly * hpw, 0)}` },
          { label: 'Monthly', value: `$${fmtNum(annual / 12, 0)}` },
        ],
        visual: { type: 'none' },
      };
    }

    case 'finance_budget': {
      const total = Math.max(0, num('total', Number(p.total ?? 5000)));
      const buckets = [
        { label: 'Essentials (50%)', value: 50, color: '#0ea5e9', display: `$${fmtNum(total * 0.5, 0)}` },
        { label: 'Joy & Family (30%)', value: 30, color: '#ec4899', display: `$${fmtNum(total * 0.3, 0)}` },
        { label: 'Savings (20%)', value: 20, color: '#10b981', display: `$${fmtNum(total * 0.2, 0)}` },
      ];
      return {
        primaryValue: `$${fmtNum(total, 0)} Plan`,
        primaryLabel: String(p.plan),
        copyText: buckets.map((b) => `${b.label}: ${b.display}`).join('\n'),
        summary: 'Balanced 50 / 30 / 20 family allocation.',
        metrics: buckets.map((b) => ({ label: b.label, value: b.display })),
        visual: { type: 'bars', items: buckets },
      };
    }

    case 'datetime_timezone': {
      const hr = num('hour', 19);
      const min = num('minute', 0);
      const diff = Number(p.toOff) - Number(p.fromOff);
      const rawMin = hr * 60 + min + diff * 60;
      const dayShift = rawMin >= 1440 ? ' (+1 day)' : rawMin < 0 ? ' (−1 day)' : '';
      const norm = ((rawMin % 1440) + 1440) % 1440;
      const outH = String(Math.floor(norm / 60)).padStart(2, '0');
      const outM = String(Math.round(norm % 60)).padStart(2, '0');
      return {
        primaryValue: `${outH}:${outM}${dayShift}`,
        primaryLabel: `In ${p.toCity}`,
        copyText: `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')} ${p.fromCity} = ${outH}:${outM}${dayShift} ${p.toCity}`,
        summary: `Offset difference: ${diff >= 0 ? '+' : ''}${diff} hours.`,
        metrics: [
          { label: String(p.fromCity), value: `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}` },
          { label: String(p.toCity), value: `${outH}:${outM}` },
        ],
        visual: { type: 'none' },
      };
    }

    case 'datetime_anniversary': {
      const start = new Date(str('date', '2020-02-14'));
      const yr = Number(p.years || 1);
      const target = new Date(start);
      target.setFullYear(start.getFullYear() + yr);
      const daysLeft = Math.ceil((target.getTime() - Date.now()) / 86400000);
      return {
        primaryValue: daysLeft >= 0 ? `${daysLeft.toLocaleString()} days left` : `${Math.abs(daysLeft).toLocaleString()} days ago`,
        primaryLabel: `${yr}th Anniversary (${p.theme}) — ${target.toDateString()}`,
        copyText: `${yr}th Anniversary (${p.theme}): ${target.toISOString().slice(0, 10)} (${daysLeft} days)`,
        summary: `Celebrating ${yr} cherished years together.`,
        metrics: [
          { label: 'Target Date', value: target.toISOString().slice(0, 10) },
          { label: 'Weeks', value: String(Math.abs(Math.round(daysLeft / 7))) },
        ],
        visual: { type: 'none' },
        celebrate: true,
      };
    }

    case 'datetime_add': {
      const base = new Date(str('date', new Date().toISOString().slice(0, 10)));
      const d = num('days', Number(p.days ?? 30));
      const sign = p.direction === 'sub' ? -1 : 1;
      const out = new Date(base.getTime() + sign * d * 86400000);
      return {
        primaryValue: out.toDateString(),
        primaryLabel: out.toISOString().slice(0, 10),
        copyText: out.toISOString().slice(0, 10),
        summary: `${sign > 0 ? 'Added' : 'Subtracted'} ${d} days.`,
        metrics: [{ label: 'Weeks', value: (d / 7).toFixed(1) }, { label: 'Weekday', value: out.toLocaleDateString(undefined, { weekday: 'long' }) }],
        visual: { type: 'none' },
      };
    }

    case 'datetime_diff': {
      const sDate = new Date(str('start', '2024-01-01'));
      const eDate = new Date(str('end', new Date().toISOString().slice(0, 10)));
      const days = Math.round(Math.abs(eDate.getTime() - sDate.getTime()) / 86400000);
      return {
        primaryValue: `${days.toLocaleString()} days`,
        primaryLabel: `${(days / 7).toFixed(1)} weeks · ${(days / 30.44).toFixed(1)} months`,
        copyText: `${days} days (${(days / 365.25).toFixed(2)} years)`,
        summary: `Target benchmark: ${p.targetDays} days.`,
        metrics: [
          { label: 'Hours', value: (days * 24).toLocaleString() },
          { label: 'Years', value: (days / 365.25).toFixed(2) },
        ],
        visual: { type: 'gauge', percent: clamp((days / Number(p.targetDays || 100)) * 100, 0, 100), label: 'Progress vs target', color: tool.accentHex, valueText: `${days}d` },
      };
    }

    case 'datetime_age': {
      const dob = new Date(str('dob', '1991-06-15'));
      const days = Math.max(0, Math.floor((Date.now() - dob.getTime()) / 86400000));
      const years = Math.floor(days / 365.25);
      return {
        primaryValue: `${years} years old`,
        primaryLabel: `${days.toLocaleString()} days lived`,
        copyText: `Age: ${years} years (${days.toLocaleString()} days)`,
        summary: `About ${(days * 24).toLocaleString()} hours of memories.`,
        metrics: [
          { label: 'Months (est.)', value: String(Math.floor(days / 30.44)) },
          { label: 'Weeks', value: String(Math.floor(days / 7)) },
        ],
        visual: { type: 'none' },
      };
    }

    case 'datetime_unix': {
      const mode = String(p.mode);
      if (mode === 'to_iso') {
        const ts = num('ts', Math.floor(Date.now() / 1000));
        const d = new Date(ts > 1e12 ? ts : ts * 1000);
        return { primaryValue: d.toISOString(), primaryLabel: d.toUTCString(), copyText: d.toISOString(), summary: 'Converted Unix epoch to readable ISO date.', metrics: [{ label: 'Local', value: d.toLocaleString() }], visual: { type: 'none' } };
      }
      const d = new Date(str('date', `${p.defaultYear || 2026}-06-15`));
      const yr = d.getFullYear();
      const isLeap = (yr % 4 === 0 && yr % 100 !== 0) || yr % 400 === 0;
      const startYr = new Date(yr, 0, 0);
      const doy = Math.floor((d.getTime() - startYr.getTime()) / 86400000);
      const out = mode === 'leap_year' ? (isLeap ? `${yr} is a Leap Year` : `${yr} is Common Year`) : mode === 'day_of_year' ? `Day ${doy} of ${isLeap ? 366 : 365}` : mode === 'quarter' ? `Q${Math.floor(d.getMonth() / 3) + 1} ${yr}` : String(Math.floor(d.getTime() / 1000));
      return {
        primaryValue: out,
        primaryLabel: d.toDateString(),
        copyText: out,
        summary: `Unix seconds: ${Math.floor(d.getTime() / 1000)}`,
        metrics: [{ label: 'Day of Year', value: String(doy) }, { label: 'Leap Year', value: isLeap ? 'Yes' : 'No' }],
        visual: { type: 'gauge', percent: clamp((doy / (isLeap ? 366 : 365)) * 100, 0, 100), label: 'Year progress', color: tool.accentHex, valueText: `${Math.round((doy / 365) * 100)}%` },
      };
    }

    case 'dev_json': {
      try {
        const parsed = JSON.parse(str('json', '{}'));
        const mode = String(p.mode);
        let out = JSON.stringify(parsed, null, mode.includes('4') ? 4 : 2);
        if (mode.includes('Minify')) out = JSON.stringify(parsed);
        else if (mode.includes('Keys')) out = Object.keys(parsed).join('\n');
        else if (mode.includes('Sort')) out = JSON.stringify(Object.fromEntries(Object.entries(parsed).sort()), null, 2);
        else if (mode.includes('Env')) out = Object.entries(parsed).map(([k, v]) => `${k.toUpperCase()}=${JSON.stringify(v)}`).join('\n');
        else if (mode.includes('Query')) out = new URLSearchParams(Object.entries(parsed).map(([k, v]) => [k, String(v)])).toString();
        return {
          primaryValue: 'Valid JSON',
          primaryLabel: mode,
          copyText: out,
          summary: `${out.length} characters formatted cleanly.`,
          metrics: [{ label: 'Top Keys', value: String(Object.keys(parsed || {}).length) }, { label: 'Bytes', value: String(out.length) }],
          details: [out],
          visual: { type: 'none' },
        };
      } catch (err) {
        return { primaryValue: 'Invalid JSON', primaryLabel: String((err as Error).message), copyText: '', summary: 'Check commas, brackets, and double quotes.', metrics: [], visual: { type: 'none' } };
      }
    }

    case 'dev_codec': {
      const input = str('text', '');
      const mode = String(p.mode);
      let out = input;
      try {
        if (mode === 'Base64 Encode') out = btoa(unescape(encodeURIComponent(input)));
        else if (mode === 'Base64 Decode') out = decodeURIComponent(escape(atob(input.trim())));
        else if (mode === 'URL Encode') out = encodeURIComponent(input);
        else if (mode === 'URL Decode') out = decodeURIComponent(input);
        else if (mode === 'HTML Entities Escape') out = input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        else if (mode === 'HTML Entities Unescape') out = input.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
        else if (mode === 'JWT Payload Decode') {
          const part = input.split('.')[1] || '';
          out = JSON.stringify(JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))), null, 2);
        } else if (mode === 'CSS px → rem') {
          out = `${fmtNum((Number(input) || 16) / 16, 4)}rem`;
        } else if (mode === 'Query String Parser') {
          out = JSON.stringify(Object.fromEntries(new URLSearchParams(input.includes('?') ? input.split('?')[1] : input).entries()), null, 2);
        } else {
          out = JSON.stringify(input);
        }
      } catch {
        out = 'Could not decode input — verify format.';
      }
      return { primaryValue: out.slice(0, 120), primaryLabel: mode, copyText: out, summary: 'Processed locally with zero network calls.', metrics: [{ label: 'Length', value: String(out.length) }], details: out.length > 120 ? [out] : undefined, visual: { type: 'none' } };
    }

    case 'dev_hash': {
      const text = str('text', '') + String(p.salt || '');
      let h = 5381;
      for (let k = 0; k < text.length; k++) h = ((h << 5) + h + text.charCodeAt(k)) >>> 0;
      const hex = h.toString(16).padStart(8, '0').toUpperCase();
      return { primaryValue: `0x${hex}`, primaryLabel: String(p.algo), copyText: hex, summary: `Deterministic 32-bit checksum for ${text.length} bytes.`, metrics: [{ label: 'Hex', value: hex }, { label: 'Decimal', value: String(h) }], visual: { type: 'none' } };
    }

    case 'dev_uuid': {
      const count = clamp(num('count', Number(p.count ?? 5)), 1, 50);
      const kind = String(p.kind);
      const mk = () => {
        if (kind.includes('UUID') && typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const len = kind.includes('Slug') ? 10 : kind.includes('Order') ? 12 : 20;
        let out = '';
        for (let j = 0; j < len; j++) out += chars[Math.floor(rand() * chars.length)];
        return kind.includes('Order') ? `ORD-${out.toUpperCase()}` : out;
      };
      const items = Array.from({ length: count }, mk);
      return {
        primaryValue: items[0],
        primaryLabel: `Generated ${count} ${kind} value(s)`,
        copyText: items.join('\n'),
        summary: 'Fresh random identifiers ready to copy.',
        metrics: [{ label: 'Count', value: String(count) }],
        details: items,
        visual: { type: 'none' },
        celebrate: true,
      };
    }

    case 'dev_css': {
      const color = str('color', String(p.color || '#f43f5e'));
      const st = clamp(num('strength', 4), 1, 10);
      const mode = String(p.mode);
      let style: Record<string, string> = { borderRadius: `${st * 4}px`, background: color, boxShadow: `0 ${st * 3}px ${st * 8}px ${color}66` };
      if (mode.includes('Glass')) style = { borderRadius: '20px', background: `${color}28`, backdropFilter: `blur(${st * 3}px)`, border: `1px solid ${color}66` };
      else if (mode.includes('Glow')) style = { borderRadius: '18px', background: '#0f172a', boxShadow: `0 0 ${st * 6}px ${color}, inset 0 0 ${st * 2}px ${color}88` };
      else if (mode.includes('Tilt')) style = { borderRadius: '18px', background: color, transform: `rotate(${st - 5}deg) scale(1.02)` };
      const css = Object.entries(style).map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}: ${v};`).join('\n');
      return {
        primaryValue: mode,
        primaryLabel: 'Ready-to-paste CSS',
        copyText: css,
        summary: `Styled in ${color.toUpperCase()} at intensity ${st}/10.`,
        metrics: [{ label: 'Color', value: color.toUpperCase() }, { label: 'Intensity', value: `${st}/10` }],
        details: [css],
        visual: { type: 'css_box', style, label: mode },
      };
    }

    case 'dev_regex': {
      const text = str('text', '');
      try {
        const re = new RegExp(String(p.pattern), String(p.flags || 'g'));
        const matches = Array.from(new Set(text.match(re) || []));
        return {
          primaryValue: `${matches.length} unique match(es)`,
          primaryLabel: `/${p.pattern}/${p.flags}`,
          copyText: matches.join('\n'),
          summary: matches.length ? `Matched ${matches.join(', ').slice(0, 120)}` : 'No matches found in sample text.',
          metrics: [{ label: 'Matches', value: String(matches.length) }],
          details: matches,
          visual: { type: 'none' },
        };
      } catch {
        return { primaryValue: 'Pattern Error', primaryLabel: 'Invalid RegEx', copyText: '', summary: 'Check pattern syntax.', metrics: [], visual: { type: 'none' } };
      }
    }

    case 'dev_svg': {
      const color = str('color', String(p.color || '#6366f1'));
      const h = num('seed', 30);
      const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 100" class="w-full h-24 rounded-xl"><path d="M0,${50 + h / 2} Q90,${50 - h} 180,${50 + h / 3} T360,${45 - h / 2} L360,100 L0,100 Z" fill="${color}" fill-opacity="0.9"/><path d="M0,${65 - h / 3} Q110,${75 + h / 2} 220,55 T360,70 L360,100 L0,100 Z" fill="${color}" fill-opacity="0.45"/></svg>`;
      return { primaryValue: `${p.kind} SVG`, primaryLabel: 'Scalable vector markup', copyText: markup, summary: 'Paste directly into HTML, React, or Figma.', metrics: [{ label: 'Fill', value: color.toUpperCase() }], visual: { type: 'svg', markup, label: String(p.kind) } };
    }

    case 'dev_lookup':
      return { primaryValue: String(p.code), primaryLabel: String(p.label), copyText: `${p.code} — ${p.label}`, summary: 'Standard web reference entry for quick lookup.', metrics: [{ label: 'Code', value: String(p.code) }, { label: 'Meaning', value: String(p.label) }], visual: { type: 'none' } };

    case 'photo_filter': {
      const b = num('brightness', Number(p.brightness ?? 105));
      const c = num('contrast', Number(p.contrast ?? 105));
      const sa = num('saturate', Number(p.saturate ?? 115));
      const sep = Number(p.sepia ?? 0);
      const hue = Number(p.hue ?? 0);
      const gray = Number(p.grayscale ?? 0);
      const cssFilter = `brightness(${b}%) contrast(${c}%) saturate(${sa}%) sepia(${sep}%) hue-rotate(${hue}deg) grayscale(${gray}%)`;
      return {
        primaryValue: `${p.preset}`,
        primaryLabel: `CSS filter ready (${p.strength}%)`,
        copyText: `filter: ${cssFilter};`,
        summary: 'Previewed live on a photo from your CHOMRAEUN-CHIN Memory Vault.',
        metrics: [{ label: 'Brightness', value: `${b}%` }, { label: 'Contrast', value: `${c}%` }, { label: 'Saturation', value: `${sa}%` }],
        visual: { type: 'photo_filter', cssFilter, label: String(p.preset) },
      };
    }

    case 'photo_aspect': {
      const w = Math.max(100, num('width', Number(p.width ?? 1080)));
      const rw = Number(p.rw || 16), rh = Number(p.rh || 9);
      const h = Math.round((w * rh) / rw);
      const mp = (w * h) / 1e6;
      return {
        primaryValue: `${w} × ${h} px`,
        primaryLabel: `${p.label} aspect ratio`,
        copyText: `${w}x${h} (${p.label}, ${mp.toFixed(2)} MP)`,
        summary: 'Exact pixel dimensions without stretching or distortion.',
        metrics: [{ label: 'Megapixels', value: `${mp.toFixed(2)} MP` }, { label: 'JPG est.', value: `${(mp * 0.45).toFixed(2)} MB` }],
        visual: { type: 'photo_filter', cssFilter: 'none', label: String(p.label), aspectRatio: `${rw}/${rh}` },
      };
    }

    case 'photo_print': {
      const dpi = clamp(num('dpi', Number(p.dpi ?? 300)), 72, 1200);
      const wPx = Math.round(8 * dpi), hPx = Math.round(10 * dpi);
      const mp = (wPx * hPx) / 1e6;
      return {
        primaryValue: `${wPx.toLocaleString()} × ${hPx.toLocaleString()} px`,
        primaryLabel: `${p.sizeLabel} @ ${dpi} DPI`,
        copyText: `${p.sizeLabel} @ ${dpi} DPI ≈ ${wPx}x${hPx}px (${mp.toFixed(1)} MP)`,
        summary: 'Recommended crisp resolution for album photo books and wall prints.',
        metrics: [{ label: 'Megapixels', value: `${mp.toFixed(1)} MP` }, { label: 'DPI', value: String(dpi) }],
        visual: { type: 'none' },
      };
    }

    case 'photo_exposure': {
      const iso = num('iso', Number(p.iso ?? 400));
      const shutter = iso >= 1600 ? '1/125s' : iso >= 400 ? '1/250s' : '1/500s';
      const aperture = String(p.scene).includes('Night') ? 'f/1.8' : String(p.scene).includes('Sunny') ? 'f/8' : 'f/2.8';
      return {
        primaryValue: `${aperture} · ${shutter}`,
        primaryLabel: `${p.scene} @ ISO ${iso}`,
        copyText: `${p.scene}: ${aperture}, ${shutter}, ISO ${iso}`,
        summary: 'Starting manual exposure recipe for crisp hand-held shots.',
        metrics: [{ label: 'Aperture', value: aperture }, { label: 'Shutter', value: shutter }, { label: 'ISO', value: String(iso) }],
        visual: { type: 'none' },
      };
    }

    case 'photo_vault_stats': {
      const catCounts: Record<string, number> = {};
      photos.forEach((ph) => { catCounts[ph.category] = (catCounts[ph.category] || 0) + 1; });
      const totalLikes = photos.reduce((a, b) => a + b.likes, 0);
      const favCount = photos.filter((x) => x.isFavorite).length;
      const voiceCount = photos.filter((x) => x.audioNoteUrl).length;
      const bars = Object.entries(catCounts).slice(0, 6).map(([k, v], idx) => ({
        label: k,
        value: Math.max(8, Math.round((v / Math.max(photos.length, 1)) * 100)),
        color: ['#f43f5e', '#f59e0b', '#10b981', '#0ea5e9', '#8b5cf6', '#ec4899'][idx % 6],
        display: `${v}`,
      }));
      return {
        primaryValue: `${photos.length} Memories`,
        primaryLabel: `${favCount} Favorites · ${totalLikes} Likes · ${voiceCount} Voice Notes`,
        copyText: `Vault: ${photos.length} photos, ${favCount} favorites, ${totalLikes} likes`,
        summary: `Live analytics from your CHOMRAEUN-CHIN vault (${p.metric}).`,
        metrics: [
          { label: 'Total Photos', value: String(photos.length) },
          { label: 'Favorites', value: String(favCount) },
          { label: 'Likes', value: String(totalLikes) },
          { label: 'Voice Notes', value: String(voiceCount) },
        ],
        visual: { type: 'bars', items: bars },
      };
    }

    case 'photo_caption': {
      const detail = str('detail', 'sunlit laughter together');
      const out = `${p.topic}: ${detail}. Treasured forever in our family vault.\n#MemoryVault #FamilyLove #${String(p.topic).replace(/\s+/g, '')}`;
      return { primaryValue: out, primaryLabel: `${p.style} caption`, copyText: out, summary: 'Ready to paste into your album or social post.', metrics: [{ label: 'Chars', value: String(out.length) }], visual: { type: 'none' } };
    }

    case 'health_bmi': {
      const hM = Math.max(0.5, num('heightCm', Number(p.heightCm ?? 170)) / 100);
      const wKg = Math.max(10, num('weightKg', Number(p.weightKg ?? 65)));
      const bmi = wKg / (hM * hM);
      const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy Range' : bmi < 30 ? 'Overweight' : 'Obese';
      return {
        primaryValue: `${bmi.toFixed(1)} BMI`,
        primaryLabel: cat,
        copyText: `BMI: ${bmi.toFixed(1)} (${cat})`,
        summary: `Healthy weight range for ${Math.round(hM * 100)} cm: ${(18.5 * hM * hM).toFixed(1)}–${(24.9 * hM * hM).toFixed(1)} kg.`,
        metrics: [
          { label: 'Low Healthy', value: `${(18.5 * hM * hM).toFixed(1)} kg` },
          { label: 'High Healthy', value: `${(24.9 * hM * hM).toFixed(1)} kg` },
        ],
        visual: { type: 'gauge', percent: clamp(((bmi - 14) / 22) * 100, 0, 100), label: cat, color: bmi >= 18.5 && bmi < 25 ? '#10b981' : '#f59e0b', valueText: bmi.toFixed(1) },
      };
    }

    case 'health_bmr': {
      const w = num('weightKg', 65), h = num('heightCm', 170), a = num('age', Number(p.age ?? 30));
      const sex = str('sex', 'male');
      const bmr = 10 * w + 6.25 * h - 5 * a + (sex === 'female' ? -161 : 5);
      const tdee = bmr * Number(p.activity ?? 1.375);
      return {
        primaryValue: `${Math.round(tdee).toLocaleString()} kcal/day`,
        primaryLabel: `BMR ${Math.round(bmr).toLocaleString()} kcal (${p.activityName})`,
        copyText: `BMR: ${Math.round(bmr)} kcal | TDEE: ${Math.round(tdee)} kcal/day`,
        summary: 'Estimated using Mifflin-St Jeor equation.',
        metrics: [
          { label: 'Lose (~−400)', value: `${Math.round(tdee - 400)}` },
          { label: 'Maintain', value: `${Math.round(tdee)}` },
          { label: 'Gain (+350)', value: `${Math.round(tdee + 350)}` },
        ],
        visual: { type: 'none' },
      };
    }

    case 'health_macro': {
      const cal = Math.max(800, num('calories', Number(p.calories ?? 2000)));
      const pG = Math.round((cal * (Number(p.p) / 100)) / 4);
      const cG = Math.round((cal * (Number(p.c) / 100)) / 4);
      const fG = Math.round((cal * (Number(p.f) / 100)) / 9);
      return {
        primaryValue: `${pG}g P · ${cG}g C · ${fG}g F`,
        primaryLabel: `${p.diet} @ ${cal} kcal`,
        copyText: `${p.diet} (${cal} kcal): Protein ${pG}g, Carbs ${cG}g, Fat ${fG}g`,
        summary: 'Balanced daily gram targets.',
        metrics: [{ label: 'Protein', value: `${pG}g` }, { label: 'Carbs', value: `${cG}g` }, { label: 'Fat', value: `${fG}g` }],
        visual: {
          type: 'bars',
          items: [
            { label: 'Protein', value: Number(p.p), color: '#f43f5e', display: `${pG}g` },
            { label: 'Carbs', value: Number(p.c), color: '#0ea5e9', display: `${cG}g` },
            { label: 'Fat', value: Number(p.f), color: '#f59e0b', display: `${fG}g` },
          ],
        },
      };
    }

    case 'health_pace': {
      const km = Math.max(0.5, num('km', Number(p.km ?? 5)));
      const pace = Math.max(2, num('pace', Number(p.pace ?? 6)));
      const totalMin = km * pace;
      const hrs = Math.floor(totalMin / 60);
      const mins = Math.floor(totalMin % 60);
      const secs = Math.round((totalMin * 60) % 60);
      const t = `${hrs > 0 ? `${hrs}:` : ''}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      return { primaryValue: t, primaryLabel: `${km} km @ ${pace} min/km`, copyText: `${km} km finish time: ${t}`, summary: `Average speed: ${(60 / pace).toFixed(2)} km/h.`, metrics: [{ label: 'Speed', value: `${(60 / pace).toFixed(1)} km/h` }, { label: 'Pace/mi', value: `${(pace * 1.60934).toFixed(2)} min` }], visual: { type: 'none' } };
    }

    case 'health_hr': {
      const age = clamp(num('age', Number(p.age ?? 32)), 10, 95);
      const maxHr = 220 - age;
      const zones = [
        { label: 'Z1 Recovery', value: 55, color: '#06b6d4', display: `${Math.round(maxHr * 0.5)}–${Math.round(maxHr * 0.6)} BPM` },
        { label: 'Z2 Aerobic', value: 65, color: '#10b981', display: `${Math.round(maxHr * 0.6)}–${Math.round(maxHr * 0.7)} BPM` },
        { label: 'Z3 Tempo', value: 75, color: '#f59e0b', display: `${Math.round(maxHr * 0.7)}–${Math.round(maxHr * 0.8)} BPM` },
        { label: 'Z4 Threshold', value: 85, color: '#f97316', display: `${Math.round(maxHr * 0.8)}–${Math.round(maxHr * 0.9)} BPM` },
        { label: 'Z5 Peak', value: 95, color: '#f43f5e', display: `${Math.round(maxHr * 0.9)}–${maxHr} BPM` },
      ];
      return { primaryValue: `${maxHr} BPM Max`, primaryLabel: `Zones 1–5 for age ${age}`, copyText: zones.map((z) => `${z.label}: ${z.display}`).join('\n'), summary: 'Estimated using 220 − age.', metrics: zones.map((z) => ({ label: z.label, value: z.display })), visual: { type: 'bars', items: zones } };
    }

    case 'health_sleep': {
      const hr = num('hour', Number(p.hour ?? 7));
      const mode = String(p.mode || 'wake');
      const fmt = (mins: number) => {
        const m = ((mins % 1440) + 1440) % 1440;
        return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
      };
      const baseMin = hr * 60;
      const times = mode === 'wake'
        ? [6, 5, 4].map((c) => `${fmt(baseMin - c * 90 - 15)} (${c * 1.5}h)`)
        : [4, 5, 6].map((c) => `${fmt(baseMin + c * 90 + 15)} (${c * 1.5}h)`);
      return { primaryValue: times[1], primaryLabel: mode === 'wake' ? `Ideal bedtime for ${fmt(baseMin)}` : `Ideal wake alarm from ${fmt(baseMin)}`, copyText: times.join(' | '), summary: 'Includes ~15 minutes to fall asleep across 90-minute cycles.', metrics: times.map((t, i) => ({ label: `Option ${i + 1}`, value: t })), visual: { type: 'none' } };
    }

    case 'health_breath':
      return {
        primaryValue: `${p.p0}-${p.p1}-${p.p2}-${p.p3}s Rhythm`,
        primaryLabel: String(p.patternName),
        copyText: `${p.patternName}: Inhale ${p.p0}s, Hold ${p.p1}s, Exhale ${p.p2}s, Hold ${p.p3}s`,
        summary: 'Follow the gently expanding color orb for calm, steady breathing.',
        metrics: [
          { label: 'Inhale', value: `${p.p0}s` },
          { label: 'Hold', value: `${p.p1}s` },
          { label: 'Exhale', value: `${p.p2}s` },
        ],
        visual: { type: 'breath', pattern: [Number(p.p0), Number(p.p1), Number(p.p2), Number(p.p3)], label: String(p.patternName) },
      };

    case 'health_water': {
      const w = Math.max(15, num('weightKg', Number(p.weightKg ?? 65)));
      const bonus = String(p.climate).includes('Exercise') ? 0.7 : String(p.climate).includes('Tropical') ? 0.4 : 0;
      const liters = w * 0.033 + bonus;
      return {
        primaryValue: `${liters.toFixed(1)} L / day`,
        primaryLabel: `~${Math.round(liters / 0.25)} cups (250ml)`,
        copyText: `Daily hydration target: ${liters.toFixed(1)}L (${Math.round(liters / 0.25)} cups)`,
        summary: `Adjusted for ${w} kg · ${p.climate}.`,
        metrics: [{ label: 'Liters', value: `${liters.toFixed(1)} L` }, { label: '250ml Cups', value: String(Math.round(liters / 0.25)) }],
        visual: { type: 'gauge', percent: clamp((liters / 4) * 100, 10, 100), label: 'Hydration target', color: '#0ea5e9', valueText: `${liters.toFixed(1)}L` },
      };
    }

    case 'gen_dice': {
      const count = clamp(num('count', Number(p.count ?? 2)), 1, 20);
      const sides = clamp(num('sides', Number(p.sides ?? 6)), 2, 1000);
      const rolls = Array.from({ length: count }, () => Math.floor(rand() * sides) + 1);
      const sum = rolls.reduce((a, b) => a + b, 0);
      return {
        primaryValue: `Total ${sum}`,
        primaryLabel: `${count}d${sides} → [${rolls.join(', ')}]`,
        copyText: `${count}d${sides}: [${rolls.join(', ')}] = ${sum}`,
        summary: `Average roll: ${(sum / count).toFixed(2)}`,
        metrics: [{ label: 'Sum', value: String(sum) }, { label: 'High / Low', value: `${Math.max(...rolls)} / ${Math.min(...rolls)}` }],
        visual: { type: 'bars', items: rolls.slice(0, 8).map((v, i) => ({ label: `D${i + 1}`, value: Math.max(10, (v / sides) * 100), color: ['#f43f5e', '#f59e0b', '#10b981', '#0ea5e9', '#8b5cf6', '#ec4899'][i % 6], display: String(v) })) },
        celebrate: true,
      };
    }

    case 'gen_random_num': {
      const mn = num('min', Number(p.min ?? 1));
      const mx = Math.max(mn, num('max', Number(p.max ?? 100)));
      const cnt = clamp(num('count', Number(p.count ?? 3)), 1, 20);
      const picks = Array.from({ length: cnt }, () => Math.floor(rand() * (mx - mn + 1)) + mn);
      return { primaryValue: picks.join(' · '), primaryLabel: `${cnt} random draw(s) from ${mn}–${mx}`, copyText: picks.join(', '), summary: 'Freshly shuffled on every Run click.', metrics: [{ label: 'Sum', value: String(picks.reduce((a, b) => a + b, 0)) }], visual: { type: 'none' }, celebrate: true };
    }

    case 'gen_password': {
      const len = clamp(num('length', Number(p.length ?? 16)), 4, 64);
      const prof = String(p.profile || '');
      const chars = prof.includes('PIN') ? '0123456789' : prof.includes('Digits') ? 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789' : 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*()-_=+';
      let pw = '';
      for (let k = 0; k < len; k++) pw += chars[Math.floor(rand() * chars.length)];
      const entropy = Math.round(len * Math.log2(chars.length));
      return { primaryValue: pw, primaryLabel: `${len} chars · ~${entropy} bits entropy`, copyText: pw, summary: 'Generated locally inside your browser.', metrics: [{ label: 'Length', value: String(len) }, { label: 'Entropy', value: `${entropy} bits` }], visual: { type: 'gauge', percent: clamp((entropy / 128) * 100, 15, 100), label: 'Strength', color: entropy >= 75 ? '#10b981' : '#f59e0b', valueText: `${entropy}b` }, celebrate: true };
    }

    case 'gen_picker': {
      const opts = str('items', 'Beach Sunset, Family Dinner, Movie Night').split(/[,\n]+/).map((s) => s.trim()).filter(Boolean);
      const shuffled = [...(opts.length ? opts : ['Option A', 'Option B'])].sort(() => rand() - 0.5);
      const count = clamp(Number(p.count || 1), 1, shuffled.length);
      const picked = shuffled.slice(0, count);
      return { primaryValue: picked.join(', '), primaryLabel: `${p.theme} winner(s)`, copyText: picked.join('\n'), summary: `Picked randomly from ${shuffled.length} choices.`, metrics: [{ label: 'Pool', value: String(shuffled.length) }], details: shuffled, visual: { type: 'none' }, celebrate: true };
    }

    case 'gen_prompt': {
      const pool = [
        'What small moment made you smile today?',
        'Which family photo brings back the warmest memory?',
        'What is one thing you are deeply grateful for right now?',
        'Describe a dream trip you want to take together next year.',
        'What song instantly takes you back to your wedding day?',
        'Share one proud milestone our son reached recently.',
        'What kind word can you send to someone you love tonight?',
        'What is your favorite Sunday morning ritual together?',
      ];
      const choice = pool[Math.floor(rand() * pool.length)];
      return { primaryValue: choice, primaryLabel: String(p.topic), copyText: choice, summary: 'Click Run Tool to draw another card.', metrics: [], visual: { type: 'none' }, celebrate: true };
    }

    case 'gen_barcode': {
      const code = str('code', String(p.defaultText || 'MV-2026'));
      const markup = buildCode39Svg(code);
      return { primaryValue: code.toUpperCase(), primaryLabel: `Code 39 SVG (${p.label})`, copyText: markup, summary: 'Crisp scannable Code-39 vector barcode ready to save or print.', metrics: [{ label: 'Format', value: 'Code 39' }], visual: { type: 'svg', markup, label: code.toUpperCase() } };
    }

    case 'gen_palette': {
      const cnt = clamp(num('count', Number(p.count ?? 5)), 3, 8);
      const baseHue = Math.floor(rand() * 360);
      const swatches = Array.from({ length: cnt }, (_, k) => ({
        hex: hslToHex(baseHue + k * Math.round(180 / cnt), 68 + Math.round(rand() * 20), 42 + (k % 3) * 14),
        label: `Color ${k + 1}`,
      }));
      return { primaryValue: `${cnt} Fresh Colors`, primaryLabel: `${p.mood} Palette`, copyText: swatches.map((s) => s.hex.toUpperCase()).join(', '), summary: 'Click Run Tool for a brand-new colorful combination.', metrics: swatches.map((s) => ({ label: s.label || '', value: s.hex.toUpperCase() })), visual: { type: 'swatches', colors: swatches }, celebrate: true };
    }

    case 'gen_border': {
      const text = str('text', 'Forever Cherished Memories');
      const w = clamp(Number(p.width || 28), 12, 64);
      const symMap: Record<string, string> = { Stars: '★', Hearts: '♥', Diamonds: '◆', Waves: '≈', Geometric: '■', Minimal: '─' };
      const sym = symMap[String(p.style)] || '✦';
      const line = sym.repeat(Math.max(8, Math.floor(w / 2)));
      const out = `${line}\n  ${text}\n${line}`;
      return { primaryValue: out, primaryLabel: `${p.style} decorative frame`, copyText: out, summary: 'Copyable Unicode divider for messages and albums.', metrics: [{ label: 'Width', value: String(w) }], visual: { type: 'none' } };
    }
  }
}
