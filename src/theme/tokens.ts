import { Platform, TextStyle, ViewStyle } from 'react-native';

/**
 * Design tokens — the single source of truth for spacing, radii, typography
 * and elevation. Screens and components should reference these instead of
 * hard-coding numbers, so the whole app moves on one consistent rhythm.
 *
 * Typography note: we intentionally do NOT set an explicit `fontFamily`. The
 * platform system face (SF Pro on iOS, Roboto on Android) is the most native,
 * professional choice, and leaving it unset keeps numeric `fontWeight` mapping
 * correct on Android. We tune scale, weight, line-height and tracking instead —
 * that is where consistency actually comes from.
 */

/** 4pt spacing scale. Use these for padding, gaps and margins everywhere. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** Corner radii. `pill` for fully rounded chips/badges. */
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/** Hairline border width, resolved once. */
export const hairline = Platform.select({ ios: 0.5, default: 1 }) as number;

/**
 * Type scale (base 15, ratio ~1.2). Each entry is a ready-to-spread TextStyle;
 * apply a color at the call site. Negative tracking on large text tightens the
 * optical spacing the way well-set product UIs do.
 */
export const type = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.5 },
  stat: { fontSize: 26, lineHeight: 30, fontWeight: '800', letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '700', letterSpacing: -0.2 },
  subtitle: { fontSize: 16, lineHeight: 22, fontWeight: '700', letterSpacing: -0.1 },
  bodyStrong: { fontSize: 15, lineHeight: 21, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400' },
  label: { fontSize: 13, lineHeight: 16, fontWeight: '600' },
  /** Section eyebrow: uppercase, tracked, muted — a clean product pattern. */
  overline: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  button: { fontSize: 15, lineHeight: 20, fontWeight: '700', letterSpacing: 0.2 },
} satisfies Record<string, TextStyle>;

/** Tabular figures — keeps numbers from jittering as they change. */
export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * Elevation presets. Dark UIs read depth mostly from a lighter surface, so the
 * shadow stays subtle; on Android `elevation` drives the native shadow.
 */
export function elevation(level: 0 | 1 | 2 | 3, shadowColor = '#000000'): ViewStyle {
  if (level === 0) return {};
  const map = {
    1: { elevation: 2, radius: 4, opacity: 0.1, y: 1 },
    2: { elevation: 4, radius: 10, opacity: 0.14, y: 3 },
    3: { elevation: 8, radius: 20, opacity: 0.2, y: 6 },
  } as const;
  const s = map[level];
  return {
    shadowColor,
    shadowOpacity: s.opacity,
    shadowRadius: s.radius,
    shadowOffset: { width: 0, height: s.y },
    elevation: s.elevation,
  };
}

/** Minimum touch target (a11y). */
export const touchTarget = 48;
