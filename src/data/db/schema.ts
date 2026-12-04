/** SQL migrations. Every statement must be idempotent. */
export const SCHEMA_VERSION = 3;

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

export const SCHEMA_V2: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS activity_categories (
    activity_id TEXT NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
    category_id TEXT NOT NULL REFERENCES categories(id),
    sort_order INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (activity_id, category_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_activity_categories_activity ON activity_categories (activity_id, sort_order)`,
  `CREATE INDEX IF NOT EXISTS idx_activity_categories_category ON activity_categories (category_id)`,
  `INSERT OR IGNORE INTO activity_categories (activity_id, category_id, sort_order)
   SELECT id, category_id, 0 FROM activities`,
];

export const SCHEMA_V3: readonly string[] = [
  `UPDATE categories SET parent_id = NULL`,
];

export const MIGRATIONS: readonly { version: number; statements: readonly string[] }[] = [
  { version: 1, statements: SCHEMA_V1 },
  { version: 2, statements: SCHEMA_V2 },
  { version: 3, statements: SCHEMA_V3 },
];
