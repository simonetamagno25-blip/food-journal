import {
  buildPlacePackage,
  parsePlacePackage,
  placePackageToText,
} from '../src/domain/placePackage';
import { Dish, Place, Visit } from '../src/domain/types';

const place: Place = {
  id: 7, name: 'Da Mario', category: 'Pizzeria', address: 'Via Roma 1',
  city: 'Torino', notes: 'Ottima pizza', createdAt: '2026-01-01',
  toTry: false, favorite: true, blacklisted: false,
};
const visits: Visit[] = [
  { id: 1, placeId: 7, date: '2026-05-01', rating: 9, spend: 25, notes: null },
  { id: 2, placeId: 7, date: '2026-06-10', rating: 8, spend: 30, notes: 'bis' },
];
const dishes: Dish[] = [
  { id: 1, placeId: 7, visitId: 1, name: 'Margherita', price: 8, rating: 9, notes: null },
];

test('build + parse round-trips a place package', () => {
  const pkg = buildPlacePackage(place, visits, dishes, ['romantico']);
  const parsed = parsePlacePackage(JSON.stringify(pkg));
  expect(parsed.place.name).toBe('Da Mario');
  expect(parsed.visits).toHaveLength(2);
  expect(parsed.dishes[0].name).toBe('Margherita');
  expect(parsed.tags).toEqual(['romantico']);
});

test('package does not leak local ids', () => {
  const pkg = buildPlacePackage(place, visits, dishes, []);
  expect((pkg.place as Record<string, unknown>).id).toBeUndefined();
  expect((pkg.visits[0] as Record<string, unknown>).id).toBeUndefined();
  expect((pkg.visits[0] as Record<string, unknown>).placeId).toBeUndefined();
});

test('parsePlacePackage rejects invalid json and wrong kind', () => {
  expect(() => parsePlacePackage('not json')).toThrow('Invalid place package');
  expect(() => parsePlacePackage('{"kind":"other"}')).toThrow(
    'Invalid place package'
  );
});

test('placePackageToText contains the key facts', () => {
  const pkg = buildPlacePackage(place, visits, dishes, ['romantico']);
  const text = placePackageToText(pkg);
  expect(text).toContain('Da Mario');
  expect(text).toContain('Pizzeria');
  expect(text).toContain('Torino');
  expect(text).toContain('8.5'); // avg rating of 9 and 8
  expect(text).toContain('#romantico');
  expect(text).toContain('Margherita');
});
