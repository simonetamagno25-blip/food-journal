import { DEFAULT_PREFS, parsePrefs } from '../src/prefs/prefs';

test('defaults: dashboard start, big cards, recent sort, euro', () => {
  expect(DEFAULT_PREFS).toEqual({
    startScreen: 'dashboard',
    compactList: false,
    sortOrder: 'recent',
    currency: '€',
  });
});

test('parses stored values', () => {
  expect(
    parsePrefs({
      startScreen: 'places',
      compactList: '1',
      sortOrder: 'rating',
      currency: '$',
    })
  ).toEqual({
    startScreen: 'places',
    compactList: true,
    sortOrder: 'rating',
    currency: '$',
  });
});

test('invalid or missing values fall back to defaults', () => {
  expect(
    parsePrefs({
      startScreen: 'nope',
      compactList: null,
      sortOrder: 'weird',
      currency: null,
    })
  ).toEqual(DEFAULT_PREFS);
});
