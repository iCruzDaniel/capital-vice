import {
  addDaysToLogicalDay,
  applyGainToDebt,
  buildFlowSeries,
  calculateCalibration,
  calculateGain,
  calculateSpendCost,
  calculateStreak,
  canChangeWeight,
  canEditTransaction,
  consumeLotsFIFO,
  getAgeMultiplier,
  getDailySpendCap,
  getDebtLimit,
  getFlowRange,
  getLogicalDay,
  getLotAgeDays,
  getLotEffectiveValue,
  getNextTier,
  parseSnapshot,
  serializeSnapshot,
} from '@core/index';
import type { DailyFlow, FlowRangeKey, FlowSeries } from '@core/index';
import { DEFAULT_CONFIG } from '@core/config';
import type {
  ActivityPatch,
  ActivityView,
  CategoryPatch,
  DashboardData,
  DatabaseStatus,
  EconomyService,
  LotView,
  NewActivityInput,
  NewCategoryInput,
  RegisterInput,
  RegisterResult,
  TransactionView,
} from '@core/contracts';
import { EconomyError } from '@core/types';
import type {
  Activity,
  BalanceSummary,
  CalibrationResult,
  Category,
  Cents,
  ConfigSistema,
  CreditLot,
  DayReference,
  Id,
  LogicalDay,
  Millis,
  Transaction,
  Transaction as TransactionType,
  Weight,
  WeightHistoryEntry,
} from '@core/types';
import type { SQLiteDatabase } from 'expo-sqlite';

import { migrate } from '../db/database';
import { seedBaseData } from '../db/seed';
import { newId } from '../id';
import {
  toActivityView,
  toCreditLot,
  toTransaction,
  toTransactionView,
  toWeightHistory,
} from '../mappers';
import {
  countEarnForDay,
  findActivity,
  insertActivity,
  listActivitiesJoined,
  listEarnDays,
  setActivityArchived,
  sumEarnForDay,
  updateActivityRow,
  updateActivityWeight,
} from '../repositories/activityRepo';
import {
  findCategory,
  insertCategory,
  listCategories,
  nextCategorySortOrder,
  setCategoryArchived,
  updateCategoryFields,
} from '../repositories/categoryRepo';
import { loadConfig } from '../repositories/configRepo';
import { ensureDayReference, getDayReference } from '../repositories/dayReferenceRepo';
import { addToDebt, getDebt, setDebt } from '../repositories/debtRepo';
import {
  deleteConsumptionsByTx,
  deleteLot,
  findLot,
  findLotBySourceTx,
  insertConsumption,
  insertLot,
  listActiveLotsJoined,
  listConsumptionsByTx,
  listLots,
  updateLotRemaining,
} from '../repositories/lotRepo';
import {
  countSpendForDay,
  countSpendSince,
  findTransaction,
  insertTransaction,
  listByDay,
  listDebtPaymentsFor,
  listEarnTotalsByDay,
  listFlowTotalsSince,
  listRecent,
  listSpendTotalsByDay,
  markEdited,
  softDelete,
  sumSpendForDay,
} from '../repositories/transactionRepo';
import { asWeight, insertWeightHistory, listWeightHistory } from '../repositories/weightHistoryRepo';

const DAY_MS = 86_400_000;
const STREAK_WINDOW_DAYS = 90;
const HEALTH_WINDOW_DAYS = 14;

