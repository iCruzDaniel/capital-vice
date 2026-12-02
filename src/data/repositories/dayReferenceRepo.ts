import type { DayReference, LogicalDay } from '@core/types';
import type { SQLiteDatabase } from 'expo-sqlite';

import { get, run } from '../db/database';
import { toDayReference } from '../mappers';
import type { DayReferenceRow } from '../sqliteTypes';

export async function getDayReference(
  db: SQLiteDatabase,
  day: LogicalDay,
): Promise<DayReference | null> {
  const row = await get<DayReferenceRow>(db, 'SELECT * FROM day_reference WHERE day = ?', [day]);
  return row ? toDayReference(row) : null;
}

/**
 * The reference balance is captured once per logical day and never changes,
 * even if credits are earned later that day.
 */
export async function ensureDayReference(
  db: SQLiteDatabase,
  day: LogicalDay,
  effectiveBalance: number,
  capturedAt: number,
): Promise<DayReference> {
  await run(
    db,
    'INSERT OR IGNORE INTO day_reference (day, effective_balance, captured_at) VALUES (?, ?, ?)',
    [day, effectiveBalance, capturedAt],
  );
  const row = await get<DayReferenceRow>(db, 'SELECT * FROM day_reference WHERE day = ?', [day]);
  if (!row) throw new Error(`No se pudo guardar la referencia del día ${day}`);
  return toDayReference(row);
}
