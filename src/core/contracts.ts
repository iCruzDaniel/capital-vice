import type { FlowRangeKey, FlowSeries } from './flow';
import type {
  Activity,
  ActivityKind,
  BalanceSummary,
  CalibrationResult,
  Category,
  Cents,
  CreditLot,
  DayReference,
  EarnResult,
  FifoResult,
  Id,
  LogicalDay,
  Millis,
  SpendResult,
  Transaction,
  Unit,
  Weight,
  WeightHistoryEntry,
} from './types';

/** A credit lot enriched for the Bóveda screen. */
export interface LotView extends CreditLot {
  ageDays: number;
  multiplier: number;
  effectiveValue: Cents;
  nextTierDays: number | null;
  nextTierMultiplier: number | null;
  categoryName: string;
}

export interface ActivityView extends Activity {
  /** Human-readable list, e.g. "Física · Mental". */
  categoryName: string;
  categoryNames: string[];
  categoryColor: string;
  baseCents: Cents;
  streakDays: number;
  registrationsToday: number;
  earnedToday: Cents;
}

export interface TransactionView extends Transaction {
  activityName: string;
  categoryName: string;
  categoryNames: string[];
  activityKind: ActivityKind | null;
  isEditable: boolean;
}

export type DatabaseState = 'fresh' | 'upgraded' | 'current' | 'newer';

export interface DatabaseStatus {
  state: DatabaseState;
  fromVersion: number;
  toVersion: number;
}

export interface NewActivityInput {
  categoryIds: Id[];
  kind: ActivityKind;
  name: string;
  weight: Weight;
  unit: Unit;
  refAmount: number;
  dailyFullCount?: number;
  weeklyTarget?: number | null;
}

export interface ActivityPatch {
  name?: string;
  categoryIds?: Id[];
  unit?: Unit;
  refAmount?: number;
  dailyFullCount?: number;
  weeklyTarget?: number | null;
}

export interface NewCategoryInput {
  name: string;
  color: string;
  sortOrder?: number;
}

export interface CategoryPatch {
  name?: string;
  color?: string;
  sortOrder?: number;
}

export interface RegisterInput {
  activityId: Id;
  qty: number;
  timestamp?: Millis;
}

export interface RegisterResult {
  tx: Transaction;
  earn?: EarnResult;
  spend?: SpendResult;
  fifo?: FifoResult;
  debtBefore: Cents;
  debtAfter: Cents;
  summary: BalanceSummary;
}

export interface DashboardData {
  summary: BalanceSummary;
  activities: ActivityView[];
  todayTransactions: TransactionView[];
  recentTransactions: TransactionView[];
  vaultLots: LotView[];
  categories: Category[];
  health: CalibrationResult;
  streakDays: number;
}

export interface EconomyService {
  initialize(): Promise<DatabaseStatus>;
  getDashboard(at?: Millis): Promise<DashboardData>;
  getSummary(at?: Millis): Promise<BalanceSummary>;
  getLots(at?: Millis): Promise<LotView[]>;
  getTransactions(day?: LogicalDay): Promise<TransactionView[]>;
  listCategories(includeArchived?: boolean): Promise<Category[]>;
  createCategory(input: NewCategoryInput): Promise<Category>;
  updateCategory(id: Id, patch: CategoryPatch): Promise<Category>;
  archiveCategory(id: Id, archived?: boolean): Promise<void>;
  listActivities(includeArchived?: boolean): Promise<ActivityView[]>;
  createActivity(input: NewActivityInput): Promise<Activity>;
  updateActivity(id: Id, patch: ActivityPatch): Promise<Activity>;
  archiveActivity(id: Id, archived?: boolean): Promise<void>;
  registerGain(input: RegisterInput): Promise<RegisterResult>;
  registerSpend(input: RegisterInput): Promise<RegisterResult>;
  editTransaction(txId: Id, patch: { qty?: number; timestamp?: Millis }, now?: Millis): Promise<RegisterResult>;
  deleteTransaction(txId: Id, now?: Millis): Promise<void>;
  changeWeight(activityId: Id, newWeight: Weight, now?: Millis): Promise<Activity>;
  getWeightHistory(activityId: Id): Promise<WeightHistoryEntry[]>;
  getDayReference(day: LogicalDay): Promise<DayReference | null>;
  getHealth(at?: Millis): Promise<CalibrationResult>;
  getFlowSeries(range: FlowRangeKey, at?: Millis): Promise<FlowSeries>;
  close(): Promise<void>;
}

export interface Clock {
  now(): Millis;
  timeZone(): string;
}

export interface IdGenerator {
  next(): Id;
}
