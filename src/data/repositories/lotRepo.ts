import type { CreditLot } from '@core/types';
import type { SQLiteDatabase } from 'expo-sqlite';

import { all, get, run } from '../db/database';
import { toCreditLot } from '../mappers';
import type { CreditLotJoinedRow, CreditLotRow, LotConsumptionRow } from '../sqliteTypes';

const SELECT_JOINED = `
  SELECT l.*, c.name AS category_name
  FROM credit_lots l
  JOIN categories c ON c.id = l.category_id
`;

export async function listActiveLotsJoined(db: SQLiteDatabase): Promise<CreditLotJoinedRow[]> {
  return all<CreditLotJoinedRow>(
    db,
    `${SELECT_JOINED} WHERE l.remaining_amount > 0 ORDER BY l.earned_at ASC`,
  );
}

export async function listLots(db: SQLiteDatabase): Promise<CreditLot[]> {
  const rows = await all<CreditLotRow>(db, 'SELECT * FROM credit_lots ORDER BY earned_at ASC');
  return rows.map(toCreditLot);
}

export async function findLot(db: SQLiteDatabase, id: string): Promise<CreditLot | null> {
  const row = await get<CreditLotRow>(db, 'SELECT * FROM credit_lots WHERE id = ?', [id]);
  return row ? toCreditLot(row) : null;
}

export async function insertLot(db: SQLiteDatabase, lot: CreditLot): Promise<void> {
  await run(
    db,
    `INSERT INTO credit_lots (id, category_id, earned_at, initial_amount, remaining_amount, source_tx_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [lot.id, lot.categoryId, lot.earnedAt, lot.initialAmount, lot.remainingAmount, lot.sourceTxId],
  );
}

export async function updateLotRemaining(
  db: SQLiteDatabase,
  lotId: string,
  remainingAmount: number,
): Promise<void> {
  await run(db, 'UPDATE credit_lots SET remaining_amount = ? WHERE id = ?', [remainingAmount, lotId]);
}

export async function deleteLot(db: SQLiteDatabase, lotId: string): Promise<void> {
  await run(db, 'DELETE FROM credit_lots WHERE id = ?', [lotId]);
}

export async function findLotBySourceTx(db: SQLiteDatabase, txId: string): Promise<CreditLot | null> {
  const row = await get<CreditLotRow>(db, 'SELECT * FROM credit_lots WHERE source_tx_id = ?', [txId]);
  return row ? toCreditLot(row) : null;
}

export async function listConsumptionsByTx(
  db: SQLiteDatabase,
  txId: string,
): Promise<LotConsumptionRow[]> {
  return all<LotConsumptionRow>(db, 'SELECT * FROM lot_consumptions WHERE tx_id = ?', [txId]);
}

export async function insertConsumption(
  db: SQLiteDatabase,
  consumption: {
    id: string;
    txId: string;
    lotId: string;
    unitsConsumed: number;
    multiplierApplied: number;
    valueConsumed: number;
  },
): Promise<void> {
  await run(
    db,
    `INSERT INTO lot_consumptions (id, tx_id, lot_id, units_consumed, multiplier_applied, value_consumed)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      consumption.id,
      consumption.txId,
      consumption.lotId,
      consumption.unitsConsumed,
      consumption.multiplierApplied,
      consumption.valueConsumed,
    ],
  );
}

export async function deleteConsumptionsByTx(db: SQLiteDatabase, txId: string): Promise<void> {
  await run(db, 'DELETE FROM lot_consumptions WHERE tx_id = ?', [txId]);
}
