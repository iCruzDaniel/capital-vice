import { EconomyError } from './types';
import type { MultipliersSnapshot } from './types';

/** Snapshots are stored as JSON so a config change never rewrites history. */
export function serializeSnapshot(snapshot: MultipliersSnapshot): string {
  return JSON.stringify(snapshot);
}

export function parseSnapshot(json: string): MultipliersSnapshot {
  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('El snapshot no es un objeto');
    }
    return parsed as MultipliersSnapshot;
  } catch (cause) {
    const detail = cause instanceof Error ? cause.message : String(cause);
    throw new EconomyError('UNKNOWN', `Snapshot de multiplicadores inválido: ${detail}`);
  }
}
