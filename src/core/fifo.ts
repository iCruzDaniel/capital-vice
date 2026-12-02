import { getAgeMultiplier, getLotAgeDays } from './aging';
import { roundCents } from './money';
import type { Cents, FifoConsumption, FifoInput, FifoResult, FifoLotInput } from './types';

/**
 * Consumo FIFO: primero el lote más antiguo. Cada consumo guarda el multiplicador
 * aplicado para poder mostrar el bono cobrado en la UI.
 */
export function consumeLotsFIFO(input: FifoInput): FifoResult {
  const allowed = input.allowedCategoryIds ?? null;
  const eligible = input.lots
    .filter((lot) => lot.remainingAmount > 0)
    .filter((lot) => allowed === null || allowed.includes(lot.categoryId))
    .sort((a, b) => (a.earnedAt === b.earnedAt ? a.id.localeCompare(b.id) : a.earnedAt - b.earnedAt));

  let pending: Cents = Math.max(0, input.cost);
  const consumptions: FifoConsumption[] = [];
  const consumedByLot = new Map<string, Cents>();
  let totalUnitsConsumed = 0;
  let totalEffectiveValue = 0;

  for (const lot of eligible) {
    if (pending <= 0) break;

    const multiplier = getAgeMultiplier(getLotAgeDays(lot.earnedAt, input.at), input.config);
    const lotValue = roundCents(lot.remainingAmount * multiplier);

    if (lotValue <= pending) {
      consumptions.push({
        lotId: lot.id,
        categoryId: lot.categoryId,
        unitsConsumed: lot.remainingAmount,
        multiplierApplied: multiplier,
        valueConsumed: lotValue,
      });
      consumedByLot.set(lot.id, lot.remainingAmount);
      totalUnitsConsumed += lot.remainingAmount;
      totalEffectiveValue += lotValue;
      pending -= lotValue;
      continue;
    }

    const units = Math.min(lot.remainingAmount, Math.ceil(pending / multiplier));
    consumptions.push({
      lotId: lot.id,
      categoryId: lot.categoryId,
      unitsConsumed: units,
      multiplierApplied: multiplier,
      valueConsumed: pending,
    });
    consumedByLot.set(lot.id, units);
    totalUnitsConsumed += units;
    totalEffectiveValue += pending;
    pending = 0;
  }

  const remainingLots: FifoLotInput[] = input.lots.map((lot) => ({
    ...lot,
    remainingAmount: lot.remainingAmount - (consumedByLot.get(lot.id) ?? 0),
  }));

  return {
    ok: pending === 0,
    consumptions,
    totalUnitsConsumed,
    totalEffectiveValue,
    bonusCents: totalEffectiveValue - totalUnitsConsumed,
    shortfall: pending,
    remainingLots,
  };
}
