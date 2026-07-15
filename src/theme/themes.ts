export interface Palette {
  bg: string;
  /** Base card/panel surface. */
  surface: string;
  /** A second neutral layer for inputs, chips, insets. */
  surfaceAlt: string;
  /** Slightly raised surface for elevated cards (reads above `surface`). */
  elevated: string;
  text: string;
  textMuted: string;
  primary: string;
  /** Foreground on `primary`, auto-chosen for contrast (white or near-black). */
  primaryText: string;
  /** Low-intensity accent wash for soft chips / selected backgrounds. */
  primarySoft: string;
  border: string;
  /** A dimmer hairline for internal dividers. */
  divider: string;
  danger: string;
  success: string;
  warning: string;
  info: string;
  /** Shadow color for elevation() presets. */
  shadow: string;
  /** Scrim for modals / image backdrops. */
  overlay: string;
}

export type ThemeMode = 'dark' | 'light';

/** HSL (h 0-360, s/l 0-100) → sRGB 0-255. */
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const hp = h / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  let r = 0;
  let g = 0;
  let b = 0;
  if (hp >= 0 && hp < 1) [r, g, b] = [c, x, 0];
  else if (hp < 2) [r, g, b] = [x, c, 0];
  else if (hp < 3) [r, g, b] = [0, c, x];
  else if (hp < 4) [r, g, b] = [0, x, c];
  else if (hp < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const m = ln - c / 2;
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

/** WCAG relative luminance (0 dark → 1 light) from sRGB. */
function relLuminance(r: number, g: number, b: number): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Pick a legible foreground (near-black or white) for a given HSL fill. */
function onColorForHsl(h: number, s: number, l: number): string {
  const [r, g, b] = hslToRgb(h, s, l);
  // Threshold ~0.42 keeps white on mid accents but flips to dark on bright
  // hues (amber/lime/teal) where white would smear.
  return relLuminance(r, g, b) > 0.42 ? '#141416' : '#FFFFFF';
}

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
    const pSat = neutral ? 0 : 88;
    const pLight = neutral ? 64 : 60;
    return {
      // Near-black base so cards and the tab bar read clearly above it and the
      // whole app gains a more contemporary, higher-contrast feel.
      bg: hsl(16, 5),
      surface: hsl(14, 11),
      surfaceAlt: hsl(15, 15),
      // Tonal elevation must sit ABOVE surface — brightest of the neutral steps.
      elevated: hsl(14, 19),
      text: '#FFFFFF',
      textMuted: hsl(12, 63),
      primary: neutral ? 'hsl(0, 0%, 64%)' : hsl(88, 60),
      primaryText: onColorForHsl(h, pSat, pLight),
      primarySoft: neutral ? 'hsl(0, 0%, 22%)' : hsl(40, 22),
      border: hsl(12, 22),
      divider: hsl(10, 16),
      danger: '#F1656A',
      success: '#3DD68C',
      warning: '#E3B341',
      info: '#5B9DEF',
      shadow: '#000000',
      overlay: 'rgba(0, 0, 0, 0.66)',
    };
  }
  const pSat = neutral ? 0 : 80;
  const pLight = neutral ? 45 : 50;
  return {
    bg: hsl(40, 97),
    surface: '#FFFFFF',
    surfaceAlt: hsl(30, 94),
    elevated: '#FFFFFF',
    text: hsl(25, 9),
    textMuted: hsl(10, 44),
    primary: neutral ? 'hsl(0, 0%, 45%)' : hsl(80, 50),
    primaryText: onColorForHsl(h, pSat, pLight),
    primarySoft: neutral ? 'hsl(0, 0%, 93%)' : hsl(70, 94),
    border: hsl(20, 88),
    divider: hsl(18, 92),
    danger: '#DC3B40',
    success: '#1A7F52',
    warning: '#B5730B',
    info: '#2563C9',
    shadow: '#1A1205',
    overlay: 'rgba(0, 0, 0, 0.45)',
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

/** Rating badge color, red (1) → green (10). */
export function ratingColor(value: number | null): string {
  if (value == null) return '#6B6B73';
  const clamped = Math.max(1, Math.min(10, value));
  const hue = ((clamped - 1) / 9) * 120; // 0 red → 120 green
  return `hsl(${Math.round(hue)}, 65%, 45%)`;
}

/** Legible foreground for a rating badge fill (dark on bright greens/ambers). */
export function ratingTextColor(value: number | null): string {
  if (value == null) return '#FFFFFF';
  const clamped = Math.max(1, Math.min(10, value));
  const hue = ((clamped - 1) / 9) * 120;
  return onColorForHsl(hue, 65, 45);
}
