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
