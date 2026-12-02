import { DEFAULT_CONFIG } from '../config';
import { applyGainToDebt, evaluateOverdraft, getDebtLimit } from '../debt';

describe('deuda', () => {
  it('el límite es 10% del saldo inicial con piso de 10 créditos', () => {
    expect(getDebtLimit(20000, DEFAULT_CONFIG)).toBe(2000);
    expect(getDebtLimit(400, DEFAULT_CONFIG)).toBe(1000);
    expect(getDebtLimit(0, DEFAULT_CONFIG)).toBe(1000);
  });

  it('T13: saldo 4, costo 8 → deuda 4 permitida (límite 10)', () => {
    const result = evaluateOverdraft({
      cost: 800,
      currentEffectiveBalance: 400,
      currentDebt: 0,
      dayStartEffective: 400,
      config: DEFAULT_CONFIG,
    });
    expect(result.allowed).toBe(true);
    expect(result.deficit).toBe(400);
    expect(result.newDebt).toBe(400);
    expect(result.debtLimit).toBe(1000);
  });

  it('T15: sobregiro que llevaría la deuda a 12 con límite 10 se rechaza', () => {
    const result = evaluateOverdraft({
      cost: 800,
      currentEffectiveBalance: 0,
      currentDebt: 400,
      dayStartEffective: 400,
      config: DEFAULT_CONFIG,
    });
    expect(result.allowed).toBe(false);
    expect(result.newDebt).toBe(1200);
    expect(result.reason).toBe('DEBT_LIMIT_EXCEEDED');
  });

  it('T14: ganancia 10 con deuda 4 → 8.0; 4 pagan deuda y 4 crean lote', () => {
    const result = applyGainToDebt({ gainAmount: 1000, currentDebt: 400, config: DEFAULT_CONFIG });
    expect(result.adjustedGain).toBe(800);
    expect(result.debtPaid).toBe(400);
    expect(result.remainingDebt).toBe(0);
    expect(result.lotAmount).toBe(400);
  });

  it('sin deuda la ganancia pasa íntegra al lote', () => {
    const result = applyGainToDebt({ gainAmount: 720, currentDebt: 0, config: DEFAULT_CONFIG });
    expect(result).toMatchObject({ adjustedGain: 720, debtPaid: 0, lotAmount: 720 });
  });
});
