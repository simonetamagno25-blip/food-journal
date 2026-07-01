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
  };
}

export async function createPlace(
  input: Omit<Place, 'id' | 'createdAt'>
): Promise<number> {
  const db = getDb();
  const createdAt = new Date().toISOString();
  const res = await db.runAsync(
    `INSERT INTO places (name, category, address, city, notes, created_at, to_try, favorite)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [input.name, input.category, input.address, input.city, input.notes,
     createdAt, input.toTry ? 1 : 0, input.favorite ? 1 : 0]
  );
  return res.lastInsertRowId;
}

export async function getPlace(id: number): Promise<Place | null> {
  const db = getDb();
  const row = await db.getFirstAsync<PlaceRow>(
    `SELECT id, name, category, address, city, notes, created_at, to_try, favorite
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
  await db.runAsync(`DELETE FROM places WHERE id = ?`, [id]);
}

type PlaceRatingRow = PlaceRow & {
  avgRating: number | null;
  visitCount: number;
  avgSpend: number | null;
  totalSpend: number | null;
};

export async function listPlaces(
  f: PlaceFilter = {}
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
    where.push(`p.city = ?`);
    params.push(f.city);
  }
  if (f.favorite) where.push(`p.favorite = 1`);
  if (f.toTry) where.push(`p.to_try = 1`);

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
           p.to_try, p.favorite,
           AVG(v.rating) AS avgRating, COUNT(v.id) AS visitCount,
           AVG(v.spend) AS avgSpend, SUM(v.spend) AS totalSpend
    FROM places p
    LEFT JOIN visits v ON v.place_id = p.id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    GROUP BY p.id
    ${having.length ? 'HAVING ' + having.join(' AND ') : ''}
    ORDER BY p.created_at DESC
  `;

  const rows = await db.getAllAsync<PlaceRatingRow>(sql, params);
  return rows.map((r) => ({
    ...mapPlace(r),
    avgRating: r.avgRating != null ? Math.round(r.avgRating * 10) / 10 : null,
    visitCount: r.visitCount,
    avgSpend: r.avgSpend != null ? Math.round(r.avgSpend * 100) / 100 : null,
    totalSpend: r.totalSpend ?? 0,
  }));
}

export async function listCities(): Promise<string[]> {
  const db = getDb();
  const rows = await db.getAllAsync<{ city: string }>(
    `SELECT DISTINCT city FROM places WHERE city IS NOT NULL AND city <> '' ORDER BY city`
  );
  return rows.map((r) => r.city);
}
