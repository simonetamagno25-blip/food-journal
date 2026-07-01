import { getDb } from '../db/database';
import { Place, PlaceFilter, PlaceWithRating } from '../domain/types';

type PlaceRow = {
  id: number;
  name: string;
  category: string;
  address: string | null;
  city: string | null;
  avg_price: number | null;
  notes: string | null;
  created_at: string;
};

function mapPlace(r: PlaceRow): Place {
  return {
    id: r.id,
    name: r.name,
    category: r.category as Place['category'],
    address: r.address,
    city: r.city,
    avgPrice: r.avg_price,
    notes: r.notes,
    createdAt: r.created_at,
  };
}

export async function createPlace(
  input: Omit<Place, 'id' | 'createdAt'>
): Promise<number> {
  const db = getDb();
  const createdAt = new Date().toISOString();
  const res = await db.runAsync(
    `INSERT INTO places (name, category, address, city, avg_price, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.name,
      input.category,
      input.address,
      input.city,
      input.avgPrice,
      input.notes,
      createdAt,
    ]
  );
  return res.lastInsertRowId;
}

export async function getPlace(id: number): Promise<Place | null> {
  const db = getDb();
  const row = await db.getFirstAsync<PlaceRow>(
    `SELECT * FROM places WHERE id = ?`,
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
    avgPrice: 'avg_price',
    notes: 'notes',
  };
  for (const [key, col] of Object.entries(map)) {
    if (key in input) {
      cols.push(`${col} = ?`);
      vals.push((input as Record<string, string | number | null>)[key] ?? null);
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
  if (f.minPrice != null) {
    where.push(`p.avg_price >= ?`);
    params.push(f.minPrice);
  }
  if (f.maxPrice != null) {
    where.push(`p.avg_price <= ?`);
    params.push(f.maxPrice);
  }

  const having: string[] = [];
  if (f.minRating != null) {
    having.push(`avgRating >= ?`);
    params.push(f.minRating);
  }

  const sql = `
    SELECT p.*, AVG(v.rating) AS avgRating, COUNT(v.id) AS visitCount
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
  }));
}

export async function listCities(): Promise<string[]> {
  const db = getDb();
  const rows = await db.getAllAsync<{ city: string }>(
    `SELECT DISTINCT city FROM places WHERE city IS NOT NULL AND city <> '' ORDER BY city`
  );
  return rows.map((r) => r.city);
}
