import {
  addDaysToLogicalDay,
  getLogicalDay,
  getLogicalDayRange,
  isoWeekKey,
  isWithinEditWindow,
} from '../day';

const BOGOTA = 'America/Bogota';

describe('day', () => {
  it('T16: las 02:30 pertenecen al día lógico anterior', () => {
    const timestamp = Date.UTC(2026, 0, 5, 7, 30); // 2026-01-05 02:30 en Bogotá (UTC-5)
    expect(getLogicalDay(timestamp, 4, BOGOTA)).toBe('2026-01-04');
  });

  it('respeta el corte de las 04:00 locales', () => {
    expect(getLogicalDay(Date.UTC(2026, 0, 5, 8, 0), 4, BOGOTA)).toBe('2026-01-04');
    expect(getLogicalDay(Date.UTC(2026, 0, 5, 9, 0), 4, BOGOTA)).toBe('2026-01-05');
  });

  it('calcula el rango del día lógico en UTC', () => {
    const { start, end } = getLogicalDayRange('2026-01-05', 4, BOGOTA);
    expect(start).toBe(Date.UTC(2026, 0, 5, 9, 0));
    expect(end - start).toBe(86_400_000);
  });

  it('suma y resta días sobre la fecha lógica', () => {
    expect(addDaysToLogicalDay('2026-01-05', -1)).toBe('2026-01-04');
    expect(addDaysToLogicalDay('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDaysToLogicalDay('2025-12-31', 1)).toBe('2026-01-01');
  });

  it('agrupa por semana ISO', () => {
    expect(isoWeekKey('2026-01-01')).toBe('2026-W01');
    expect(isoWeekKey('2025-12-29')).toBe('2026-W01');
    expect(isoWeekKey('2026-01-05')).toBe('2026-W02');
    expect(isoWeekKey('2026-01-12')).toBe('2026-W03');
  });

  it('T17: la ventana de edición es de 24 h', () => {
    const tx = 1_000_000;
    expect(isWithinEditWindow(tx, tx + 23 * 3_600_000, 24)).toBe(true);
    expect(isWithinEditWindow(tx, tx + 25 * 3_600_000, 24)).toBe(false);
    expect(isWithinEditWindow(tx, tx - 1, 24)).toBe(false);
  });
});
