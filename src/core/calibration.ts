import { roundCents } from './money';
import type { CalibrationResult, Cents, ConfigSistema } from './types';

export interface CalibrationInput {
  /** Earned cents per day over the last 14 logical days. */
  dailyEarned: readonly Cents[];
  /** Spend cents per day over the same window. */
  dailySpentModerate: readonly Cents[];
  config: ConfigSistema;
}

function average(values: readonly Cents[]): Cents {
  if (values.length === 0) return 0;
  const total = values.reduce((sum, value) => sum + value, 0);
  return roundCents(total / values.length);
}

function statusOf(value: Cents, min: Cents, max: Cents): 'LOW' | 'OK' | 'HIGH' {
  if (value < min) return 'LOW';
  if (value > max) return 'HIGH';
  return 'OK';
}

/**
 * Regla de inflación: un día bueno normal genera 15–25 créditos y un gasto
 * moderado cuesta 5–10. Si la media se sale del rango, avisamos en la UI.
 */
export function calculateCalibration(input: CalibrationInput): CalibrationResult {
  const { dia_bueno_min, dia_bueno_max, gasto_moderado_min, gasto_moderado_max } = input.config.calibracion;
  const sampleDays = Math.max(input.dailyEarned.length, input.dailySpentModerate.length);
  const avgEarnedPerDay = average(input.dailyEarned);
  const avgModerateSpend = average(input.dailySpentModerate);

  return {
    sampleDays,
    avgEarnedPerDay,
    avgModerateSpend,
    earnedStatus: statusOf(avgEarnedPerDay, dia_bueno_min, dia_bueno_max),
    spendStatus: statusOf(avgModerateSpend, gasto_moderado_min, gasto_moderado_max),
    isInflated: avgEarnedPerDay > dia_bueno_max,
    isDeflated: avgEarnedPerDay < dia_bueno_min,
  };
}
