import { openDatabaseAsync, type SQLiteDatabase, type SQLiteBindParams } from 'expo-sqlite';

import { SCHEMA_V1, SCHEMA_VERSION } from './schema';

export const DATABASE_NAME = 'vicio-capital.db';

export async function openAppDatabase(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  return db;
}

async function currentVersion(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

export async function migrate(db: SQLiteDatabase): Promise<void> {
  const version = await currentVersion(db);
  if (version >= SCHEMA_VERSION) return;

  await db.withTransactionAsync(async () => {
    for (const statement of SCHEMA_V1) {
      await db.execAsync(statement);
    }
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}

export async function run(
  db: SQLiteDatabase,
  sql: string,
  params: SQLiteBindParams = [],
): Promise<void> {
  await db.runAsync(sql, params);
}

export async function get<T>(db: SQLiteDatabase, sql: string, params: SQLiteBindParams = []): Promise<T | null> {
  return db.getFirstAsync<T>(sql, params);
}

export async function all<T>(db: SQLiteDatabase, sql: string, params: SQLiteBindParams = []): Promise<T[]> {
  return db.getAllAsync<T>(sql, params);
}