export function createEconomyService(db: SQLiteDatabase): EconomyService {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;

  const dayOf = (at: Millis, cfg: ConfigSistema): LogicalDay =>
    getLogicalDay(at, cfg.dia_logico_corte_hora, zone);

  async function summary(at: Millis, cfg: ConfigSistema): Promise<BalanceSummary> {
    const day = dayOf(at, cfg);
    const lots = await listActiveLotsJoined(db);
    let nominal = 0;
    let effective = 0;
    for (const lot of lots) {
      nominal += lot.remaining_amount;
      effective += getLotEffectiveValue(
        { remainingAmount: lot.remaining_amount, earnedAt: lot.earned_at },
        at,
        cfg,
      );
    }

    const reference = await ensureDayReference(db, day, effective, at);
    const spentToday = await sumSpendForDay(db, day);

    return {
      day,
      nominal,
      effective,
      debt: await getDebt(db),
      dayStartEffective: reference.effectiveBalance,
      spendableToday: getDailySpendCap(reference.effectiveBalance, cfg),
      spentToday,
      debtLimit: getDebtLimit(reference.effectiveBalance, cfg),
    };
  }

  async function streakOf(activityId: Id, day: LogicalDay, cfg: ConfigSistema): Promise<number> {
    const completions = await listEarnDays(db, activityId, addDaysToLogicalDay(day, -STREAK_WINDOW_DAYS));
    return calculateStreak({
      completionDates: completions,
      evaluatedDay: day,
      graceDaysPerWeek: cfg.racha_dias_gracia_por_semana,
    }).streakDays;
  }

  async function activityViews(cfg: ConfigSistema, day: LogicalDay): Promise<ActivityView[]> {
    const rows = await listActivitiesJoined(db);
    const views: ActivityView[] = [];

    for (const row of rows) {
      const isEarn = row.kind === 'EARN';
      views.push({
        ...toActivityView(row),
        baseCents: cfg.base_por_peso[row.weight as Weight],
        streakDays: isEarn ? await streakOf(row.id, day, cfg) : 0,
        registrationsToday: isEarn
          ? await countEarnForDay(db, row.id, day)
          : await countSpendForDay(db, row.id, day),
        earnedToday: isEarn ? await sumEarnForDay(db, row.id, day) : 0,
      });
    }

    return views;
  }

  async function vaultViews(at: Millis, cfg: ConfigSistema): Promise<LotView[]> {
    const rows = await listActiveLotsJoined(db);
    return rows.map((row) => {
      const lot = { remainingAmount: row.remaining_amount, earnedAt: row.earned_at };
      const ageDays = getLotAgeDays(row.earned_at, at);
      const next = getNextTier(ageDays, cfg);
      return {
        ...toCreditLot(row),
        ageDays,
        multiplier: getAgeMultiplier(ageDays, cfg),
        effectiveValue: getLotEffectiveValue(lot, at, cfg),
        nextTierDays: next?.days ?? null,
        nextTierMultiplier: next?.multiplier ?? null,
        categoryName: row.category_name,
      };
    });
  }

  async function health(at: Millis, cfg: ConfigSistema): Promise<CalibrationResult> {
    const day = dayOf(at, cfg);
    const since = addDaysToLogicalDay(day, -(HEALTH_WINDOW_DAYS - 1));
    const earnRows = await listEarnTotalsByDay(db, since);
    const spendRows = await listSpendTotalsByDay(db, since);
    const earnedByDay = new Map(earnRows.map((row) => [row.logical_day, row.total]));
    const spentByDay = new Map(spendRows.map((row) => [row.logical_day, row.total]));

    const dailyEarned: Cents[] = [];
    const dailySpent: Cents[] = [];
    for (let offset = HEALTH_WINDOW_DAYS - 1; offset >= 0; offset -= 1) {
      const cursor = addDaysToLogicalDay(day, -offset);
      dailyEarned.push(earnedByDay.get(cursor) ?? 0);
      const spent = spentByDay.get(cursor) ?? 0;
      if (spent > 0) dailySpent.push(spent);
    }

    return calculateCalibration({ dailyEarned, dailySpentModerate: dailySpent, config: cfg });
  }

  async function validateCategoryIds(categoryIds: readonly Id[]): Promise<Id[]> {
    const unique = [...new Set(categoryIds)];
    if (unique.length === 0) {
      throw new EconomyError('UNKNOWN', 'Elige al menos una categoría.');
    }
    for (const categoryId of unique) {
      const category = await findCategory(db, categoryId);
      if (!category) throw new EconomyError('UNKNOWN', 'Esa categoría no existe.');
      if (category.archived) throw new EconomyError('UNKNOWN', 'Esa categoría está archivada.');
    }
    return unique;
  }

  async function persistGain(
    input: RegisterInput,
    at: Millis,
    cfg: ConfigSistema,
  ): Promise<RegisterResult> {
    const day = dayOf(at, cfg);
    const activity = await findActivity(db, input.activityId);
    if (!activity) throw new EconomyError('ACTIVITY_NOT_FOUND', 'Ese hábito ya no existe.');
    if (activity.kind !== 'EARN') {
      throw new EconomyError('UNKNOWN', 'Ese hábito es un gasto, no genera créditos.');
    }

    const registrations = await countEarnForDay(db, activity.id, day);
    const streak = await streakOf(activity.id, day, cfg);
    const debtBefore = await getDebt(db);

    const earn = calculateGain({
      weight: activity.weight,
      qty: input.qty,
      refAmount: activity.refAmount,
      dailyFullCount: activity.dailyFullCount,
      streakDays: streak,
      sameDayRegistration: registrations + 1,
      debtAmount: debtBefore,
      config: cfg,
    });
    const debtResult = applyGainToDebt({ gainAmount: earn.amount, currentDebt: debtBefore, config: cfg });

    const txId = newId('tx');
    const gainTx: TransactionType = {
      id: txId,
      activityId: activity.id,
      timestamp: at,
      logicalDay: day,
      kind: 'EARN',
      qty: input.qty,
      amount: debtResult.adjustedGain,
      multipliersJson: serializeSnapshot({ ...earn.snapshot, debtPayment: debtResult.debtPaid }),
      editedAt: null,
      deletedAt: null,
    };
    await insertTransaction(db, gainTx);

    if (debtResult.debtPaid > 0) {
      await insertTransaction(db, {
        id: newId('tx'),
        activityId: null,
        timestamp: at,
        logicalDay: day,
        kind: 'DEBT_PAYMENT',
        qty: 0,
        amount: debtResult.debtPaid,
        multipliersJson: serializeSnapshot({
          formula: 'DEBT_PAYMENT',
          fDeuda: cfg.deuda_factor_ganancia,
          originalTxId: txId,
          debtPayment: debtResult.debtPaid,
        }),
        editedAt: null,
        deletedAt: null,
      });
    }

    if (debtResult.remainingDebt !== debtBefore) {
      await setDebt(db, debtResult.remainingDebt);
    }

    if (debtResult.lotAmount > 0) {
      await insertLot(db, {
        id: newId('lot'),
        categoryId: activity.categoryIds[0],
        earnedAt: at,
        initialAmount: debtResult.lotAmount,
        remainingAmount: debtResult.lotAmount,
        sourceTxId: txId,
      });
    }

    const tx = await findTransaction(db, txId);
    if (!tx) throw new EconomyError('UNKNOWN', 'No se pudo guardar la transacción.');

    return {
      tx,
      earn,
      debtBefore,
      debtAfter: debtResult.remainingDebt,
      summary: await summary(at, cfg),
    };
  }

  async function persistSpend(
    input: RegisterInput,
    at: Millis,
    cfg: ConfigSistema,
  ): Promise<RegisterResult> {
    const day = dayOf(at, cfg);
    const activity = await findActivity(db, input.activityId);
    if (!activity) throw new EconomyError('ACTIVITY_NOT_FOUND', 'Ese hábito ya no existe.');
    if (activity.kind !== 'SPEND') {
      throw new EconomyError('UNKNOWN', 'Ese hábito genera créditos, no es un gasto.');
    }

    const previous = await countSpendSince(db, activity.id, at - cfg.reincidencia_ventana_dias * DAY_MS);
    const spend = calculateSpendCost({
      weight: activity.weight,
      qty: input.qty,
      refAmount: activity.refAmount,
      previousOccurrencesInWindow: previous,
      config: cfg,
    });

    const before = await summary(at, cfg);
    const spendableToday = getDailySpendCap(before.dayStartEffective, cfg);
    const remainingToday = Math.max(0, spendableToday - before.spentToday);

    const cost = spend.amount;
    const debtLimit = getDebtLimit(before.dayStartEffective, cfg);

    if (cost > before.effective) {
      const deficit = cost - before.effective;
      if (before.debt + deficit > debtLimit) {
        throw new EconomyError(
          'DEBT_LIMIT_EXCEEDED',
          `Tu límite de deuda es ${formatCredits(debtLimit)} y este gasto lo supera.`,
        );
      }
    } else if (before.spentToday + cost > spendableToday) {
      throw new EconomyError(
        'DAILY_CAP_EXCEEDED',
        `Hoy te quedan ${formatCredits(remainingToday)} para gastar.`,
      );
    }

    const activeLots = await listActiveLotsJoined(db);
    const fifo = consumeLotsFIFO({
      cost,
      lots: activeLots.map((row) => ({
        id: row.id,
        categoryId: row.category_id,
        earnedAt: row.earned_at,
        remainingAmount: row.remaining_amount,
      })),
      at,
      config: cfg,
    });

    if (!fifo.ok) {
      throw new EconomyError('INSUFFICIENT_BALANCE', 'No tienes créditos suficientes para este gasto.');
    }

    const deficitCreated = cost > before.effective ? cost - before.effective : 0;
    const txId = newId('tx');

    await insertTransaction(db, {
      id: txId,
      activityId: activity.id,
      timestamp: at,
      logicalDay: day,
      kind: 'SPEND',
      qty: input.qty,
      amount: cost,
      multipliersJson: serializeSnapshot({
        ...spend.snapshot,
        ageMultipliersByLot: fifo.consumptions.map((entry) => ({
          lotId: entry.lotId,
          multiplier: entry.multiplierApplied,
          unitsConsumed: entry.unitsConsumed,
        })),
        deficitCreated,
      }),
      editedAt: null,
      deletedAt: null,
    });

    for (const entry of fifo.consumptions) {
      await insertConsumption(db, {
        id: newId('cons'),
        txId,
        lotId: entry.lotId,
        unitsConsumed: entry.unitsConsumed,
        multiplierApplied: entry.multiplierApplied,
        valueConsumed: entry.valueConsumed,
      });
    }
    for (const lot of fifo.remainingLots) {
      const original = activeLots.find((row) => row.id === lot.id);
      if (original && original.remaining_amount !== lot.remainingAmount) {
        await updateLotRemaining(db, lot.id, lot.remainingAmount);
      }
    }

    if (deficitCreated > 0) {
      await addToDebt(db, deficitCreated);
    }

    const tx = await findTransaction(db, txId);
    if (!tx) throw new EconomyError('UNKNOWN', 'No se pudo guardar la transacción.');

    return {
      tx,
      spend,
      fifo,
      debtBefore: before.debt,
      debtAfter: await getDebt(db),
      summary: await summary(at, cfg),
    };
  }

  async function reverse(tx: Transaction, at: Millis): Promise<void> {
    if (tx.kind === 'EARN') {
      const lot = await findLotBySourceTx(db, tx.id);
      if (lot) {
        if (lot.remainingAmount !== lot.initialAmount) {
          throw new EconomyError(
            'UNKNOWN',
            'No puedes editar: parte de esos créditos ya se gastó. Ajusta el gasto primero.',
          );
        }
        await deleteLot(db, lot.id);
      }
      const payments = await listDebtPaymentsFor(db, tx.id);
      for (const payment of payments) {
        await addToDebt(db, payment.amount);
        await softDelete(db, payment.id, at);
      }
      return;
    }

    if (tx.kind === 'SPEND') {
      const consumptions = await listConsumptionsByTx(db, tx.id);
      for (const consumption of consumptions) {
        const lot = await findLot(db, consumption.lot_id);
        if (lot) {
          await updateLotRemaining(db, lot.id, lot.remainingAmount + consumption.units_consumed);
        }
      }
      await deleteConsumptionsByTx(db, tx.id);
      const snapshot = parseSnapshot(tx.multipliersJson);
      if (snapshot.deficitCreated) {
        await addToDebt(db, -snapshot.deficitCreated);
      }
      return;
    }

    throw new EconomyError('UNKNOWN', 'Esa fila no se puede editar directamente.');
  }

  async function requireEditable(txId: Id, at: Millis, cfg: ConfigSistema): Promise<Transaction> {
    const tx = await findTransaction(db, txId);
    if (!tx) throw new EconomyError('UNKNOWN', 'Transacción no encontrada.');
    const guard = canEditTransaction({ timestamp: tx.timestamp, deletedAt: tx.deletedAt }, at, cfg);
    if (!guard.allowed) {
      throw new EconomyError('EDIT_WINDOW_CLOSED', 'Solo puedes editar o borrar dentro de las 24 h.');
    }
    return tx;
  }

  return {
    async initialize(): Promise<DatabaseStatus> {
      const status = await migrate(db);
      if (status.state === 'newer') return status;
      await seedBaseData(db);
      return status;
    },

    async getSummary(at: Millis = Date.now()): Promise<BalanceSummary> {
      return summary(at, await loadConfig(db));
    },

    async getDashboard(at: Millis = Date.now()): Promise<DashboardData> {
      const cfg = await loadConfig(db);
      const data = await summary(at, cfg);
      const activities = await activityViews(cfg, data.day);
      const today = await listByDay(db, data.day);
      const recent = await listRecent(db, 20);

      return {
        summary: data,
        activities,
        todayTransactions: today.map((row) => ({
          ...toTransactionView(row),
          isEditable:
            (row.kind === 'EARN' || row.kind === 'SPEND') &&
            canEditTransaction({ timestamp: row.timestamp, deletedAt: row.deleted_at }, at, cfg)
              .allowed,
        })),
        recentTransactions: recent.map((row) => ({
          ...toTransactionView(row),
          isEditable:
            (row.kind === 'EARN' || row.kind === 'SPEND') &&
            canEditTransaction({ timestamp: row.timestamp, deletedAt: row.deleted_at }, at, cfg)
              .allowed,
        })),
        vaultLots: await vaultViews(at, cfg),
        categories: await listCategories(db),
        health: await health(at, cfg),
        streakDays: Math.max(0, ...activities.filter((a) => a.kind === 'EARN').map((a) => a.streakDays)),
      };
    },

    async getLots(at: Millis = Date.now()): Promise<LotView[]> {
      return vaultViews(at, await loadConfig(db));
    },

    async getTransactions(day?: LogicalDay): Promise<TransactionView[]> {
      const cfg = await loadConfig(db);
      const at = Date.now();
      const rows = day ? await listByDay(db, day) : await listRecent(db, 50);
      return rows.map((row) => ({
        ...toTransactionView(row),
        isEditable:
          (row.kind === 'EARN' || row.kind === 'SPEND') &&
          canEditTransaction({ timestamp: row.timestamp, deletedAt: row.deleted_at }, at, cfg).allowed,
      }));
    },

    async listCategories(includeArchived = false): Promise<Category[]> {
      return listCategories(db, includeArchived);
    },

    async createCategory(input: NewCategoryInput): Promise<Category> {
      const name = input.name.trim();
      if (name.length === 0) throw new EconomyError('UNKNOWN', 'Ponle un nombre a la categoría.');
      const color = input.color.trim();
      if (color.length === 0) throw new EconomyError('UNKNOWN', 'Elige un color para la categoría.');

      const category: Category = {
        id: newId('cat'),
        name,
        color,
        sortOrder: input.sortOrder ?? (await nextCategorySortOrder(db)),
        archived: false,
      };
      await insertCategory(db, category);
      return category;
    },

    async updateCategory(id: Id, patch: CategoryPatch): Promise<Category> {
      const current = await findCategory(db, id);
      if (!current) throw new EconomyError('UNKNOWN', 'Esa categoría no existe.');
      const name = patch.name?.trim();
      if (name !== undefined && name.length === 0) {
        throw new EconomyError('UNKNOWN', 'Ponle un nombre a la categoría.');
      }
      const color = patch.color?.trim();
      if (color !== undefined && color.length === 0) {
        throw new EconomyError('UNKNOWN', 'Elige un color para la categoría.');
      }
      await updateCategoryFields(db, id, {
        name: name ?? undefined,
        color: color ?? undefined,
        sortOrder: patch.sortOrder,
      });
      const updated = await findCategory(db, id);
      if (!updated) throw new EconomyError('UNKNOWN', 'Esa categoría no existe.');
      return updated;
    },

    async archiveCategory(id: Id, archived = true): Promise<void> {
      const category = await findCategory(db, id);
      if (!category) throw new EconomyError('UNKNOWN', 'Esa categoría no existe.');
      await db.withTransactionAsync(async () => {
        await setCategoryArchived(db, id, archived);
      });
    },

    async listActivities(includeArchived = false): Promise<ActivityView[]> {
      const cfg = await loadConfig(db);
      if (includeArchived) {
        const day = dayOf(Date.now(), cfg);
        return activityViews(cfg, day);
      }
      return activityViews(cfg, dayOf(Date.now(), cfg));
    },

    async createActivity(input: NewActivityInput): Promise<Activity> {
      const cfg = await loadConfig(db);
      const categoryIds = await validateCategoryIds(input.categoryIds);
      const name = input.name.trim();
      if (name.length === 0) throw new EconomyError('UNKNOWN', 'Ponle un nombre al hábito.');
      if (input.refAmount <= 0) throw new EconomyError('UNKNOWN', 'La referencia debe ser mayor que cero.');
      if (input.dailyFullCount !== undefined && input.dailyFullCount < 1) {
        throw new EconomyError('UNKNOWN', 'El tope diario debe ser al menos 1.');
      }
      if (input.weeklyTarget != null) {
        if (!Number.isFinite(input.weeklyTarget) || input.weeklyTarget < 0) {
          throw new EconomyError('UNKNOWN', 'La meta semanal no puede ser negativa.');
        }
        if (input.kind === 'EARN' && input.weeklyTarget === 0) {
          throw new EconomyError('UNKNOWN', 'En un beneficio, la meta semanal debe ser al menos 1.');
        }
      }

      const activity: Activity = {
        id: newId('act'),
        categoryIds,
        kind: input.kind,
        name,
        weight: asWeight(input.weight),
        unit: input.unit,
        refAmount: input.refAmount,
        dailyFullCount: input.dailyFullCount ?? cfg.tope_diario_habito.registros_completos,
        weeklyTarget: input.weeklyTarget ?? null,
        archived: false,
        weightUpdatedAt: null,
      };
      await db.withTransactionAsync(async () => {
        await insertActivity(db, activity);
      });
      return activity;
    },

    async updateActivity(id: Id, patch: ActivityPatch): Promise<Activity> {
      const activity = await findActivity(db, id);
      if (!activity) throw new EconomyError('ACTIVITY_NOT_FOUND', 'Ese hábito ya no existe.');
      const name = patch.name?.trim();
      if (name !== undefined && name.length === 0) {
        throw new EconomyError('UNKNOWN', 'Ponle un nombre al hábito.');
      }
      const categoryIds = patch.categoryIds
        ? await validateCategoryIds(patch.categoryIds)
        : undefined;
      if (patch.refAmount !== undefined && patch.refAmount <= 0) {
        throw new EconomyError('UNKNOWN', 'La referencia debe ser mayor que cero.');
      }
      if (patch.dailyFullCount !== undefined && patch.dailyFullCount < 1) {
        throw new EconomyError('UNKNOWN', 'El tope diario debe ser al menos 1.');
      }
      if (patch.weeklyTarget != null) {
        if (!Number.isFinite(patch.weeklyTarget) || patch.weeklyTarget < 0) {
          throw new EconomyError('UNKNOWN', 'La meta semanal no puede ser negativa.');
        }
        if (activity.kind === 'EARN' && patch.weeklyTarget === 0) {
          throw new EconomyError('UNKNOWN', 'En un beneficio, la meta semanal debe ser al menos 1.');
        }
      }
      await db.withTransactionAsync(async () => {
        await updateActivityRow(db, id, {
          name: name ?? undefined,
          categoryIds,
          unit: patch.unit,
          refAmount: patch.refAmount,
          dailyFullCount: patch.dailyFullCount,
          weeklyTarget: patch.weeklyTarget,
        });
      });
      const updated = await findActivity(db, id);
      if (!updated) throw new EconomyError('ACTIVITY_NOT_FOUND', 'Ese hábito ya no existe.');
      return updated;
    },

    async archiveActivity(id: Id, archived = true): Promise<void> {
      const activity = await findActivity(db, id);
      if (!activity) throw new EconomyError('ACTIVITY_NOT_FOUND', 'Ese hábito ya no existe.');
      await setActivityArchived(db, id, archived);
    },

    async registerGain(input: RegisterInput): Promise<RegisterResult> {
      const cfg = await loadConfig(db);
      const at = input.timestamp ?? Date.now();
      let result: RegisterResult | null = null;
      await db.withTransactionAsync(async () => {
        result = await persistGain(input, at, cfg);
      });
      if (!result) throw new EconomyError('UNKNOWN', 'No se pudo registrar la ganancia.');
      return result;
    },

    async registerSpend(input: RegisterInput): Promise<RegisterResult> {
      const cfg = await loadConfig(db);
      const at = input.timestamp ?? Date.now();
      let result: RegisterResult | null = null;
      await db.withTransactionAsync(async () => {
        result = await persistSpend(input, at, cfg);
      });
      if (!result) throw new EconomyError('UNKNOWN', 'No se pudo registrar el gasto.');
      return result;
    },

    async editTransaction(
      txId: Id,
      patch: { qty?: number; timestamp?: Millis },
      at: Millis = Date.now(),
    ): Promise<RegisterResult> {
      const cfg = await loadConfig(db);
      const original = await requireEditable(txId, at, cfg);
      if (!original.activityId) {
        throw new EconomyError('UNKNOWN', 'Esa fila no se puede editar.');
      }
      const activityId = original.activityId;

      let result: RegisterResult | null = null;
      await db.withTransactionAsync(async () => {
        await reverse(original, at);
        await softDelete(db, original.id, at);
        const nextInput: RegisterInput = {
          activityId,
          qty: patch.qty ?? original.qty,
          timestamp: patch.timestamp ?? original.timestamp,
        };
        result =
          original.kind === 'EARN'
            ? await persistGain(nextInput, nextInput.timestamp ?? at, cfg)
            : await persistSpend(nextInput, nextInput.timestamp ?? at, cfg);
      });
      if (!result) throw new EconomyError('UNKNOWN', 'No se pudo aplicar la edición.');
      return result;
    },

    async deleteTransaction(txId: Id, at: Millis = Date.now()): Promise<void> {
      const cfg = await loadConfig(db);
      const original = await requireEditable(txId, at, cfg);
      await db.withTransactionAsync(async () => {
        await reverse(original, at);
        await softDelete(db, original.id, at);
      });
    },

    async changeWeight(activityId: Id, newWeight: Weight, at: Millis = Date.now()): Promise<Activity> {
      const cfg = await loadConfig(db);
      const weight = asWeight(newWeight);
      const activity = await findActivity(db, activityId);
      if (!activity) throw new EconomyError('ACTIVITY_NOT_FOUND', 'Ese hábito ya no existe.');

      const guard = canChangeWeight({ weightUpdatedAt: activity.weightUpdatedAt }, at, cfg);
      if (!guard.allowed) {
        throw new EconomyError(
          'WEIGHT_COOLDOWN',
          'Solo puedes ajustar el peso una vez cada 30 días.',
        );
      }

      await db.withTransactionAsync(async () => {
        await updateActivityWeight(db, activity.id, weight, at);
        await insertWeightHistory(db, {
          id: newId('wh'),
          activityId: activity.id,
          oldWeight: activity.weight,
          newWeight: weight,
          changedAt: at,
        });
      });

      const updated = await findActivity(db, activityId);
      if (!updated) throw new EconomyError('ACTIVITY_NOT_FOUND', 'Ese hábito ya no existe.');
      return updated;
    },

    async getWeightHistory(activityId: Id): Promise<WeightHistoryEntry[]> {
      return listWeightHistory(db, activityId);
    },

    async getDayReference(day: LogicalDay): Promise<DayReference | null> {
      return getDayReference(db, day);
    },

    async getHealth(at: Millis = Date.now()): Promise<CalibrationResult> {
      return health(at, await loadConfig(db));
    },

    async getFlowSeries(range: FlowRangeKey, at: Millis = Date.now()): Promise<FlowSeries> {
      const cfg = await loadConfig(db);
      const today = dayOf(at, cfg);
      const option = getFlowRange(range);
      const since = addDaysToLogicalDay(today, -(option.days - 1));
      const rows = await listFlowTotalsSince(db, since);
      const totals = new Map(rows.map((row) => [`${row.logical_day}|${row.kind}`, row.total]));

      const daily: DailyFlow[] = [];
      for (let offset = option.days - 1; offset >= 0; offset -= 1) {
        const cursor = addDaysToLogicalDay(today, -offset);
        daily.push({
          day: cursor,
          earned: totals.get(`${cursor}|EARN`) ?? 0,
          spent: totals.get(`${cursor}|SPEND`) ?? 0,
        });
      }
      return buildFlowSeries(daily, option.bucketDays);
    },

    async close(): Promise<void> {
      await db.closeAsync();
    },
  };
}

function formatCredits(cents: Cents): string {
  return `${(cents / 100).toFixed(2)} créditos`;
}

export { DEFAULT_CONFIG };
export type { CreditLot, Transaction };
