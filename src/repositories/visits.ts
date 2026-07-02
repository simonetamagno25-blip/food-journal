import { getDb } from '../db/database';
import { Visit } from '../domain/types';

type VisitRow = {
  id: number;
  place_id: number;
  date: string;
  rating: number;
  spend: number | null;
  notes: string | null;
};

function mapVisit(r: VisitRow): Visit {
  return {
    id: r.id,
    placeId: r.place_id,
    date: r.date,
    rating: r.rating,
    spend: r.spend,
    notes: r.notes,
  };
}

export async function addVisit(v: Omit<Visit, 'id'>): Promise<number> {
  const db = getDb();
  const res = await db.runAsync(
    `INSERT INTO visits (place_id, date, rating, spend, notes) VALUES (?, ?, ?, ?, ?)`,
    [v.placeId, v.date, v.rating, v.spend, v.notes]
  );
  // A visited place is no longer "to try".
  await db.runAsync(`UPDATE places SET to_try = 0 WHERE id = ?`, [v.placeId]);
  // A rating below 6 means "mai più": auto-blacklist the place.
  if (v.rating < 6) {
    await db.runAsync(`UPDATE places SET blacklisted = 1 WHERE id = ?`, [v.placeId]);
  }
  return res.lastInsertRowId;
}

export async function listVisits(placeId: number): Promise<Visit[]> {
  const db = getDb();
  const rows = await db.getAllAsync<VisitRow>(
    `SELECT * FROM visits WHERE place_id = ? ORDER BY date DESC, id DESC`,
    [placeId]
  );
  return rows.map(mapVisit);
}

export async function deleteVisit(id: number): Promise<void> {
  const db = getDb();
  await db.runAsync(`DELETE FROM visits WHERE id = ?`, [id]);
}

export async function avgRating(placeId: number): Promise<number | null> {
  const db = getDb();
  const row = await db.getFirstAsync<{ avg: number | null }>(
    `SELECT AVG(rating) AS avg FROM visits WHERE place_id = ?`,
    [placeId]
  );
  if (!row || row.avg == null) return null;
  return Math.round(row.avg * 10) / 10;
}

export async function getTotalSpend(): Promise<number> {
  const db = getDb();
  const row = await db.getFirstAsync<{ total: number | null }>(
    `SELECT SUM(spend) AS total FROM visits`
  );
  return row?.total ?? 0;
}
