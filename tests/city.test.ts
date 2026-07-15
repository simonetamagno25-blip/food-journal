import { normalizeCity } from '../src/domain/city';

test('lowercase city is title-cased', () => {
  expect(normalizeCity('pordenone')).toBe('Pordenone');
});

test('uppercase and padded input is normalized', () => {
  expect(normalizeCity('  PORDENONE ')).toBe('Pordenone');
});

test('multi-word cities capitalize each word and collapse spaces', () => {
  expect(normalizeCity('san  vito al tagliamento')).toBe(
    'San Vito Al Tagliamento'
  );
});

test('empty or blank input becomes null', () => {
  expect(normalizeCity('')).toBeNull();
  expect(normalizeCity('   ')).toBeNull();
});
