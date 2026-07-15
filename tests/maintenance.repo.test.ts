import * as SQLite from 'expo-sqlite';
import { __setDbForTests, getDb } from '../src/db/database';
import { SCHEMA_SQL } from '../src/db/schema';
import {
  cleanupOrphanMedia,
  listReferencedMediaPaths,
  resetAllData,
  vacuumDatabase,
} from '../src/repositories/maintenance';
import { createPlace, getPlace, setPlaceTags } from '../src/repositories/places';
import { addMedia, listMedia } from '../src/repositories/media';
import { addVisit } from '../src/repositories/visits';
import { addDish } from '../src/repositories/dishes';

beforeEach(() => {
  const d = SQLite.openDatabaseSync(':memory:');
  d.execSync(SCHEMA_SQL);
  __setDbForTests(d);
});

const base = {
  name: 'P', category: 'Bar', address: null, city: null, notes: null,
  toTry: false, favorite: false,
};

test('cleanupOrphanMedia removes rows pointing at missing places/dishes', async () => {
  const placeId = await createPlace(base);
  await addMedia({ placeId, dishId: null, kind: 'place_photo', path: 'file:/ok.jpg' });
  // Orphans: dangling place, dangling dish, no owner at all.
  const db = getDb();
  await db.runAsync(
    `INSERT INTO media (place_id, dish_id, kind, path) VALUES (999, NULL, 'place_photo', 'file:/orphan1.jpg')`
  );
  await db.runAsync(
    `INSERT INTO media (place_id, dish_id, kind, path) VALUES (NULL, 999, 'dish_photo', 'file:/orphan2.jpg')`
  );
  await db.runAsync(
    `INSERT INTO media (place_id, dish_id, kind, path) VALUES (NULL, NULL, 'place_photo', 'file:/orphan3.jpg')`
  );

  const removed = await cleanupOrphanMedia();
  expect(removed).toBe(3);
  const left = await listMedia({});
  expect(left.map((m) => m.path)).toEqual(['file:/ok.jpg']);
});

test('listReferencedMediaPaths returns every stored path', async () => {
  const placeId = await createPlace(base);
  await addMedia({ placeId, dishId: null, kind: 'place_photo', path: 'file:/a.jpg' });
  await addMedia({ placeId, dishId: null, kind: 'menu_photo', path: 'file:/b.jpg' });
  expect((await listReferencedMediaPaths()).sort()).toEqual([
    'file:/a.jpg',
    'file:/b.jpg',
  ]);
});

test('vacuumDatabase runs without error', async () => {
  await createPlace(base);
  await expect(vacuumDatabase()).resolves.toBeUndefined();
});

test('resetAllData empties every table', async () => {
  const placeId = await createPlace(base);
  await addVisit({ placeId, date: '2026-06-01', rating: 8, spend: 10, notes: null });
  await addDish({ placeId, visitId: null, name: 'D', price: null, rating: 8, notes: null });
  await addMedia({ placeId, dishId: null, kind: 'place_photo', path: 'file:/x.jpg' });
  await setPlaceTags(placeId, ['vegano']);

  await resetAllData();

  expect(await getPlace(placeId)).toBeNull();
  expect(await listMedia({})).toEqual([]);
  const db = getDb();
  for (const table of ['places', 'visits', 'dishes', 'media', 'place_tags']) {
    const row = await db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM ${table}`
    );
    expect(row?.n).toBe(0);
  }
});
