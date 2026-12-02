import type { LogicalDay, Millis } from './types';

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

function partsInZone(millis: Millis, timeZone?: string): ZonedParts {
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    ...(timeZone ? { timeZone } : {}),
  };
  const formatter = new Intl.DateTimeFormat('en-CA', options);
  const parts = formatter.formatToParts(new Date(millis));
  const read = (type: Intl.DateTimeFormatPartTypes): number => {
    const part = parts.find((candidate) => candidate.type === type);
    if (!part) throw new Error(`No se pudo leer "${type}" de la fecha`);
    return Number(part.value);
  };
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour'),
    minute: read('minute'),
    second: read('second'),
  };
}

function zoneOffsetMs(millis: Millis, timeZone?: string): number {
  const whole = Math.floor(millis / 1000) * 1000;
  const parts = partsInZone(whole, timeZone);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asUtc - whole;
}

/**
 * logicalDay = date(timestamp - cutoffHour hours) in the device time zone.
 * Stored as YYYY-MM-DD so it sorts lexicographically.
 */
export function getLogicalDay(
  timestamp: Millis,
  cutoffHour = 4,
  timeZone?: string,
): LogicalDay {
  const shifted = timestamp - cutoffHour * HOUR_MS;
  const parts = partsInZone(shifted, timeZone);
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

/** Start of a logical day (local 04:00 by default) expressed in UTC millis. */
export function zonedTimeToMillis(day: LogicalDay, hour: number, timeZone?: string): Millis {
  const [year, month, date] = day.split('-').map(Number);
  const naive = Date.UTC(year, month - 1, date, hour, 0, 0, 0);
  let candidate = naive - zoneOffsetMs(naive, timeZone);
  const offset = zoneOffsetMs(candidate, timeZone);
  candidate = naive - offset;
  return candidate;
}

export function getLogicalDayRange(
  day: LogicalDay,
  cutoffHour: number,
  timeZone?: string,
): { start: Millis; end: Millis } {
  const start = zonedTimeToMillis(day, cutoffHour, timeZone);
  return { start, end: start + DAY_MS };
}

export function isWithinEditWindow(
  txTimestamp: Millis,
  now: Millis,
  editWindowHours: number,
): boolean {
  if (now < txTimestamp) return false;
  return now - txTimestamp <= editWindowHours * HOUR_MS;
}

export function addDaysToLogicalDay(day: LogicalDay, delta: number): LogicalDay {
  const [year, month, date] = day.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, date + delta));
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`;
}

/** ISO-8601 week key, e.g. 2026-W01. Used by the grace-day rule. */
export function isoWeekKey(day: LogicalDay): string {
  const [year, month, date] = day.split('-').map(Number);
  const current = new Date(Date.UTC(year, month - 1, date));
  const weekday = current.getUTCDay() || 7;
  current.setUTCDate(current.getUTCDate() + 4 - weekday);
  const isoYear = current.getUTCFullYear();
  const yearStart = Date.UTC(isoYear, 0, 1);
  const week = Math.ceil(((current.getTime() - yearStart) / DAY_MS + 1) / 7);
  return `${isoYear}-W${pad(week)}`;
}
