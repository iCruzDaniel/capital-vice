import { DEFAULT_CONFIG } from '../config';
import { calculateGain } from '../gain';
import type { EarnInput } from '../types';

const base: EarnInput = {
  weight: 3,
  qty: 45,
  refAmount: 30,
  dailyFullCount: 2,
  streakDays: 10,
  sameDayRegistration: 1,
  debtAmount: 0,
  config: DEFAULT_CONFIG,
};

describe('calculateGain', () => {
  it('T1: 4 × 1.5 × 1.20 = 7.20 créditos', () => {
    const result = calculateGain(base);
    expect(result.amount).toBe(720);
    expect(result.snapshot.formula).toBe('GAIN');
    expect(result.snapshot.rachaDias).toBe(10);
  });

  it('T2: el tercer registro del día vale la mitad', () => {
    expect(calculateGain({ ...base, sameDayRegistration: 3 }).amount).toBe(360);
  });

  it('T2b: usa el tope diario configurado en el hábito', () => {
    expect(calculateGain({ ...base, dailyFullCount: 1, sameDayRegistration: 2 }).amount).toBe(360);
    expect(calculateGain({ ...base, dailyFullCount: 1, sameDayRegistration: 3 }).amount).toBe(0);
  });

  it('T3: el cuarto registro del día no vale nada', () => {
    expect(calculateGain({ ...base, sameDayRegistration: 4 }).amount).toBe(0);
  });

  it('T4: F_cantidad se limita a 2.0', () => {
    expect(calculateGain({ ...base, qty: 90 }).fCantidad).toBe(2);
  });

  it('T5: la racha se limita a ×1.5', () => {
    expect(calculateGain({ ...base, streakDays: 40 }).fRacha).toBe(1.5);
  });

  it('aplica ×0.8 mientras hay deuda', () => {
    const result = calculateGain({ ...base, debtAmount: 400 });
    expect(result.fDeuda).toBe(0.8);
    expect(result.snapshot.fDeuda).toBe(0.8);
  });
});
