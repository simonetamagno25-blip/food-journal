import * as SQLite from 'expo-sqlite';
import { __setDbForTests } from '../src/db/database';
import { SCHEMA_SQL } from '../src/db/schema';
import {
  createPlace,
  getPlace,
  listPlaces,
  updatePlace,
  deletePlace,
} from '../src/repositories/places';

beforeEach(() => {
  const d = SQLite.openDatabaseSync(':memory:');
  d.execSync(SCHEMA_SQL);
  __setDbForTests(d);
});

test('create then read a place', async () => {
  const id = await createPlace({
    name: 'Da Mario',
    category: 'Pizzeria',
    address: null,
    city: 'Roma',
    notes: null,
    toTry: false,
    favorite: false,
  });
  const p = await getPlace(id);
  expect(p?.name).toBe('Da Mario');
  expect(p?.category).toBe('Pizzeria');
});

test('filter by category', async () => {
  await createPlace({
    name: 'A',
    category: 'Bar',
    address: null,
    city: 'Roma',
    notes: null,
    toTry: false,
    favorite: false,
  });
  await createPlace({
    name: 'B',
    category: 'Pizzeria',
    address: null,
    city: 'Milano',
    notes: null,
    toTry: false,
    favorite: false,
  });
  const r = await listPlaces({ category: 'Bar' });
  expect(r.map((p) => p.name)).toEqual(['A']);
});

test('favorite and toTry are stored and filterable', async () => {
  await createPlace({
    name: 'Fav', category: 'Bar', address: null, city: null, notes: null,
    toTry: false, favorite: true,
  });
  await createPlace({
    name: 'Wish', category: 'Bar', address: null, city: null, notes: null,
    toTry: true, favorite: false,
  });
  expect((await listPlaces({ favorite: true })).map((p) => p.name)).toEqual(['Fav']);
  expect((await listPlaces({ toTry: true })).map((p) => p.name)).toEqual(['Wish']);
  const all = await listPlaces();
  expect(all.find((p) => p.name === 'Fav')?.favorite).toBe(true);
  expect(all.find((p) => p.name === 'Wish')?.toTry).toBe(true);
});

test('updatePlace toggles favorite and toTry', async () => {
  const id = await createPlace({
    name: 'P', category: 'Bar', address: null, city: null, notes: null,
    toTry: false, favorite: false,
  });
  await updatePlace(id, { favorite: true, toTry: true });
  const p = await getPlace(id);
  expect(p?.favorite).toBe(true);
  expect(p?.toTry).toBe(true);
});

test('update and delete', async () => {
  const id = await createPlace({
    name: 'X',
    category: 'Altro',
    address: null,
    city: null,
    notes: null,
    toTry: false,
    favorite: false,
  });
  await updatePlace(id, { name: 'Y' });
  expect((await getPlace(id))?.name).toBe('Y');
  await deletePlace(id);
  expect(await getPlace(id)).toBeNull();
});
