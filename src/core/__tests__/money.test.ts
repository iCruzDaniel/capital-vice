import { assertCents, centsToCredits, creditsToCents, roundCents, roundMultiplier, sumCents } from '../money';

describe('money', () => {
  it('redondea centavos al entero más cercano', () => {
    expect(roundCents(719.6)).toBe(720);
    expect(roundCents(0.4)).toBe(0);
  });

  it('rechaza valores no finitos', () => {
    expect(() => roundCents(Number.NaN)).toThrow();
    expect(() => roundCents(Number.POSITIVE_INFINITY)).toThrow();
  });

  it('redondea multiplicadores a dos decimales', () => {
    expect(roundMultiplier(1.505)).toBe(1.51);
    expect(roundMultiplier(1.204999)).toBe(1.2);
  });

  it('convierte entre créditos y centavos', () => {
    expect(creditsToCents(7.2)).toBe(720);
    expect(centsToCredits(1485)).toBe(14.85);
  });

  it('suma centavos y valida enteros', () => {
    expect(sumCents([100, 250, 50])).toBe(400);
    expect(() => assertCents(10.5, 'monto')).toThrow();
    expect(assertCents(1050, 'monto')).toBe(1050);
  });
});
