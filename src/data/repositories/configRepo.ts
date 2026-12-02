import { DEFAULT_CONFIG } from '@core/config';
import type { ConfigSistema } from '@core/types';
import type { SQLiteDatabase } from 'expo-sqlite';

import { all, run } from '../db/database';
import type { ConfigRow } from '../sqliteTypes';

/**
 * Stored values act as overrides on top of the compiled defaults, so new config
 * keys shipped in code keep working on databases seeded by an older build.
 */
export async function loadConfig(db: SQLiteDatabase): Promise<ConfigSistema> {
  const rows = await all<ConfigRow>(db, 'SELECT key, value FROM config_sistema');
  const overrides: Record<string, unknown> = {};

  for (const row of rows) {
    try {
      overrides[row.key] = JSON.parse(row.value);
    } catch {
      // A corrupt override must not brick the ledger; the default wins.
    }
  }

  return { ...DEFAULT_CONFIG, ...overrides } as ConfigSistema;
}

export async function seedConfig(db: SQLiteDatabase): Promise<void> {
  for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
    await run(db, 'INSERT OR IGNORE INTO config_sistema (key, value) VALUES (?, ?)', [
      key,
      JSON.stringify(value),
    ]);
  }
}
