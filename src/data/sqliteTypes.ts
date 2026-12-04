/** Raw row shapes exactly as SQLite returns them. Booleans are 0/1 integers. */
export interface CategoryRow {
  id: string;
  name: string;
  color: string;
  sort_order: number;
  archived: number;
}

export interface ActivityRow {
  id: string;
  category_id: string;
  kind: 'EARN' | 'SPEND';
  name: string;
  weight: number;
  unit: 'MIN' | 'REPS' | 'COUNT' | 'CUSTOM';
  ref_amount: number;
  daily_full_count: number;
  weekly_target: number | null;
  archived: number;
  weight_updated_at: number | null;
}

export interface ActivityJoinedRow extends ActivityRow {
  category_name: string;
  category_color: string;
  category_ids: string | null;
  category_names: string | null;
}

export interface TransactionRow {
  id: string;
  activity_id: string | null;
  timestamp: number;
  logical_day: string;
  kind: 'EARN' | 'SPEND' | 'DEBT_PAYMENT' | 'ADJUST';
  qty: number;
  amount: number;
  multipliers_json: string;
  edited_at: number | null;
  deleted_at: number | null;
}

export interface TransactionJoinedRow extends TransactionRow {
  activity_name: string | null;
  category_name: string | null;
  category_names: string | null;
  activity_kind: 'EARN' | 'SPEND' | null;
}

export interface CreditLotRow {
  id: string;
  category_id: string;
  earned_at: number;
  initial_amount: number;
  remaining_amount: number;
  source_tx_id: string;
}

export interface CreditLotJoinedRow extends CreditLotRow {
  category_name: string;
}

export interface LotConsumptionRow {
  id: string;
  tx_id: string;
  lot_id: string;
  units_consumed: number;
  multiplier_applied: number;
  value_consumed: number;
}

export interface DebtRow {
  id: number;
  amount: number;
}

export interface WeightHistoryRow {
  id: string;
  activity_id: string;
  old_weight: number;
  new_weight: number;
  changed_at: number;
}

export interface DayReferenceRow {
  day: string;
  effective_balance: number;
  captured_at: number;
}

export interface ConfigRow {
  key: string;
  value: string;
}
