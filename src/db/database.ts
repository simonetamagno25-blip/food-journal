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

export async function initDatabase(): Promise<void> {
  const d = getDb();
  await d.execAsync('PRAGMA foreign_keys = ON;');
  await d.execAsync(SCHEMA_SQL);
}
