import * as SQLite from 'expo-sqlite';
import { __setDbForTests, initDatabase } from '../src/db/database';

// The schema as it shipped before versioning existed (v0).
const V0_SCHEMA = `
CREATE TABLE places (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  address TEXT,
  city TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id INTEGER NOT NULL,
  date TEXT NOT NULL,
  rating INTEGER NOT NULL,
  spend REAL,
  notes TEXT,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
);
CREATE TABLE dishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id INTEGER NOT NULL,
  visit_id INTEGER,
  name TEXT NOT NULL,
  price REAL,
  rating INTEGER,
  notes TEXT,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
);
CREATE TABLE media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id INTEGER,
  dish_id INTEGER,
  kind TEXT NOT NULL,
  path TEXT NOT NULL
);
`;

async function columnNames(d: any, table: string): Promise<string[]> {
  const rows = await d.getAllAsync(`PRAGMA table_info(${table})`);
  return rows.map((r: { name: string }) => r.name);
}

test('fresh database has to_try, favorite, blacklisted, place_tags and latest user_version', async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  __setDbForTests(d as never);
  await initDatabase();
  const cols = await columnNames(d, 'places');
  expect(cols).toContain('to_try');
  expect(cols).toContain('favorite');
  expect(cols).toContain('blacklisted');
  expect(cols).toContain('currency');
  const tagCols = await columnNames(d, 'place_tags');
  expect(tagCols).toContain('place_id');
  expect(tagCols).toContain('tag');
  const visitCols = await columnNames(d, 'visits');
  expect(visitCols).toContain('kind');
  const v = await (d as any).getFirstAsync('PRAGMA user_version');
  expect(v.user_version).toBe(4);
});

test('v0 database is upgraded in place, preserving data', async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  (d as any).execSync(V0_SCHEMA);
  (d as any).execSync(
    `INSERT INTO places (name, category, created_at) VALUES ('Mario', 'Pizzeria', '2026-01-01')`
  );
  __setDbForTests(d as never);
  await initDatabase();
  const p = await (d as any).getFirstAsync('SELECT * FROM places');
  expect(p.name).toBe('Mario');
  expect(p.to_try).toBe(0);
  expect(p.favorite).toBe(0);
  expect(p.blacklisted).toBe(0);
  expect(p.currency).toBeNull();
  const v = await (d as any).getFirstAsync('PRAGMA user_version');
  expect(v.user_version).toBe(4);
});

test('v1 database gains blacklisted and place_tags, preserving flags', async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  (d as any).execSync(V0_SCHEMA);
  (d as any).execSync(
    `ALTER TABLE places ADD COLUMN to_try INTEGER NOT NULL DEFAULT 0;
     ALTER TABLE places ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0;
     PRAGMA user_version = 1;`
  );
  (d as any).execSync(
    `INSERT INTO places (name, category, created_at, favorite) VALUES ('Luigi', 'Bar', '2026-01-01', 1)`
  );
  __setDbForTests(d as never);
  await initDatabase();
  const p = await (d as any).getFirstAsync('SELECT * FROM places');
  expect(p.favorite).toBe(1);
  expect(p.blacklisted).toBe(0);
  const tagCols = await columnNames(d, 'place_tags');
  expect(tagCols).toContain('tag');
  const v = await (d as any).getFirstAsync('PRAGMA user_version');
  expect(v.user_version).toBe(4);
});

test('v2 database gains the currency column, preserving data', async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  (d as any).execSync(V0_SCHEMA);
  (d as any).execSync(
    `ALTER TABLE places ADD COLUMN to_try INTEGER NOT NULL DEFAULT 0;
     ALTER TABLE places ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0;
     ALTER TABLE places ADD COLUMN blacklisted INTEGER NOT NULL DEFAULT 0;
     CREATE TABLE place_tags (place_id INTEGER NOT NULL, tag TEXT NOT NULL,
       PRIMARY KEY (place_id, tag));
     PRAGMA user_version = 2;`
  );
  (d as any).execSync(
    `INSERT INTO places (name, category, created_at, favorite) VALUES ('Anna', 'Bar', '2026-01-01', 1)`
  );
  __setDbForTests(d as never);
  await initDatabase();
  const p = await (d as any).getFirstAsync('SELECT * FROM places');
  expect(p.favorite).toBe(1);
  expect(p.currency).toBeNull();
  const v = await (d as any).getFirstAsync('PRAGMA user_version');
  expect(v.user_version).toBe(4);
});

test('v3 database gains the visits.kind column, preserving visits', async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  (d as any).execSync(V0_SCHEMA);
  (d as any).execSync(
    `ALTER TABLE places ADD COLUMN to_try INTEGER NOT NULL DEFAULT 0;
     ALTER TABLE places ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0;
     ALTER TABLE places ADD COLUMN blacklisted INTEGER NOT NULL DEFAULT 0;
     ALTER TABLE places ADD COLUMN currency TEXT;
     CREATE TABLE place_tags (place_id INTEGER NOT NULL, tag TEXT NOT NULL,
       PRIMARY KEY (place_id, tag));
     PRAGMA user_version = 3;`
  );
  (d as any).execSync(
    `INSERT INTO places (name, category, created_at) VALUES ('Gino', 'Pizzeria', '2026-01-01')`
  );
  (d as any).execSync(
    `INSERT INTO visits (place_id, date, rating, spend, notes)
       VALUES (1, '2026-01-02', 9, 25, 'buona')`
  );
  __setDbForTests(d as never);
  await initDatabase();
  const visitCols = await columnNames(d, 'visits');
  expect(visitCols).toContain('kind');
  const visit = await (d as any).getFirstAsync('SELECT * FROM visits');
  expect(visit.rating).toBe(9);
  expect(visit.kind).toBeNull();
  const v = await (d as any).getFirstAsync('PRAGMA user_version');
  expect(v.user_version).toBe(4);
});

test('running initDatabase twice is harmless', async () => {
  const d = SQLite.openDatabaseSync(':memory:');
  __setDbForTests(d as never);
  await initDatabase();
  await initDatabase();
  const cols = await columnNames(d, 'places');
  expect(cols).toContain('to_try');
});
