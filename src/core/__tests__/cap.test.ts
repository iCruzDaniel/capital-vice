import { DEFAULT_CONFIG } from '../config';
import { evaluateSpendPolicy, getDailySpendCap } from '../cap';

describe('tope diario de gasto', () => {
  it('el tope es 30% del saldo efectivo al inicio del día', () => {
    expect(getDailySpendCap(20000, DEFAULT_CONFIG)).toBe(6000);
  });

  it('T11: con 55 gastados y tope 60, un gasto de 6 se rechaza', () => {
    const result = evaluateSpendPolicy({
      cost: 600,
      currentEffectiveBalance: 20000,
      currentDebt: 0,
      dayStartEffective: 20000,
      spentToday: 5500,
      config: DEFAULT_CONFIG,
    });
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('DAILY_CAP_EXCEEDED');
    expect(result.spendableToday).toBe(6000);
    expect(result.remainingToday).toBe(500);
  });

  it('permite gastos dentro del tope', () => {
    const result = evaluateSpendPolicy({
      cost: 600,
      currentEffectiveBalance: 20000,
      currentDebt: 0,
      dayStartEffective: 20000,
      spentToday: 5000,
      config: DEFAULT_CONFIG,
    });
    expect(result.allowed).toBe(true);
    expect(result.remainingToday).toBe(1000);
  });

  it('T13: el sobregiro ignora el tope del 30% y solo limita la deuda', () => {
    const result = evaluateSpendPolicy({
      cost: 800,
      currentEffectiveBalance: 400,
      currentDebt: 0,
      dayStartEffective: 400,
      spentToday: 0,
      config: DEFAULT_CONFIG,
    });
    expect(result.allowed).toBe(true);
    expect(result.deficit).toBe(400);
    expect(result.debtLimit).toBe(1000);
  });

  it('T15: rechaza el sobregiro que excede el límite de deuda', () => {
    const result = evaluateSpendPolicy({
      cost: 800,
      currentEffectiveBalance: 0,
      currentDebt: 400,
      dayStartEffective: 400,
      spentToday: 0,
      config: DEFAULT_CONFIG,
    });
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('DEBT_LIMIT_EXCEEDED');
  });
});
