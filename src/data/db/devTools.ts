import type { SQLiteDatabase } from 'expo-sqlite';

import { get, run } from './database';
import { seedBaseData, seedDemoData } from './seed';

const LEDGER_TABLES = [
  'lot_consumptions',
  'credit_lots',
  'transactions',
  'weight_history',
  'day_reference',
  'activity_categories',
  'activities',
  'debt',
] as const;

const ALL_TABLES = [...LEDGER_TABLES, 'categories', 'config_sistema'] as const;

export interface DatabaseStats {
  categories: number;
  activities: number;
  transactions: number;
  lots: number;
  debt: number;
}

export interface DevDatabaseTools {
  fillDemo(): Promise<void>;
  empty(): Promise<void>;
  reset(): Promise<void>;
  stats(): Promise<DatabaseStats>;
}

async function count(db: SQLiteDatabase, table: string): Promise<number> {
  const row = await get<{ total: number }>(db, `SELECT COUNT(*) AS total FROM ${table}`);
  return row?.total ?? 0;
}

export function createDevDatabaseTools(db: SQLiteDatabase): DevDatabaseTools {
  const deleteTables = async (tables: readonly string[]): Promise<void> => {
    await db.withTransactionAsync(async () => {
      for (const table of tables) {
        await run(db, `DELETE FROM ${table}`);
      }
    });
  };

  return {
    async fillDemo() {
      await deleteTables(LEDGER_TABLES);
      await seedDemoData(db);
    },
    async empty() {
      await deleteTables(LEDGER_TABLES);
      await seedBaseData(db);
    },
    async reset() {
      await deleteTables(ALL_TABLES);
      await seedBaseData(db);
    },
    async stats() {
      return {
        categories: await count(db, 'categories'),
        activities: await count(db, 'activities'),
        transactions: await count(db, 'transactions'),
        lots: await count(db, 'credit_lots'),
        debt: (await get<{ amount: number }>(db, 'SELECT COALESCE(MAX(amount), 0) AS amount FROM debt'))
          ?.amount ?? 0,
      };
    },
  };
}
