import { ToolDefinition } from './types';

function capExact(items: ToolDefinition[], count: number): ToolDefinition[] {
  return items.slice(0, count);
}

// ============================================================
// 6. DATE, TIME & MILESTONE PLANNERS (500 EXACT TOOLS)
// ============================================================
export const WORLD_ZONES: { code: string; city: string; offset: number }[] = [
  { code: 'ICT', city: 'Phnom Penh', offset: 7 },
  { code: 'UTC', city: 'London / UTC', offset: 0 },
  { code: 'EST', city: 'New York', offset: -5 },
  { code: 'CST', city: 'Chicago', offset: -6 },
  { code: 'MST', city: 'Denver', offset: -7 },
  { code: 'PST', city: 'Los Angeles', offset: -8 },
  { code: 'CET', city: 'Paris', offset: 1 },
  { code: 'EET', city: 'Cairo', offset: 2 },
  { code: 'MSK', city: 'Moscow', offset: 3 },
  { code: 'GST', city: 'Dubai', offset: 4 },
  { code: 'IST', city: 'Mumbai', offset: 5.5 },
  { code: 'SGT', city: 'Singapore', offset: 8 },
  { code: 'HKT', city: 'Hong Kong', offset: 8 },
  { code: 'JST', city: 'Tokyo', offset: 9 },
  { code: 'KST', city: 'Seoul', offset: 9 },
  { code: 'AEST', city: 'Sydney', offset: 10 },
];

export function buildDateTimeTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  let i = 1;

  // 240 World Timezone converters (16 × 15)
  for (const from of WORLD_ZONES) {
    for (const to of WORLD_ZONES) {
      if (from.city === to.city) continue;
      list.push({
        id: `dt-tz-${from.city.toLowerCase().replace(/[^a-z]+/g, '')}-${to.city.toLowerCase().replace(/[^a-z]+/g, '')}`,
        index: i++,
        name: `${from.city} → ${to.city} Time`,
        description: `Convert meeting or family call times from ${from.code} to ${to.code} with next-day indicator.`,
        categoryId: 'datetime',
        engine: 'datetime_timezone',
        params: { fromCity: from.city, toCity: to.city, fromOff: from.offset, toOff: to.offset },
        keywords: `time timezone world clock ${from.city} ${to.city} ${from.code} ${to.code}`,
        accentHex: '#0ea5e9',
        secondaryHex: '#6366f1',
      });
    }
  }

  // 60 Anniversary & Milestone trackers (Years 1–60)
  const annivNames: Record<number, string> = {
    1: 'Paper', 2: 'Cotton', 3: 'Leather', 4: 'Linen', 5: 'Wood', 6: 'Iron', 7: 'Copper', 8: 'Bronze',
    9: 'Pottery', 10: 'Tin', 11: 'Steel', 12: 'Silk', 13: 'Lace', 14: 'Ivory', 15: 'Crystal',
    20: 'China', 25: 'Silver', 30: 'Pearl', 35: 'Coral', 40: 'Ruby', 45: 'Sapphire', 50: 'Gold', 55: 'Emerald', 60: 'Diamond',
  };
  for (let yr = 1; yr <= 60; yr++) {
    const theme = annivNames[yr] || `Year ${yr} Milestone`;
    list.push({
      id: `dt-anniv-${yr}`,
      index: i++,
      name: `${yr}th Anniversary (${theme})`,
      description: `Countdown to your ${yr}th (${theme}) wedding milestone with total days, weeks, and hours.`,
      categoryId: 'datetime',
      engine: 'datetime_anniversary',
      params: { years: yr, theme },
      keywords: `wedding anniversary milestone ${yr} ${theme} countdown date`,
      accentHex: '#f43f5e',
      secondaryHex: '#f59e0b',
    });
  }

  // 80 Date Add / Subtract calculators
  const dayOffsets = [7, 10, 14, 21, 30, 45, 60, 90, 100, 120, 150, 180, 200, 270, 300, 365, 500, 730, 1000, 1825];
  for (const d of dayOffsets) {
    list.push({
      id: `dt-add-${d}`,
      index: i++,
      name: `Add ${d} Days to Date`,
      description: `Find the exact future date and weekday ${d} days from any chosen start date.`,
      categoryId: 'datetime',
      engine: 'datetime_add',
      params: { days: d, direction: 'add' },
      keywords: `add days date future calendar ${d} days planner`,
      accentHex: '#10b981',
      secondaryHex: '#06b6d4',
    });
    list.push({
      id: `dt-sub-${d}`,
      index: i++,
      name: `Subtract ${d} Days from Date`,
      description: `Look back exactly ${d} days from any date to find milestones or past memories.`,
      categoryId: 'datetime',
      engine: 'datetime_add',
      params: { days: d, direction: 'sub' },
      keywords: `subtract days past date history ${d} days`,
      accentHex: '#14b8a6',
      secondaryHex: '#3b82f6',
    });
    list.push({
      id: `dt-diff-milestone-${d}`,
      index: i++,
      name: `Days Between (${d}-Day Check)`,
      description: `Measure days, weeks, and months between two dates against a ${d}-day target.`,
      categoryId: 'datetime',
      engine: 'datetime_diff',
      params: { targetDays: d },
      keywords: `date difference between countdown ${d} days`,
      accentHex: '#8b5cf6',
      secondaryHex: '#ec4899',
    });
    list.push({
      id: `dt-age-focus-${d}`,
      index: i++,
      name: `Age & Life Counter (${d}d Horizon)`,
      description: `Calculate exact age in years, months, days, and next ${d}-day milestone.`,
      categoryId: 'datetime',
      engine: 'datetime_age',
      params: { horizonDays: d },
      keywords: `age birthday calculator days alive milestone ${d}`,
      accentHex: '#ec4899',
      secondaryHex: '#f43f5e',
    });
  }

  // 120 Unix Timestamp & Calendar utilities
  const unixModes = [
    { key: 'to_iso', name: 'Unix Timestamp to Date' },
    { key: 'to_unix', name: 'Date to Unix Timestamp' },
    { key: 'week_num', name: 'ISO Week Number Finder' },
    { key: 'leap_year', name: 'Leap Year Checker' },
    { key: 'day_of_year', name: 'Day of Year Progress' },
    { key: 'quarter', name: 'Calendar Quarter Finder' },
  ];
  for (let idx = 0; idx < 120; idx++) {
    const um = unixModes[idx % unixModes.length];
    const yearPreset = 2005 + Math.floor(idx / unixModes.length);
    list.push({
      id: `dt-unix-${um.key}-${yearPreset}`,
      index: i++,
      name: `${um.name} (${yearPreset})`,
      description: `Inspect ${um.name.toLowerCase()} with preset year ${yearPreset} and live copyable formats.`,
      categoryId: 'datetime',
      engine: 'datetime_unix',
      params: { mode: um.key, defaultYear: yearPreset },
      keywords: `unix timestamp calendar date week leap year ${um.name} ${yearPreset}`,
      accentHex: '#6366f1',
      secondaryHex: '#0ea5e9',
    });
  }

  return capExact(list, 500);
}

