import { isWithinEditWindow } from './day';
import type { ConfigSistema, Millis } from './types';

export interface EditGuardInput {
  timestamp: Millis;
  deletedAt: Millis | null;
}

export interface EditGuardResult {
  allowed: boolean;
  reason?: 'EDIT_WINDOW_CLOSED';
}

/** El historial es editable solo dentro de las 24 h y si la fila sigue viva. */
export function canEditTransaction(
  tx: EditGuardInput,
  now: Millis,
  config: ConfigSistema,
): EditGuardResult {
  if (tx.deletedAt !== null) return { allowed: false, reason: 'EDIT_WINDOW_CLOSED' };
  if (!isWithinEditWindow(tx.timestamp, now, config.edit_window_hours)) {
    return { allowed: false, reason: 'EDIT_WINDOW_CLOSED' };
  }
  return { allowed: true };
}
