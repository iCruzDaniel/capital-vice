import { calculateCalibration } from '../calibration';
import { DEFAULT_CONFIG } from '../config';

describe('calibración', () => {
  it('marca EN RANGO cuando los promedios caen en 15–25 y 5–10', () => {
    const result = calculateCalibration({
      dailyEarned: [2000, 2400],
      dailySpentModerate: [600, 800],
      config: DEFAULT_CONFIG,
    });
    expect(result.sampleDays).toBe(2);
    expect(result.avgEarnedPerDay).toBe(2200);
    expect(result.avgModerateSpend).toBe(700);
    expect(result.earnedStatus).toBe('OK');
    expect(result.spendStatus).toBe('OK');
    expect(result.isInflated).toBe(false);
  });

  it('detecta inflación cuando la ganancia media supera 25 créditos/día', () => {
    const result = calculateCalibration({
      dailyEarned: [3000, 3200],
      dailySpentModerate: [700],
      config: DEFAULT_CONFIG,
    });
    expect(result.earnedStatus).toBe('HIGH');
    expect(result.isInflated).toBe(true);
  });

  it('detecta deflación por debajo de 15 créditos/día', () => {
    const result = calculateCalibration({
      dailyEarned: [1000, 1200],
      dailySpentModerate: [],
      config: DEFAULT_CONFIG,
    });
    expect(result.earnedStatus).toBe('LOW');
    expect(result.isDeflated).toBe(true);
    expect(result.avgModerateSpend).toBe(0);
    expect(result.spendStatus).toBe('LOW');
  });
});
