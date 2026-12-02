import { roundCents, roundMultiplier } from './money';
import type { Cents, ConfigSistema, Millis } from './types';

const DAY_MS = 86_400_000;

/**
 * Multiplicador por antigüedad. Se calcula al momento de gastar, nunca por adelantado.
 * 0-29d ×1.00 · 30-59d ×1.10 · 60-89d ×1.25 · ≥90d 1.50 + 0.5% por semana completa.
 */
export function getAgeMultiplier(ageDays: number, config: ConfigSistema): number {
  const days = Math.max(0, ageDays);
  const tiers = [...config.antiguedad_tramos].sort((a, b) => a.dias - b.dias);
  const tier = tiers.filter((candidate) => days >= candidate.dias).pop();

  if (!tier) return 1;

  const last = tiers[tiers.length - 1];
  if (tier.dias !== last.dias) return tier.mult;

  const weeksAfterLast = Math.floor((days - last.dias) / 7);
  return roundMultiplier(
    Math.min(last.mult + config.antiguedad_semanal_extra * weeksAfterLast, config.antiguedad_mult_max),
  );
}

export function getLotAgeDays(earnedAt: Millis, at: Millis): number {
  return Math.max(0, Math.floor((at - earnedAt) / DAY_MS));
}

export function getLotEffectiveValue(
  lot: { remainingAmount: Cents; earnedAt: Millis },
  at: Millis,
  config: ConfigSistema,
): Cents {
  return roundCents(lot.remainingAmount * getAgeMultiplier(getLotAgeDays(lot.earnedAt, at), config));
}

/** Next ageing threshold for the vault screen; null once the max multiplier is reached. */
export function getNextTier(
  ageDays: number,
  config: ConfigSistema,
): { days: number; multiplier: number } | null {
  const tiers = [...config.antiguedad_tramos].sort((a, b) => a.dias - b.dias);
  const next = tiers.find((candidate) => candidate.dias > ageDays);
  if (!next) return null;
  return { days: next.dias, multiplier: next.mult };
}
