import { DEFAULT_CONFIG } from '../config';
import { calculateGain } from '../gain';
import { parseSnapshot, serializeSnapshot } from '../snapshot';
import type { ConfigSistema } from '../types';

describe('inmutabilidad de los multiplicadores', () => {
  it('T18: cambiar base_por_peso no altera transacciones previas', () => {
    const config: ConfigSistema = { ...DEFAULT_CONFIG, base_por_peso: { ...DEFAULT_CONFIG.base_por_peso } };
    const result = calculateGain({
      weight: 3,
      qty: 30,
      refAmount: 30,
      dailyFullCount: 2,
      streakDays: 0,
      sameDayRegistration: 1,
      debtAmount: 0,
      config,
    });
    const stored = serializeSnapshot(result.snapshot);

    config.base_por_peso[3] = 9999;

    const restored = parseSnapshot(stored);
    expect(restored.base).toBe(400);
    expect(restored.formula).toBe('GAIN');
  });

  it('rechaza snapshots corruptos', () => {
    expect(() => parseSnapshot('{no-json')).toThrow();
    expect(() => parseSnapshot('null')).toThrow();
  });
});
