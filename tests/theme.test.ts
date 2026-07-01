import {
  buildPalette,
  DEFAULT_HUE,
  hexToHue,
  HUE_PRESETS,
  NEUTRAL_HUE,
  resolveInitialHue,
} from '../src/theme/themes';

test('dark palette is tinted by hue and stays dark', () => {
  const p = buildPalette('dark', 200);
  expect(p.bg).toBe('hsl(200, 22%, 8%)');
  expect(p.surface).toBe('hsl(200, 18%, 13%)');
  expect(p.primary).toBe('hsl(200, 85%, 58%)');
  expect(p.text).toBe('#FFFFFF');
  expect(p.danger).toBe('#E5484D');
});

test('light palette is tinted by hue and stays light', () => {
  const p = buildPalette('light', 30);
  expect(p.bg).toBe('hsl(30, 40%, 97%)');
  expect(p.surface).toBe('#FFFFFF');
  expect(p.primary).toBe('hsl(30, 80%, 50%)');
});

test('neutral hue produces a gray palette', () => {
  const p = buildPalette('dark', NEUTRAL_HUE);
  expect(p.bg).toBe('hsl(0, 0%, 8%)');
  expect(p.primary).toBe('hsl(0, 0%, 62%)');
});

test('hexToHue converts known accents', () => {
  expect(hexToHue('#FF6B3D')).toBe(14); // legacy default orange
  expect(hexToHue('#12A594')).toBe(173); // teal
  expect(hexToHue('#6B7280')).toBe(220); // slate (low sat but not gray)
  expect(hexToHue('#777777')).toBe(NEUTRAL_HUE); // pure gray
  expect(hexToHue('garbage')).toBe(DEFAULT_HUE);
});

test('resolveInitialHue prefers stored hue, falls back to legacy accent, then default', () => {
  expect(resolveInitialHue('200', null)).toBe(200);
  expect(resolveInitialHue('-1', null)).toBe(NEUTRAL_HUE);
  expect(resolveInitialHue('bogus', '#12A594')).toBe(173);
  expect(resolveInitialHue(null, '#12A594')).toBe(173);
  expect(resolveInitialHue(null, null)).toBe(DEFAULT_HUE);
  expect(resolveInitialHue('400', null)).toBe(DEFAULT_HUE); // out of range
});

test('HUE_PRESETS has 10 entries ending with neutral', () => {
  expect(HUE_PRESETS).toHaveLength(10);
  expect(HUE_PRESETS[0]).toBe(DEFAULT_HUE);
  expect(HUE_PRESETS[HUE_PRESETS.length - 1]).toBe(NEUTRAL_HUE);
});