// ============================================================
// 7. DEVELOPER, CODE & SECURITY TOOLS (500 EXACT TOOLS)
// ============================================================
export function buildDeveloperTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  let i = 1;

  // 50 JSON tools
  const jsonOps = [
    'Prettify (2 Spaces)', 'Prettify (4 Spaces)', 'Minify JSON', 'Validate JSON Syntax',
    'Extract Top Keys', 'Count Nested Nodes', 'Sort Object Keys', 'Flatten to Dot Keys',
    'JSON to Query String', 'JSON to Env Lines',
  ];
  for (let idx = 0; idx < 50; idx++) {
    const op = jsonOps[idx % jsonOps.length];
    const presetLabels = ['Album Record', 'User Profile', 'API Payload', 'Theme Config', 'Checklist'];
    const pIdx = Math.floor(idx / jsonOps.length);
    list.push({
      id: `dev-json-${idx}`,
      index: i++,
      name: `JSON ${op} (${presetLabels[pIdx]})`,
      description: `Format, validate, minify, or transform JSON payloads locally in your browser.`,
      categoryId: 'developer',
      engine: 'dev_json',
      params: { mode: op, preset: pIdx },
      keywords: `json developer format validate minify keys ${op}`,
      accentHex: '#0ea5e9',
      secondaryHex: '#10b981',
    });
  }

  // 60 Codecs & JWT tools
  const devCodecs = [
    'Base64 Encode', 'Base64 Decode', 'URL Encode', 'URL Decode', 'HTML Entities Escape',
    'HTML Entities Unescape', 'JWT Payload Decode', 'Escape JS String', 'Query String Parser', 'CSS px → rem',
  ];
  for (let idx = 0; idx < 60; idx++) {
    const op = devCodecs[idx % devCodecs.length];
    const batch = Math.floor(idx / devCodecs.length) + 1;
    list.push({
      id: `dev-codec-${idx}`,
      index: i++,
      name: batch === 1 ? op : `${op} (Profile ${batch})`,
      description: `Fast client-side ${op.toLowerCase()} utility with instant copyable output.`,
      categoryId: 'developer',
      engine: 'dev_codec',
      params: { mode: op, profile: batch },
      keywords: `encode decode base64 url html jwt css rem developer ${op}`,
      accentHex: '#6366f1',
      secondaryHex: '#8b5cf6',
    });
  }

  // 50 Hash & Checksum tools
  const hashAlgos = ['DJB2 Hash', 'FNV-1a 32-bit', 'CRC32 Checksum', 'Simple Adler-32', 'Numeric Pin Hash'];
  for (let idx = 0; idx < 50; idx++) {
    const algo = hashAlgos[idx % hashAlgos.length];
    const seed = Math.floor(idx / hashAlgos.length);
    list.push({
      id: `dev-hash-${idx}`,
      index: i++,
      name: seed === 0 ? `${algo} Generator` : `${algo} (Salt #${seed})`,
      description: `Generate deterministic ${algo.toLowerCase()} checksums in hex and decimal instantly.`,
      categoryId: 'developer',
      engine: 'dev_hash',
      params: { algo, salt: seed === 0 ? '' : `v${seed}` },
      keywords: `hash checksum hex djb2 fnv crc32 security ${algo}`,
      accentHex: '#f59e0b',
      secondaryHex: '#ef4444',
    });
  }

  // 60 UUID / Token / Key Generators
  const idTypes = ['UUID v4', 'Short NanoID', 'API Token Hex', 'Order Reference', 'Session Key', 'Slug Token'];
  for (let idx = 0; idx < 60; idx++) {
    const t = idTypes[idx % idTypes.length];
    const count = [1, 3, 5, 10, 12, 15, 20, 25, 30, 50][Math.floor(idx / idTypes.length)];
    list.push({
      id: `dev-uuid-${idx}`,
      index: i++,
      name: `${t} Generator (×${count})`,
      description: `Generate ${count} cryptographically random ${t} values with one-click copy.`,
      categoryId: 'developer',
      engine: 'dev_uuid',
      params: { kind: t, count },
      keywords: `uuid guid nanoid token key random generate ${t}`,
      accentHex: '#10b981',
      secondaryHex: '#06b6d4',
    });
  }

  // 100 CSS Style Generators (Shadows, Glass, Radius, Borders, Filters)
  const cssModes = ['Soft Shadow', 'Neon Glow Shadow', 'Glassmorphism Card', 'Squircle Radius', '3D Button', 'Gradient Border', 'Crisp Hairline', 'Blur Backdrop', 'Text Shadow', 'Tilt Transform'];
  const cssColors = ['#f43f5e', '#f59e0b', '#10b981', '#0ea5e9', '#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#06b6d4'];
  for (let m = 0; m < cssModes.length; m++) {
    for (let c = 0; c < cssColors.length; c++) {
      list.push({
        id: `dev-css-${m}-${c}`,
        index: i++,
        name: `CSS ${cssModes[m]} #${c + 1}`,
        description: `Visual ${cssModes[m].toLowerCase()} preview in ${cssColors[c]} with copy-ready CSS snippet.`,
        categoryId: 'developer',
        engine: 'dev_css',
        params: { mode: cssModes[m], color: cssColors[c], strength: (c % 5) + 1 },
        keywords: `css generator style preview ${cssModes[m]} design frontend`,
        accentHex: cssColors[c],
        secondaryHex: cssColors[(c + 2) % cssColors.length],
      });
    }
  }

  // 80 RegEx Pattern Testers
  const regexDefs = [
    { name: 'Email Address', pattern: '[\\w.-]+@[\\w.-]+\\.\\w{2,}' },
    { name: 'URL / Website', pattern: 'https?:\\/\\/[\\w.-]+(?:\\.[\\w.-]+)+[/\\w._~:/?#[\\]@!$&\'()*+,;=-]*' },
    { name: 'IPv4 Address', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b' },
    { name: 'HEX Color Code', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b' },
    { name: 'ISO Date (YYYY-MM-DD)', pattern: '\\b\\d{4}-\\d{2}-\\d{2}\\b' },
    { name: 'Phone Number', pattern: '\\+?\\d[\\d\\s()-]{7,}\\d' },
    { name: 'Hashtag (#tag)', pattern: '#[\\w-]+' },
    { name: 'Digits Only', pattern: '\\d+' },
  ];
  for (let idx = 0; idx < 80; idx++) {
    const rd = regexDefs[idx % regexDefs.length];
    const flagSet = ['g', 'gi', 'gm', 'gim', 'g', 'gi', 'gm', 'gim', 'g', 'gi'][Math.floor(idx / regexDefs.length)];
    const modeLabel = ['Match List', 'Count Only', 'Highlight Check', 'First Match', 'Replace Preview', 'Unique Matches', 'Line Filter', 'CSV Export', 'Strict Check', 'Audit Mode'][Math.floor(idx / regexDefs.length)];
    list.push({
      id: `dev-regex-${idx}`,
      index: i++,
      name: `Regex: ${rd.name} (${modeLabel})`,
      description: `Test and inspect ${rd.name.toLowerCase()} matches live with flags /${flagSet}/.`,
      categoryId: 'developer',
      engine: 'dev_regex',
      params: { pattern: rd.pattern, flags: flagSet, label: rd.name },
      keywords: `regex pattern test validate match ${rd.name} ${modeLabel}`,
      accentHex: '#d946ef',
      secondaryHex: '#6366f1',
    });
  }

  // 50 SVG Shape & Wave Generators
  const svgKinds = ['Wave Divider', 'Layered Hills', 'Blob Accent', 'Badge Crest', 'Starburst Emblem'];
  for (let idx = 0; idx < 50; idx++) {
    const kind = svgKinds[idx % svgKinds.length];
    const c = cssColors[Math.floor(idx / svgKinds.length) % cssColors.length];
    list.push({
      id: `dev-svg-${idx}`,
      index: i++,
      name: `SVG ${kind} #${Math.floor(idx / svgKinds.length) + 1}`,
      description: `Generate crisp scalable SVG ${kind.toLowerCase()} markup ready to paste into your UI.`,
      categoryId: 'developer',
      engine: 'dev_svg',
      params: { kind, color: c, seed: idx + 1 },
      keywords: `svg vector graphic ${kind} generator css html`,
      accentHex: c,
      secondaryHex: cssColors[(idx + 3) % cssColors.length],
    });
  }

  // 50 HTTP Status & MIME / Reference Lookups
  const lookupCodes = [
    ['200', 'OK'], ['201', 'Created'], ['204', 'No Content'], ['301', 'Moved Permanently'], ['302', 'Found'],
    ['304', 'Not Modified'], ['400', 'Bad Request'], ['401', 'Unauthorized'], ['403', 'Forbidden'], ['404', 'Not Found'],
    ['405', 'Method Not Allowed'], ['408', 'Request Timeout'], ['409', 'Conflict'], ['413', 'Payload Too Large'], ['415', 'Unsupported Media'],
    ['422', 'Unprocessable Entity'], ['429', 'Too Many Requests'], ['500', 'Internal Server Error'], ['502', 'Bad Gateway'], ['503', 'Service Unavailable'],
    ['504', 'Gateway Timeout'], ['image/jpeg', 'JPEG Image'], ['image/png', 'PNG Image'], ['image/webp', 'WebP Image'], ['image/svg+xml', 'SVG Vector'],
    ['application/json', 'JSON Data'], ['application/pdf', 'PDF Document'], ['text/html', 'HTML Page'], ['text/css', 'CSS Stylesheet'], ['text/csv', 'CSV Table'],
    ['audio/mpeg', 'MP3 Audio'], ['audio/wav', 'WAV Audio'], ['video/mp4', 'MP4 Video'], ['video/webm', 'WebM Video'], ['application/zip', 'ZIP Archive'],
    ['font/woff2', 'WOFF2 Font'], ['text/plain', 'Plain Text'], ['text/markdown', 'Markdown'], ['application/xml', 'XML Data'], ['image/gif', 'GIF Animation'],
    ['* * * * *', 'Every Minute Cron'], ['0 * * * *', 'Hourly Cron'], ['0 0 * * *', 'Daily Midnight Cron'], ['0 9 * * 1-5', 'Weekday 9AM Cron'], ['0 0 * * 0', 'Weekly Sunday Cron'],
    ['0 0 1 * *', 'Monthly 1st Cron'], ['*/5 * * * *', 'Every 5 Min Cron'], ['*/15 * * * *', 'Every 15 Min Cron'], ['0 8,20 * * *', 'Twice Daily Cron'], ['0 0 1 1 *', 'Yearly Jan 1 Cron'],
  ];
  lookupCodes.forEach(([code, label], idx) => {
    list.push({
      id: `dev-lookup-${idx}`,
      index: i++,
      name: `Reference: ${code} — ${label}`,
      description: `Quick developer reference card explaining ${code} (${label}) usage and best practices.`,
      categoryId: 'developer',
      engine: 'dev_lookup',
      params: { code, label },
      keywords: `reference http status mime cron ${code} ${label} developer`,
      accentHex: '#475569',
      secondaryHex: '#0ea5e9',
    });
  });

  return capExact(list, 500);
}

// ============================================================
// 8. PHOTO, MEDIA & MEMORY VAULT STUDIO (500 EXACT TOOLS)
// ============================================================
export function buildPhotoTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  let i = 1;

  // 150 Live Photo Filter Studio presets (15 styles × 10 intensities)
  const filterStyles = [
    { name: 'Golden Hour', b: 108, c: 106, s: 128, sep: 18, h: -6, g: 0 },
    { name: 'Wedding Ivory', b: 112, c: 96, s: 88, sep: 10, h: 0, g: 0 },
    { name: 'Cinema Warm', b: 98, c: 118, s: 114, sep: 22, h: -4, g: 0 },
    { name: 'Classic Noir', b: 104, c: 128, s: 0, sep: 0, h: 0, g: 100 },
    { name: 'Pastel Dream', b: 112, c: 92, s: 112, sep: 6, h: 8, g: 0 },
    { name: 'Vivid Travel', b: 104, c: 114, s: 140, sep: 0, h: 0, g: 0 },
    { name: 'Film Vintage', b: 100, c: 105, s: 86, sep: 32, h: 0, g: 0 },
    { name: 'Sunset Rose', b: 106, c: 108, s: 122, sep: 12, h: -14, g: 0 },
    { name: 'Cool Breeze', b: 104, c: 106, s: 108, sep: 0, h: 16, g: 0 },
    { name: 'Deep Contrast', b: 96, c: 136, s: 110, sep: 0, h: 0, g: 0 },
    { name: 'Soft Matte', b: 110, c: 88, s: 94, sep: 8, h: 0, g: 0 },
    { name: 'Sepia Keepsake', b: 102, c: 104, s: 90, sep: 75, h: 0, g: 0 },
    { name: 'Tropical Pop', b: 106, c: 112, s: 148, sep: 0, h: 6, g: 0 },
    { name: 'Moody Evening', b: 86, c: 124, s: 94, sep: 8, h: -8, g: 0 },
    { name: 'Pure Portrait', b: 107, c: 102, s: 106, sep: 4, h: 0, g: 0 },
  ];
  for (const fs of filterStyles) {
    for (let lvl = 1; lvl <= 10; lvl++) {
      const pct = lvl * 10;
      list.push({
        id: `photo-filter-${fs.name.toLowerCase().replace(/\s+/g, '-')}-${pct}`,
        index: i++,
        name: `${fs.name} Filter (${pct}%)`,
        description: `Preview live ${fs.name.toLowerCase()} color grading directly on your Memory Vault photo and copy CSS.`,
        categoryId: 'photo',
        engine: 'photo_filter',
        params: {
          preset: fs.name,
          strength: pct,
          brightness: Math.round(100 + ((fs.b - 100) * pct) / 100),
          contrast: Math.round(100 + ((fs.c - 100) * pct) / 100),
          saturate: Math.round(100 + ((fs.s - 100) * pct) / 100),
          sepia: Math.round((fs.sep * pct) / 100),
          hue: Math.round((fs.h * pct) / 100),
          grayscale: Math.round((fs.g * pct) / 100),
        },
        keywords: `photo filter edit css color grade ${fs.name} wedding portrait`,
        accentHex: '#e11d48',
        secondaryHex: '#f59e0b',
      });
    }
  }

  // 100 Aspect Ratio & Crop Guides
  const ratios = [
    ['1:1', 1, 1, 'Square Post'], ['4:5', 4, 5, 'Instagram Portrait'], ['4:3', 4, 3, 'Classic Frame'],
    ['3:2', 3, 2, 'DSLR Photo'], ['16:9', 16, 9, 'Widescreen'], ['9:16', 9, 16, 'Story / Reel'],
    ['5:7', 5, 7, 'Table Frame'], ['8:10', 8, 10, 'Wall Print'], ['21:9', 21, 9, 'Cinema Banner'], ['2:3', 2, 3, 'Vertical Poster'],
  ];
  const widths = [640, 800, 1080, 1200, 1440, 1600, 1920, 2048, 2560, 3840];
  for (const [label, rw, rh, desc] of ratios) {
    for (const w of widths) {
      list.push({
        id: `photo-ar-${rw}x${rh}-${w}`,
        index: i++,
        name: `${desc} ${label} (${w}px)`,
        description: `Calculate exact pixel height, crop guide, and file footprint for ${label} at ${w}px wide.`,
        categoryId: 'photo',
        engine: 'photo_aspect',
        params: { rw, rh, label, width: w },
        keywords: `aspect ratio crop resize ${label} ${desc} ${w}px photo`,
        accentHex: '#0ea5e9',
        secondaryHex: '#8b5cf6',
      });
    }
  }

  // 80 Print DPI & Storage estimators
  const dpis = [72, 150, 240, 300, 600];
  const printSizes = ['4×6 in', '5×7 in', '8×10 in', '11×14 in', '12×18 in', '16×20 in', '18×24 in', '24×36 in', 'A4', 'A3', 'A2', 'Square 8×8', 'Square 12×12', 'Panoramic 10×30', 'Wallet 2×3', 'Postcard'];
  for (const ps of printSizes) {
    for (const dpi of dpis) {
      list.push({
        id: `photo-print-${ps.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${dpi}`,
        index: i++,
        name: `Print Guide: ${ps} @ ${dpi} DPI`,
        description: `Find required pixel dimensions, megapixels, and estimated JPG/PNG file size for printing.`,
        categoryId: 'photo',
        engine: 'photo_print',
        params: { sizeLabel: ps, dpi },
        keywords: `print dpi resolution megapixel photo album ${ps} ${dpi}`,
        accentHex: '#10b981',
        secondaryHex: '#06b6d4',
      });
    }
  }

  // 60 Exposure & Camera Calculators
  const evPresets = ['Bright Sunny', 'Golden Hour', 'Cloudy Daylight', 'Indoor Window', 'Wedding Reception', 'Candlelight / Night'];
  const isoPresets = [100, 200, 400, 800, 1600, 3200, 6400, 12800, 50, 25600];
  for (const scene of evPresets) {
    for (const iso of isoPresets) {
      list.push({
        id: `photo-ev-${scene.toLowerCase().replace(/[^a-z0-9]+/g, '')}-${iso}`,
        index: i++,
        name: `${scene} (ISO ${iso})`,
        description: `Recommended aperture, shutter speed, and Exposure Value (EV) guide for ${scene.toLowerCase()}.`,
        categoryId: 'photo',
        engine: 'photo_exposure',
        params: { scene, iso },
        keywords: `camera exposure ev iso aperture shutter photography ${scene}`,
        accentHex: '#f59e0b',
        secondaryHex: '#ec4899',
      });
    }
  }

  // 60 Live Memory Vault Analytics tools (computed from user's real photos!)
  const vaultCategories = ['All Memories', 'Wedding', 'Wife', 'Son', 'Family', 'Vacation'];
  const vaultMetrics = ['Category Breakdown', 'Top Liked Ranking', 'Voice Note Audit', 'Tag Cloud Summary', 'Favorites Ratio', 'Mood Distribution', 'Slideshow Pacing', 'Monthly Uploads', 'Storage Estimate', 'Caption Coverage'];
  for (const vc of vaultCategories) {
    for (const vm of vaultMetrics) {
      list.push({
        id: `photo-vault-${vc.toLowerCase().replace(/\s+/g, '-')}-${vm.toLowerCase().replace(/\s+/g, '-')}`,
        index: i++,
        name: `Vault ${vm} (${vc})`,
        description: `Live analytics computed directly from your CHOMRAEUN-CHIN Memory Vault photos.`,
        categoryId: 'photo',
        engine: 'photo_vault_stats',
        params: { scope: vc, metric: vm },
        keywords: `vault gallery stats analytics photos ${vc} ${vm}`,
        accentHex: '#f43f5e',
        secondaryHex: '#6366f1',
      });
    }
  }

  // 50 Social Caption & Hashtag builders
  const capTopics = ['Wedding Throwback', 'Wife Smile', 'Son Adventure', 'Family Dinner', 'Sunset Walk', 'Holiday Joy', 'Milestone Day', 'Travel Postcard', 'Weekend Coffee', 'Forever Love'];
  const capStyles = ['Romantic', 'Minimal', 'Joyful', 'Story', 'Bilingual EN/KM'];
  for (const tp of capTopics) {
    for (const st of capStyles) {
      list.push({
        id: `photo-cap-${tp.toLowerCase().replace(/\s+/g, '-')}-${st.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        index: i++,
        name: `Caption & Tags: ${tp} (${st})`,
        description: `Compose a polished photo caption paired with curated hashtags in one click.`,
        categoryId: 'photo',
        engine: 'photo_caption',
        params: { topic: tp, style: st },
        keywords: `caption hashtag social instagram album ${tp} ${st}`,
        accentHex: '#d946ef',
        secondaryHex: '#f43f5e',
      });
    }
  }

  return capExact(list, 500);
}

// ============================================================
// 9. HEALTH, FITNESS & FAMILY WELLNESS (500 EXACT TOOLS)
// ============================================================
export function buildHealthTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  let i = 1;

  // 60 BMI & Ideal Weight calculators
  const heights = [145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200];
  const bmiModes = ['Standard BMI', 'Healthy Weight Band', 'Child/Parent Check', 'Metric + Imperial', 'Goal Delta'];
  for (const h of heights) {
    for (const m of bmiModes) {
      list.push({
        id: `health-bmi-${h}-${m.toLowerCase().replace(/[^a-z0-9]+/g, '')}`,
        index: i++,
        name: `${m} (${h} cm)`,
        description: `Estimate BMI category and healthy target range pre-filled at ${h} cm height.`,
        categoryId: 'health',
        engine: 'health_bmi',
        params: { heightCm: h, weightKg: Math.round((h - 100) * 0.9), mode: m },
        keywords: `bmi weight height health fitness ${h}cm`,
        accentHex: '#10b981',
        secondaryHex: '#0ea5e9',
      });
    }
  }

  // 60 BMR & Daily Calorie (TDEE) tools
  const actLevels = [
    { key: '1.2', name: 'Sedentary Desk' },
    { key: '1.375', name: 'Light Exercise' },
    { key: '1.55', name: 'Moderate Active' },
    { key: '1.725', name: 'Very Active' },
    { key: '1.9', name: 'Athlete Daily' },
  ];
  const ages = [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 28];
  for (const al of actLevels) {
    for (const a of ages) {
      list.push({
        id: `health-bmr-${al.key}-${a}`,
        index: i++,
        name: `Daily Calories: ${al.name} (Age ${a})`,
        description: `Compute BMR and daily calorie balance using Mifflin-St Jeor formula.`,
        categoryId: 'health',
        engine: 'health_bmr',
        params: { activity: Number(al.key), activityName: al.name, age: a },
        keywords: `bmr tdee calorie energy nutrition ${al.name} age ${a}`,
        accentHex: '#f97316',
        secondaryHex: '#f59e0b',
      });
    }
  }

  // 60 Macro Splitters (10 diets × 6 calorie targets)
  const diets = [
    { name: 'Balanced', p: 30, c: 40, f: 30 },
    { name: 'High Protein', p: 40, c: 35, f: 25 },
    { name: 'Low Carb', p: 35, c: 20, f: 45 },
    { name: 'Mediterranean', p: 25, c: 45, f: 30 },
    { name: 'Athletic Carb', p: 25, c: 55, f: 20 },
    { name: 'Keto Focus', p: 25, c: 5, f: 70 },
    { name: 'Light Cut', p: 35, c: 40, f: 25 },
    { name: 'Lean Build', p: 30, c: 48, f: 22 },
    { name: 'Plant Balanced', p: 22, c: 53, f: 25 },
    { name: 'Family Everyday', p: 25, c: 50, f: 25 },
  ];
  const cals = [1400, 1600, 1800, 2000, 2400, 2800];
  for (const d of diets) {
    for (const cal of cals) {
      list.push({
        id: `health-macro-${d.name.toLowerCase().replace(/\s+/g, '-')}-${cal}`,
        index: i++,
        name: `${d.name} Macros (${cal} kcal)`,
        description: `Visual protein, carbs, and fat gram breakdown for ${cal} kcal/day.`,
        categoryId: 'health',
        engine: 'health_macro',
        params: { diet: d.name, p: d.p, c: d.c, f: d.f, calories: cal },
        keywords: `macros protein carbs fat nutrition ${d.name} ${cal}`,
        accentHex: '#14b8a6',
        secondaryHex: '#22c55e',
      });
    }
  }

  // 80 Running / Walking / Cycling Pace & Race predictors
  const races = [
    { name: '1K Sprint', km: 1 }, { name: '3K Fun Run', km: 3 }, { name: '5K Parkrun', km: 5 },
    { name: '10K Road Race', km: 10 }, { name: '15K Trail', km: 15 }, { name: 'Half Marathon', km: 21.0975 },
    { name: '30K Long Run', km: 30 }, { name: 'Full Marathon', km: 42.195 },
  ];
  const pacePresets = [4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 8.0, 9.0, 10.0];
  for (const rc of races) {
    for (const pp of pacePresets) {
      list.push({
        id: `health-pace-${rc.name.toLowerCase().replace(/\s+/g, '-')}-${String(pp).replace('.', '_')}`,
        index: i++,
        name: `${rc.name} @ ${pp}:00/km`,
        description: `Predict finish time, speed (km/h & mph), and split pacing for ${rc.name}.`,
        categoryId: 'health',
        engine: 'health_pace',
        params: { race: rc.name, km: rc.km, pace: pp },
        keywords: `run walk pace race finish time ${rc.name} km fitness`,
        accentHex: '#e11d48',
        secondaryHex: '#f97316',
      });
    }
  }

  // 60 Heart Rate Zones (Ages 18–77)
  for (let age = 18; age < 78; age++) {
    list.push({
      id: `health-hr-age-${age}`,
      index: i++,
      name: `Heart Rate Zones (Age ${age})`,
      description: `Estimate Zones 1–5 training BPM bands tailored for age ${age} with visual bars.`,
      categoryId: 'health',
      engine: 'health_hr',
      params: { age },
      keywords: `heart rate bpm zone cardio workout age ${age}`,
      accentHex: '#f43f5e',
      secondaryHex: '#ec4899',
    });
  }

  // 60 Sleep Cycle Calculators (Wake/Bed presets)
  for (let hr = 0; hr < 24; hr++) {
    const label = `${String(hr).padStart(2, '0')}:00`;
    list.push({
      id: `health-sleep-wake-${hr}`,
      index: i++,
      name: `Best Bedtime for ${label} Wake`,
      description: `Plan 90-minute sleep cycles to wake up refreshed at ${label}.`,
      categoryId: 'health',
      engine: 'health_sleep',
      params: { mode: 'wake', hour: hr },
      keywords: `sleep cycle bedtime wake refreshed ${label}`,
      accentHex: '#6366f1',
      secondaryHex: '#8b5cf6',
    });
    if (list.length < 440) {
      list.push({
        id: `health-sleep-bed-${hr}`,
        index: i++,
        name: `Wake Time from ${label} Bed`,
        description: `Calculate ideal alarm windows if you fall asleep around ${label}.`,
        categoryId: 'health',
        engine: 'health_sleep',
        params: { mode: 'bed', hour: hr },
        keywords: `sleep alarm wake cycle bedtime ${label}`,
        accentHex: '#3b82f6',
        secondaryHex: '#a855f7',
      });
    }
  }
  while (list.length < 380) {
    list.push({
      id: `health-sleep-extra-${list.length}`,
      index: i++,
      name: `Power Nap Timer (${(list.length % 4) * 15 + 15} min)`,
      description: `Optimal wake window calculator for restorative daytime naps.`,
      categoryId: 'health',
      engine: 'health_sleep',
      params: { mode: 'nap', minutes: (list.length % 4) * 15 + 15 },
      keywords: `nap sleep energy rest timer`,
      accentHex: '#6366f1',
      secondaryHex: '#06b6d4',
    });
  }

  // 60 Guided Animated Breathing Patterns
  const breathPatterns: { name: string; p: [number, number, number, number] }[] = [
    { name: 'Box Breathing', p: [4, 4, 4, 4] },
    { name: '4-7-8 Calm Sleep', p: [4, 7, 8, 0] },
    { name: 'Coherent Balance', p: [5, 0, 5, 0] },
    { name: 'Morning Energy', p: [4, 2, 4, 0] },
    { name: 'Stress Relief', p: [4, 4, 6, 2] },
    { name: 'Deep Focus', p: [6, 2, 6, 2] },
  ];
  for (let idx = 0; idx < 60; idx++) {
    const bp = breathPatterns[idx % breathPatterns.length];
    const rounds = Math.floor(idx / breathPatterns.length) + 1;
    list.push({
      id: `health-breath-${idx}`,
      index: i++,
      name: `${bp.name} (${rounds} min)`,
      description: `Animated breathing guide (${bp.p.join('-')}s rhythm) for calm focus and relaxation.`,
      categoryId: 'health',
      engine: 'health_breath',
      params: { patternName: bp.name, p0: bp.p[0], p1: bp.p[1], p2: bp.p[2], p3: bp.p[3], minutes: rounds },
      keywords: `breathing calm stress mindfulness meditation ${bp.name}`,
      accentHex: '#06b6d4',
      secondaryHex: '#10b981',
    });
  }

  // 60 Hydration & Water Intake calculators
  const hydWeights = [40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110];
  const climates = ['Temperate', 'Warm Tropical', 'Exercise Day', 'Dry Indoor'];
  for (const w of hydWeights) {
    for (const c of climates) {
      list.push({
        id: `health-water-${w}-${c.toLowerCase().replace(/\s+/g, '-')}`,
        index: i++,
        name: `Water Goal: ${w} kg (${c})`,
        description: `Calculate daily liters and cup reminders for ${w} kg in ${c.toLowerCase()} conditions.`,
        categoryId: 'health',
        engine: 'health_water',
        params: { weightKg: w, climate: c },
        keywords: `water hydration drink daily cups ${w}kg ${c}`,
        accentHex: '#0ea5e9',
        secondaryHex: '#14b8a6',
      });
    }
  }

  return capExact(list, 500);
}

// ============================================================
// 10. GENERATORS, FUN & RANDOMIZERS (500 EXACT TOOLS)
// ============================================================
export function buildGeneratorTools(): ToolDefinition[] {
  const list: ToolDefinition[] = [];
  let i = 1;

  // 80 Dice Rollers (8 die types × 10 counts)
  const diceSides = [4, 6, 8, 10, 12, 20, 30, 100];
  for (const sides of diceSides) {
    for (let cnt = 1; cnt <= 10; cnt++) {
      list.push({
        id: `gen-dice-${cnt}d${sides}`,
        index: i++,
        name: `Roll ${cnt}d${sides} Dice`,
        description: `Roll ${cnt} animated ${sides}-sided dice with sum, average, and distribution bars.`,
        categoryId: 'generators',
        engine: 'gen_dice',
        params: { count: cnt, sides },
        keywords: `dice roll random game ${cnt}d${sides} boardgame`,
        accentHex: '#f59e0b',
        secondaryHex: '#f43f5e',
      });
    }
  }

  // 60 Random Number Pickers
  const ranges = [
    [1, 10], [1, 20], [1, 50], [1, 100], [1, 500], [1, 1000],
    [10, 99], [100, 999], [1000, 9999], [0, 1], [1, 6], [1, 49],
  ];
  const pickCounts = [1, 3, 5, 6, 10];
  for (const [min, max] of ranges) {
    for (const c of pickCounts) {
      list.push({
        id: `gen-num-${min}-${max}-x${c}`,
        index: i++,
        name: `Random Numbers ${min}–${max} (×${c})`,
        description: `Pick ${c} lucky random numbers between ${min} and ${max} with colorful burst.`,
        categoryId: 'generators',
        engine: 'gen_random_num',
        params: { min, max, count: c },
        keywords: `random number lottery picker ${min} ${max}`,
        accentHex: '#8b5cf6',
        secondaryHex: '#06b6d4',
      });
    }
  }

  // 60 Password & Passphrase Generators
  const pwLengths = [8, 10, 12, 14, 16, 20, 24, 32, 40, 48, 64, 18];
  const pwProfiles = ['Strong Mixed', 'Letters & Digits', 'Memorable Words', 'Digits PIN', 'Symbols Extra'];
  for (const len of pwLengths) {
    for (const prof of pwProfiles) {
      list.push({
        id: `gen-pw-${len}-${prof.toLowerCase().replace(/[^a-z]+/g, '')}`,
        index: i++,
        name: `${prof} Password (${len} chars)`,
        description: `Create a secure browser-generated ${prof.toLowerCase()} password with entropy estimate.`,
        categoryId: 'generators',
        engine: 'gen_password',
        params: { length: len, profile: prof },
        keywords: `password pin passphrase security generator ${len} ${prof}`,
        accentHex: '#10b981',
        secondaryHex: '#6366f1',
      });
    }
  }

  // 60 Choice / Name / Decision Pickers
  const pickerThemes = [
    'Dinner Menu Picker', 'Family Movie Picker', 'Weekend Trip Picker', 'Chore Spinner', 'Team Splitter',
    'Coin Flip (Multi)', 'Yes / No Oracle', 'Gift Idea Picker', 'Date Night Picker', 'Bedtime Story Picker',
    'Kid Activity Picker', 'Music Mood Picker',
  ];
  const pickerCounts = [1, 2, 3, 5, 10];
  for (const pt of pickerThemes) {
    for (const pc of pickerCounts) {
      list.push({
        id: `gen-pick-${pt.toLowerCase().replace(/[^a-z]+/g, '')}-${pc}`,
        index: i++,
        name: `${pt} (×${pc})`,
        description: `Shuffle custom options or built-in family lists and pick ${pc} winner(s) with flair.`,
        categoryId: 'generators',
        engine: 'gen_picker',
        params: { theme: pt, count: pc },
        keywords: `picker spinner wheel decision random family ${pt}`,
        accentHex: '#ec4899',
        secondaryHex: '#f59e0b',
      });
    }
  }

  // 60 Family Prompts, Trivia & Gratitude Generators
  const promptTopics = [
    'Gratitude Reflection', 'Wedding Memory', 'Conversation Starter', 'Kindness Challenge',
    'Son Curiosity Question', 'Photo Scavenger Hunt', 'Travel Bucket Idea', 'Affirmation Quote',
    'Date Question', 'Journal Opener',
  ];
  for (let idx = 0; idx < 60; idx++) {
    const pt = promptTopics[idx % promptTopics.length];
    const pack = Math.floor(idx / promptTopics.length) + 1;
    list.push({
      id: `gen-prompt-${idx}`,
      index: i++,
      name: `${pt} Pack #${pack}`,
      description: `Spark meaningful moments with randomized ${pt.toLowerCase()} cards.`,
      categoryId: 'generators',
      engine: 'gen_prompt',
      params: { topic: pt, pack },
      keywords: `prompt question family fun reflection journal ${pt}`,
      accentHex: '#f43f5e',
      secondaryHex: '#a855f7',
    });
  }

  // 60 Real Code 39 SVG Barcode Generators
  const barcodeLabels = [
    'Album Label', 'Gift Tag', 'Storage Box', 'Book Spine', 'Event Ticket', 'Inventory Code',
  ];
  for (let idx = 0; idx < 60; idx++) {
    const bl = barcodeLabels[idx % barcodeLabels.length];
    const codeSeed = 100 + idx * 7;
    list.push({
      id: `gen-barcode-${idx}`,
      index: i++,
      name: `Barcode SVG: ${bl} #${codeSeed}`,
      description: `Generate a crisp real Code-39 SVG barcode for ${bl.toLowerCase()} labels and printouts.`,
      categoryId: 'generators',
      engine: 'gen_barcode',
      params: { defaultText: `MV-${codeSeed}`, label: bl },
      keywords: `barcode svg code39 print label generator ${bl}`,
      accentHex: '#0ea5e9',
      secondaryHex: '#475569',
    });
  }

  // 60 Random Aesthetic Palette Generators
  const moods = ['Candy', 'Sunset', 'Ocean', 'Forest', 'Pastel', 'Jewel', 'Earth', 'Berry', 'Citrus', 'Aurora'];
  for (const m of moods) {
    for (let cnt = 3; cnt <= 8; cnt++) {
      list.push({
        id: `gen-pal-${m.toLowerCase()}-${cnt}`,
        index: i++,
        name: `Random ${m} Palette (${cnt} colors)`,
        description: `Generate harmonious random ${m.toLowerCase()}-toned palettes with copyable HEX arrays.`,
        categoryId: 'generators',
        engine: 'gen_palette',
        params: { mood: m, count: cnt },
        keywords: `random color palette aesthetic ${m} ${cnt} design`,
        accentHex: '#d946ef',
        secondaryHex: '#f97316',
      });
    }
  }

  // 60 Unicode Divider & Frame Builders
  const frameStyles = ['Stars', 'Hearts', 'Diamonds', 'Waves', 'Geometric', 'Minimal'];
  const frameWidths = [16, 20, 24, 28, 32, 36, 40, 48, 56, 64];
  for (const fs of frameStyles) {
    for (const fw of frameWidths) {
      list.push({
        id: `gen-border-${fs.toLowerCase()}-${fw}`,
        index: i++,
        name: `${fs} Text Frame (${fw}w)`,
        description: `Wrap headings, vows, or bios in decorative ${fs.toLowerCase()} Unicode borders.`,
        categoryId: 'generators',
        engine: 'gen_border',
        params: { style: fs, width: fw },
        keywords: `frame border divider unicode text decorate ${fs}`,
        accentHex: '#a855f7',
        secondaryHex: '#ec4899',
      });
    }
  }

  return capExact(list, 500);
}
