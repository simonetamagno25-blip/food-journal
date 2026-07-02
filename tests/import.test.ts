import { parseBackup } from '../src/domain/import';
import { toJson } from '../src/domain/export';

const b: any = { version: 1, places: [], visits: [], dishes: [], media: [] };

test('parses valid backup', () => {
  expect(parseBackup(toJson(b)).version).toBe(1);
});

test('rejects bad json', () => {
  expect(() => parseBackup('{"nope":true}')).toThrow('Invalid backup');
});

test('legacy backup without flags imports with false defaults', () => {
  const legacy = JSON.stringify({
    version: 1,
    places: [{ id: 1, name: 'Old', category: 'Bar', address: null, city: null, notes: null, createdAt: '2026-01-01' }],
    visits: [], dishes: [], media: [],
  });
  const b = parseBackup(legacy);
  expect(b.places[0].toTry).toBe(false);
  expect(b.places[0].favorite).toBe(false);
  expect(b.places[0].blacklisted).toBe(false);
  expect(b.placeTags).toEqual([]);
});

test('backup with tags and blacklisted round-trips through parse', () => {
  const raw = JSON.stringify({
    version: 1,
    places: [{ id: 1, name: 'X', category: 'Bar', address: null, city: null, notes: null, createdAt: '2026-01-01', toTry: false, favorite: false, blacklisted: true }],
    visits: [], dishes: [], media: [],
    placeTags: [{ placeId: 1, tags: ['romantico', 'vegano'] }],
  });
  const b = parseBackup(raw);
  expect(b.places[0].blacklisted).toBe(true);
  expect(b.placeTags).toEqual([{ placeId: 1, tags: ['romantico', 'vegano'] }]);
});
