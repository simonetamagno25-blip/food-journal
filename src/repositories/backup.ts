import { getDb } from '../db/database';
import { Backup, PlaceTagsEntry } from '../domain/export';
import { Dish, Media, Place, Visit } from '../domain/types';

export async function loadBackup(): Promise<Backup> {
  const db = getDb();
  const placeRows = await db.getAllAsync<any>('SELECT * FROM places');
  const visitRows = await db.getAllAsync<any>('SELECT * FROM visits');
  const dishRows = await db.getAllAsync<any>('SELECT * FROM dishes');
  const mediaRows = await db.getAllAsync<any>('SELECT * FROM media');
  const tagRows = await db.getAllAsync<any>(
    'SELECT place_id, tag FROM place_tags ORDER BY rowid'
  );

  const places: Place[] = placeRows.map((r) => ({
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
  }));
  const visits: Visit[] = visitRows.map((r) => ({
    id: r.id,
    placeId: r.place_id,
    date: r.date,
    rating: r.rating,
    spend: r.spend,
    notes: r.notes,
    kind: r.kind ?? 'dinein',
  }));
  const dishes: Dish[] = dishRows.map((r) => ({
    id: r.id,
    placeId: r.place_id,
    visitId: r.visit_id,
    name: r.name,
    price: r.price,
    rating: r.rating,
    notes: r.notes,
  }));
  const media: Media[] = mediaRows.map((r) => ({
    id: r.id,
    placeId: r.place_id,
    dishId: r.dish_id,
    kind: r.kind,
    path: r.path,
  }));

  const tagsByPlace = new Map<number, string[]>();
  for (const r of tagRows) {
    const list = tagsByPlace.get(r.place_id) ?? [];
    list.push(r.tag);
    tagsByPlace.set(r.place_id, list);
  }
  const placeTags: PlaceTagsEntry[] = [...tagsByPlace.entries()].map(
    ([placeId, tags]) => ({ placeId, tags })
  );

  return { version: 1, places, visits, dishes, media, placeTags };
}

/** Replace all data with the backup contents. */
export async function restoreBackup(b: Backup): Promise<void> {
  const db = getDb();
  await db.execAsync(
    'DELETE FROM place_tags; DELETE FROM media; DELETE FROM dishes; DELETE FROM visits; DELETE FROM places;'
  );
  for (const p of b.places) {
    await db.runAsync(
      `INSERT INTO places (id, name, category, address, city, notes, created_at, to_try, favorite, blacklisted, currency)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.id, p.name, p.category, p.address, p.city, p.notes, p.createdAt,
       p.toTry ? 1 : 0, p.favorite ? 1 : 0, p.blacklisted ? 1 : 0,
       p.currency ?? null]
    );
  }
  for (const entry of b.placeTags ?? []) {
    for (const tag of entry.tags) {
      await db.runAsync(
        `INSERT INTO place_tags (place_id, tag) VALUES (?, ?)`,
        [entry.placeId, tag]
      );
    }
  }
  for (const v of b.visits) {
    await db.runAsync(
      `INSERT INTO visits (id, place_id, date, rating, spend, notes, kind)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [v.id, v.placeId, v.date, v.rating, v.spend, v.notes, v.kind ?? 'dinein']
    );
  }
  for (const d of b.dishes) {
    await db.runAsync(
      `INSERT INTO dishes (id, place_id, visit_id, name, price, rating, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [d.id, d.placeId, d.visitId, d.name, d.price, d.rating, d.notes]
    );
  }
  for (const m of b.media) {
    await db.runAsync(
      `INSERT INTO media (id, place_id, dish_id, kind, path) VALUES (?, ?, ?, ?, ?)`,
      [m.id, m.placeId, m.dishId, m.kind, m.path]
    );
  }
}
