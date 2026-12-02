import type { ConfigSistema, Millis } from './types';

const DAY_MS = 86_400_000;

export interface WeightGuardInput {
  weightUpdatedAt: Millis | null;
}

export interface WeightGuardResult {
  allowed: boolean;
  reason?: 'WEIGHT_COOLDOWN';
  nextAllowedAt: Millis | null;
}

/** Un hábito cambia de peso como máximo una vez cada 30 días. */
export function canChangeWeight(
  activity: WeightGuardInput,
  now: Millis,
  config: ConfigSistema,
): WeightGuardResult {
  if (activity.weightUpdatedAt === null) {
    return { allowed: true, nextAllowedAt: null };
  }
  const nextAllowedAt = activity.weightUpdatedAt + config.weight_change_cooldown_days * DAY_MS;
  if (now < nextAllowedAt) {
    return { allowed: false, reason: 'WEIGHT_COOLDOWN', nextAllowedAt };
  }
  return { allowed: true, nextAllowedAt };
}
