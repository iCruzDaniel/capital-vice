import type { Activity, Weight } from '@core/types';
import type { SQLiteDatabase } from 'expo-sqlite';

import { all, get, run } from '../db/database';
import { toActivity } from '../mappers';
import type { ActivityJoinedRow, ActivityRow } from '../sqliteTypes';

const SELECT_JOINED = `
  SELECT a.*, c.name AS category_name, c.color AS category_color,
    (SELECT group_concat(ac.category_id, char(31))
       FROM activity_categories ac
      WHERE ac.activity_id = a.id
      ORDER BY ac.sort_order) AS category_ids,
    (SELECT group_concat(c2.name, char(31))
       FROM activity_categories ac
       JOIN categories c2 ON c2.id = ac.category_id
      WHERE ac.activity_id = a.id
      ORDER BY ac.sort_order, c2.sort_order) AS category_names
  FROM activities a
  JOIN categories c ON c.id = a.category_id
`;

export async function listActivitiesJoined(
  db: SQLiteDatabase,
  includeArchived = false,
): Promise<ActivityJoinedRow[]> {
  return all<ActivityJoinedRow>(
    db,
    `${SELECT_JOINED} ${includeArchived ? '' : 'WHERE a.archived = 0'} ORDER BY c.sort_order ASC, a.name ASC`,
  );
}

export async function listActivityCategoryIds(
  db: SQLiteDatabase,
  activityId: string,
): Promise<string[]> {
  const rows = await all<{ category_id: string }>(
    db,
    'SELECT category_id FROM activity_categories WHERE activity_id = ? ORDER BY sort_order, rowid',
    [activityId],
  );
  return rows.map((row) => row.category_id);
}

export async function replaceActivityCategories(
  db: SQLiteDatabase,
  activityId: string,
  categoryIds: readonly string[],
): Promise<void> {
  await run(db, 'DELETE FROM activity_categories WHERE activity_id = ?', [activityId]);
  for (const [index, categoryId] of categoryIds.entries()) {
    await run(
      db,
      'INSERT INTO activity_categories (activity_id, category_id, sort_order) VALUES (?, ?, ?)',
      [activityId, categoryId, index],
    );
  }
}

export async function findActivity(db: SQLiteDatabase, id: string): Promise<Activity | null> {
  const row = await get<ActivityRow>(db, 'SELECT * FROM activities WHERE id = ?', [id]);
  if (!row) return null;
  const categoryIds = await listActivityCategoryIds(db, id);
  return toActivity({ ...row, category_ids: categoryIds.join('\u001f') });
}

export async function insertActivity(db: SQLiteDatabase, activity: Activity): Promise<void> {
  const primaryCategoryId = activity.categoryIds[0];
  if (!primaryCategoryId) throw new Error('Un hábito necesita al menos una categoría.');
  await run(
    db,
    `INSERT INTO activities
      (id, category_id, kind, name, weight, unit, ref_amount, daily_full_count, weekly_target, archived, weight_updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      activity.id,
      primaryCategoryId,
      activity.kind,
      activity.name,
      activity.weight,
      activity.unit,
      activity.refAmount,
      activity.dailyFullCount,
      activity.weeklyTarget,
      activity.archived ? 1 : 0,
      activity.weightUpdatedAt,
    ],
  );
  await replaceActivityCategories(db, activity.id, activity.categoryIds);
}

export async function updateActivityWeight(
  db: SQLiteDatabase,
  activityId: string,
  weight: Weight,
  changedAt: number,
): Promise<void> {
  await run(db, 'UPDATE activities SET weight = ?, weight_updated_at = ? WHERE id = ?', [
    weight,
    changedAt,
    activityId,
  ]);
}

/** Distinct logical days with at least one EARN for the activity, newest first. */
export async function listEarnDays(
  db: SQLiteDatabase,
  activityId: string,
  sinceDay: string,
): Promise<string[]> {
  const rows = await all<{ logical_day: string }>(
    db,
    `SELECT DISTINCT logical_day FROM transactions
     WHERE activity_id = ? AND kind = 'EARN' AND deleted_at IS NULL AND logical_day >= ?
     ORDER BY logical_day DESC`,
    [activityId, sinceDay],
  );
  return rows.map((row) => row.logical_day);
}

export async function countEarnForDay(
  db: SQLiteDatabase,
  activityId: string,
  logicalDay: string,
): Promise<number> {
  const row = await get<{ total: number }>(
    db,
    `SELECT COUNT(*) AS total FROM transactions
     WHERE activity_id = ? AND kind = 'EARN' AND logical_day = ? AND deleted_at IS NULL`,
    [activityId, logicalDay],
  );
  return row?.total ?? 0;
}

export async function sumEarnForDay(
  db: SQLiteDatabase,
  activityId: string,
  logicalDay: string,
): Promise<number> {
  const row = await get<{ total: number | null }>(
    db,
    `SELECT SUM(amount) AS total FROM transactions
     WHERE activity_id = ? AND kind = 'EARN' AND logical_day = ? AND deleted_at IS NULL`,
    [activityId, logicalDay],
  );
  return row?.total ?? 0;
}

export async function updateActivityRow(
  db: SQLiteDatabase,
  id: string,
  patch: {
    name?: string;
    categoryIds?: readonly string[];
    unit?: string;
    refAmount?: number;
    dailyFullCount?: number;
    weeklyTarget?: number | null;
  },
): Promise<void> {
  const sets: string[] = [];
  const params: (string | number | null)[] = [];
  if (patch.name !== undefined) {
    sets.push('name = ?');
    params.push(patch.name);
  }
  if (patch.categoryIds !== undefined) {
    if (patch.categoryIds.length === 0) {
      throw new Error('Un hábito necesita al menos una categoría.');
    }
    sets.push('category_id = ?');
    params.push(patch.categoryIds[0]);
  }
  if (patch.unit !== undefined) {
    sets.push('unit = ?');
    params.push(patch.unit);
  }
  if (patch.refAmount !== undefined) {
    sets.push('ref_amount = ?');
    params.push(patch.refAmount);
  }
  if (patch.dailyFullCount !== undefined) {
    sets.push('daily_full_count = ?');
    params.push(patch.dailyFullCount);
  }
  if (patch.weeklyTarget !== undefined) {
    sets.push('weekly_target = ?');
    params.push(patch.weeklyTarget);
  }
  if (sets.length === 0) return;
  params.push(id);
  await run(db, `UPDATE activities SET ${sets.join(', ')} WHERE id = ?`, params);
  if (patch.categoryIds !== undefined) {
    await replaceActivityCategories(db, id, patch.categoryIds);
  }
}

export async function setActivityArchived(
  db: SQLiteDatabase,
  id: string,
  archived: boolean,
): Promise<void> {
  await run(db, 'UPDATE activities SET archived = ? WHERE id = ?', [archived ? 1 : 0, id]);
}
