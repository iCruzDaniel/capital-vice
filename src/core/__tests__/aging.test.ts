import { getAgeMultiplier, getLotEffectiveValue, getNextTier } from '../aging';
import { DEFAULT_CONFIG } from '../config';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 5, 1);

describe('antigüedad', () => {
  it('aplica los tramos 0/30/60/90', () => {
    expect(getAgeMultiplier(0, DEFAULT_CONFIG)).toBe(1);
    expect(getAgeMultiplier(29, DEFAULT_CONFIG)).toBe(1);
    expect(getAgeMultiplier(30, DEFAULT_CONFIG)).toBe(1.1);
    expect(getAgeMultiplier(59, DEFAULT_CONFIG)).toBe(1.1);
    expect(getAgeMultiplier(60, DEFAULT_CONFIG)).toBe(1.25);
    expect(getAgeMultiplier(89, DEFAULT_CONFIG)).toBe(1.25);
    expect(getAgeMultiplier(90, DEFAULT_CONFIG)).toBe(1.5);
  });

  it('T6: un lote de 10 créditos con 90 días vale 15.0', () => {
    const lot = { remainingAmount: 1000, earnedAt: NOW - 90 * DAY };
    expect(getLotEffectiveValue(lot, NOW, DEFAULT_CONFIG)).toBe(1500);
  });

  it('T7: con 100 días el multiplicador es 1.51 (15.1 créditos)', () => {
    const lot = { remainingAmount: 1000, earnedAt: NOW - 100 * DAY };
    expect(getAgeMultiplier(100, DEFAULT_CONFIG)).toBe(1.51);
    expect(getLotEffectiveValue(lot, NOW, DEFAULT_CONFIG)).toBe(1510);
  });

  it('crece 0.5% por semana completa después del día 90 y se limita a 2.0', () => {
    expect(getAgeMultiplier(200, DEFAULT_CONFIG)).toBe(1.58);
    expect(getAgeMultiplier(1000, DEFAULT_CONFIG)).toBe(2);
  });

  it('expone el siguiente tramo para La Bóveda', () => {
    expect(getNextTier(10, DEFAULT_CONFIG)).toEqual({ days: 30, multiplier: 1.1 });
    expect(getNextTier(70, DEFAULT_CONFIG)).toEqual({ days: 90, multiplier: 1.5 });
    expect(getNextTier(120, DEFAULT_CONFIG)).toBeNull();
  });
});
