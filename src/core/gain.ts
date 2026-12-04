import { roundCents } from './money';
import type { EarnInput, EarnResult } from './types';

/**
 * Ganancia = Base(peso) × F_cantidad × F_racha × F_topeDiario × F_deuda
 * Every factor is stored in the snapshot so historical rows never change.
 */
export function calculateGain(input: EarnInput): EarnResult {
  const {
    weight,
    qty,
    refAmount,
    dailyFullCount,
    streakDays,
    sameDayRegistration,
    debtAmount,
    config,
  } = input;

  const base = config.base_por_peso[weight];
  const safeRef = refAmount > 0 ? refAmount : 1;
  const fCantidad = Math.min(Math.max(qty, 0) / safeRef, config.cantidad_factor_max);

  const fRacha =
    1 +
    Math.min(Math.max(streakDays, 0) * config.racha_incremento_por_dia, config.racha_factor_max_extra);

  const tope = config.tope_diario_habito;
  const fullCount = Math.max(1, Math.floor(dailyFullCount));
  const fTopeDiario =
    sameDayRegistration <= fullCount
      ? 1
      : sameDayRegistration === fullCount + 1
        ? tope.factor_tercero
        : tope.factor_cuarto_en_adelante;

  const fDeuda = debtAmount > 0 ? config.deuda_factor_ganancia : 1;

  const amount = roundCents(base * fCantidad * fRacha * fTopeDiario * fDeuda);

  return {
    amount,
    base,
    fCantidad,
    fRacha,
    fTopeDiario,
    fDeuda,
    snapshot: {
      formula: 'GAIN',
      base,
      fCantidad,
      fRacha,
      fTopeDiario,
      fDeuda,
      registrosDelDia: sameDayRegistration,
      rachaDias: Math.max(streakDays, 0),
    },
  };
}
