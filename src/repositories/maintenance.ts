// Database maintenance: orphan cleanup, VACUUM, factory reset.
import { getDb } from '../db/database';

/** Remove media rows whose owner (place/dish) no longer exists. Returns count. */
export async function cleanupOrphanMedia(): Promise<number> {
  const db = getDb();
  const res = await db.runAsync(
    `DELETE FROM media WHERE
       (place_id IS NOT NULL AND place_id NOT IN (SELECT id FROM places))
       OR (dish_id IS NOT NULL AND dish_id NOT IN (SELECT id FROM dishes))
       OR (place_id IS NULL AND dish_id IS NULL)`
  );
  return res.changes;
}

export async function listReferencedMediaPaths(): Promise<string[]> {
  const db = getDb();
  const rows = await db.getAllAsync<{ path: string }>(`SELECT path FROM media`);
  return rows.map((r) => r.path);
}

/** Rebuild the database file to reclaim space. */
export async function vacuumDatabase(): Promise<void> {
  await getDb().execAsync('VACUUM');
}

/** Factory reset: wipe every table. Media files are handled by the caller. */
export async function resetAllData(): Promise<void> {
  const db = getDb();
  await db.execAsync(
    'DELETE FROM place_tags; DELETE FROM media; DELETE FROM dishes; DELETE FROM visits; DELETE FROM places;'
  );
  await db.execAsync('VACUUM');
}
