import { localYMD, parseYMD } from '../src/domain/dates';

test('localYMD formats a local date as YYYY-MM-DD', () => {
  expect(localYMD(new Date(2026, 6, 2))).toBe('2026-07-02');
  expect(localYMD(new Date(2026, 0, 9))).toBe('2026-01-09');
});

test('parseYMD parses YYYY-MM-DD as a LOCAL date (roundtrip with localYMD)', () => {
  const d = parseYMD('2026-07-02')!;
  expect(d.getFullYear()).toBe(2026);
  expect(d.getMonth()).toBe(6);
  expect(d.getDate()).toBe(2);
  expect(localYMD(d)).toBe('2026-07-02');
});

test('parseYMD returns null for invalid input', () => {
  expect(parseYMD('')).toBeNull();
  expect(parseYMD('ciao')).toBeNull();
  expect(parseYMD('2026-13-40')).toBeNull();
});
