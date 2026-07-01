import * as SQLite from 'expo-sqlite';
import { __setDbForTests } from '../src/db/database';
import { SCHEMA_SQL } from '../src/db/schema';
import { createPlace } from '../src/repositories/places';
import { addVisit, listVisits, avgRating } from '../src/repositories/visits';

beforeEach(() => {
  const d = SQLite.openDatabaseSync(':memory:');
  d.execSync(SCHEMA_SQL);
  __setDbForTests(d);
});

test('average rating across visits', async () => {
  const p = await createPlace({
    name: 'P',
    category: 'Bar',
    address: null,
    city: null,
    avgPrice: null,
    notes: null,
  });
  await addVisit({ placeId: p, date: '2026-01-01', rating: 8, spend: 20, notes: null });
  await addVisit({ placeId: p, date: '2026-02-01', rating: 6, spend: 10, notes: null });
  expect(await avgRating(p)).toBe(7);
  expect((await listVisits(p))[0].date).toBe('2026-02-01');
});
