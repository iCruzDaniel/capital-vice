import { roundCents } from './money';
import type { SpendInput, SpendResult } from './types';

/** Costo = Base(pesoDaño) × F_cantidad × F_reincidencia */
export function calculateSpendCost(input: SpendInput): SpendResult {
  const { weight, qty, refAmount, previousOccurrencesInWindow, config } = input;

  const base = config.base_por_peso[weight];
  const safeRef = refAmount > 0 ? refAmount : 1;
  const fCantidad = Math.min(Math.max(qty, 0) / safeRef, config.cantidad_factor_max);

  const fReincidencia = Math.min(
    1 + config.reincidencia_incremento * Math.max(previousOccurrencesInWindow, 0),
    config.reincidencia_factor_max,
  );

  const amount = roundCents(base * fCantidad * fReincidencia);

  return {
    amount,
    base,
    fCantidad,
    fReincidencia,
    snapshot: {
      formula: 'SPEND',
      base,
      fCantidad,
      fReincidencia,
      vecesEnVentana: Math.max(previousOccurrencesInWindow, 0),
    },
  };
}
