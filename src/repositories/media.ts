import { getDb } from '../db/database';
import { Media, MediaKind } from '../domain/types';

type MediaRow = {
  id: number;
  place_id: number | null;
  dish_id: number | null;
  kind: string;
  path: string;
};

function mapMedia(r: MediaRow): Media {
  return {
    id: r.id,
    placeId: r.place_id,
    dishId: r.dish_id,
    kind: r.kind as MediaKind,
    path: r.path,
  };
}

export async function addMedia(m: Omit<Media, 'id'>): Promise<number> {
  const db = getDb();
  const res = await db.runAsync(
    `INSERT INTO media (place_id, dish_id, kind, path) VALUES (?, ?, ?, ?)`,
    [m.placeId, m.dishId, m.kind, m.path]
  );
  return res.lastInsertRowId;
}

export async function listMedia(opts: {
  placeId?: number;
  dishId?: number;
  kind?: MediaKind;
}): Promise<Media[]> {
  const db = getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (opts.placeId != null) {
    where.push('place_id = ?');
    params.push(opts.placeId);
  }
  if (opts.dishId != null) {
    where.push('dish_id = ?');
    params.push(opts.dishId);
  }
  if (opts.kind != null) {
    where.push('kind = ?');
    params.push(opts.kind);
  }
  const sql = `SELECT * FROM media ${
    where.length ? 'WHERE ' + where.join(' AND ') : ''
  } ORDER BY id ASC`;
  const rows = await db.getAllAsync<MediaRow>(sql, params);
  return rows.map(mapMedia);
}

export async function deleteMedia(id: number): Promise<void> {
  const db = getDb();
  await db.runAsync(`DELETE FROM media WHERE id = ?`, [id]);
}
