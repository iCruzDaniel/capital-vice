import type {
  Activity,
  Category,
  CreditLot,
  DayReference,
  Transaction,
  Weight,
  WeightHistoryEntry,
} from '@core/types';

import type {
  ActivityJoinedRow,
  ActivityRow,
  CategoryRow,
  CreditLotRow,
  DayReferenceRow,
  TransactionJoinedRow,
  TransactionRow,
  WeightHistoryRow,
} from './sqliteTypes';

const LIST_SEPARATOR = '\u001f';

export function splitList(value: string | null | undefined): string[] {
  if (!value) return [];
  return value.split(LIST_SEPARATOR).filter(Boolean);
}

export function toBool(value: number): boolean {
  return value === 1;
}

export function fromBool(value: boolean): number {
  return value ? 1 : 0;
}

export function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    sortOrder: row.sort_order,
    archived: toBool(row.archived),
  };
}

export function toActivity(row: ActivityRow & { category_ids?: string | null }): Activity {
  const categoryIds = splitList(row.category_ids);
  return {
    id: row.id,
    categoryIds: categoryIds.length > 0 ? categoryIds : [row.category_id],
    kind: row.kind,
    name: row.name,
    weight: row.weight as Weight,
    unit: row.unit,
    refAmount: row.ref_amount,
    dailyFullCount: row.daily_full_count,
    weeklyTarget: row.weekly_target,
    archived: toBool(row.archived),
    weightUpdatedAt: row.weight_updated_at,
  };
}

export function toActivityView(
  row: ActivityJoinedRow,
): Activity & { categoryName: string; categoryNames: string[]; categoryColor: string } {
  const categoryNames = splitList(row.category_names);
  const names = categoryNames.length > 0 ? categoryNames : [row.category_name];
  return {
    ...toActivity(row),
    categoryName: names.join(' · '),
    categoryNames: names,
    categoryColor: row.category_color,
  };
}

export function toTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    activityId: row.activity_id,
    timestamp: row.timestamp,
    logicalDay: row.logical_day,
    kind: row.kind,
    qty: row.qty,
    amount: row.amount,
    multipliersJson: row.multipliers_json,
    editedAt: row.edited_at,
    deletedAt: row.deleted_at,
  };
}

export function toTransactionView(row: TransactionJoinedRow) {
  const categoryNames = splitList(row.category_names);
  const names = categoryNames.length > 0 ? categoryNames : row.category_name ? [row.category_name] : [];
  return {
    ...toTransaction(row),
    activityName: row.activity_name ?? 'Ajuste',
    categoryName: names.length > 0 ? names.join(' · ') : 'Sistema',
    categoryNames: names.length > 0 ? names : ['Sistema'],
    activityKind: row.activity_kind,
  };
}

export function toCreditLot(row: CreditLotRow): CreditLot {
  return {
    id: row.id,
    categoryId: row.category_id,
    earnedAt: row.earned_at,
    initialAmount: row.initial_amount,
    remainingAmount: row.remaining_amount,
    sourceTxId: row.source_tx_id,
  };
}

export function toWeightHistory(row: WeightHistoryRow): WeightHistoryEntry {
  return {
    id: row.id,
    activityId: row.activity_id,
    oldWeight: row.old_weight as Weight,
    newWeight: row.new_weight as Weight,
    changedAt: row.changed_at,
  };
}

export function toDayReference(row: DayReferenceRow): DayReference {
  return {
    day: row.day,
    effectiveBalance: row.effective_balance,
    capturedAt: row.captured_at,
  };
}
