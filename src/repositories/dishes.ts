import { getDb } from '../db/database';
import { Dish } from '../domain/types';

type DishRow = {
  id: number;
  place_id: number;
  visit_id: number | null;
  name: string;
  price: number | null;
  rating: number | null;
  notes: string | null;
};

function mapDish(r: DishRow): Dish {
  return {
    id: r.id,
    placeId: r.place_id,
    visitId: r.visit_id,
    name: r.name,
    price: r.price,
    rating: r.rating,
    notes: r.notes,
  };
}

export async function addDish(d: Omit<Dish, 'id'>): Promise<number> {
  const db = getDb();
  const res = await db.runAsync(
    `INSERT INTO dishes (place_id, visit_id, name, price, rating, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [d.placeId, d.visitId, d.name, d.price, d.rating, d.notes]
  );
  return res.lastInsertRowId;
}

export async function getDish(id: number): Promise<Dish | null> {
  const db = getDb();
  const row = await db.getFirstAsync<DishRow>(
    `SELECT * FROM dishes WHERE id = ?`,
    [id]
  );
  return row ? mapDish(row) : null;
}

export async function listDishes(placeId?: number): Promise<Dish[]> {
  const db = getDb();
  const sql = `SELECT * FROM dishes ${
    placeId != null ? 'WHERE place_id = ?' : ''
  } ORDER BY rating IS NULL, rating DESC, id DESC`;
  const rows = await db.getAllAsync<DishRow>(
    sql,
    placeId != null ? [placeId] : []
  );
  return rows.map(mapDish);
}

export async function updateDish(
  id: number,
  d: Partial<Omit<Dish, 'id' | 'placeId'>>
): Promise<void> {
  const db = getDb();
  const cols: string[] = [];
  const vals: (string | number | null)[] = [];
  const map: Record<string, string> = {
    visitId: 'visit_id',
    name: 'name',
    price: 'price',
    rating: 'rating',
    notes: 'notes',
  };
  for (const [key, col] of Object.entries(map)) {
    if (key in d) {
      cols.push(`${col} = ?`);
      vals.push((d as Record<string, string | number | null>)[key] ?? null);
    }
  }
  if (cols.length === 0) return;
  vals.push(id);
  await db.runAsync(`UPDATE dishes SET ${cols.join(', ')} WHERE id = ?`, vals);
}

export async function deleteDish(id: number): Promise<void> {
  const db = getDb();
  await db.runAsync(`DELETE FROM dishes WHERE id = ?`, [id]);
}
