import type { Weight, WeightHistoryEntry } from '@core/types';
import type { SQLiteDatabase } from 'expo-sqlite';

import { all, run } from '../db/database';
import { toWeightHistory } from '../mappers';
import type { WeightHistoryRow } from '../sqliteTypes';

export async function insertWeightHistory(
  db: SQLiteDatabase,
  entry: WeightHistoryEntry,
): Promise<void> {
  await run(
    db,
    `INSERT INTO weight_history (id, activity_id, old_weight, new_weight, changed_at)
     VALUES (?, ?, ?, ?, ?)`,
    [entry.id, entry.activityId, entry.oldWeight, entry.newWeight, entry.changedAt],
  );
}

export async function listWeightHistory(
  db: SQLiteDatabase,
  activityId: string,
): Promise<WeightHistoryEntry[]> {
  const rows = await all<WeightHistoryRow>(
    db,
    'SELECT * FROM weight_history WHERE activity_id = ? ORDER BY changed_at DESC',
    [activityId],
  );
  return rows.map(toWeightHistory);
}

export function asWeight(value: number): Weight {
  if (value !== 1 && value !== 2 && value !== 3 && value !== 4 && value !== 5) {
    throw new Error(`Peso inválido: ${value}`);
  }
  return value;
}
