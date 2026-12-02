/** SQL for version 1 of the ledger. Every statement must be idempotent. */
export const SCHEMA_VERSION = 1;

export const SCHEMA_V1: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY NOT NULL,
    parent_id TEXT REFERENCES categories(id),
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    archived INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id),
    kind TEXT NOT NULL CHECK (kind IN ('EARN', 'SPEND')),
    name TEXT NOT NULL,
    weight INTEGER NOT NULL CHECK (weight BETWEEN 1 AND 5),
    unit TEXT NOT NULL CHECK (unit IN ('MIN', 'REPS', 'COUNT', 'CUSTOM')),
    ref_amount REAL NOT NULL,
    daily_full_count INTEGER NOT NULL DEFAULT 2,
    weekly_target INTEGER,
    archived INTEGER NOT NULL DEFAULT 0,
    weight_updated_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY NOT NULL,
    activity_id TEXT REFERENCES activities(id),
    timestamp INTEGER NOT NULL,
    logical_day TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('EARN', 'SPEND', 'DEBT_PAYMENT', 'ADJUST')),
    qty REAL NOT NULL DEFAULT 0,
    amount INTEGER NOT NULL,
    multipliers_json TEXT NOT NULL,
    edited_at INTEGER,
    deleted_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS credit_lots (
    id TEXT PRIMARY KEY NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id),
    earned_at INTEGER NOT NULL,
    initial_amount INTEGER NOT NULL,
    remaining_amount INTEGER NOT NULL,
    source_tx_id TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS lot_consumptions (
    id TEXT PRIMARY KEY NOT NULL,
    tx_id TEXT NOT NULL REFERENCES transactions(id),
    lot_id TEXT NOT NULL REFERENCES credit_lots(id),
    units_consumed INTEGER NOT NULL,
    multiplier_applied REAL NOT NULL,
    value_consumed INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS debt (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    amount INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS config_sistema (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS weight_history (
    id TEXT PRIMARY KEY NOT NULL,
    activity_id TEXT NOT NULL REFERENCES activities(id),
    old_weight INTEGER NOT NULL,
    new_weight INTEGER NOT NULL,
    changed_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS day_reference (
    day TEXT PRIMARY KEY NOT NULL,
    effective_balance INTEGER NOT NULL,
    captured_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_lots_earned_at ON credit_lots (earned_at)`,
  `CREATE INDEX IF NOT EXISTS idx_tx_logical_day ON transactions (logical_day)`,
  `CREATE INDEX IF NOT EXISTS idx_tx_activity_ts ON transactions (activity_id, timestamp)`,
  `CREATE INDEX IF NOT EXISTS idx_consumptions_tx ON lot_consumptions (tx_id)`,
  `CREATE INDEX IF NOT EXISTS idx_weight_history_activity ON weight_history (activity_id, changed_at)`,
  `INSERT OR IGNORE INTO debt (id, amount) VALUES (1, 0)`,
];
