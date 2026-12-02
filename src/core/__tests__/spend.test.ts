import { DEFAULT_CONFIG } from '../config';
import { calculateSpendCost } from '../spend';

const base = {
  weight: 3 as const,
  qty: 1,
  refAmount: 1,
  previousOccurrencesInWindow: 0,
  config: DEFAULT_CONFIG,
};

describe('calculateSpendCost', () => {
  it('T8: primer gasto en 7 días cuesta 4.0 créditos', () => {
    expect(calculateSpendCost(base).amount).toBe(400);
  });

  it('T9: con 3 reincidencias previas cuesta 5.80', () => {
    expect(calculateSpendCost({ ...base, previousOccurrencesInWindow: 3 }).amount).toBe(580);
  });

  it('T10: F_reincidencia se limita a 2.5', () => {
    const result = calculateSpendCost({ ...base, previousOccurrencesInWindow: 20 });
    expect(result.fReincidencia).toBe(2.5);
    expect(result.amount).toBe(1000);
  });

  it('aplica el tope de cantidad 2.0', () => {
    expect(calculateSpendCost({ ...base, qty: 5, refAmount: 1, previousOccurrencesInWindow: 0 }).fCantidad).toBe(2);
  });
});
