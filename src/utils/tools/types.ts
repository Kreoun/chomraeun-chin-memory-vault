export type ToolCategoryId =
  | 'units'
  | 'colors'
  | 'text'
  | 'math'
  | 'finance'
  | 'datetime'
  | 'developer'
  | 'photo'
  | 'health'
  | 'generators';

export interface ToolCategory {
  id: ToolCategoryId;
  name: string;
  nameKm: string;
  description: string;
  gradient: string;
  accentHex: string;
  softBgClass: string;
  textAccentClass: string;
  burstColors: string[];
  iconName:
    | 'Ruler'
    | 'Palette'
    | 'Type'
    | 'Calculator'
    | 'Wallet'
    | 'Clock'
    | 'Code2'
    | 'Camera'
    | 'HeartPulse'
    | 'Dices';
}

export type ToolInputType = 'number' | 'text' | 'textarea' | 'color' | 'date' | 'select' | 'range';

export interface ToolInputField {
  key: string;
  label: string;
  type: ToolInputType;
  defaultValue: string | number;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  unit?: string;
}

export type ToolEngineKind =
  | 'unit_convert'
  | 'color_convert'
  | 'color_harmony'
  | 'color_gradient'
  | 'color_contrast'
  | 'color_mix'
  | 'color_blind'
  | 'text_transform'
  | 'text_stats'
  | 'text_cipher'
  | 'text_codec'
  | 'text_template'
  | 'text_khmer'
  | 'math_percent'
  | 'math_geometry'
  | 'math_number'
  | 'math_stats'
  | 'math_trig'
  | 'math_base'
  | 'finance_currency'
  | 'finance_compound'
  | 'finance_loan'
  | 'finance_salary'
  | 'finance_retail'
  | 'finance_budget'
  | 'datetime_age'
  | 'datetime_diff'
  | 'datetime_add'
  | 'datetime_timezone'
  | 'datetime_anniversary'
  | 'datetime_unix'
  | 'dev_json'
  | 'dev_codec'
  | 'dev_hash'
  | 'dev_uuid'
  | 'dev_css'
  | 'dev_regex'
  | 'dev_svg'
  | 'dev_lookup'
  | 'photo_filter'
  | 'photo_aspect'
  | 'photo_print'
  | 'photo_exposure'
  | 'photo_vault_stats'
  | 'photo_caption'
  | 'health_bmi'
  | 'health_bmr'
  | 'health_macro'
  | 'health_pace'
  | 'health_hr'
  | 'health_sleep'
  | 'health_breath'
  | 'health_water'
  | 'gen_dice'
  | 'gen_random_num'
  | 'gen_password'
  | 'gen_picker'
  | 'gen_prompt'
  | 'gen_barcode'
  | 'gen_palette'
  | 'gen_border';

export interface ToolDefinition {
  id: string;
  index: number;
  name: string;
  description: string;
  categoryId: ToolCategoryId;
  engine: ToolEngineKind;
  params: Record<string, string | number | boolean>;
  keywords: string;
  accentHex: string;
  secondaryHex: string;
}

export interface ToolResultMetric {
  label: string;
  value: string;
  hint?: string;
}

export type ToolVisualPreview =
  | { type: 'none' }
  | { type: 'swatches'; colors: { hex: string; label?: string }[] }
  | { type: 'gradient'; css: string; label: string }
  | { type: 'contrast'; fg: string; bg: string; ratio: number; passAA: boolean; passAAA: boolean }
  | { type: 'bars'; items: { label: string; value: number; color: string; display: string }[] }
  | { type: 'photo_filter'; cssFilter: string; label: string; aspectRatio?: string }
  | { type: 'css_box'; style: Record<string, string>; label: string }
  | { type: 'svg'; markup: string; label: string }
  | { type: 'breath'; pattern: [number, number, number, number]; label: string }
  | { type: 'gauge'; percent: number; label: string; color: string; valueText: string };

export interface ToolRunResult {
  primaryValue: string;
  primaryLabel: string;
  copyText: string;
  summary: string;
  metrics: ToolResultMetric[];
  details?: string[];
  visual: ToolVisualPreview;
  celebrate?: boolean;
}
