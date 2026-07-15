import { getDb } from '../db/database';
import { Visit, VisitKind } from '../domain/types';

type VisitRow = {
  id: number;
  place_id: number;
  date: string;
  rating: number;
  spend: number | null;
  notes: string | null;
  kind: string | null;
};

function mapVisit(r: VisitRow): Visit {
  return {
    id: r.id,
    placeId: r.place_id,
    date: r.date,
    rating: r.rating,
    spend: r.spend,
    notes: r.notes,
    kind: (r.kind as VisitKind) ?? 'dinein',
  };
}

export async function addVisit(v: Omit<Visit, 'id'>): Promise<number> {
  const db = getDb();
  const res = await db.runAsync(
    `INSERT INTO visits (place_id, date, rating, spend, notes, kind) VALUES (?, ?, ?, ?, ?, ?)`,
    [v.placeId, v.date, v.rating, v.spend, v.notes, v.kind ?? 'dinein']
  );
  // A visited place is no longer "to try".
  await db.runAsync(`UPDATE places SET to_try = 0 WHERE id = ?`, [v.placeId]);
  // A rating below 6 means "mai più": auto-blacklist the place.
  if (v.rating < 6) {
    await db.runAsync(`UPDATE places SET blacklisted = 1 WHERE id = ?`, [v.placeId]);
  }
  return res.lastInsertRowId;
}

export async function getVisit(id: number): Promise<Visit | null> {
  const db = getDb();
  const row = await db.getFirstAsync<VisitRow>(
    `SELECT * FROM visits WHERE id = ?`,
    [id]
  );
  return row ? mapVisit(row) : null;
}

export async function updateVisit(
  id: number,
  v: Pick<Visit, 'date' | 'rating' | 'spend' | 'notes' | 'kind'>
): Promise<void> {
  const db = getDb();
  await db.runAsync(
    `UPDATE visits SET date = ?, rating = ?, spend = ?, notes = ?, kind = ? WHERE id = ?`,
    [v.date, v.rating, v.spend, v.notes, v.kind ?? 'dinein', id]
  );
  // Keep the auto-blacklist rule consistent with addVisit: a rating below 6
  // marks the place "mai più".
  const placeRow = await db.getFirstAsync<{ place_id: number }>(
    `SELECT place_id FROM visits WHERE id = ?`,
    [id]
  );
  if (placeRow && v.rating < 6) {
    await db.runAsync(`UPDATE places SET blacklisted = 1 WHERE id = ?`, [
      placeRow.place_id,
    ]);
  }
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
