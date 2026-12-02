import type { SQLiteDatabase } from 'expo-sqlite';

import { get, run } from '../db/database';
import type { DebtRow } from '../sqliteTypes';

export async function getDebt(db: SQLiteDatabase): Promise<number> {
  const row = await get<DebtRow>(db, 'SELECT * FROM debt WHERE id = 1');
  return row?.amount ?? 0;
}

export async function setDebt(db: SQLiteDatabase, amount: number): Promise<void> {
  await run(db, 'INSERT INTO debt (id, amount) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET amount = excluded.amount', [
    Math.max(0, amount),
  ]);
}

export async function addToDebt(db: SQLiteDatabase, delta: number): Promise<number> {
  const current = await getDebt(db);
  const next = Math.max(0, current + delta);
  await setDebt(db, next);
  return next;
}
