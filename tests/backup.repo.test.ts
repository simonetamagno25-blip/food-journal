import * as SQLite from 'expo-sqlite';
import { __setDbForTests } from '../src/db/database';
import { SCHEMA_SQL } from '../src/db/schema';
import { loadBackup, restoreBackup } from '../src/repositories/backup';
import {
  createPlace,
  getPlace,
  getPlaceTags,
  setPlaceTags,
} from '../src/repositories/places';

function freshDb() {
  const d = SQLite.openDatabaseSync(':memory:');
  d.execSync(SCHEMA_SQL);
  __setDbForTests(d);
}

test('backup round-trip preserves tags and blacklisted', async () => {
  freshDb();
  const id = await createPlace({
    name: 'MaiPiu', category: 'Bar', address: null, city: null, notes: null,
    toTry: false, favorite: false, blacklisted: true,
  });
  await setPlaceTags(id, ['romantico', 'vegano']);

  const b = await loadBackup();
  expect(b.places[0].blacklisted).toBe(true);
  expect(b.placeTags).toEqual([{ placeId: id, tags: ['romantico', 'vegano'] }]);

  freshDb();
  await restoreBackup(b);
  const p = await getPlace(id);
  expect(p?.blacklisted).toBe(true);
  expect(await getPlaceTags(id)).toEqual(['romantico', 'vegano']);
});
