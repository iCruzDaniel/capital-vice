import { DEFAULT_CONFIG } from '../config';
import { consumeLotsFIFO } from '../fifo';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 5, 1);
const lot = (id: string, ageDays: number, remainingAmount: number) => ({
  id,
  categoryId: 'cat-fisica',
  earnedAt: NOW - ageDays * DAY,
  remainingAmount,
});

describe('consumeLotsFIFO', () => {
  it('T12: consume el lote antiguo completo (15) y 5 unidades del nuevo', () => {
    const result = consumeLotsFIFO({
      cost: 2000,
      lots: [lot('B', 10, 1000), lot('A', 90, 1000)],
      at: NOW,
      config: DEFAULT_CONFIG,
    });

    expect(result.ok).toBe(true);
    expect(result.consumptions.map((entry) => entry.lotId)).toEqual(['A', 'B']);
    expect(result.consumptions[0]).toMatchObject({ unitsConsumed: 1000, multiplierApplied: 1.5, valueConsumed: 1500 });
    expect(result.consumptions[1]).toMatchObject({ unitsConsumed: 500, multiplierApplied: 1, valueConsumed: 500 });
    expect(result.totalUnitsConsumed).toBe(1500);
    expect(result.totalEffectiveValue).toBe(2000);
    expect(result.bonusCents).toBe(500);
    expect(result.shortfall).toBe(0);
  });

  it('informa el faltante cuando los lotes no alcanzan', () => {
    const result = consumeLotsFIFO({
      cost: 3000,
      lots: [lot('A', 0, 1000)],
      at: NOW,
      config: DEFAULT_CONFIG,
    });
    expect(result.ok).toBe(false);
    expect(result.shortfall).toBe(2000);
  });

  it('respeta el filtro de categorías (F5 listo desde el día uno)', () => {
    const result = consumeLotsFIFO({
      cost: 500,
      lots: [lot('A', 0, 1000)],
      at: NOW,
      config: DEFAULT_CONFIG,
      allowedCategoryIds: ['cat-mental'],
    });
    expect(result.ok).toBe(false);
    expect(result.shortfall).toBe(500);
  });

  it('deja intactos los lotes no usados', () => {
    const result = consumeLotsFIFO({
      cost: 100,
      lots: [lot('A', 0, 1000), lot('B', 0, 1000)],
      at: NOW,
      config: DEFAULT_CONFIG,
    });
    expect(result.remainingLots.find((entry) => entry.id === 'A')?.remainingAmount).toBe(900);
    expect(result.remainingLots.find((entry) => entry.id === 'B')?.remainingAmount).toBe(1000);
  });
});
