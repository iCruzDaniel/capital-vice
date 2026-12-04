import { getLogicalDay, getLogicalDayRange } from '@core/index';
import { DEFAULT_CONFIG } from '@core/config';
import type { Activity, Category, CreditLot, Transaction } from '@core/types';
import type { SQLiteDatabase } from 'expo-sqlite';

import { insertActivity } from '../repositories/activityRepo';
import { insertLot } from '../repositories/lotRepo';
import { insertTransaction } from '../repositories/transactionRepo';
import { seedConfig } from '../repositories/configRepo';

const DAY_MS = 86_400_000;

const CATEGORIES: Category[] = [
  { id: 'cat-fisica', name: 'Física', color: '#3DDC97', sortOrder: 1, archived: false },
  { id: 'cat-mental', name: 'Mental', color: '#FFC83D', sortOrder: 2, archived: false },
  { id: 'cat-cardio', name: 'Cardio', color: '#3DDC97', sortOrder: 3, archived: false },
  { id: 'cat-ocio', name: 'Ocio', color: '#FF5C8A', sortOrder: 4, archived: false },
];

const ACTIVITIES: Activity[] = [
  {
    id: 'act-correr',
    categoryIds: ['cat-cardio'],
    kind: 'EARN',
    name: 'Correr',
    weight: 4,
    unit: 'MIN',
    refAmount: 30,
    dailyFullCount: 2,
    weeklyTarget: 4,
    archived: false,
    weightUpdatedAt: null,
  },
  {
    id: 'act-leer',
    categoryIds: ['cat-mental'],
    kind: 'EARN',
    name: 'Leer',
    weight: 3,
    unit: 'MIN',
    refAmount: 20,
    dailyFullCount: 2,
    weeklyTarget: 5,
    archived: false,
    weightUpdatedAt: null,
  },
  {
    id: 'act-meditar',
    categoryIds: ['cat-mental'],
    kind: 'EARN',
    name: 'Meditar',
    weight: 2,
    unit: 'MIN',
    refAmount: 10,
    dailyFullCount: 2,
    weeklyTarget: 3,
    archived: false,
    weightUpdatedAt: null,
  },
  {
    id: 'act-videojuegos',
    categoryIds: ['cat-ocio'],
    kind: 'SPEND',
    name: 'Videojuegos',
    weight: 3,
    unit: 'COUNT',
    refAmount: 1,
    dailyFullCount: 1,
    weeklyTarget: null,
    archived: false,
    weightUpdatedAt: null,
  },
];

function resolvedTimeZone(): string | undefined {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
}

function todayStart(now: number): number {
  const day = getLogicalDay(now, DEFAULT_CONFIG.dia_logico_corte_hora, resolvedTimeZone());
  return getLogicalDayRange(day, DEFAULT_CONFIG.dia_logico_corte_hora, resolvedTimeZone()).start;
}

function demoTransaction(
  id: string,
  activityId: string,
  kind: 'EARN' | 'SPEND',
  qty: number,
  amount: number,
  snapshot: Record<string, unknown>,
  timestamp: number,
): Transaction {
  return {
    id,
    activityId,
    timestamp,
    logicalDay: getLogicalDay(timestamp, DEFAULT_CONFIG.dia_logico_corte_hora, resolvedTimeZone()),
    kind,
    qty,
    amount,
    multipliersJson: JSON.stringify(snapshot),
    editedAt: null,
    deletedAt: null,
  };
}

export async function seedBaseData(db: SQLiteDatabase): Promise<void> {
  await seedConfig(db);
  await db.runAsync('INSERT OR IGNORE INTO debt (id, amount) VALUES (1, 0)');

  await db.withTransactionAsync(async () => {
    for (const category of CATEGORIES) {
      await db.runAsync(
        'INSERT OR IGNORE INTO categories (id, parent_id, name, color, sort_order, archived) VALUES (?, NULL, ?, ?, ?, ?)',
        [category.id, category.name, category.color, category.sortOrder, category.archived ? 1 : 0],
      );
    }
  });
}

/**
 * Development-only fixture. The app never calls it on startup; the dev menu
 * clears the ledger and calls it explicitly so tests start from known values.
 */
export async function seedDemoData(db: SQLiteDatabase): Promise<void> {
  await seedBaseData(db);

  const existing = await db.getFirstAsync<{ total: number }>('SELECT COUNT(*) AS total FROM activities');
  if ((existing?.total ?? 0) > 0) return;

  const now = Date.now();

  await db.withTransactionAsync(async () => {
    for (const activity of ACTIVITIES) {
      await insertActivity(db, activity);
    }

    // Historical lots: 94d / 71d / 12d old, 30.00 / 60.00 / 58.50 credits.
    const seededLots: CreditLot[] = [
      {
        id: 'lot-fisica-94d',
        categoryId: 'cat-fisica',
        earnedAt: now - 94 * DAY_MS,
        initialAmount: 3000,
        remainingAmount: 3000,
        sourceTxId: 'tx-demo-lot-1',
      },
      {
        id: 'lot-mental-71d',
        categoryId: 'cat-mental',
        earnedAt: now - 71 * DAY_MS,
        initialAmount: 6000,
        remainingAmount: 6000,
        sourceTxId: 'tx-demo-lot-2',
      },
      {
        id: 'lot-fisica-12d',
        categoryId: 'cat-fisica',
        earnedAt: now - 12 * DAY_MS,
        initialAmount: 5850,
        remainingAmount: 5850,
        sourceTxId: 'tx-demo-lot-3',
      },
    ];
    for (const lot of seededLots) {
      await insertLot(db, lot);
    }

    // Display-only rows for the "Movimientos de hoy" list. They deliberately do
    // not create lots: the seeded lots above already represent the balance.
    const start = todayStart(now);
    const rows: Transaction[] = [
      demoTransaction(
        'tx-demo-1',
        'act-correr',
        'EARN',
        45,
        868,
        { formula: 'GAIN', base: 700, fCantidad: 1.5, fRacha: 1.24, fTopeDiario: 1, fDeuda: 1, registrosDelDia: 1, rachaDias: 12 },
        start + 8 * 3_600_000,
      ),
      demoTransaction(
        'tx-demo-2',
        'act-leer',
        'EARN',
        20,
        400,
        { formula: 'GAIN', base: 400, fCantidad: 1, fRacha: 1, fTopeDiario: 1, fDeuda: 1, registrosDelDia: 1, rachaDias: 0 },
        start + 10 * 3_600_000,
      ),
      demoTransaction(
        'tx-demo-3',
        'act-videojuegos',
        'SPEND',
        1,
        580,
        { formula: 'SPEND', base: 400, fCantidad: 1, fReincidencia: 1.45, vecesEnVentana: 3 },
        start + 12 * 3_600_000,
      ),
    ];
    for (const row of rows) {
      await insertTransaction(db, row);
    }
  });
}
