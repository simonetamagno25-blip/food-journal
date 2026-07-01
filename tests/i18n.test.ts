import { t, DICT } from '../src/i18n/strings';

test('translates known keys in both languages', () => {
  expect(t('it', 'addPlace')).toBe(DICT.it.addPlace);
  expect(t('en', 'addPlace')).toBe(DICT.en.addPlace);
  expect(DICT.it.addPlace).not.toBe(DICT.en.addPlace);
});

test('falls back to key when missing', () => {
  expect(t('it', '__missing__')).toBe('__missing__');
});
