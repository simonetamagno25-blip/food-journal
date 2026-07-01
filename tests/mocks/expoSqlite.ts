// Test mock for expo-sqlite backed by Node's built-in node:sqlite.
// Mimics the subset of the expo-sqlite API used by the repositories.
import { DatabaseSync } from 'node:sqlite';

type Params = (string | number | null)[] | undefined;

function normalize<T>(row: unknown): T {
  // node:sqlite returns null-prototype objects; make them plain.
  return row == null ? (row as T) : ({ ...(row as object) } as T);
}

class MockDatabase {
  private db: DatabaseSync;

  constructor(name: string) {
    this.db = new DatabaseSync(name);
  }

  execSync(sql: string): void {
    this.db.exec(sql);
  }

  async execAsync(sql: string): Promise<void> {
    this.db.exec(sql);
  }

  async runAsync(
    sql: string,
    params: Params = []
  ): Promise<{ lastInsertRowId: number; changes: number }> {
    const res = this.db.prepare(sql).run(...(params as never[]));
    return {
      lastInsertRowId: Number(res.lastInsertRowid),
      changes: Number(res.changes),
    };
  }

  async getFirstAsync<T>(sql: string, params: Params = []): Promise<T | null> {
    const row = this.db.prepare(sql).get(...(params as never[]));
    return row === undefined ? null : normalize<T>(row);
  }

  async getAllAsync<T>(sql: string, params: Params = []): Promise<T[]> {
    const rows = this.db.prepare(sql).all(...(params as never[]));
    return rows.map((r) => normalize<T>(r));
  }
}

export function openDatabaseSync(name: string): MockDatabase {
  return new MockDatabase(name);
}

export type SQLiteDatabase = MockDatabase;
