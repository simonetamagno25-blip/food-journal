import * as SQLite from 'expo-sqlite';
import { SCHEMA_SQL } from './schema';

let db: SQLite.SQLiteDatabase | null = null;

export function getDb(): SQLite.SQLiteDatabase {
  if (!db) {
    db = SQLite.openDatabaseSync('foodjournal.db');
  }
  return db;
}

/** Test seam: inject an in-memory database. */
export function __setDbForTests(d: SQLite.SQLiteDatabase): void {
  db = d;
}

export const LATEST_DB_VERSION = 4;

/** MIGRATIONS[n] upgrades a database from version n to n+1. */
const MIGRATIONS: string[][] = [
  [
    'ALTER TABLE places ADD COLUMN to_try INTEGER NOT NULL DEFAULT 0;',
    'ALTER TABLE places ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0;',
  ],
  [
    'ALTER TABLE places ADD COLUMN blacklisted INTEGER NOT NULL DEFAULT 0;',
    `CREATE TABLE IF NOT EXISTS place_tags (
       place_id INTEGER NOT NULL,
       tag TEXT NOT NULL,
       PRIMARY KEY (place_id, tag),
       FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
     );`,
  ],
  ['ALTER TABLE places ADD COLUMN currency TEXT;'],
  ['ALTER TABLE visits ADD COLUMN kind TEXT;'],
];

export async function initDatabase(): Promise<void> {
  const d = getDb();
  await d.execAsync('PRAGMA foreign_keys = ON;');
  const hasPlaces = await d.getFirstAsync<{ name: string }>(
    `SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'places'`
  );
  if (!hasPlaces) {
    // Fresh install: full schema already includes the latest columns.
    await d.execAsync(SCHEMA_SQL);
    await d.execAsync(`PRAGMA user_version = ${LATEST_DB_VERSION}`);
    return;
  }
  const row = await d.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  );
  let version = row?.user_version ?? 0;
  while (version < LATEST_DB_VERSION) {
    for (const sql of MIGRATIONS[version]) await d.execAsync(sql);
    version += 1;
    await d.execAsync(`PRAGMA user_version = ${version}`);
  }
}
