import * as SQLite from 'expo-sqlite';
import { __setDbForTests } from '../src/db/database';
import { SCHEMA_SQL } from '../src/db/schema';
import { getDbDebugInfo, seedTestData } from '../src/repositories/debug';
import { listPlaces } from '../src/repositories/places';

beforeEach(() => {
  const d = SQLite.openDatabaseSync(':memory:');
  d.execSync(SCHEMA_SQL);
  d.execSync('PRAGMA user_version = 2');
  __setDbForTests(d);
});

test('seedTestData creates the requested number of places with visits', async () => {
  await seedTestData(5);
  const places = await listPlaces();
  expect(places).toHaveLength(5);
  expect(new Set(places.map((p) => p.name)).size).toBe(5);
  for (const p of places) {
    expect(p.visitCount).toBeGreaterThanOrEqual(1);
  }
});

test('getDbDebugInfo reports version, row counts and integrity', async () => {
  await seedTestData(3);
  const info = await getDbDebugInfo();
  expect(info.version).toBe(2);
  expect(info.counts.places).toBe(3);
  expect(info.counts.visits).toBeGreaterThanOrEqual(3);
  expect(info.integrity).toBe('ok');
});
