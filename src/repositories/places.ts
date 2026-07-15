import { getDb } from '../db/database';
import { Place, PlaceFilter, PlaceWithRating } from '../domain/types';

type PlaceRow = {
  id: number;
  name: string;
  category: string;
  address: string | null;
  city: string | null;
  notes: string | null;
  created_at: string;
  to_try: number;
  favorite: number;
  blacklisted: number;
  currency: string | null;
};

function mapPlace(r: PlaceRow): Place {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    address: r.address,
    city: r.city,
    notes: r.notes,
    createdAt: r.created_at,
    toTry: r.to_try === 1,
    favorite: r.favorite === 1,
    blacklisted: r.blacklisted === 1,
    currency: r.currency ?? null,
  };
}

export async function createPlace(
  input: Omit<Place, 'id' | 'createdAt' | 'blacklisted' | 'currency'> & {
    blacklisted?: boolean;
    currency?: string | null;
  }
): Promise<number> {
  const db = getDb();
  const createdAt = new Date().toISOString();
  const res = await db.runAsync(
    `INSERT INTO places (name, category, address, city, notes, created_at, to_try, favorite, blacklisted, currency)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.name, input.category, input.address, input.city, input.notes,
     createdAt, input.toTry ? 1 : 0, input.favorite ? 1 : 0,
     input.blacklisted ? 1 : 0, input.currency ?? null]
  );
  return res.lastInsertRowId;
}

export async function getPlace(id: number): Promise<Place | null> {
  const db = getDb();
  const row = await db.getFirstAsync<PlaceRow>(
    `SELECT id, name, category, address, city, notes, created_at, to_try, favorite, blacklisted, currency
     FROM places WHERE id = ?`,
    [id]
  );
  return row ? mapPlace(row) : null;
}

export async function updatePlace(
  id: number,
  input: Partial<Omit<Place, 'id' | 'createdAt'>>
): Promise<void> {
  const db = getDb();
  const cols: string[] = [];
  const vals: (string | number | null)[] = [];
  const map: Record<string, string> = {
    name: 'name',
    category: 'category',
    address: 'address',
    city: 'city',
    notes: 'notes',
    toTry: 'to_try',
    favorite: 'favorite',
    blacklisted: 'blacklisted',
    currency: 'currency',
  };
  for (const [key, col] of Object.entries(map)) {
    if (key in input) {
      const raw = (input as Record<string, unknown>)[key];
      cols.push(`${col} = ?`);
      vals.push(
        typeof raw === 'boolean'
          ? raw
            ? 1
            : 0
          : ((raw as string | number | null) ?? null)
      );
    }
  }
  if (cols.length === 0) return;
  vals.push(id);
  await db.runAsync(`UPDATE places SET ${cols.join(', ')} WHERE id = ?`, vals);
}

export async function deletePlace(id: number): Promise<void> {
  const db = getDb();
  await db.runAsync(`DELETE FROM visits WHERE place_id = ?`, [id]);
  await db.runAsync(`DELETE FROM dishes WHERE place_id = ?`, [id]);
  await db.runAsync(`DELETE FROM media WHERE place_id = ?`, [id]);
  await db.runAsync(`DELETE FROM place_tags WHERE place_id = ?`, [id]);
  await db.runAsync(`DELETE FROM places WHERE id = ?`, [id]);
}

/** Trim, lowercase, strip a leading '#', dedupe, drop empties. */
export function normalizeTags(tags: string[]): string[] {
  const out: string[] = [];
  for (const raw of tags) {
    const t = raw.trim().replace(/^#/, '').toLowerCase();
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

export async function setPlaceTags(
  placeId: number,
  tags: string[]
): Promise<void> {
  const db = getDb();
  await db.runAsync(`DELETE FROM place_tags WHERE place_id = ?`, [placeId]);
  for (const tag of normalizeTags(tags)) {
    await db.runAsync(`INSERT INTO place_tags (place_id, tag) VALUES (?, ?)`, [
      placeId,
      tag,
    ]);
  }
}

export async function getPlaceTags(placeId: number): Promise<string[]> {
  const db = getDb();
  const rows = await db.getAllAsync<{ tag: string }>(
    `SELECT tag FROM place_tags WHERE place_id = ? ORDER BY rowid`,
    [placeId]
  );
  return rows.map((r) => r.tag);
}

export async function listAllTags(): Promise<string[]> {
  const db = getDb();
  const rows = await db.getAllAsync<{ tag: string }>(
    `SELECT DISTINCT tag FROM place_tags ORDER BY tag`
  );
  return rows.map((r) => r.tag);
}

type PlaceRatingRow = PlaceRow & {
  avgRating: number | null;
  visitCount: number;
  avgSpend: number | null;
  totalSpend: number | null;
};

export type PlaceSort = 'recent' | 'rating' | 'alpha';

const ORDER_BY: Record<PlaceSort, string> = {
  recent: 'p.created_at DESC',
  rating: 'avgRating IS NULL, avgRating DESC, p.name COLLATE NOCASE ASC',
  alpha: 'p.name COLLATE NOCASE ASC',
};

export async function listPlaces(
  f: PlaceFilter = {},
  sort: PlaceSort = 'recent'
): Promise<PlaceWithRating[]> {
  const db = getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (f.search) {
    where.push(`p.name LIKE ?`);
    params.push(`%${f.search}%`);
  }
  if (f.category) {
    where.push(`p.category = ?`);
    params.push(f.category);
  }
  if (f.city) {
    where.push(`p.city = ? COLLATE NOCASE`);
    params.push(f.city);
  }
  if (f.favorite) where.push(`p.favorite = 1`);
  if (f.toTry) where.push(`p.to_try = 1`);
  if (f.blacklisted) where.push(`p.blacklisted = 1`);
  if (f.tag) {
    where.push(
      `EXISTS (SELECT 1 FROM place_tags t WHERE t.place_id = p.id AND t.tag = ?)`
    );
    params.push(f.tag);
  }

  const having: string[] = [];
  if (f.minRating != null) {
    having.push(`avgRating >= ?`);
    params.push(f.minRating);
  }
  if (f.minPrice != null) {
    having.push(`avgSpend >= ?`);
    params.push(f.minPrice);
  }
  if (f.maxPrice != null) {
    having.push(`avgSpend <= ?`);
    params.push(f.maxPrice);
  }

  const sql = `
    SELECT p.id, p.name, p.category, p.address, p.city, p.notes, p.created_at,
           p.to_try, p.favorite, p.blacklisted, p.currency,
           AVG(v.rating) AS avgRating, COUNT(v.id) AS visitCount,
           AVG(v.spend) AS avgSpend, SUM(v.spend) AS totalSpend
    FROM places p
    LEFT JOIN visits v ON v.place_id = p.id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    GROUP BY p.id
    ${having.length ? 'HAVING ' + having.join(' AND ') : ''}
    ORDER BY ${ORDER_BY[sort]}
  `;

  const rows = await db.getAllAsync<PlaceRatingRow>(sql, params);
  const tagRows = await db.getAllAsync<{ place_id: number; tag: string }>(
    `SELECT place_id, tag FROM place_tags ORDER BY rowid`
  );
  const tagsByPlace = new Map<number, string[]>();
  for (const t of tagRows) {
    const list = tagsByPlace.get(t.place_id) ?? [];
    list.push(t.tag);
    tagsByPlace.set(t.place_id, list);
  }
  return rows.map((r) => ({
    ...mapPlace(r),
    avgRating: r.avgRating != null ? Math.round(r.avgRating * 10) / 10 : null,
    visitCount: r.visitCount,
    avgSpend: r.avgSpend != null ? Math.round(r.avgSpend * 100) / 100 : null,
    totalSpend: r.totalSpend ?? 0,
    tags: tagsByPlace.get(r.id) ?? [],
  }));
}

export async function listCities(): Promise<string[]> {
  const db = getDb();
  // One entry per city regardless of casing ("Pordenone" ≡ "pordenone").
  const rows = await db.getAllAsync<{ city: string }>(
    `SELECT MIN(city) AS city FROM places
     WHERE city IS NOT NULL AND city <> ''
     GROUP BY LOWER(city) ORDER BY city`
  );
  return rows.map((r) => r.city);
}
