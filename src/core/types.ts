/**
 * Domain types shared by every layer.
 * `src/core` is pure TypeScript: it must never import React Native, Expo or SQLite.
 */

/** Integer hundredths of one credit. 7.20 credits => 720 cents. */
export type Cents = number;

/** UTC epoch milliseconds. */
export type Millis = number;

/** Local logical day, already shifted by the 04:00 cutoff. Format: YYYY-MM-DD. */
export type LogicalDay = string;

export type Id = string;

export type Weight = 1 | 2 | 3 | 4 | 5;

export type ActivityKind = 'EARN' | 'SPEND';
export type TxKind = 'EARN' | 'SPEND' | 'DEBT_PAYMENT' | 'ADJUST';
export type Unit = 'MIN' | 'REPS' | 'COUNT' | 'CUSTOM';

export interface Category {
  id: Id;
  parentId: Id | null;
  name: string;
  color: string;
  sortOrder: number;
  archived: boolean;
}

export interface Activity {
  id: Id;
  categoryId: Id;
  kind: ActivityKind;
  name: string;
  weight: Weight;
  unit: Unit;
  refAmount: number;
  dailyFullCount: number;
  weeklyTarget: number | null;
  archived: boolean;
  weightUpdatedAt: Millis | null;
}

export interface CreditLot {
  id: Id;
  categoryId: Id;
  earnedAt: Millis;
  initialAmount: Cents;
  remainingAmount: Cents;
  sourceTxId: Id;
}

export interface Transaction {
  id: Id;
  activityId: Id | null;
  timestamp: Millis;
  logicalDay: LogicalDay;
  kind: TxKind;
  qty: number;
  amount: Cents;
  multipliersJson: string;
  editedAt: Millis | null;
  deletedAt: Millis | null;
}

export interface LotConsumption {
  id: Id;
  txId: Id;
  lotId: Id;
  unitsConsumed: Cents;
  multiplierApplied: number;
  valueConsumed: Cents;
}

export interface DebtState {
  amount: Cents;
}

export interface WeightHistoryEntry {
  id: Id;
  activityId: Id;
  oldWeight: Weight;
  newWeight: Weight;
  changedAt: Millis;
}

export interface DayReference {
  day: LogicalDay;
  effectiveBalance: Cents;
  capturedAt: Millis;
}

export interface ConfigSistema {
  base_por_peso: Record<Weight, Cents>;
  cantidad_factor_max: number;
  racha_incremento_por_dia: number;
  racha_factor_max_extra: number;
  racha_dias_gracia_por_semana: number;
  tope_diario_habito: {
    registros_completos: number;
    factor_tercero: number;
    factor_cuarto_en_adelante: number;
  };
  reincidencia_incremento: number;
  reincidencia_ventana_dias: number;
  reincidencia_factor_max: number;
  antiguedad_tramos: { dias: number; mult: number }[];
  antiguedad_semanal_extra: number;
  antiguedad_mult_max: number;
  tope_gasto_diario_pct: number;
  deuda_limite_pct: number;
  /** In cents; 1000 = 10 credits. */
  deuda_piso_creditos: Cents;
  deuda_factor_ganancia: number;
  dia_logico_corte_hora: number;
  edit_window_hours: number;
  weight_change_cooldown_days: number;
  calibracion: {
    dia_bueno_min: Cents;
    dia_bueno_max: Cents;
    gasto_moderado_min: Cents;
    gasto_moderado_max: Cents;
  };
}

/** Exact factors used by a transaction. Stored as JSON; immutable once written. */
export interface MultipliersSnapshot {
  formula: 'GAIN' | 'SPEND' | 'DEBT_PAYMENT' | 'ADJUST';
  base?: Cents;
  fCantidad?: number;
  fRacha?: number;
  fTopeDiario?: number;
  fDeuda?: number;
  fReincidencia?: number;
  registrosDelDia?: number;
  rachaDias?: number;
  vecesEnVentana?: number;
  ageMultipliersByLot?: { lotId: Id; multiplier: number; unitsConsumed: Cents }[];
  /** Cross-row link: the EARN transaction this DEBT_PAYMENT settles. */
  originalTxId?: Id;
  debtPayment?: Cents;
  deficitCreated?: Cents;
}

export interface EarnInput {
  weight: Weight;
  qty: number;
  refAmount: number;
  streakDays: number;
  /** 1-based: the first registration of the day is 1. */
  sameDayRegistration: number;
  debtAmount: Cents;
  config: ConfigSistema;
}

export interface EarnResult {
  amount: Cents;
  base: Cents;
  fCantidad: number;
  fRacha: number;
  fTopeDiario: number;
  fDeuda: number;
  snapshot: MultipliersSnapshot;
}

export interface SpendInput {
  weight: Weight;
  qty: number;
  refAmount: number;
  previousOccurrencesInWindow: number;
  config: ConfigSistema;
}

export interface SpendResult {
  amount: Cents;
  base: Cents;
  fCantidad: number;
  fReincidencia: number;
  snapshot: MultipliersSnapshot;
}

export interface FifoLotInput {
  id: Id;
  categoryId: Id;
  earnedAt: Millis;
  remainingAmount: Cents;
}

export interface FifoInput {
  cost: Cents;
  lots: readonly FifoLotInput[];
  at: Millis;
  config: ConfigSistema;
  /** null/undefined = any category. The parameter exists from day one for F5. */
  allowedCategoryIds?: readonly Id[] | null;
}

export interface FifoConsumption {
  lotId: Id;
  categoryId: Id;
  unitsConsumed: Cents;
  multiplierApplied: number;
  valueConsumed: Cents;
}

export interface FifoResult {
  ok: boolean;
  consumptions: FifoConsumption[];
  totalUnitsConsumed: Cents;
  totalEffectiveValue: Cents;
  bonusCents: Cents;
  shortfall: Cents;
  remainingLots: FifoLotInput[];
}

export interface BalanceSummary {
  day: LogicalDay;
  nominal: Cents;
  effective: Cents;
  debt: Cents;
  dayStartEffective: Cents;
  spendableToday: Cents;
  spentToday: Cents;
  debtLimit: Cents;
}

export interface CalibrationResult {
  sampleDays: number;
  avgEarnedPerDay: Cents;
  avgModerateSpend: Cents;
  earnedStatus: 'LOW' | 'OK' | 'HIGH';
  spendStatus: 'LOW' | 'OK' | 'HIGH';
  isInflated: boolean;
  isDeflated: boolean;
}

export type EconomyErrorCode =
  | 'DAILY_CAP_EXCEEDED'
  | 'DEBT_LIMIT_EXCEEDED'
  | 'EDIT_WINDOW_CLOSED'
  | 'WEIGHT_COOLDOWN'
  | 'ACTIVITY_NOT_FOUND'
  | 'INVALID_WEIGHT'
  | 'CATEGORY_CYCLE'
  | 'INSUFFICIENT_BALANCE'
  | 'UNKNOWN';

export class EconomyError extends Error {
  readonly code: EconomyErrorCode;

  constructor(code: EconomyErrorCode, message: string) {
    super(message);
    this.name = 'EconomyError';
    this.code = code;
  }
}
