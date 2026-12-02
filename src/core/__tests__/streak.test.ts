import { addDaysToLogicalDay } from '../day';
import { calculateStreak } from '../streak';

const run = (start: string, days: number, missing: readonly string[]) => {
  const dates: string[] = [];
  for (let index = 0; index < days; index += 1) {
    const day = addDaysToLogicalDay(start, index);
    if (!missing.includes(day)) dates.push(day);
  }
  return dates;
};

describe('racha con día de gracia', () => {
  it('T20a: un fallo en la semana con gracia 1 no rompe la racha', () => {
    const completions = run('2026-01-05', 10, ['2026-01-07']);
    const result = calculateStreak({
      completionDates: completions,
      evaluatedDay: '2026-01-14',
      graceDaysPerWeek: 1,
    });
    expect(result.broken).toBe(false);
    expect(result.streakDays).toBe(10);
  });

  it('T20b: dos fallos en la misma semana sí rompen la racha', () => {
    const completions = run('2026-01-05', 10, ['2026-01-06', '2026-01-07']);
    const result = calculateStreak({
      completionDates: completions,
      evaluatedDay: '2026-01-14',
      graceDaysPerWeek: 1,
    });
    expect(result.broken).toBe(true);
  });

  it('sin registros la racha es cero', () => {
    expect(calculateStreak({ completionDates: [], evaluatedDay: '2026-01-14', graceDaysPerWeek: 1 })).toEqual({
      streakDays: 0,
      broken: false,
    });
  });

  it('cuenta días consecutivos completos', () => {
    const completions = run('2026-02-01', 5, []);
    expect(
      calculateStreak({ completionDates: completions, evaluatedDay: '2026-02-05', graceDaysPerWeek: 1 }).streakDays,
    ).toBe(5);
  });
});
