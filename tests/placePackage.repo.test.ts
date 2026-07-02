import * as SQLite from 'expo-sqlite';
import { __setDbForTests } from '../src/db/database';
import { SCHEMA_SQL } from '../src/db/schema';
import { buildPlacePackage } from '../src/domain/placePackage';
import { importPlacePackage } from '../src/repositories/placePackage';
import { getPlace, getPlaceTags, listPlaces } from '../src/repositories/places';
import { listVisits } from '../src/repositories/visits';
import { Dish, Place, Visit } from '../src/domain/types';

beforeEach(() => {
  const d = SQLite.openDatabaseSync(':memory:');
  d.execSync(SCHEMA_SQL);
  __setDbForTests(d);
});

const place: Place = {
  id: 99, name: 'Da Mario', category: 'Pizzeria', address: null, city: 'Torino',
  notes: null, createdAt: '2026-01-01', toTry: false, favorite: false,
  blacklisted: false,
};
const visits: Visit[] = [
  { id: 1, placeId: 99, date: '2026-05-01', rating: 9, spend: 25, notes: null },
];
const dishes: Dish[] = [
  { id: 1, placeId: 99, visitId: 1, name: 'Margherita', price: 8, rating: 9, notes: null },
];

test('importPlacePackage creates place with visits, dishes and tags', async () => {
  const pkg = buildPlacePackage(place, visits, dishes, ['romantico']);
  const newId = await importPlacePackage(pkg);
  const p = await getPlace(newId);
  expect(p?.name).toBe('Da Mario');
  expect(p?.city).toBe('Torino');
  expect(await getPlaceTags(newId)).toEqual(['romantico']);
  const v = await listVisits(newId);
  expect(v).toHaveLength(1);
  expect(v[0].rating).toBe(9);
  const all = await listPlaces();
  expect(all[0].visitCount).toBe(1);
});
