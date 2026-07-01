export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  border: string;
  danger: string;
}

export type ThemeMode = 'dark' | 'light';

export const dark: Palette = {
  bg: '#0E0E10',
  surface: '#1C1C1F',
  surfaceAlt: '#27272B',
  text: '#FFFFFF',
  textMuted: '#9A9AA2',
  primary: '#FF6B3D',
  primaryText: '#FFFFFF',
  border: '#2E2E33',
  danger: '#E5484D',
};

export const light: Palette = {
  bg: '#FAFAFB',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F1F3',
  text: '#131316',
  textMuted: '#6B6B73',
  primary: '#FF6B3D',
  primaryText: '#FFFFFF',
  border: '#E4E4E8',
  danger: '#E5484D',
};

export const palettes: Record<ThemeMode, Palette> = { dark, light };

/** Sentinel hue meaning "no tint" (gray palette). */
export const NEUTRAL_HUE = -1;
/** Hue of the historical default orange accent #FF6B3D. */
export const DEFAULT_HUE = 14;

/** Quick-pick hues (legacy accents converted); last entry is neutral gray. */
export const HUE_PRESETS: number[] = [
  14, // orange (default)
  358, // red
  336, // pink
  272, // purple
  226, // blue
  206, // sky
  173, // teal
  151, // green
  37, // amber
  NEUTRAL_HUE, // gray
];

/** Derive the full palette from a hue. User controls hue only; saturation
 * and lightness are fixed here to guarantee contrast. */
export function buildPalette(mode: ThemeMode, hue: number): Palette {
  const neutral = hue === NEUTRAL_HUE;
  const h = neutral ? 0 : Math.round(hue);
  const hsl = (sat: number, light: number) =>
    `hsl(${h}, ${neutral ? 0 : sat}%, ${light}%)`;
  if (mode === 'dark') {
    return {
      bg: hsl(22, 8),
      surface: hsl(18, 13),
      surfaceAlt: hsl(16, 17),
      text: '#FFFFFF',
      textMuted: hsl(8, 64),
      primary: neutral ? 'hsl(0, 0%, 62%)' : hsl(85, 58),
      primaryText: '#FFFFFF',
      border: hsl(14, 23),
      danger: '#E5484D',
    };
  }
  return {
    bg: hsl(40, 97),
    surface: '#FFFFFF',
    surfaceAlt: hsl(30, 94),
    text: hsl(25, 9),
    textMuted: hsl(10, 44),
    primary: neutral ? 'hsl(0, 0%, 45%)' : hsl(80, 50),
    primaryText: '#FFFFFF',
    border: hsl(20, 88),
    danger: '#E5484D',
  };
}

/** Hue of a #RRGGBB color; NEUTRAL_HUE for grays, DEFAULT_HUE if unparsable. */
export function hexToHue(hex: string): number {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return DEFAULT_HUE;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 0xff;
  const g = (n >> 8) & 0xff;
  const b = n & 0xff;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return NEUTRAL_HUE;
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (Math.round(h * 60) + 360) % 360;
}

/** Initial hue from AsyncStorage values (new key, legacy accent, or default). */
export function resolveInitialHue(
  storedHue: string | null,
  legacyAccent: string | null
): number {
  if (storedHue != null && storedHue.trim() !== '') {
    const v = Number(storedHue);
    if (Number.isFinite(v) && (v === NEUTRAL_HUE || (v >= 0 && v < 360))) {
      return Math.round(v);
    }
  }
  if (legacyAccent) return hexToHue(legacyAccent);
  return DEFAULT_HUE;
}

/** Accent colors the user can pick to personalize buttons/highlights. */
export const ACCENT_PRESETS: string[] = [
  '#FF6B3D', // orange (default)
  '#E5484D', // red
  '#E93D82', // pink
  '#8E4EC6', // purple
  '#3E63DD', // blue
  '#0091FF', // sky
  '#12A594', // teal
  '#30A46C', // green
  '#F5A623', // amber
  '#6B7280', // slate
];

export const DEFAULT_ACCENT = ACCENT_PRESETS[0];

/** Rating badge color, red (1) → green (10). */
export function ratingColor(value: number | null): string {
  if (value == null) return '#6B6B73';
  const clamped = Math.max(1, Math.min(10, value));
  const hue = ((clamped - 1) / 9) * 120; // 0 red → 120 green
  return `hsl(${Math.round(hue)}, 65%, 45%)`;
}
