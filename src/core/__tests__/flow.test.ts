import { buildFlowSeries, FLOW_RANGES, getFlowRange } from '../flow';
import type { DailyFlow } from '../flow';

function days(count: number, earned: (index: number) => number, spent: (index: number) => number): DailyFlow[] {
  return Array.from({ length: count }, (_, index) => ({
    day: `2026-01-${String(index + 1).padStart(2, '0')}`,
    earned: earned(index),
    spent: spent(index),
  }));
}

describe('serie temporal de flujos', () => {
  it('agrupa días consecutivos en cubos y suma cada flujo', () => {
    const series = buildFlowSeries(days(14, () => 100, (index) => (index < 7 ? 40 : 60)), 7);

    expect(series.points).toHaveLength(2);
    expect(series.points[0]).toMatchObject({ day: '2026-01-07', label: '07/01', earned: 700, spent: 280, net: 420 });
    expect(series.points[1]).toMatchObject({ day: '2026-01-14', earned: 700, spent: 420, net: 280 });
    expect(series.totalEarned).toBe(1400);
    expect(series.totalSpent).toBe(700);
    expect(series.net).toBe(700);
  });

  it('cierra el último cubo con los días restantes', () => {
    const series = buildFlowSeries(days(10, () => 50, () => 10), 7);
    expect(series.points).toHaveLength(2);
    expect(series.points[1]).toMatchObject({ day: '2026-01-10', earned: 150, spent: 30 });
  });

  it('sin días no inventa puntos ni tendencia', () => {
    const series = buildFlowSeries([], 7);
    expect(series.points).toEqual([]);
    expect(series.net).toBe(0);
    expect(series.trend).toBe('FLAT');
  });

  it('detecta mejora cuando el neto reciente supera al inicial por más de un crédito', () => {
    const series = buildFlowSeries(days(6, () => 100, (index) => (index < 3 ? 300 : 0)), 1);
    // Cubos: -200, -200, -200, 100, 100, 100.
    expect(series.trend).toBe('UP');
    expect(series.trendDelta).toBe(300);
  });

  it('detecta empeora cuando el neto reciente cae frente al inicial', () => {
    const series = buildFlowSeries(days(6, () => 100, (index) => (index < 3 ? 0 : 300)), 1);
    expect(series.trend).toBe('DOWN');
    expect(series.trendDelta).toBe(-300);
  });

  it('deja la tendencia plana cuando el cambio no llega a un crédito', () => {
    const series = buildFlowSeries(days(6, () => 100, (index) => (index < 3 ? 0 : 50)), 1);
    expect(series.trend).toBe('FLAT');
    expect(series.trendDelta).toBe(-50);
  });

  it('todos los rangos se dividen en cubos exactos', () => {
    for (const range of FLOW_RANGES) {
      expect(range.days % range.bucketDays).toBe(0);
      expect(range.days / range.bucketDays).toBeGreaterThan(1);
    }
    expect(getFlowRange('6w').days).toBe(42);
    expect(getFlowRange('12m').bucketDays).toBe(30);
  });
});
