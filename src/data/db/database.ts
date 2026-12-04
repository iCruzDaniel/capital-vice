import { openDatabaseAsync, type SQLiteDatabase, type SQLiteBindParams } from 'expo-sqlite';

import type { DatabaseStatus } from '@core/contracts';

import { MIGRATIONS, SCHEMA_VERSION } from './schema';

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

export async function migrate(db: SQLiteDatabase): Promise<DatabaseStatus> {
  const fromVersion = await currentVersion(db);
  if (fromVersion > SCHEMA_VERSION) {
    return { state: 'newer', fromVersion, toVersion: fromVersion };
  }

  for (const migration of MIGRATIONS) {
    if (migration.version <= fromVersion) continue;
    await db.withTransactionAsync(async () => {
      for (const statement of migration.statements) {
        await db.execAsync(statement);
      }
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
  }

  if (fromVersion === 0) {
    return { state: 'fresh', fromVersion, toVersion: SCHEMA_VERSION };
  }
  if (fromVersion < SCHEMA_VERSION) {
    return { state: 'upgraded', fromVersion, toVersion: SCHEMA_VERSION };
  }
  return { state: 'current', fromVersion, toVersion: SCHEMA_VERSION };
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
