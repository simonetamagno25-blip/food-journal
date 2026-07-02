// Developer-only helpers behind the hidden debug panel.
import { getDb } from '../db/database';
import { createPlace, setPlaceTags } from './places';
import { addVisit } from './visits';

const FAKE_NAMES = [
  'Trattoria', 'Osteria', 'Pizzeria', 'Bistrot', 'Locanda',
  'Taverna', 'Enoteca', 'Braceria', 'Paninoteca', 'Caffè',
];
const FAKE_CITIES = ['Pordenone', 'Udine', 'Trieste', 'Venezia', 'Treviso'];
const FAKE_CATEGORIES = ['Ristorante', 'Pizzeria', 'Pub', 'Bar'];
const FAKE_TAGS = ['romantico', 'pranzodilavoro', 'vegano', 'petfriendly'];

/** Insert n fake places, each with 1-3 visits, for testing. */
export async function seedTestData(n: number): Promise<void> {
  for (let i = 0; i < n; i++) {
    const placeId = await createPlace({
      name: `${FAKE_NAMES[i % FAKE_NAMES.length]} Test ${i + 1}`,
      category: FAKE_CATEGORIES[i % FAKE_CATEGORIES.length],
      address: null,
      city: FAKE_CITIES[i % FAKE_CITIES.length],
      notes: null,
      toTry: false,
      favorite: i % 7 === 0,
    });
    const visitCount = (i % 3) + 1;
    for (let v = 0; v < visitCount; v++) {
      const day = String(((i + v) % 27) + 1).padStart(2, '0');
      const month = String(((i + v) % 12) + 1).padStart(2, '0');
      await addVisit({
        placeId,
        date: `202${4 + ((i + v) % 3)}-${month}-${day}`,
        rating: (i % 10) + 1,
        spend: Math.round((10 + ((i * 7 + v * 13) % 40)) * 100) / 100,
        notes: null,
      });
    }
    if (i % 2 === 0) {
      await setPlaceTags(placeId, [FAKE_TAGS[i % FAKE_TAGS.length]]);
    }
  }
}

export interface DbDebugInfo {
  version: number;
  counts: Record<string, number>;
  integrity: string;
}

export async function getDbDebugInfo(): Promise<DbDebugInfo> {
  const db = getDb();
  const v = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );
  const counts: Record<string, number> = {};
  for (const table of ['places', 'visits', 'dishes', 'media', 'place_tags']) {
    const row = await db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM ${table}`
    );
    counts[table] = row?.n ?? 0;
  }
  const integ = await db.getFirstAsync<{ integrity_check: string }>(
    'PRAGMA integrity_check'
  );
  return {
    version: v?.user_version ?? 0,
    counts,
    integrity: integ?.integrity_check ?? 'unknown',
  };
}
