import * as SQLite from 'expo-sqlite';
import { __setDbForTests } from '../src/db/database';
import { SCHEMA_SQL } from '../src/db/schema';
import { createPlace } from '../src/repositories/places';
import { addVisit } from '../src/repositories/visits';
import {
  getDashboardData,
  localYMD,
  periodThreshold,
} from '../src/repositories/dashboard';

test('periodThreshold computes bounds', () => {
  const now = new Date('2026-07-15T12:00:00Z');
  expect(periodThreshold('all', now)).toBeNull();
  expect(periodThreshold('day', now)).toBe('2026-07-15');
  expect(periodThreshold('month', now)).toBe('2026-07-01');
  expect(periodThreshold('year', now)).toBe('2026-01-01');
});

test('getDashboardData filters visits by period', async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  d.execSync(SCHEMA_SQL);
  __setDbForTests(d);

  const p = await createPlace({
    name: 'P',
    category: 'Bar',
    address: null,
    city: null,
    notes: null,
    toTry: false,
    favorite: false,
  });
  // Local date, matching how periodThreshold computes "today".
  const today = localYMD(new Date());
  await addVisit({ placeId: p, date: '2000-01-01', rating: 4, spend: 10, notes: null });
  await addVisit({ placeId: p, date: today, rating: 8, spend: 20, notes: null });

  const all = await getDashboardData('all');
  expect(all.totalSpend).toBe(30);

  const day = await getDashboardData('day');
  expect(day.totalSpend).toBe(20);
  expect(day.places[0].avgRating).toBe(8);
});
