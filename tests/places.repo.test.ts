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
    avgPrice: 15,
    notes: null,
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
    avgPrice: 5,
    notes: null,
  });
  await createPlace({
    name: 'B',
    category: 'Pizzeria',
    address: null,
    city: 'Milano',
    avgPrice: 20,
    notes: null,
  });
  const r = await listPlaces({ category: 'Bar' });
  expect(r.map((p) => p.name)).toEqual(['A']);
});

test('update and delete', async () => {
  const id = await createPlace({
    name: 'X',
    category: 'Altro',
    address: null,
    city: null,
    avgPrice: null,
    notes: null,
  });
  await updatePlace(id, { name: 'Y' });
  expect((await getPlace(id))?.name).toBe('Y');
  await deletePlace(id);
  expect(await getPlace(id)).toBeNull();
});
