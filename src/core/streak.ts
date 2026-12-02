import { addDaysToLogicalDay, isoWeekKey } from './day';
import type { LogicalDay } from './types';

export interface StreakInput {
  completionDates: readonly LogicalDay[];
  evaluatedDay: LogicalDay;
  graceDaysPerWeek: number;
}

export interface StreakResult {
  streakDays: number;
  broken: boolean;
}

/**
 * Walk backwards from the evaluated day. A completed day extends the streak.
 * A missed day is absorbed by that ISO week's grace budget; once the budget is
 * spent for that week, the streak is broken.
 *
 * The walk only goes as far back as the oldest supplied completion: the caller
 * decides the observation window (the service passes the recent history).
 */
export function calculateStreak(input: StreakInput): StreakResult {
  const completed = new Set(input.completionDates);
  if (completed.size === 0) return { streakDays: 0, broken: false };

  const earliest = [...completed].sort()[0];
  const graceUsed = new Map<string, number>();

  let streakDays = 0;
  let cursor = input.evaluatedDay;

  while (cursor >= earliest) {
    if (completed.has(cursor)) {
      streakDays += 1;
    } else {
      const week = isoWeekKey(cursor);
      const used = graceUsed.get(week) ?? 0;
      if (used >= input.graceDaysPerWeek) {
        return { streakDays, broken: true };
      }
      graceUsed.set(week, used + 1);
      streakDays += 1;
    }
    cursor = addDaysToLogicalDay(cursor, -1);
  }

  return { streakDays, broken: false };
}
