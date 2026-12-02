import { roundCents } from './money';
import type { Cents, LogicalDay } from './types';

/** A net change below one credit per bucket is treated as noise. */
const TREND_THRESHOLD_CENTS = 100;

export type FlowRangeKey = '6w' | '12w' | '6m' | '12m';
export type FlowTrend = 'UP' | 'DOWN' | 'FLAT';

export interface FlowRangeOption {
  key: FlowRangeKey;
  label: string;
  days: number;
  bucketDays: number;
}

/** Ranges always divide evenly into buckets so the last bar is not a stub. */
export const FLOW_RANGES: readonly FlowRangeOption[] = [
  { key: '6w', label: '6 sem', days: 42, bucketDays: 7 },
  { key: '12w', label: '12 sem', days: 84, bucketDays: 7 },
  { key: '6m', label: '6 meses', days: 180, bucketDays: 30 },
  { key: '12m', label: '12 meses', days: 360, bucketDays: 30 },
];

export interface DailyFlow {
  day: LogicalDay;
  earned: Cents;
  spent: Cents;
}

export interface FlowPoint {
  day: LogicalDay;
  label: string;
  earned: Cents;
  spent: Cents;
  net: Cents;
}

export interface FlowSeries {
  points: FlowPoint[];
  totalEarned: Cents;
  totalSpent: Cents;
  net: Cents;
  trend: FlowTrend;
  trendDelta: Cents;
}

export function getFlowRange(key: FlowRangeKey): FlowRangeOption {
  return FLOW_RANGES.find((option) => option.key === key) ?? FLOW_RANGES[0];
}

function shortLabel(day: LogicalDay): string {
  const [, month, date] = day.split('-');
  return `${date}/${month}`;
}

function average(values: readonly Cents[]): Cents {
  if (values.length === 0) return 0;
  const total = values.reduce((sum, value) => sum + value, 0);
  return roundCents(total / values.length);
}

/**
 * Groups consecutive logical days into fixed-size buckets (weeks or 30-day
 * months) and compares the first third of the period against the last third to
 * decide whether the economy is improving or worsening.
 */
export function buildFlowSeries(
  daily: readonly DailyFlow[],
  bucketDays: number,
): FlowSeries {
  const size = Math.max(1, Math.floor(bucketDays));
  const points: FlowPoint[] = [];

  for (let index = 0; index < daily.length; index += size) {
    const chunk = daily.slice(index, index + size);
    let earned = 0;
    let spent = 0;
    for (const entry of chunk) {
      earned += entry.earned;
      spent += entry.spent;
    }
    const last = chunk[chunk.length - 1];
    points.push({
      day: last.day,
      label: shortLabel(last.day),
      earned,
      spent,
      net: earned - spent,
    });
  }

  let totalEarned = 0;
  let totalSpent = 0;
  for (const point of points) {
    totalEarned += point.earned;
    totalSpent += point.spent;
  }

  let trend: FlowTrend = 'FLAT';
  let trendDelta: Cents = 0;
  if (points.length >= 2) {
    const span = Math.max(1, Math.floor(points.length / 3));
    const early = average(points.slice(0, span).map((point) => point.net));
    const recent = average(points.slice(-span).map((point) => point.net));
    trendDelta = roundCents(recent - early);
    if (trendDelta > TREND_THRESHOLD_CENTS) trend = 'UP';
    else if (trendDelta < -TREND_THRESHOLD_CENTS) trend = 'DOWN';
  }

  return {
    points,
    totalEarned,
    totalSpent,
    net: totalEarned - totalSpent,
    trend,
    trendDelta,
  };
}
