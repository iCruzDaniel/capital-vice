import type { LogicalDay, Transaction } from '@core/types';
import type { SQLiteDatabase } from 'expo-sqlite';

import { all, get, run } from '../db/database';
import { toTransaction } from '../mappers';
import type { TransactionJoinedRow, TransactionRow } from '../sqliteTypes';

const SELECT_JOINED = `
  SELECT t.*, a.name AS activity_name, a.kind AS activity_kind, c.name AS category_name,
    (SELECT group_concat(c2.name, char(31))
       FROM activity_categories ac
       JOIN categories c2 ON c2.id = ac.category_id
      WHERE ac.activity_id = a.id
      ORDER BY ac.sort_order, c2.sort_order) AS category_names
  FROM transactions t
  LEFT JOIN activities a ON a.id = t.activity_id
  LEFT JOIN categories c ON c.id = a.category_id
`;

export async function insertTransaction(db: SQLiteDatabase, tx: Transaction): Promise<void> {
  await run(
    db,
    `INSERT INTO transactions
      (id, activity_id, timestamp, logical_day, kind, qty, amount, multipliers_json, edited_at, deleted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tx.id,
      tx.activityId,
      tx.timestamp,
      tx.logicalDay,
      tx.kind,
      tx.qty,
      tx.amount,
      tx.multipliersJson,
      tx.editedAt,
      tx.deletedAt,
    ],
  );
}

export async function findTransaction(db: SQLiteDatabase, id: string): Promise<Transaction | null> {
  const row = await get<TransactionRow>(db, 'SELECT * FROM transactions WHERE id = ?', [id]);
  return row ? toTransaction(row) : null;
}

export async function listByDay(db: SQLiteDatabase, day: LogicalDay): Promise<TransactionJoinedRow[]> {
  return all<TransactionJoinedRow>(
    db,
    `${SELECT_JOINED} WHERE t.logical_day = ? AND t.deleted_at IS NULL ORDER BY t.timestamp DESC`,
    [day],
  );
}

export async function listRecent(db: SQLiteDatabase, limit = 20): Promise<TransactionJoinedRow[]> {
  return all<TransactionJoinedRow>(
    db,
    `${SELECT_JOINED} WHERE t.deleted_at IS NULL ORDER BY t.timestamp DESC LIMIT ?`,
    [limit],
  );
}

export async function sumSpendForDay(db: SQLiteDatabase, day: LogicalDay): Promise<number> {
  const row = await get<{ total: number | null }>(
    db,
    `SELECT SUM(amount) AS total FROM transactions
     WHERE kind = 'SPEND' AND logical_day = ? AND deleted_at IS NULL`,
    [day],
  );
  return row?.total ?? 0;
}

export async function countSpendSince(
  db: SQLiteDatabase,
  activityId: string,
  sinceTimestamp: number,
): Promise<number> {
  const row = await get<{ total: number }>(
    db,
    `SELECT COUNT(*) AS total FROM transactions
     WHERE activity_id = ? AND kind = 'SPEND' AND timestamp >= ? AND deleted_at IS NULL`,
    [activityId, sinceTimestamp],
  );
  return row?.total ?? 0;
}

export interface FlowTotalRow {
  logical_day: string;
  kind: string;
  total: number;
}

export async function listFlowTotalsSince(
  db: SQLiteDatabase,
  sinceDay: LogicalDay,
): Promise<FlowTotalRow[]> {
  return all<FlowTotalRow>(
    db,
    `SELECT logical_day, kind, COALESCE(SUM(amount), 0) AS total FROM transactions
     WHERE kind IN ('EARN', 'SPEND') AND deleted_at IS NULL AND logical_day >= ?
     GROUP BY logical_day, kind`,
    [sinceDay],
  );
}

export async function listEarnTotalsByDay(
  db: SQLiteDatabase,
  sinceDay: LogicalDay,
): Promise<{ logical_day: string; total: number }[]> {
  return all<{ logical_day: string; total: number }>(
    db,
    `SELECT logical_day, COALESCE(SUM(amount), 0) AS total FROM transactions
     WHERE kind = 'EARN' AND deleted_at IS NULL AND logical_day >= ?
     GROUP BY logical_day`,
    [sinceDay],
  );
}

export async function listSpendTotalsByDay(
  db: SQLiteDatabase,
  sinceDay: LogicalDay,
): Promise<{ logical_day: string; total: number }[]> {
  return all<{ logical_day: string; total: number }>(
    db,
    `SELECT logical_day, COALESCE(SUM(amount), 0) AS total FROM transactions
     WHERE kind = 'SPEND' AND deleted_at IS NULL AND logical_day >= ?
     GROUP BY logical_day`,
    [sinceDay],
  );
}

export async function softDelete(db: SQLiteDatabase, id: string, deletedAt: number): Promise<void> {
  await run(db, 'UPDATE transactions SET deleted_at = ? WHERE id = ?', [deletedAt, id]);
}

export async function markEdited(db: SQLiteDatabase, id: string, editedAt: number): Promise<void> {
  await run(db, 'UPDATE transactions SET edited_at = ? WHERE id = ?', [editedAt, id]);
}

/** Debt payments created by an EARN row are linked through the snapshot JSON. */
export async function listDebtPaymentsFor(
  db: SQLiteDatabase,
  originalTxId: string,
): Promise<TransactionRow[]> {
  return all<TransactionRow>(
    db,
    `SELECT * FROM transactions
     WHERE kind = 'DEBT_PAYMENT' AND deleted_at IS NULL
       AND json_extract(multipliers_json, '$.originalTxId') = ?`,
    [originalTxId],
  );
}

export async function countEarnDaysBefore(
  db: SQLiteDatabase,
  activityId: string,
  beforeDay: LogicalDay,
): Promise<number> {
  const row = await get<{ total: number }>(
    db,
    `SELECT COUNT(*) AS total FROM transactions
     WHERE activity_id = ? AND kind = 'EARN' AND deleted_at IS NULL AND logical_day < ?`,
    [activityId, beforeDay],
  );
  return row?.total ?? 0;
}

export async function countSpendForDay(
  db: SQLiteDatabase,
  activityId: string,
  day: LogicalDay,
): Promise<number> {
  const row = await get<{ total: number }>(
    db,
    `SELECT COUNT(*) AS total FROM transactions
     WHERE activity_id = ? AND kind = 'SPEND' AND logical_day = ? AND deleted_at IS NULL`,
    [activityId, day],
  );
  return row?.total ?? 0;
}
